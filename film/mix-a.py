# Story A mixer: the whole music file, untouched (no cut, stretch, duck or fade), plus the page's sound cues.
# usage: mix-a.py PAGE SILENT.mp4 OUT.mp4
# Cue: [time, name, gain] lands the file's loudest moment on time; [time, name, gain, 'start'] starts the file at time.
# "bellN" is bell.mp3 pitched N semitones above the music's root.
import asyncio, re, subprocess, sys, pathlib
import numpy as np
from playwright.async_api import async_playwright
page, silent, out = sys.argv[1], sys.argv[2], sys.argv[3]
A = pathlib.Path(__file__).parent / 'audio'
BELL_HZ = 300.0

def peak_at(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', '44100', '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32); env = np.convolve(np.abs(x), np.ones(441) / 441, 'same')
    return float(np.argmax(env)) / 44100

def peak(f):
    o = subprocess.run(['ffmpeg', '-i', str(f), '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.search(r'max_volume: (-?[\d.]+) dB', o).group(1))

async def read():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page()
        await pg.goto(f'http://localhost:8141/film/{page}')
        c = await pg.evaluate('[window.CUES, window.DURATION, window.MUSIC]'); await b.close(); return c
cs, dur, M = asyncio.run(read())
ROOT_HZ = M['root']
ins = ['-i', silent, '-i', str(A / M['file'])]
fl = [f'[1:a]aformat=sample_rates=44100:channel_layouts=stereo,apad,atrim=0:{dur},volume=0.6[m]']
labels, norm, pk = ['[m]'], {}, {}
for i, cue in enumerate(cs):
    t, name, g = cue[0], cue[1], cue[2]
    base, semis = (('bell', int(name[4:])) if re.fullmatch(r'bell\d+', name) else (name, 0))
    f = A / f'{base}.mp3'
    if base not in norm: norm[base] = min(8, 10 ** ((-3 - peak(f)) / 20)) * .7; pk[base] = peak_at(f)
    ins += ['-i', str(f)]
    rate = 44100 * (ROOT_HZ / BELL_HZ) * 2 ** (semis / 12) if base == 'bell' else 44100
    pitch = f'asetrate={rate:.0f},aresample=44100,' if base == 'bell' else ''
    hit = 0 if len(cue) > 3 and cue[3] == 'start' else pk[base] * 44100 / rate
    ms = int(max(0, t - hit) * 1000)
    fl.append(f'[{i + 2}:a]{pitch}aformat=sample_rates=44100:channel_layouts=stereo,volume={g * norm[base]:.3f},adelay={ms}|{ms}[c{i}]'); labels.append(f'[c{i}]')
fl.append(''.join(labels) + f'amix=inputs={len(labels)}:normalize=0:duration=first,alimiter=limit=0.9,loudnorm=I=-15:TP=-1.5:LRA=11,apad,atrim=0:{dur}[a]')
subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', ';'.join(fl), '-map', '0:v', '-map', '[a]',
                '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', out], check=True)
print(len(cs), 'cues', dur, 's')
