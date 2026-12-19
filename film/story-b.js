// Drift, story B: "Seven nights". One day per bar of the music (b-music2.mp3, 112 bpm, D minor),
// downbeats at 0.03 + 2.143 n s. The groove enters on bar 4 (Thursday, when Drift arrives) and the
// track ends itself with one hit on bar 11: the lockup.
const G = 0.03, BT = 60 / 112;
const at = (bar, beat = 0) => G + bar * 4 * BT + beat * BT;
window.DURATION = 25.8;

// ---------------- the week ----------------
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
// [bar the moon lands on its day, moon, glass note in semitones above D6]
const NIGHTS = [[0, 'violet', -5], [1, 'peach', -9], [2, 'violet', -7], [7, 'blue', 0], [8, 'blue', 3], [9, 'mint', 5], [10, 'mint', 7]];
const SX = i => 960 + (i - 3) * 208;
const week = $('week');
DAYS.forEach((d, i) => {
  week.insertAdjacentHTML('beforeend', `<div class="glass wk" id="wk${i}"></div><img class="wm" id="wm${i}" src="../img/moon/${NIGHTS[i][1]}.webp" alt=""><div class="wl" id="wl${i}">${d}</div>`);
});

// ---------------- words, one change per beat ----------------
const DAY = [[0, 'Monday'], [at(1), 'Tuesday'], [at(2), 'Wednesday'], [at(3), 'Thursday'], [at(7), 'Thursday night'],
  [at(8), 'Friday'], [at(9), 'Saturday'], [at(10), 'Sunday'], [at(10, 2.8), '']];
const SUB = [[0, ''], [at(0, 2), 'Restless.'], [at(1), ''], [at(1, 2), 'Late again.'], [at(2), ''], [at(2, 2), 'Wide awake.'],
  [at(3), ''], [at(3, 2), 'Try Drift.'], [at(4), 'Tell it about your nights.'], [at(5), 'It plans your evening.'],
  [at(6), 'One small step at a time.'], [at(6, 2.6), ''], [at(7, 2), 'On plan.'], [at(8), ''], [at(8, 2), 'On plan.'],
  [at(9), ''], [at(9, 2), 'Rested.'], [at(10), ''], [at(10, 2), 'Rested.'], [at(10, 2.8), '']];
// one line at a time: the old line is fully gone 0.02 s before the beat, the new one starts on the beat
const roll = (ids, list, t) => {
  const i = Math.max(0, list.findLastIndex(([x]) => t >= x)), v = list[i][1], next = list[i + 1];
  const kin = i > 0 ? out((t - list[i][0]) / .22) : 1, kout = next ? 1 - io(clamp((t - next[0] + .16) / .14)) : 1;
  const A = $(ids[0]), B = $(ids[1]);
  if (A.textContent !== v) A.textContent = v;
  B.style.opacity = 0;
  A.style.opacity = kin * kout;
  A.style.transform = `translateY(${(1 - kin) * 24 - (1 - kout) * 24}px)`;
  A.style.filter = `blur(${(1 - kin) * 6 + (1 - kout) * 6}px)`;
};

// ---------------- the product, Thursday evening ----------------
const slots = [...document.querySelectorAll('.slot')];
function pathIndex(t) {
  if (t < at(3, 2.5)) return -1.8;
  if (t < at(4)) return -1.8 + 1.8 * io((t - at(3, 2.5)) / (at(4) - at(3, 2.5)));
  if (t < at(4, 3)) return 0;
  if (t < at(5)) return io((t - at(4, 3)) / BT);
  if (t < at(5, 3)) return 1;
  if (t < at(6)) return 1 + io((t - at(5, 3)) / BT);
  if (t < at(6, 3)) return 2;
  return 2 + 2.4 * io((t - at(6, 3)) / (BT * 1.4));
}
function pick(screen, k) {
  const opt = screen.querySelectorAll('.option')[+screen.dataset.pick], tick = opt.querySelector('.tick');
  opt.style.boxShadow = `inset 0 0 0 ${mix(1.5, 2, k)}px rgba(156,136,247,${k}), 0 12px 32px rgba(123,97,242,${mix(.14, .24, k)})`;
  opt.querySelector('img').style.transform = `rotate(${-8 * k}deg)`;
  tick.style.background = `rgba(123,97,242,${k})`; tick.style.boxShadow = `inset 0 0 0 1.5px rgba(220,221,234,${1 - k})`;
  tick.querySelector('svg').style.transform = `scale(${k})`;
}
function press(btn, d) { const k = d < 0 || d > .28 ? 0 : Math.sin(Math.PI * d / .28); btn.style.transform = `scale(${1 - .03 * k})`; }
const tone = (stops, k) => { const n = stops.length - 1, i = Math.min(n - 1, Math.floor(clamp(k) * n)); return mixc(stops[i], stops[i + 1], clamp(k) * n - i); };

