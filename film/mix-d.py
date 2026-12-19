# Story D mixer (from the story C mixer). Lays window.CUES over the music, sample-accurate, and muxes them with the silent render.
# usage: mix-c.py PAGE SILENT.mp4 OUT.mp4 [STEMS_DIR]
# Cue names are files in audio/; "marN" / "plkN" are c-marimba / c-pluck tuned to MUSIC.root and raised N semitones.
# Each cue lands its loudest moment on its time, and is levelled to FX_OVER dB above the music playing at that moment
# (window.CUES gain is a trim on top of that). The music itself is played whole: no cut, stretch or ducking.
import asyncio, json, re, subprocess, sys, pathlib
import numpy as np
from playwright.async_api import async_playwright

page, silent, out = sys.argv[1], sys.argv[2], sys.argv[3]
stems = pathlib.Path(sys.argv[4]) if len(sys.argv) > 4 else None
A = pathlib.Path(__file__).parent / 'audio'
SR, FX_OVER = 48000, 8.0
PITCHED = {'mar': ('c-marimba', 334.4), 'plk': ('c-pluck', 334.8)}
BASE_HZ = {'d-glass': 942.0, 'c-marimba': 334.4}      # measured fundamentals, for 'name~hz' cues

def load(f, rate=SR):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '2', '-ar', str(rate), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()

def env(x, ms=5):      # mono abs envelope, ms smoothing
    m = np.abs(x).max(1); k = max(1, int(SR * ms / 1000)); return np.convolve(m, np.ones(k) / k, 'same')

def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)

async def read_page():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page()
        await pg.goto(f'http://localhost:8141/film/{page}')
        c = await pg.evaluate('[window.CUES, window.DURATION, window.MUSIC]'); await b.close(); return c
cues, dur, M = asyncio.run(read_page())
N = int(round(dur * SR))

music = load(A / M['file'])[:N]
music = np.pad(music, ((0, N - len(music)), (0, 0))) * 0.75
menv = env(music, 20)
median = np.sqrt(np.mean(music[np.abs(music).max(1) > 1e-4] ** 2))
floor = np.percentile(menv[menv > 1e-4], 50) * 0.5      # in the silent break, level against half the typical music level

samples = {}
def sample(name):
    if name in samples: return samples[name]
    m = re.fullmatch(r'(mar|plk)(\d+)', name); q = re.fullmatch(r'(.+)\^(-?\d+)', name); h = re.fullmatch(r'(.+)~([\d.]+)', name)
    if h:                                                         # any pitched sound, tuned to an exact frequency
        x = load(A / f'{h.group(1)}.mp3', int(round(SR * BASE_HZ[h.group(1)] / float(h.group(2)))))
        if h.group(1) == 'c-marimba':
            e0 = env(x, 2); p0 = int(np.argmax(e0 >= e0.max() * .8)); keep = p0 + int(.6 * SR); f = int(.04 * SR)
            x = x[:keep].copy(); x[-f:] *= (0.5 + 0.5 * np.cos(np.linspace(0, np.pi, f)))[:, None]
    elif q:                                                         # any sound, raised or lowered N semitones
        x = load(A / f'{q.group(1)}.mp3', int(round(SR / 2 ** (int(q.group(2)) / 12))))
    elif m:
        f, hz = PITCHED[m.group(1)]
        speed = M['root'] / hz * 2 ** (int(m.group(2)) / 12)
        x = load(A / f'{f}.mp3', int(round(SR / speed)))       # decode at a rate that, played at SR, shifts the pitch
    else:
        x = load(A / f'{name}.mp3')
    e = env(x, 2); pk = int(np.argmax(e >= e.max() * .8))      # the hit = where it first reaches 80% of its peak (the attack)
    if m:      # end each note before the next one can land, so fast runs never smear: 600 ms marimba, 120 ms pluck
        keep = pk + int((.6 if m.group(1) == 'mar' else .12) * SR); f = int(.04 * SR)
        x = x[:keep].copy(); x[-f:] *= (0.5 + 0.5 * np.cos(np.linspace(0, np.pi, f)))[:, None]
    a, b = max(0, pk - int(.025 * SR)), pk + int(.025 * SR)
    samples[name] = (x, pk, rms_db(x[a:b]))
    return samples[name]

