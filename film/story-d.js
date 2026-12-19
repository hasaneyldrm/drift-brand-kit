// Story D: "Every night gets a color". The four night moons carry the whole film; every change lands on the beat.
// Music: audio/d-music1.mp3, 100 bpm, C major (Am C Em ... F G C), 30 s, played whole (no cuts, no stretch, no ducking).
// Measured grid: beat n at 0.04 + n * 0.6 s. Bars: 0 title, 1 the four colors, 2-4 a bad week, 5 the turn,
// 6 Nights, 7 Tonight, 8 a better week, 9 the month fills, 10 lockup, 11 the final chord.
const BT = 0.6, G = 0.04;
const at = (bar, beat = 0) => G + (bar * 4 + beat) * BT;
window.DURATION = 28.4;   // the last chord rings out to about 28 s
window.MUSIC = { file: 'd-music1.mp3', parts: [[0, 30]], root: 261.63 };

const COLOR = { violet: 'Restless', peach: 'Late', blue: 'On plan', mint: 'Rested' };
const NOTE = { violet: 783.99, peach: 1046.5, blue: 1318.51, mint: 1567.98 };   // G5 C6 E6 G6: Restless lowest, Rested highest
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// ---------------- the timeline ----------------
const LEGEND = ['violet', 'peach', 'blue', 'mint'].map((c, i) => ({ c, t: at(1, i) }));       // bar 1: one color per beat
const BAD = ['violet', 'peach', 'violet', 'peach', 'blue', 'peach', 'violet'];
const BADT = [at(2), at(2, 2), at(3), at(3, 2), at(4), at(4, 1), at(4, 2)];                    // the week speeds up at the end
const GOODC = ['blue', 'blue', 'mint', 'mint'];
const GOODT = [at(8), at(8, 1), at(8, 2), at(8, 3)];
const FILLC = ['mint', 'blue', 'mint', 'peach', 'blue', 'mint', 'mint'];                       // Dec 12-18
const FILL0 = at(9, 1) + .1, FILLD = BT / 4;
const NIGHTS_IN = at(6), TONIGHT_IN = at(7), PHONES_OUT = at(7, 3.5), NIGHTS_BACK = at(9), LEAVE = at(9, 3.5);
const EN = { moon: at(10), word: at(10, .5), line: at(10, 1), row: at(11) };
const FLY = .5;           // a moon's flight into the calendar
const LEAD = .15;         // a day's moon starts down to the row just before the next one is born, and is mostly gone when it is
const flyBad = k => NIGHTS_IN + .25 + Math.abs(k - 3) * .14;   // from the middle out: no moon ever crosses a night that has already landed
const flyGood = k => k === 3 ? NIGHTS_BACK : NIGHTS_BACK + .2 + (2 - k) * .12;   // Thursday (still in the centre) first, then right to left

const BIG = [[0, 'Every night'], [at(0, 2), 'gets a color.'], [at(0, 3.5), ''], [at(5), 'Sound familiar?'], [at(5, 2), 'Let\u2019s change the color.'], [at(5, 3.5), '']];
const DAYL = [[0, ''], ...BADT.map((t, k) => [t, DAYS[k]]), [at(4, 3), ''], ...GOODT.map((t, k) => [t, DAYS[k]]), [at(9) - .3, '']];
const STATL = [[0, ''], ...BADT.map((t, k) => [t, COLOR[BAD[k]]]), [at(4, 3), ''], [GOODT[0], 'On plan'], [GOODT[2], 'Rested'], [at(9) - .3, '']];
const CAP = [[0, ''], [NIGHTS_IN, 'See your nights.'], [TONIGHT_IN, 'Follow one small plan.'], [at(7, 3.5), ''],
  [NIGHTS_BACK, 'Less violet.'], [at(9, 2), 'More mint.'], [LEAVE, '']];

