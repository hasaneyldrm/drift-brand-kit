// Story C: "Stop counting sheep". Every change lands on the music's beat.
// Music: audio/c-music4.mp3, 94 bpm, C major, 30 s, played whole (no cuts, no stretch, no ducking).
// Measured grid: beat n at 0.34 (the pizzicato onsets) + n * 60/93.95 s.
// Bars 0-3 count, bar 4 the music stops, bar 5 the breath, bars 6-9 the product, bar 10 the final chord.
const BT = 60 / 93.95, G = 0.34;
const at = (bar, beat = 0) => G + (bar * 4 + beat) * BT;
window.DURATION = 28.8;   // ends 1.2 s after the last chord has died away
window.MUSIC = { file: 'c-music4.mp3', parts: [[0, 30]], root: 261.63 };

// ---------------- the count: one big odometer ----------------
// bar 0: 1-4 on the beat, bar 1: 5-12 on eighths, bar 2: the reel runs away, bar 3: 212, 347, 512, 847 on the beat
const STEPS = [];
[1, 2, 3, 4].forEach((n, i) => STEPS.push([at(0, i), n, .2]));
[5, 6, 7, 8, 9, 10, 11, 12].forEach((n, i) => STEPS.push([at(1, i / 2), n, .14]));
const REEL = [12]; for (let v = 12; REEL.length < 44;) { v = Math.max(v + 1, Math.round(v * 1.068)); REEL.push(v); }   // 12 ... ~190
const RUN = [at(2), at(3) - .02];
const LATE = [[at(3), 212], [at(3, 1), 347], [at(3, 2), 512], [at(3, 3), 847]];
const TIME = [[-1, '11:02 pm'], [at(1), '11:40 pm'], [at(2), '12:55 am'], [at(3), '2:13 am']];
const BREAK = at(4);                                // the music stops: the count goes still and fades
// the break: lines chain on the beat (one leaves as the next arrives), then "Try Drift." under a big glass moon
const BIG = [[0, ''], [at(4, 1), 'There has to be'], [at(4, 3), 'a better way.'], [at(5, 1), 'Try Drift.'], [at(5, 3), '']];
const ORB = { in: at(5, 1), morph: [at(5, 3), at(6)] };   // the glass moon appears with "Try Drift." and grows into the phone

// ---------------- the product: one screen per bar ----------------
const arrive = [at(6), at(7), at(8), at(9)];
const HOLD = 3 * BT, MOVE = BT, LEAVE = at(9, 3.5);
const STORY = [[0, ''], [at(6), 'Three questions'], [at(7), 'One bedtime that fits'], [at(8), 'Three small steps'], [at(8, 2), 'Not 847 sheep'],
  [at(9), 'Fewer sheep.'], [at(9, 2), 'More sleep.'], [LEAVE, '']];   // leaves with the phone
const EN = { moon: at(10), word: at(10, .5), line: at(10, 1) };   // the moon is born in the centre, then slides over as "Drift" arrives
const NFILL = i => at(9) + i * BT / 4;              // good nights fill in sixteenths

function pathIndex(t) {
  for (let i = 0; i < arrive.length; i++) {
    const h = arrive[i] + HOLD;
    if (i === arrive.length - 1 || t < h) return i;
    if (t < h + MOVE) return i + io((t - h) / MOVE);
  }
}

const slots = [...document.querySelectorAll('.slot')];
const NIGHTS = ['mint','blue','blue','peach','mint','violet','blue','mint','blue','peach','violet'];
const grid = $('ngrid');
grid.innerHTML = '<span class="cell"></span>' + Array.from({ length: 31 }, (_, i) => i < 11
  ? `<span class="cell"><img src="../img/moon/${NIGHTS[i]}.webp" alt=""><em>${i + 1}</em></span>`
  : `<span class="cell${i === 11 ? ' today' : ''}"><i></i><em>${i + 1}</em></span>`).join('');