// 1 = the week (big day name, row of seven glass nights), 0 = the phone (small day, caption on top)
const heroK = t => t < at(4) ? 1 - io(seg(t, at(3, 2.6), at(3, 3.6))) : t < at(6, 2.6) ? 0 : io(seg(t, at(6, 2.6), at(6, 3.6)));
const lensAt = t => {
  const k = io(seg(t, at(11), at(11, 1.2)));
  const r = out(seg(t, at(10, 2.8), at(11)));
  return { x: mix(960, 620, k), y: mix(640, 520, r), w: mix(400, 340, k), h: mix(400, 340, k), r: mix(200, 170, k) };
};
const slotShape = i => ({ x: SX(i), y: 660, w: 136, h: 136, r: 68 });

window.seek = function (t) {
  const h = heroK(t), s = pathIndex(t), end = seg(t, at(10, 3), at(11));

  // sky: deep night for the bad nights, evening for Drift, a softer night as the week gets better, deep again for the mark
  let night = t < at(3, 2) ? 1 : t < at(4) ? mix(1, .55, io(seg(t, at(3, 2), at(4)))) : t < at(6, 3) ? .55
    : mix(.55, .82, io(seg(t, at(6, 3), at(7)))) - .22 * io(clamp((t - at(7)) / (at(10, 2) - at(7))));
  night = mix(night, 1, end);
  const low = tone(['#F4F5FA', '#C9D6F4', '#7E8FD6', '#3A3F86'], night), high = tone(['#E4E8F4', '#A9BCEB', '#4D5AA8', '#14183E'], night);
  $('bg').style.background = `radial-gradient(120% 90% at 50% 110%, ${low} 0%, ${high} 72%)`;
  $('stars').style.opacity = clamp((night - .55) / .45) * .9;

  // words: big day + line under it on the week, small day + caption over the phone
  roll(['dy-a', 'dy-b'], DAY, t); roll(['sb-a', 'sb-b'], SUB, t);
  $('day').style.fontSize = `${Math.round(mix(40, 152, h))}px`; $('day').style.top = `${Math.round(mix(44, 176, h))}px`;
  $('day').style.color = `rgba(255,255,255,${mix(.7, 1, h)})`;
  $('sub').style.fontSize = `${Math.round(mix(64, 60, h))}px`; $('sub').style.top = `${Math.round(mix(108, 360, h))}px`;
  $('sub').style.color = `rgba(255,255,255,${mix(1, .72, h)})`;
  $('day').style.opacity = $('sub').style.opacity = out(t / .3);

  // the week: seven glass nights; each day's moon lands on beat 2 with its own note
  const wy = 660 + (1 - h) * 520, wo = out((t - .05) / .5) * (1 - seg(t, at(10, 2.2), at(10, 2.8)))
    * (t < at(4) ? 1 - seg(t, at(3, 2.2), at(3, 2.9)) : seg(t, at(6, 2.85), at(6, 3.45)));
  DAYS.forEach((d, i) => {
    const g = $(`wk${i}`); setLens(g, { ...slotShape(i), y: wy }); g.style.opacity = wo * out((t - i * .06) / .4);
    const [bar, , ] = NIGHTS[i], tl = at(bar, 1), k = out((t - tl + .06) / .32);
    const m = $(`wm${i}`); m.style.left = `${SX(i) - 56}px`; m.style.top = `${wy - 56 - (1 - k) * 48}px`;
    m.style.opacity = k * wo; m.style.transform = `scale(${mix(.6, 1, k)})`;
    const l = $(`wl${i}`); l.style.left = `${SX(i) - 80}px`; l.style.top = `${wy + 92}px`; l.style.opacity = wo;
    const today = DAY.findLastIndex(([x]) => t >= x - .04);
    l.classList.toggle('on', [0, 1, 2, 3, 3, 4, 5, 6][today - 0] === i && t < at(10, 3));
  });

  // the phone screens on the moon's arc
  slots.forEach((el, i) => {
    const u = i - s, au = Math.abs(u);
    el.style.transform = `translate(${u * 540}px, ${70 * u * u}px) rotate(${u * 7}deg) scale(${.94 - .18 * Math.min(au, 1.6)})`;
    el.style.opacity = clamp(1.9 - au) * seg(t, at(3, 2.85), at(3, 3.5)) * (1 - seg(t, at(6, 2.55), at(6, 3.05)));
    el.style.zIndex = 100 - Math.round(au * 10);
  });
  const a = i => t - at(4 + i);
  pick(slots[0].querySelector('.screen'), out((a(0) - BT + .06) / .22));
  press(slots[0].querySelector('[data-press]'), a(0) - 2.5 * BT);
  const rk = io(a(1) / (3 * BT));
  $('pfill').style.strokeDashoffset = 703.7 * (1 - rk); $('ppct').style.display = 'none';
  slots[1].querySelectorAll('[data-row]').forEach((row, j) => { const k = out((a(1) - (j * .5 + .5) * BT + .06) / .3); row.style.opacity = k; row.style.transform = `translateY(${(1 - k) * 12}px)`; });
  const sk = io((a(2) - 2 * BT + .35) / .35);
  const st2 = $('st2'), st3 = $('st3');
  st2.style.setProperty('--strike', `${sk * 100}%`);
  st2.querySelector('b').style.color = mixc('#1B2350', '#9AA0BA', sk);
  st2.querySelector('.ic').style.background = mixc('#EFEBFF', '#E7F6F1', sk);
  st2.querySelector('.ic').style.color = mixc('#7B61F2', '#45B39D', sk);
  st2.style.boxShadow = `inset 0 0 0 1.5px rgba(156,136,247,${1 - sk}), 0 2px 8px rgba(27,35,80,.04)`;
  st3.style.boxShadow = `inset 0 0 0 1.5px rgba(156,136,247,${sk}), 0 ${2 + 10 * sk}px ${8 + 24 * sk}px rgba(123,97,242,${.04 + .1 * sk})`;
  $('count').textContent = '30 min';
  document.querySelectorAll('[data-bob]').forEach(img => img.style.transform = `translateY(${Math.sin(t * 1.6) * 6}px)`);

  // Sunday's last beat: the week steps back, a moon rises into the glass on the hit, the name follows
  const L = lensAt(t); setLens($('lens'), L);
  $('lens').style.opacity = out((t - at(10, 2.8)) / .4);
  place($('moon'), L.x - 150, L.y - 150, mix(.8, 1, out(seg(t, at(10, 3), at(11)))), out((t - at(10, 2.8)) / .4));
  const wk = out((t - at(11, 1.1)) / .5); place($('word'), 852 + (1 - wk) * 40, 400, 1, wk);
  const lk = out((t - at(11, 2.1)) / .5); place($('line'), 0, 760 + (1 - lk) * 16, 1, lk);
};