// ---------------- geometry ----------------
const CENTRE = { x: 960, y: 520, d: 340 };   // the day's name sits above it, the week row below, so a flight never crosses words
const legendPos = i => ({ x: 960 + (i - 1.5) * 280, y: 470, d: 200 });
const rowPos = k => ({ x: 960 + (k - 3) * 120, y: 900, d: 88 });
const badRow = (k, t) => ({ ...rowPos(k), y: 900 - 180 * io(seg(t, at(4, 3) + .2, at(5) + .3)) });   // the full week rises a little, under the words
const LOCK = { d: 320, gap: 40, word: 377 };
const LOCKX = 960 - (LOCK.d + LOCK.gap + LOCK.word) / 2;
const LOCKUP = { x: LOCKX + LOCK.d / 2, y: 452, d: LOCK.d };
const endPos = i => ({ x: 960 + (i - 1.5) * 96, y: 800, d: 64 });
const lerpP = (a, b, k) => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), d: mix(a.d, b.d, k) });

// ---------------- build ----------------
const layer = $('moons');
function moon(c) { const m = document.createElement('img'); m.className = 'mn'; m.src = `../img/moon/${c}.webp`; m.alt = ''; layer.appendChild(m); return m; }
const badM = BAD.map(moon), goodM = GOODC.map(moon);
const legM = [null, moon('peach'), moon('blue'), moon('mint')];          // the violet one is Monday's moon itself
const endM = ['violet', 'peach', 'blue', 'mint'].map(moon);
const lockM = moon('lilac');
[...badM, ...goodM].forEach((m, i) => m.style.zIndex = 10 + i);   // the newer moon is always in front of the one leaving
const legL = LEGEND.map(({ c }) => { const d = document.createElement('div'); d.className = 'lg'; d.textContent = COLOR[c]; document.body.appendChild(d); return d; });

const MONTH = [...BAD, ...GOODC, ...FILLC];        // Dec 1 is a Monday
const grid = $('ngrid');
grid.innerHTML = Array.from({ length: 31 }, (_, i) => i < MONTH.length
  ? `<span class="cell"><i></i><img src="../img/moon/${MONTH[i]}.webp" alt=""><em>${i + 1}</em></span>`
  : `<span class="cell"><i></i><em>${i + 1}</em></span>`).join('');
const cellImg = [...grid.querySelectorAll('img')];
const todayCell = grid.children[MONTH.length];
const good = c => c === 'mint' || c === 'blue';
{ const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), d = x.createImageData(512, 512);
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (rnd() - .5) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); $('grain').style.backgroundImage = `url(${c.toDataURL()})`; }

const tone = (stops, k) => { const n = stops.length - 1, i = Math.min(n - 1, Math.floor(clamp(k) * n)); return mixc(stops[i], stops[i + 1], clamp(k) * n - i); };
function roll(ids, list, t, dur) {
  const idx = list.findLastIndex(([x]) => t >= x - .04);
  const v = idx >= 0 ? list[idx][1] : '', prev = idx > 0 ? list[idx - 1][1] : '', since = idx >= 0 ? list[idx][0] - .04 : -9;
  const a = $(ids[0]), b = $(ids[1]);
  if (a.dataset.v !== String(v)) { a.textContent = v; a.dataset.v = v; b.textContent = prev; }
  const split = prev ? .4 : 0, ko = clamp((t - since) / (dur * split || 1e-6)), ki = out((t - since - dur * split) / (dur * (1 - split)));
  b.style.opacity = prev ? 1 - out(ko) : 0; b.style.transform = `translateY(${-out(ko) * 16}px)`; b.style.filter = `blur(${out(ko) * 4}px)`;
  a.style.opacity = v ? ki : 0; a.style.transform = `translateY(${(1 - ki) * 16}px)`; a.style.filter = `blur(${(1 - ki) * 4}px)`;
}
const put = (el, p, o) => place(el, p.x - 180, p.y - 180, p.d / 360, o);
function cellAt(i) { const r = cellImg[i].getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, d: r.width }; }

