# Story B mixer: the whole music track from 0 to its own end (no cuts, stretch or ducking), cues laid over it.
# usage: mix-b.py PAGE SILENT.mp4 OUT.mp4
# window.CUES entries are [time the sound should land, file in audio/, dB above the music's own peak at that moment, semitones];
# b-glass is first tuned to GLASS.root. Levelling each effect against the music around it keeps every one audible, none loud.
import asyncio, re, subprocess, sys, pathlib
import numpy as np
from playwright.async_api import async_playwright
page, silent, out = sys.argv[1:4]
A = pathlib.Path(__file__).parent / 'audio'

def pcm(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', '44100', '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32)
def peak_at(f):
    x = pcm(f); return float(np.argmax(np.convolve(np.abs(x), np.ones(441) / 441, 'same'))) / 44100
def peak_db(f):
    return 20 * np.log10(np.abs(pcm(f)).max() + 1e-9)

async def read():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page()
        await pg.goto(f'http://localhost:8141/film/{page}')
        c = await pg.evaluate('[window.CUES, window.DURATION, window.MUSIC, window.GLASS]'); await b.close(); return c
cs, dur, M, GL = asyncio.run(read())

ins = ['-i', silent, '-i', str(A / M['file'])]
MV = 0.6
mus = pcm(A / M['file']) * MV
fl = [f'[1:a]aformat=sample_rates=44100:channel_layouts=stereo,apad,atrim=0:{dur},volume={MV}[m]']
labels, norm, pk = ['[m]'], {}, {}
for i, (t, name, over, semis) in enumerate(cs):
    f = A / f'{name}.mp3'
    if name not in norm: norm[name] = 10 ** (peak_db(f) / 20); pk[name] = peak_at(f)
    here = np.abs(mus[int((t - .06) * 44100):int((t + .06) * 44100)]).max()
    g = here * 10 ** (over / 20) / norm[name]
    ins += ['-i', str(f)]
    k = 2 ** (semis / 12) * (GL['root'] / GL['hz'] if name == 'b-glass' else 1)
    rate = 44100 * k
    pitch = f'asetrate={rate:.0f},aresample=44100,' if k != 1 else ''
    ms = int(max(0, t - pk[name] / k) * 1000)          # pitching moves the hit earlier
    fl.append(f'[{i + 2}:a]{pitch}volume={g:.3f},adelay={ms}|{ms}[c{i}]'); labels.append(f'[c{i}]')
fl.append(''.join(labels) + f'amix=inputs={len(labels)}:normalize=0:duration=first,alimiter=limit=0.9,loudnorm=I=-15:TP=-1.5:LRA=11,atrim=0:{dur}[a]')
subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', ';'.join(fl), '-map', '0:v', '-map', '[a]',
                '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', out], check=True)
if len(sys.argv) > 4:   # audit: write the music bus and the effects bus apart, at mix level, to compare them
    st = pathlib.Path(sys.argv[4]); st.mkdir(exist_ok=True)
    fs = fl[:-1] + [''.join(labels[1:]) + f'amix=inputs={len(labels) - 1}:normalize=0[fx]']
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', ';'.join(fs), '-map', '[m]', str(st / 'music.wav'), '-map', '[fx]', str(st / 'fx.wav')], check=True)
    import json; (st / 'cues.json').write_text(json.dumps(cs))
print(len(cs), 'cues', dur, 's')