const nightImgs = [...grid.querySelectorAll('img')];
const todayCell = grid.querySelector('.today'); todayCell.classList.remove('today');      // 12 is marked only once the month has filled in
const GOOD = NIGHTS.map((c, i) => NIGHTS.slice(0, i + 1).filter(n => n === 'mint' || n === 'blue').length);   // rested or on plan, night by night
{ const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), d = x.createImageData(512, 512);
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;                         // seeded, so every render has the same grain
  for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (rnd() - .5) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); $('grain').style.backgroundImage = `url(${c.toDataURL()})`; }
function pick(screen, k) {
  const opt = screen.querySelectorAll('.option')[+screen.dataset.pick], tick = opt.querySelector('.tick');
  opt.style.boxShadow = `inset 0 0 0 ${mix(1.5, 2, k)}px rgba(156,136,247,${k}), 0 12px 32px rgba(123,97,242,${mix(.14, .24, k)})`;
  opt.querySelector('img').style.transform = `rotate(${-8 * k}deg)`;
  tick.style.background = `rgba(123,97,242,${k})`; tick.style.boxShadow = `inset 0 0 0 1.5px rgba(220,221,234,${1 - k})`;
  tick.querySelector('svg').style.transform = `scale(${k})`;
}
function press(btn, d) { const k = d < 0 || d > .28 ? 0 : Math.sin(Math.PI * d / .28); btn.style.transform = `scale(${1 - .03 * k})`; }
const tone = (stops, k) => { const n = stops.length - 1, i = Math.min(n - 1, Math.floor(clamp(k) * n)); return mixc(stops[i], stops[i + 1], clamp(k) * n - i); };

// text that changes in place never overlaps: the old value leaves first, then the new one comes in (dur covers both)
function roll(ids, list, t, dur) {
  const idx = list.findLastIndex(([x]) => t >= x - .04);
  const v = idx >= 0 ? list[idx][1] : '', prev = idx > 0 ? list[idx - 1][1] : '', since = idx >= 0 ? list[idx][0] - .04 : -9;
  const a = $(ids[0]), b = $(ids[1]);
  if (a.dataset.v !== String(v)) { a.textContent = v; a.dataset.v = v; b.textContent = prev; }
  const split = prev ? .4 : 0, ko = clamp((t - since) / (dur * split || 1e-6)), ki = out((t - since - dur * split) / (dur * (1 - split)));
  b.style.opacity = prev ? 1 - out(ko) : 0; b.style.transform = `translateY(${-out(ko) * 16}px)`; b.style.filter = `blur(${out(ko) * 4}px)`;
  a.style.opacity = ki; a.style.transform = `translateY(${(1 - ki) * 16}px)`; a.style.filter = `blur(${(1 - ki) * 4}px)`;
}

// the counter: the old number lifts away and fades, then the new one rises in (never both at once, never clipped);
// in the run only one number is drawn per frame, its speed shown with blur and a little lift
function odoShow(prev, next, p, blur) {
  const a = $('od-a'), b = $('od-b');
  if (a.dataset.v !== String(next)) { a.textContent = next; a.dataset.v = next; }
  if (b.dataset.v !== String(prev)) { b.textContent = prev; b.dataset.v = prev; }
  const ko = clamp(p / .4), ki = clamp((p - .4) / .6);
  b.style.opacity = prev === '' ? 0 : 1 - ko; b.style.transform = `translateY(${-56 * out(ko)}px)`;
  a.style.opacity = out(ki); a.style.transform = `translateY(${56 * (1 - out(ki))}px)`;
  $('odo').style.filter = blur > .3 ? `blur(${blur.toFixed(1)}px)` : 'none';
}
function odo(t) {
  if (t >= RUN[0] && t < RUN[1]) {
    const u = (t - RUN[0]) / (RUN[1] - RUN[0]), k = (REEL.length - 1) * Math.pow(u, 1.7);
    const i = Math.min(REEL.length - 1, Math.round(k)), f = k - Math.floor(k), speed = 1.7 * (REEL.length - 1) * Math.pow(u, .7) / (RUN[1] - RUN[0]);
    const a = $('od-a');
    if (a.dataset.v !== String(REEL[i])) { a.textContent = REEL[i]; a.dataset.v = REEL[i]; }
    const sp = clamp(speed / 30);
    a.style.opacity = 1 - .35 * sp; a.style.transform = `translateY(${-24 * sp * f}px)`; $('od-b').style.opacity = 0;
    $('odo').style.filter = `blur(${(1.5 + 6 * sp).toFixed(1)}px)`;
    return;
  }
  const list = t < RUN[0] ? STEPS : LATE.map(([x, n]) => [x, n, .18]);
  const idx = list.findLastIndex(([x]) => t >= x - .02);
  if (idx < 0) return odoShow('', t < RUN[0] ? '' : REEL.at(-1), 0, 0);
  const [x, n, d] = list[idx], prev = idx > 0 ? list[idx - 1][1] : (t < RUN[0] ? '' : REEL.at(-1));
  const p = clamp((t - x + .02) / d);
  odoShow(prev, n, p, Math.sin(Math.PI * p) * 3);
}

