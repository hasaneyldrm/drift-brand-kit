# Drift

A free brand kit for a made-up sleep coach. You answer three questions, Drift gives you one bedtime that fits and three small steps for tonight, and every night becomes a glass moon you can look back on.

[Brand kit](https://hasaneyldrm.github.io/drift-brand-kit/brand.html) · [Product page](https://hasaneyldrm.github.io/drift-brand-kit/) · [Film: Stop counting sheep](https://hasaneyldrm.github.io/drift-brand-kit/films/stop-counting-sheep.mp4) · [Film: Every night gets a color](https://hasaneyldrm.github.io/drift-brand-kit/films/every-night-gets-a-color.mp4)

![The Drift brand kit: logo, night colors, type and app screens](share/twitter/drift-6-full.png)

Use it in your own project, commercial or not. Change the name and the colors and make it yours.

## What's inside

- `brand.html`: the kit. Logo, colors, the four night colors, type, voice, components, screens, film
- `index.html`: the product page
- `img/moon/`: the glass moons. Lilac is the logo; mint, blue, peach and violet are Rested, On plan, Late and Restless
- `img/screens/`: the app screens as PNG, made from `app/screens.html`
- `films/`: three films, 1080p, 60 fps, with music
- `share/`: posts for social media, made from `share/boards.html`
- `archive/`, `raw/`: earlier directions and the source images, kept for reference

## Run the pages

There is no build step. Start a local server in this folder and open `brand.html`:

```sh
python3 -m http.server 8141
```

## Render the films again

Each film is a web page that draws any moment you ask for with `seek(t)`. `film/render.py` steps through it frame by frame and pipes the frames to ffmpeg. The music and sounds are in `film/audio/`, and `film/mix-*.py` places every sound on the beat.

```sh
pip install playwright && playwright install chromium
python3 -m http.server 8141 &
python3 film/render.py story-c.html film.mp4 60
python3 film/mix-c.py story-c.html film.mp4 film-with-sound.mp4
```

| Page | Film |
| --- | --- |
| `story-c.html` | Stop counting sheep, 29 seconds |
| `story-d.html` | Every night gets a color, 28 seconds |
| `story-b.html` | Seven nights, 26 seconds |

## License

[MIT](LICENSE). Keep the license notice when you redistribute the files. Some things in here come from others:

- [Figtree](https://github.com/erikdkennedy/figtree) by Erik Kennedy, under the SIL Open Font License
- The moons, characters and clouds are AI images, the music and sounds were made with ElevenLabs through Wiro
- `archive/expo-app` started from an Expo template, under its own MIT license