// ---------------- sound: [time it should land, file, gain, semitones] ----------------
window.MUSIC = { file: 'b-music2.mp3', start: 0 };
window.GLASS = { hz: 2566, root: 2349.32 };    // b-glass.mp3 rings at 2566 Hz; notes are counted from D7 (track is in D minor)
window.CUES = (() => {              // [lands at, file, dB above the music there, semitones]
  const c = [];
  NIGHTS.forEach(([bar, , n]) => c.push([at(bar, 1), 'b-glass', 7, n]));
  [[1, 0], [2, -2], [3, 1], [8, 2], [9, -1], [10, 3]].forEach(([bar, p]) => c.push([at(bar), 'b-page', 6, p]));
  c.push([at(4), 'b-whoosh', 6, 0], [at(5), 'b-whoosh', 6, 4], [at(6), 'b-whoosh', 6, -3], [at(7), 'b-whoosh', 6, -6]);
  c.push([at(4, 1), 'b-tap', 6, 0]);
  [3, 5, 7, 10].forEach((p, j) => c.push([at(5, .5 + j * .5), 'b-tap', j < 3 ? 6 : 7.5, p]));
  c.push([at(6, 2) + .02, 'b-chime', 7, 0]);
  c.push([at(11), 'b-whoosh', 6, -5], [at(11), 'b-glass', 8, -12]);
  return c;
})();

filmReady(t => [lensAt(t), slotShape(0)]);