// one moon's life: born (grows in, or flies over from the legend), drops into the week row, then flies into its calendar night
function life(el, t, born, toRow, fly, cell, from) {
  if (t < born - .06) { el.style.opacity = 0; return false; }
  let p, o = 1;
  if (from) { const k = io((t - born + .02) / .5); p = lerpP(from, CENTRE, k); }
  else { const k = out((t - born + .04) / .4); p = { ...CENTRE, d: CENTRE.d * mix(.3, 1, k) }; o = clamp((t - born + .04) / .07); }
  if (toRow && t >= toRow.t - .02) {         // over to its column first, shrinking, then down into its place: it never brushes a neighbour
    const k = clamp((t - toRow.t + .02) / .3);
    p = { x: mix(CENTRE.x, toRow.p.x, out(clamp(k * 1.4))), y: mix(CENTRE.y, toRow.p.y, out(k)), d: mix(CENTRE.d, toRow.p.d, out(k)) };
  }
  if (t >= fly) {
    const c = cell(), k = io((t - fly) / FLY), s = toRow && toRow.t < fly ? toRow.p : CENTRE;
    const u = clamp((t - fly) / FLY);              // up out of the row first, then across into its night
    p = { x: mix(s.x, c.x, io(u)), y: mix(s.y, c.y, out(u)), d: mix(s.d, c.d, out(clamp(u * 2))) };
    if (k >= 1) { el.style.opacity = 0; return true; }
  }
  put(el, p, o);
  return false;
}

// ---------------- phones ----------------
function phone(el, x, y, r, s, o, dim) {
  el.style.transform = `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`;
  el.style.opacity = o; el.style.filter = dim > .01 ? `brightness(${1 - dim})` : 'none';
}

