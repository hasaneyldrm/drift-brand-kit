// Shared film helpers: easing, colour mixing and the liquid glass lens.
// A lens is any element with class "glass"; setLens() sizes it and points its backdrop-filter at a
// displacement-map filter built for that exact size, so the rim bends whatever passes underneath.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const io = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const out = x => 1 - Math.pow(1 - clamp(x), 3);
const mix = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => io((t - a) / (b - a));
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgbOf = c => c.startsWith('#') ? hex(c) : c.match(/\d+/g).map(Number);
const mixc = (a, b, k) => { const A = rgbOf(a), B = rgbOf(b); return `rgb(${A.map((v, i) => Math.round(mix(v, B[i], k))).join(',')})`; };
const $ = id => document.getElementById(id);
const place = (el, x, y, s = 1, o = 1) => { el.style.transform = `translate(${x}px,${y}px) scale(${s})`; el.style.opacity = o; };
const lerpShape = (a, b, k) => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), w: mix(a.w, b.w, k), h: mix(a.h, b.h, k), r: mix(a.r, b.r, k) });

function sdf(x, y, w, h, r) {
  const qx = Math.abs(x - w / 2) - (w / 2 - r), qy = Math.abs(y - h / 2) - (h / 2 - r);
  return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r;
}
function mapURL(w, h, r, bezel) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'), img = ctx.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, px = x + .5, py = y + .5, dist = -sdf(px, py, w, h, r);
    let dx = 0, dy = 0;
    if (dist > 0 && dist < bezel) {
      const nx = sdf(px + .5, py, w, h, r) - sdf(px - .5, py, w, h, r), ny = sdf(px, py + .5, w, h, r) - sdf(px, py - .5, w, h, r);
      const len = Math.hypot(nx, ny) || 1, k = 1 - dist / bezel, m = k * k * (3 - 2 * k);
      dx = nx / len * m; dy = ny / len * m;
    }
    d[i] = 128 + dx * 127; d[i + 1] = 128 + dy * 127; d[i + 2] = 128; d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0); return c.toDataURL();
}
const _filters = new Map(); let _fid = 0;
function filterFor(w, h, r) {
  w = Math.max(8, Math.round(w / 4) * 4); h = Math.max(8, Math.round(h / 4) * 4); r = Math.min(Math.round(r / 2) * 2, h / 2, w / 2);
  const key = `${w}x${h}x${r}`;
  if (_filters.has(key)) return _filters.get(key);
  const bezel = Math.min(40, h / 2 - 1), k = bezel * 2.4, id = `g${++_fid}`;
  const f = document.createElementNS('http://www.w3.org/2000/svg', 'filter');
  f.id = id;
  for (const [a, v] of Object.entries({ x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(a, v);
  f.innerHTML = `<feImage href="${mapURL(w, h, r, bezel)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>
    <feDisplacementMap in="SourceGraphic" in2="map" scale="${k}" xChannelSelector="R" yChannelSelector="G" result="dr"/>
    <feDisplacementMap in="SourceGraphic" in2="map" scale="${k * 1.08}" xChannelSelector="R" yChannelSelector="G" result="dg"/>
    <feDisplacementMap in="SourceGraphic" in2="map" scale="${k * 1.16}" xChannelSelector="R" yChannelSelector="G" result="db"/>
    <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>
    <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>
    <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>
    <feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/>`;
  let defs = document.getElementById('defs');
  if (!defs) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('width', 0); s.setAttribute('height', 0); s.style.position = 'absolute';
    defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs'); defs.id = 'defs'; s.appendChild(defs); document.body.prepend(s); }
  defs.appendChild(f);
  const v = { url: `url(#${id})`, w, h, r }; _filters.set(key, v); return v;
}
function setLens(el, s) {
  const f = filterFor(s.w, s.h, s.r);
  Object.assign(el.style, { left: `${Math.round(s.x - f.w / 2)}px`, top: `${Math.round(s.y - f.h / 2)}px`, width: `${f.w}px`, height: `${f.h}px`, borderRadius: `${f.r}px` });
  el.style.setProperty('--refract', f.url);
  return f;
}
// Wait for images and fonts, build every lens shape the film will need, then show frame 0.
function filmReady(shapesAt) {
  window.ready = Promise.all([...document.images].map(i => i.complete ? Promise.resolve() : new Promise(r => { i.onload = i.onerror = r; })))
    .then(() => document.fonts.ready)
    .then(() => { for (let t = 0; t < DURATION; t += 1 / 60) shapesAt(t).forEach(s => filterFor(s.w, s.h, s.r)); })
    .then(() => new Promise(r => setTimeout(r, 1500)))
    .then(() => { seek(0); return _filters.size; });
  if (!navigator.webdriver) window.ready.then(() => { const t0 = performance.now(); (function loop() { seek(((performance.now() - t0) / 1000) % DURATION); requestAnimationFrame(loop); })(); });
}