fx = np.zeros((N, 2), np.float32); fxh = np.zeros((N, 2), np.float32); table = []   # fxh: the hits only, without the night bed, for measuring
for cue in cues:
    t, name, trim = cue[:3]; opt = cue[3] if len(cue) > 3 else {}
    x, pk, lvl = sample(name)
    at = int(round(t * SR))
    if opt.get('start'):          # a texture: it starts on the cue and is levelled over its whole length
        if not opt.get('fade'): e = env(x, 10); x = x[int(np.argmax(e > e.max() * .1)):]   # drop the quiet lead-in so it is heard on the cue
        if opt.get('len'):
            n = int(opt['len'] * SR); f = int(.08 * SR); x = x[:n].copy()
            x[-f:] *= np.linspace(1, 0, min(f, len(x)))[:, None]
        fi, fo = opt.get('fade', [0, 0])
        if fi: k = int(fi * SR); x = x.copy(); x[:k] *= np.linspace(0, 1, k)[:, None]
        if fo: k = int(fo * SR); x = x.copy(); x[-k:] *= np.linspace(1, 0, k)[:, None]
        pk, lvl = 0, rms_db(x)
        a, b = at, min(N, at + len(x))
    else:
        if opt.get('cut'):        # keep only the hit itself: 40 ms before the peak to `cut` s after it, so a quiet file's noise is not lifted
            a0 = max(0, pk - int(.04 * SR)); x = x[a0:pk + int(opt['cut'] * SR)].copy(); pk -= a0
            f = int(.04 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; x[:int(.004 * SR)] *= np.linspace(0, 1, int(.004 * SR))[:, None]
        a, b = max(0, at - int(.025 * SR)), min(N, at + int(.025 * SR))
    ref = max(np.sqrt(np.mean(music[a:b] ** 2)), floor)
    target = 20 * np.log10(median) + opt['rel'] if 'rel' in opt else 20 * np.log10(ref) + FX_OVER   # rel: a bed, set against the music's usual level
    g = 10 ** ((target - lvl) / 20) * (trim / 0.5)
    s = at - pk; lo = max(0, s); hi = min(N, s + len(x))
    if hi > lo:
        fx[lo:hi] += x[lo - s:hi - s] * g
        if 'rel' not in opt: fxh[lo:hi] += x[lo - s:hi - s] * g
    table.append([t, name, round(20 * np.log10(g), 1), bool(opt.get('start')), len(x) / SR, 'rel' in opt])

mix = music + fx
# one static gain to about -15 LUFS, then a soft limit at -1.5 dBFS
tmp = pathlib.Path(silent).with_suffix('.mixraw.wav')
def write(path, x): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', str(path)], input=x.astype(np.float32).tobytes(), check=True)
write(tmp, mix)
o = subprocess.run(['ffmpeg', '-i', str(tmp), '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
lufs = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1]); G = 10 ** ((-13.4 - lufs) / 20)   # the limiter takes back about 1.5 LU, landing near -15
lim = 10 ** (-2.0 / 20)        # true-peak ceiling before AAC; the encoder adds a little on top

def tpeak(x, k=4):              # inter-sample peak per sample: 4x band-limited upsampling, loudest channel
    n = len(x); F = np.fft.rfft(x, axis=0); up = np.fft.irfft(F, n * k, axis=0) * k
    return np.abs(up).reshape(n, k, -1).max(axis=(1, 2))

def runmin(g, w):               # min over the next w samples (look-ahead), by doubling
    out = g.copy(); s = 1
    while s < w:
        out[:-s] = np.minimum(out[:-s], out[s:]); s *= 2
    return out

def limit(x):                   # static gain, then a look-ahead true-peak limiter: 5 ms attack, 50 ms release
    y = x * G
    need = np.minimum(1, lim / np.maximum(tpeak(y), 1e-9))
    g = runmin(need, int(.005 * SR))
    r = np.exp(-1 / (.05 * SR)); h = g.copy()
    for i in range(1, len(h)):                       # release: recover slowly, follow down at once
        if h[i] > h[i - 1]: h[i] = h[i - 1] * r + h[i] * (1 - r)
    w = int(.005 * SR); h = np.convolve(np.pad(h, (w - 1, 0), mode='edge'), np.ones(w) / w, mode='valid')   # smooth the attack ramp
    h = np.minimum(h, runmin(need, 2))
    return y * h[:, None]

fo = int(.8 * SR); mix[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 2     # the last 0.8 s fade into the night with the picture
final = limit(mix)
write(tmp, final)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', silent, '-i', str(tmp), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k',
                '-ar', '48000', '-t', str(dur), '-movflags', '+faststart', out], check=True)
tmp.unlink()

# measure every cue in the stems: where its peak really lands and how far it sits above the music
fe, me = env(fxh * G, 2), env(music * G, 2)
print(f'{"time":>6} {"cue":>10} {"offset ms":>9} {"over music dB":>13}')
for t, name, gdb, start, ln, bed in table:
    at = int(round(t * SR)); w = int(.04 * SR)
    if start:                      # where it becomes audible, and its level over its length
        a, b = max(0, at - w), min(N, at + int(ln * SR)); thr = fe[a:b].max() * .1
        p = a + int(np.argmax(fe[a:b] > thr)); q0, q1 = at, b
    else:
        a, b = max(0, at - w), min(N, at + int(.08 * SR))          # a narrow window, so a neighbour 0.15 s later is not taken for this hit
        p = a + int(np.argmax(fe[a:b] >= fe[a:b].max() * .8)); q0, q1 = max(0, p - int(.025 * SR)), min(N, p + int(.025 * SR))
    over = rms_db(fx[q0:q1] * G) - max(rms_db(music[q0:q1] * G), 20 * np.log10(floor * G))
    if bed: print(f'{t:6.2f} {name:>10} {"bed":>9} {rms_db(fx[q0:q1] * G):13.1f}   (night bed, absolute dBFS, {ln:.1f} s)'); continue
    print(f'{t:6.2f} {name:>10} {(p - at) / SR * 1000:9.1f} {over:13.1f}   gain {gdb:+.1f} dB{"  (start)" if start else ""}')
import json as _j
win = int(.25 * SR); rmsw = [rms_db(final[i:i + win]) for i in range(0, N - win + 1, win)]
print('RMS per 0.25 s:', ' '.join(f'{i * .25:.2f}:{v:.0f}' for i, v in enumerate(rmsw)))
print(f'min window {min(rmsw):.1f} dB at {np.argmin(rmsw) * .25:.2f} s; mean 0-12 s {rms_db(final[:12 * SR]):.1f} dB, 14.4-24 s {rms_db(final[int(14.4 * SR):24 * SR]):.1f} dB')
if stems:
    stems.mkdir(parents=True, exist_ok=True); write(stems / 'fx.wav', limit(fx)); write(stems / 'music.wav', limit(music))
print(len(cues), 'cues', dur, 's', f'LUFS in {lufs:.1f}')