window.seek = function (t) {
  // sky: night for the bad week, morning comes with "change the color", night again for the lockup
  let night = mix(.9, 1, io(seg(t, 0, at(4))));
  night = mix(night, .1, io(seg(t, at(5, 3.4), NIGHTS_IN + .3)));   // morning comes once the words have gone
  night = mix(night, 1, io(seg(t, LEAVE - .2, EN.moon + .4)));
  const low = tone(['#F4F5FA', '#C9D6F4', '#7E8FD6', '#3A3F86'], night), high = tone(['#E4E8F4', '#A9BCEB', '#4D5AA8', '#14183E'], night);
  $('bg').style.background = `radial-gradient(120% 90% at 50% 110%, ${low} 0%, ${high} 72%)`;
  $('stars').style.opacity = clamp((night - .55) / .45) * .9;
  const lightBg = clamp((.6 - night) / .2), ink = mixc('#FFFFFF', '#1B2350', lightBg);

  // phones: Nights rises and takes the bad week; Tonight slides in; both sink away; Nights comes back for the month; then recedes
  const n = $('n-slot'), tt = $('t-slot');
  {
    const rise = io(seg(t, NIGHTS_IN, NIGHTS_IN + .6)), side = io(seg(t, TONIGHT_IN, TONIGHT_IN + .6)), sink = io(seg(t, PHONES_OUT, at(8) + .3));                   // both phones sink out of frame
    const back = io(seg(t, NIGHTS_BACK, NIGHTS_BACK + .5)), lv = io(seg(t, LEAVE, EN.moon + .05));
    let x = -540 * side, y = 1000 * (1 - rise) + 900 * sink, r = -7 * side, s = .94 - .18 * side, o = t < NIGHTS_IN - .02 ? 0 : 1 - clamp((sink - .6) / .4), dim = .1 * side;
    if (t >= NIGHTS_BACK - .02) { x = 0; r = 0; dim = 0; y = 1000 * (1 - back) - 24 * lv; s = .94 * (1 - .08 * lv); o = 1 - lv ** 1.6; }
    phone(n, x, y, r, s, o, dim); n.style.zIndex = 2;
    const tx = 540 * 1.6 * (1 - side), to = t < TONIGHT_IN - .02 ? 0 : out((t - TONIGHT_IN) / .4) * (1 - clamp((sink - .6) / .4));
    const u = 1.6 * (1 - side);
    phone(tt, tx, 70 * u * u + 900 * sink, 7 * u, .94 - .18 * Math.min(u, 1), to, 0); tt.style.zIndex = 3;
  }
  // Tonight: a step gets done on the third beat
  const sk = io((t - at(7, 2) + .3) / .3), st2 = $('st2'), st3 = $('st3');
  st2.style.setProperty('--strike', `${sk * 100}%`);
  st2.querySelector('b').style.color = mixc('#1B2350', '#9AA0BA', sk);
  st2.querySelector('.ic').style.background = mixc('#EFEBFF', '#E7F6F1', sk);
  st2.querySelector('.ic').style.color = mixc('#7B61F2', '#45B39D', sk);
  st2.style.boxShadow = `inset 0 0 0 1.5px rgba(156,136,247,${1 - sk}), 0 2px 8px rgba(27,35,80,.04)`;
  st3.style.boxShadow = `inset 0 0 0 1.5px rgba(156,136,247,${sk}), 0 ${2 + 10 * sk}px ${8 + 24 * sk}px rgba(123,97,242,${.04 + .1 * sk})`;
  document.querySelectorAll('[data-bob]').forEach(img => img.style.transform = `translateY(${Math.sin(t * 1.6) * 6}px)`);

  // bar 1: the four colors, one per beat, each with its name
  LEGEND.forEach(({ t: lt }, i) => {
    const k = out((t - lt + .04) / .35), gone = io(seg(t, at(2) - .2, at(2) + .08));   // the other three are gone before Monday's moon passes
    const p = legendPos(i);
    if (i > 0) put(legM[i], { ...p, y: p.y + 40 * gone, d: p.d * mix(.7, 1, k) }, k * (1 - gone));
    place(legL[i], p.x - 140, p.y + p.d / 2 + 40 + (1 - k) * 12, 1, k * (1 - gone));
    legL[i].style.filter = `blur(${(1 - k) * 4}px)`;
  });

  // the moons of the two weeks, then into the calendar
  const landed = new Array(31).fill(0);
  badM.forEach((el, k) => {
    const from = k === 0 ? legendPos(0) : null, born = k === 0 ? at(1) : BADT[k];
    let done;
    if (k === 0 && t < BADT[0]) { const kk = out((t - at(1) + .04) / .35); put(el, { ...legendPos(0), d: 200 * mix(.7, 1, kk) }, kk); done = false; }
    else done = life(el, t, k === 0 ? BADT[0] : born, { t: k < 6 ? BADT[k + 1] - LEAD : at(4, 3), p: badRow(k, t) }, flyBad(k), () => cellAt(k), from);
    landed[k] = done;
  });
  goodM.forEach((el, k) => { landed[7 + k] = life(el, t, GOODT[k], k < 3 ? { t: GOODT[k + 1] - LEAD, p: rowPos(k) } : null, flyGood(k), () => cellAt(7 + k)); });
  FILLC.forEach((c, j) => { landed[11 + j] = t >= FILL0 + j * FILLD - .04 ? out((t - FILL0 - j * FILLD + .04) / .18) : 0; });
  let shown = 0, onp = 0;
  cellImg.forEach((img, i) => {
    let k = i < 11 ? (landed[i] ? 1 : 0) : landed[i];
    if (i < 11 && landed[i]) { const lt = i < 7 ? flyBad(i) + FLY : flyGood(i - 7) + FLY; const b = Math.sin(Math.PI * clamp((t - lt) / .25)); img.style.transform = `scale(${1 + .12 * b})`; }
    else img.style.transform = i < 11 ? 'none' : `scale(${mix(.4, 1, k)}) translateY(${(1 - k) * -10}px)`;
    img.style.opacity = k; img.previousElementSibling.style.opacity = 1 - clamp(k * 2);
    if (k > .5) { shown++; if (good(MONTH[i])) onp++; }
  });
  $('ncount').textContent = `${shown} night${shown === 1 ? '' : 's'}`; $('onplan').textContent = onp; $('ofn').textContent = `of ${shown}`;
  todayCell.classList.toggle('today', shown === MONTH.length && t > FILL0 + FILLC.length * FILLD);

  // words
  roll(['bg-a', 'bg-b'], BIG, t, .4);
  roll(['dy-a', 'dy-b'], DAYL, t, .3);
  roll(['st-a', 'st-b'], STATL, t, .3);
  roll(['cp-a', 'cp-b'], CAP, t, .3);
  ['day', 'stat', 'cap', 'big'].forEach(id => $(id).style.color = ink);
  $('big').querySelectorAll('span').forEach(e => e.style.textShadow = lightBg > .5 ? 'none' : '');

  // the lockup: the lilac moon is born in the centre, slides over as "Drift" arrives; on the last chord the four colors sit under it
  const slide = io(seg(t, EN.word - .05, EN.word + .5));
  const lk = out((t - EN.moon + .06) / .45), breathe = 1 + .012 * Math.sin((t - EN.moon) * 2.2) + .02 * seg(t, EN.moon, DURATION);
  put(lockM, { x: mix(960, LOCKUP.x, slide), y: LOCKUP.y, d: LOCK.d * mix(.92, 1, lk) * breathe }, t < EN.moon - .1 ? 0 : lk);
  const wk = out((t - EN.word + .04) / .45), shift = (960 - LOCKUP.x) * (1 - slide);
  place($('word'), LOCKX + LOCK.d + LOCK.gap + shift + (1 - wk) * 24, LOCKUP.y - 100, 1, wk);
  const lnk = out((t - EN.line + .04) / .35); place($('line'), 0, LOCKUP.y + LOCK.d / 2 + 44 + (1 - lnk) * 16, 1, lnk);
  endM.forEach((el, i) => { const k = out((t - EN.row - i * FILLD + .04) / .3), p = endPos(i); put(el, { ...p, y: p.y + (1 - k) * 16, d: p.d * mix(.6, 1, k) }, k); });
  $('fade').style.opacity = io(seg(t, DURATION - .8, DURATION));
};

