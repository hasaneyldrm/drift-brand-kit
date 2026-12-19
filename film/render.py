# Renders a film page frame by frame through window.seek(t) and pipes it to ffmpeg.
# usage: render.py PAGE OUT.mp4 [fps]      or  render.py PAGE DIR --stills t1 t2 ...
import asyncio, sys, subprocess, pathlib
from playwright.async_api import async_playwright

async def main():
    page_name, out = sys.argv[1], sys.argv[2]
    stills = sys.argv[4:] if len(sys.argv) > 3 and sys.argv[3] == '--stills' else None
    fps = 60 if stills or len(sys.argv) < 4 else int(sys.argv[3])
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1920, 'height': 1080})
        await pg.goto(f'http://localhost:8141/film/{page_name}', wait_until='networkidle')
        await pg.evaluate('window.ready')
        if stills:
            pathlib.Path(out).mkdir(parents=True, exist_ok=True)
            for t in stills:
                await pg.evaluate(f'seek({t})')
                await pg.screenshot(path=f'{out}/t{float(t):05.2f}.png')
            await b.close(); return
        dur = await pg.evaluate('DURATION')
        n = int(dur * fps)
        ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'image2pipe', '-framerate', str(fps), '-i', '-',
            '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p',
            '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1', '-colorspace', 'bt709', '-movflags', '+faststart', out],
            stdin=subprocess.PIPE)
        for f in range(n):
            await pg.evaluate(f'seek({f / fps})')
            ff.stdin.write(await pg.screenshot(type='jpeg', quality=95))
            if f % 120 == 0: print(f'{f}/{n}', flush=True)
        ff.stdin.close(); ff.wait()
        await b.close()

asyncio.run(main())