// the glass: a moon orb in the break that grows into the first phone, then the moon again for the lockup
const PHONE = { x: 960, y: 616, w: 366, h: 793, r: 52 };
const ORBS = { x: 960, y: 316, w: 340, h: 340, r: 170 };
const LOCK = { d: 320, gap: 40, word: 377 };
const LOCKX = 960 - (LOCK.d + LOCK.gap + LOCK.word) / 2;          // the moon + "Drift" sit centred as one block
const LOCKUP = { x: LOCKX + LOCK.d / 2, y: 488, w: LOCK.d, h: LOCK.d, r: LOCK.d / 2 };
const slide = t => io(seg(t, EN.word - .05, EN.word + .5));       // the moon moves over as the word comes in
function lensAt(t) {
  if (t >= EN.moon - .1) return { ...LOCKUP, x: Math.round(mix(960, LOCKUP.x, slide(t))) };
  const k = io(seg(t, ...ORB.morph));
  return { x: Math.round(mix(ORBS.x, PHONE.x, k)), y: Math.round(mix(ORBS.y, PHONE.y, k)), w: Math.round(mix(ORBS.w, PHONE.w, k)), h: Math.round(mix(ORBS.h, PHONE.h, k)), r: Math.round(mix(ORBS.r, PHONE.r, k)) };
}