// ---------------- sound: [time it should land, sound, trim, {start, len, rel, fade}] ----------------
// Every color has its own glass note, tuned to the song's key: Restless G5, Late C6, On plan E6, Rested G6.
// A repeated color in a row is played on the marimba an octave down, so no sound repeats at the same pitch.
window.CUES = (() => {
  const c = [], glass = col => `d-glass~${NOTE[col]}`, mar = col => `c-marimba~${NOTE[col] / 2}`;
  c.push([0, 'd-night', .5, { start: true, len: 8, rel: -20, fade: [.6, 1.2] }]);
  c.push([7.6, 'c-night', .5, { start: true, len: 7.4, rel: -20, fade: [1, 1.5] }]);
  c.push([0, 'c-swell', .4]);                                                     // a breath in under "Every night"
  LEGEND.forEach(({ c: col, t }) => c.push([t, glass(col), .5]));                // the four colors rise: G C E G
  c.push([BADT[0], 'd-glide', .4]);                                               // Restless flies to the centre
  let last = 'violet';
  BAD.forEach((col, k) => { if (k) c.push([BADT[k], col === last ? mar(col) : glass(col), .5]); last = col; });
  c.push([BADT[0], mar('violet'), .4]);                                           // Monday takes the centre, low and soft
  c.push([at(4, 3), 'd-land', .45]);                                              // the week row is full
  c.push([at(5), 'c-sigh', .45]);                                                 // "Sound familiar?"
  c.push([at(5, 2), 'c-chime', .45]);                                             // "Let's change the color."
  c.push([NIGHTS_IN, 'd-glide', .45]);                                            // Nights rises, the week flies in
  c.push([flyBad(6) + FLY, 'd-land', .4]);
  c.push([TONIGHT_IN, 'swish', .45]);
  c.push([at(7, 2), 'c-confirm', .5]);                                            // a step done
  GOODC.forEach((col, k) => c.push([GOODT[k], k && col === GOODC[k - 1] ? mar(col) : glass(col), .5]));
  c.push([NIGHTS_BACK, 'd-glide', .4]);
  c.push([NIGHTS_BACK, glass('violet'), .35]);                                    // "Less violet."
  c.push([FILL0, 'sparkle', .45]);                                                // the month fills
  c.push([at(9, 2), glass('mint'), .4]);                                          // "More mint."
  c.push([EN.moon, 'c-bloom', .5]);
  c.push([EN.moon - .3, 'd-night', .5, { start: true, len: DURATION - EN.moon + .3, rel: -20, fade: [.8, 0] }]);
  ['violet', 'peach', 'blue', 'mint'].forEach((col, i) => c.push([EN.row + i * FILLD, glass(col), .42]));   // the last chord, spelled in moons
  return c;
})();

filmReady(t => []);
