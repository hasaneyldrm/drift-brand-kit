# Lays the film's sound cues (window.CUES) over the music and muxes them with the silent render.
# usage: mix_audio.py PAGE SILENT.mp4 OUT.mp4
# Cue names are files in audio/; "bellN" is bell.mp3 shifted up N semitones, so a run of cues plays a melody.
import asyncio, re, subprocess, sys, pathlib
from playwright.async_api import async_playwright
page, silent, out = sys.argv[1], sys.argv[2], sys.argv[3]
A = pathlib.Path(__file__).parent / 'audio'
MUSIC, OFFSET = A / sys.argv[4] if len(sys.argv) > 4 else A / 'music4.mp3', float(sys.argv[5]) if len(sys.argv) > 5 else 0.0

import numpy as np
def peak_at(f):            # seconds from the file's start to its loudest moment
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', '44100', '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32); env = np.convolve(np.abs(x), np.ones(441) / 441, 'same')
    return float(np.argmax(env)) / 44100
BELL_HZ, ROOT_HZ = 300.0, 293.66   # overridden by window.MUSIC.root
BELL_HZ = 300.0   # the bell sample is slightly sharp of D4; tune it into the music's key

def peak(f):
    o = subprocess.run(['ffmpeg', '-i', str(f), '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.search(r'max_volume: (-?[\d.]+) dB', o).group(1))

async def cues():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page()
        await pg.goto(f'http://localhost:8141/film/{page}'); c = await pg.evaluate('[window.CUES, window.DURATION, window.MUSIC || null, window.DUCK || []]'); await b.close(); return c
cs, dur, M, DUCK = asyncio.run(cues())
M = M or {'file': MUSIC.name, 'parts': [[OFFSET, OFFSET + dur]], 'root': ROOT_HZ}
MUSIC, PARTS, ROOT_HZ = A / M['file'], M['parts'], M['root']
STRETCH, START = M.get('stretch', 1), M.get('start', 0)
if STRETCH != 1:   # slow the take down once, pitch kept; part times are in the slowed track's time
    slow = pathlib.Path(silent).with_suffix('.music.wav')   # next to the silent render, not the deliverable
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(MUSIC), '-af', f'atempo={STRETCH}', str(slow)], check=True)
    MUSIC = slow

ins = ['-i', silent] + ['-i', str(MUSIC)] * len(PARTS)   # one input per part: asplit + atrim drops the later parts
XF = 0.03   # parts join on bar lines of the same take; each part runs XF past its end so the crossfade keeps the grid
fl = []
for j, part in enumerate(PARTS):
    a, b = part[0], part[1]; tempo = part[2] if len(part) > 2 else 1
    slowdown = f',atempo={tempo}' if tempo != 1 else ''
    fl.append(f'[{j + 1}:a]atrim={a}:{b + (XF if j < len(PARTS) - 1 else 0)},asetpts=PTS-STARTPTS{slowdown}[p{j}]')
prev = 'p0'
for j in range(1, len(PARTS)): fl.append(f'[{prev}][p{j}]acrossfade=d={XF}:c1=tri:c2=tri[x{j}]'); prev = f'x{j}'
ms = int(START * 1000)
duck = ''.join(rf'*(1-{1 - g}*clip(min((t-{a0})/0.3\,({b0}-t)/0.3)\,0\,1))' for a0, b0, g in DUCK)
fl.append(f'anullsrc=r=44100:cl=stereo,atrim=0:{START}[lead]')     # real silence before the music: adelay only shifts timestamps
fl.append(f'[{prev}]aformat=sample_rates=44100:channel_layouts=stereo[mu]')
fl.append(f'[lead][mu]concat=n=2:v=0:a=1,apad,atrim=0:{dur},volume=\'0.6{duck}\':eval=frame,afade=t=out:st={dur-1.5}:d=1.5[m]')
labels, norm, pk = ['[m]'], {}, {}
for i, (t, name, g) in enumerate(cs):
    base, semis = (('bell', int(name[4:])) if re.fullmatch(r'bell\d+', name) else (name, 0))
    f = A / f'{base}.mp3'
    if base not in norm: norm[base] = min(8, 10 ** ((-3 - peak(f)) / 20)) * .7; pk[base] = peak_at(f)   # level, and where it hits
    ins += ['-i', str(f)]
    rate = 44100 * (ROOT_HZ / BELL_HZ) * 2 ** (semis / 12) if base == 'bell' else 44100
    pitch = f'asetrate={rate:.0f},aresample=44100,' if base == 'bell' else ''
    hit = pk[base] * 44100 / rate                       # pitching shortens the sample, so its hit moves earlier
    ms = int(max(0, t - hit) * 1000)                    # cue times are when the sound should land
    fl.append(f'[{i + 1 + len(PARTS)}:a]{pitch}volume={g * norm[base]:.3f},adelay={ms}|{ms}[c{i}]'); labels.append(f'[c{i}]')
fl.append(''.join(labels) + f'amix=inputs={len(labels)}:normalize=0:duration=first,alimiter=limit=0.9,loudnorm=I=-15:TP=-1.5:LRA=11[a]')
subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', ';'.join(fl), '-map', '0:v', '-map', '[a]',
                '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', out], check=True)
print(len(cs), 'cues', dur, 's')