window.seek = function (t) {
  const s = pathIndex(t), a = i => t - arrive[i];

  // sky: the night deepens while counting, opens up as the glass moon arrives, and slides back to night as the last phone recedes
  let night = mix(.84, 1, io(seg(t, 0, at(3, 2))));
  if (t >= ORB.morph[0] - .2) night = mix(1, .08 + .04 * clamp(s / 3), io(seg(t, ORB.morph[0] - .2, at(6) + .5)));   // morning comes as the moon grows
  if (t >= LEAVE - .2) night = mix(night, 1, io(seg(t, LEAVE - .2, EN.moon + .4)));
  const low = tone(['#F4F5FA', '#C9D6F4', '#7E8FD6', '#3A3F86'], night), high = tone(['#E4E8F4', '#A9BCEB', '#4D5AA8', '#14183E'], night);
  $('bg').style.background = `radial-gradient(120% 90% at 50% 110%, ${low} 0%, ${high} 72%)`;
  $('stars').style.opacity = clamp((night - .55) / .45) * .9;

  // the count, pushed in a little on each bar; the number tires toward lilac grey as the night goes on
  odo(t);
  const bar = clamp(Math.floor((t - G) / (4 * BT)), 0, 3), push = bar + io(((t - G) / (4 * BT) - bar) / .25) - 1;
  const fade = 1 - clamp((t - BREAK - .15) / (at(4, 1) - .06 - BREAK - .15));   // 847 lets go just as the first line arrives
  const sc = $('count-sc');
  sc.style.transform = `scale(${1 + .035 * clamp(push + 1, 0, 4)}) translateY(${(1 - fade) * 24}px)`;
  sc.style.opacity = fade;
  sc.style.filter = fade < 1 ? `blur(${(1 - fade) * 10}px)` : 'none';
  $('odo').style.color = mixc('#FFFFFF', '#CFC8F2', io(seg(t, at(2), at(3, 3))));
  $('sheepw').style.opacity = out((t - G + .04) / .16);   // "sheep" arrives with the 1
  roll(['tm-a', 'tm-b'], TIME, t, .4);

  // the break: one phrase at a time, alone on the screen
  roll(['bg-a', 'bg-b'], BIG, t, .4);

  // screens on the moon's path
  slots.forEach((el, i) => {
    const u = i - s, au = Math.abs(u);
    let o = clamp(1.9 - au) * seg(t, ORB.morph[0] + .2, ORB.morph[0] + .45);   // the phone comes in only once the moon has gone, never both half-seen
    if (i === 2) o *= 1 - seg(t, arrive[3] - .6 * MOVE, arrive[3] + .15);     // Nights takes the stage alone
    let sc2 = (.94 - .18 * Math.min(au, 1.6)) * mix(.88, 1, io(seg(t, at(5, 3), at(6)))), y = 70 * u * u;
    if (i === 3) { const k = io(seg(t, LEAVE, EN.moon)); o *= 1 - k; sc2 *= 1 - .08 * k; y -= 24 * k; }   // and recedes as the night returns
    el.style.transform = `translate(${u * 540}px, ${y}px) rotate(${u * 7}deg) scale(${sc2})`;
    el.style.opacity = o;
    el.style.zIndex = 100 - Math.round(au * 10);
    el.style.filter = au > .05 ? `brightness(${1 - .1 * Math.min(au, 1.5)})` : 'none';
  });
  pick(slots[0].querySelector('.screen'), out((a(0) - BT + .06) / .22)); press(slots[0].querySelector('[data-press]'), a(0) - 2 * BT);
  $('wheel').style.transform = `translateY(${-56 * mix(2, 6, io((a(1) - .1) / (2 * BT)))}px)`;
  press(slots[1].querySelector('[data-press]'), a(1) - 2.4 * BT);
  const sk = io((a(2) - BT + .3) / .3);
  const st2 = $('st2'), st3 = $('st3');
  st2.style.setProperty('--strike', `${sk * 100}%`);
  st2.querySelector('b').style.color = mixc('#1B2350', '#9AA0BA', sk);
  st2.querySelector('.ic').style.background = mixc('#EFEBFF', '#E7F6F1', sk);
  st2.querySelector('.ic').style.color = mixc('#7B61F2', '#45B39D', sk);
  st2.style.boxShadow = `inset 0 0 0 1.5px rgba(156,136,247,${1 - sk}), 0 2px 8px rgba(27,35,80,.04)`;
  st3.style.boxShadow = `inset 0 0 0 1.5px rgba(156,136,247,${sk}), 0 ${2 + 10 * sk}px ${8 + 24 * sk}px rgba(123,97,242,${.04 + .1 * sk})`;
  $('count').textContent = '30 min';
  document.querySelectorAll('[data-bob]').forEach(img => img.style.transform = `translateY(${Math.sin(t * 1.6) * 6}px)`);
  let shown = 0;
  nightImgs.forEach((img, j) => { const k = out((t - NFILL(j) + .04) / .18); if (k > .5) shown++; img.style.opacity = k; img.style.transform = `scale(${mix(.4, 1, k)}) translateY(${(1 - k) * -10}px)`; });
  $('ncount').textContent = `${shown} night${shown === 1 ? '' : 's'}`; $('onplan').textContent = shown ? GOOD[shown - 1] : 0; $('ofn').textContent = `of ${shown}`;
  todayCell.classList.toggle('today', shown === nightImgs.length);

  // story line on top
  roll(['cp-a', 'cp-b'], STORY, t, .3);
  const lightBg = clamp((.6 - night) / .2);
  $('cap').style.color = mixc('#FFFFFF', '#1B2350', lightBg);
  $('cap').querySelectorAll('span').forEach(e => e.style.textShadow = lightBg > .5 ? 'none' : '');

  // the moon (its own glass, no lens on top): it appears with "Try Drift.", swells into the phone, and is born again for the lockup
  const L = lensAt(t), lock = t >= EN.moon - .1;
  $('lens').style.opacity = 0;
  let mo, ms;
  if (!lock) {
    const k = out((t - ORB.in + .04) / .4), g = io(seg(t, ORB.morph[0], ORB.morph[0] + .2));
    mo = k * (1 - g);
    ms = ORBS.w / 300 * mix(.92, 1, k) * mix(1, 1.5, g);
  } else {
    const k = out((t - EN.moon + .06) / .45);
    mo = k; ms = LOCK.d / 300 * mix(.92, 1, k);
  }
  const breathe = lock ? 1 + .012 * Math.sin((t - EN.moon) * 2.2) + .02 * seg(t, EN.moon, DURATION) : 1;   // the lockup keeps breathing to the last chord
  const endk = 1 - io(seg(t, DURATION - .8, DURATION));   // the lockup sinks back into the night
  place($('moon'), L.x - 150, L.y - 150, ms * breathe, mo * endk);
  $('moon').style.filter = lock ? `brightness(${1 + .06 * Math.sin((t - EN.moon) * 2.2)})` : 'none';
  const wk = out((t - EN.word + .04) / .45), shift = (960 - LOCKUP.x) * (1 - slide(t));
  place($('word'), LOCKX + LOCK.d + LOCK.gap + shift + (1 - wk) * 24, LOCKUP.y - 100, 1, wk * endk);
  const lnk = out((t - EN.line + .04) / .35); place($('line'), 0, LOCKUP.y + LOCK.d / 2 + 44 + (1 - lnk) * 16, 1, lnk * endk);
};

