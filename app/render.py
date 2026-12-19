# Renders each app screen to a 1170x2532 PNG (3x) for the kit and the landing page.
import asyncio, sys, pathlib
from playwright.async_api import async_playwright
OUT = pathlib.Path(__file__).resolve().parent.parent / 'img' / 'screens'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1800, 'height': 1000}, device_scale_factor=3)
        await pg.goto('http://localhost:8141/app/screens.html', wait_until='networkidle'); await pg.wait_for_timeout(600)
        for el in await pg.query_selector_all('.screen'):
            sid = await el.get_attribute('id')
            await el.screenshot(path=str(OUT / f'{sid}.png'))
            print(sid)
        await b.close()
asyncio.run(main())