// ---------------- sound: [time it should land, sound, trim, {start, len, rel, fade}] ----------------
// the counter flips on every number: two different flip sounds take turns and climb a little in pitch, so no two in a row match;
// the big late numbers flip lower and heavier. A quiet night-room bed fills the break, so it is never dead silent.
window.CUES = (() => {
  const c = [];
  c.push([0, 'c-night', .5, { start: true, len: 1.6, rel: -18, fade: [0, .9] }]);
  c.push([at(0), 'c-thump', .5, { cut: .3 }]);                                  // "1": a full, soft hit
  c.push([at(0), 'mar0', .3]);
  STEPS.slice(1).forEach(([x], i) => c.push([x, `${i % 2 ? 'c-flipb' : 'c-flipa'}^${Math.round(i * .6)}`, .55, { cut: .18 }]));
  c.push([at(1), 'c-rise', .5]);                                   // the count speeds up
  c.push([RUN[0], 'c-roll', .6, { start: true, len: RUN[1] - RUN[0] }]);   // the reel runs away
  LATE.forEach(([x], i) => c.push([x, `${i % 2 ? 'c-flipb' : 'c-flipa'}^${[-2, -3, -4, -6][i]}`, .6, { cut: .22 }]));
  c.push([BREAK, 'c-stop', .5, { start: true, len: .55 }]);                 // the music stops, the count winds down
  c.push([BREAK - .05, 'c-night', .5, { start: true, len: at(6) + .5 - BREAK, rel: -14, fade: [.35, .9] }]);
  c.push([at(4, 1), 'c-sigh', .45]);                               // a tired breath with "There has to be"
  c.push([ORB.in, 'c-swell', .45]);                                // and a breath in as the glass moon appears
  c.push([ORB.in, 'c-chime', .45]);
  c.push([at(6), 'c-whoosh', .45]);
  c.push([arrive[0] + BT, 'mar7', .5]);                            // the pick
  c.push([arrive[1], 'swish', .45]);
  c.push([arrive[2], 'c-whoosh', .4]);
  c.push([arrive[2] + BT, 'c-confirm', .5]);                       // a step done
  c.push([at(9), 'sparkle', .45]);                                 // good nights fill in
  c.push([EN.moon, 'c-bloom', .5]);                                // the moon, on the final chord
  c.push([EN.moon - .3, 'c-night', .5, { start: true, len: DURATION - EN.moon + .3, rel: -18, fade: [.8, 0] }]);
  return c;
})();

filmReady(t => []);
