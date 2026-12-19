// Story A, "One night". Music: audio/a-music4.mp3 (Wiro task 8664909), 100 bpm, F major, 30.0 s, played whole.
// Measured grid: beats at 0.595 + 0.6k; bars start on beat 1 (1.195 s), so bar 4 is the music's one-bar breath
// (10.795-13.195, near silence) and bar 5 is where the groove comes in. The film is exactly as long as the music.
const BT = 0.6, BAR = 4 * BT, D0 = 1.195;
const at = (bar, beat = 0) => D0 + bar * BAR + beat * BT;
window.DURATION = 30.0;
window.MUSIC = { file: 'a-music4.mp3', parts: [[0, 30.0]], root: 349.23 };

// bars: 0-3 the night slips by, 4 the breath (open Drift), 5-7 the plan, 8 lights out, 9 morning, 10 lockup
const RISE = [at(4, 2), at(5)];
const arrive = [at(5), at(6), at(7)], HOLD = 3 * BT, MOVE = BT, OUT = at(8);
const LX = 745, LY = 520;                               // lockup moon centre

function pathIndex(t) {
  if (t < RISE[0]) return -1.6;
  if (t < RISE[1]) return -1.6 + 1.6 * io((t - RISE[0]) / (RISE[1] - RISE[0]));
  for (let i = 0; i < arrive.length; i++) {
    const h = arrive[i] + HOLD;
    if (i === arrive.length - 1) return i;
    if (t < h) return i;
    if (t < h + MOVE) return i + io((t - h) / MOVE);
  }
  return 2;
}

// the night: darker each bar, navy while planning, black at lights out, light in the morning
const nightAt = t => t < at(4) ? mix(.72, 1, seg(t, 0, at(3))) : t < at(9) ? mix(1, .86, seg(t, at(4, 2), at(5))) : 0;
const darkAt = t => t < OUT - .02 ? 0 : t < at(9) ? out((t - OUT + .02) / .08) : 1 - io((t - at(9)) / .4);

function lensAt(t) {
  const k = io(seg(t, at(10), at(10, 1)));
  const s = out((t - at(9)) / .5);
  return { x: mix(960, LX, k), y: mix(470, LY, k), w: mix(300, 340, s), h: mix(300, 340, s), r: mix(150, 170, s) };
}

const slots = [...document.querySelectorAll('.slot')];
function pick(screen, k) {
  const opt = screen.querySelectorAll('.option')[+screen.dataset.pick], tick = opt.querySelector('.tick');
  opt.style.boxShadow = `inset 0 0 0 ${mix(1.5, 2, k)}px rgba(156,136,247,${k}), 0 12px 32px rgba(123,97,242,${mix(.14, .24, k)})`;
  opt.querySelector('img').style.transform = `rotate(${-8 * k}deg)`;
  tick.style.background = `rgba(123,97,242,${k})`; tick.style.boxShadow = `inset 0 0 0 1.5px rgba(220,221,234,${1 - k})`;
  tick.querySelector('svg').style.transform = `scale(${k})`;
}
const tone = (stops, k) => { const n = stops.length - 1, i = Math.min(n - 1, Math.floor(clamp(k) * n)); return mixc(stops[i], stops[i + 1], clamp(k) * n - i); };
const PICK = at(5, 1), WHEEL = [at(6) + .1, at(6, 2)], STRIKE = [at(7, 1), at(7, 2), at(7, 3)];
const COUNT = ['6 min', '4 min', '2 min', '1 min'];

// ---------------- words ----------------
const STORY = [[0, ''], [at(0), 'Just one more video.'], [at(1), 'One more.'], [at(2), 'And one more.'], [at(3), 'Tomorrow starts at 7.'],
  [at(4) - .2, ''], [at(5), 'Tell it why.'], [at(6), 'Tell it when.'], [at(7), 'Get tonight’s plan.'],
  [at(8), 'Lights out.'], [at(9), 'Rested.'], [at(10) - .1, '']];
// the clock slips: one minute on each beat of the motif, a jump on each bar
const ticks = (bar, h, m, ap) => [0, 1, 2, 3].map(k => [at(bar, k), `${h}:${String(m + k).padStart(2, '0')} ${ap}`]);
const CLOCK = [[0, '10:30 pm'], ...ticks(0, 10, 30, 'pm').slice(1), ...ticks(1, 11, 40, 'pm'), ...ticks(2, 12, 55, 'am'), [at(4), 'Drift'], [at(4, 2), '12:59 am'],
  [at(8), '1:05 am'], [at(9), '7:00 am']];
const roll = (ids, list, t, st, dur = .3) => {
  const idx = list.findLastIndex(([x]) => t >= x - .06), v = list[idx][1], prev = idx > 0 ? list[idx - 1][1] : '';
  st.since = idx > 0 ? list[idx][0] - .06 : -9;
  if (v !== st.last) { $(ids[1]).textContent = prev; $(ids[0]).textContent = v; st.last = v; }
  const k = out((t - st.since) / dur);
  $(ids[0]).style.opacity = k; $(ids[0]).style.transform = `translateY(${(1 - k) * 28}px)`; $(ids[0]).style.filter = `blur(${(1 - k) * 6}px)`;
  $(ids[1]).style.opacity = 1 - k; $(ids[1]).style.transform = `translateY(${-k * 28}px)`; $(ids[1]).style.filter = `blur(${k * 6}px)`;
};
const capState = {}, ckState = {};
// 1 = the big glass clock in the middle, 0 = the small pill on top
const big = t => 1 - io(seg(t, at(4, 2), at(5)));
const clockAt = t => lerpShape({ x: 960, y: 56, w: 180, h: 56, r: 28 }, { x: 960, y: 470, w: 600, h: 200, r: 100 }, clamp(big(t)));

window.seek = function (t) {
  const s = pathIndex(t), a = i => t - arrive[i];
  const night = nightAt(t);
  const low = tone(['#FBF3EA', '#C9D6F4', '#7E8FD6', '#3A3F86'], night);
  const high = tone(['#DDE7FA', '#A9BCEB', '#4D5AA8', '#14183E'], night);
  $('bg').style.background = `radial-gradient(120% 90% at 50% 110%, ${low} 0%, ${high} 72%)`;
  $('stars').style.opacity = clamp((night - .55) / .45) * .9;
  $('dark').style.opacity = darkAt(t);

  // screens ride the arc; at lights out they go with the room
  slots.forEach((el, i) => {
    const u = i - s, au = Math.abs(u);
    el.style.transform = `translate(${u * 540}px, ${70 * u * u}px) rotate(${u * 7}deg) scale(${.94 - .18 * Math.min(au, 1.6)})`;
    el.style.opacity = clamp(1.9 - au) * seg(t, RISE[0] - .1, RISE[0] + .4) * (t < OUT ? 1 : 0);
    el.style.zIndex = 100 - Math.round(au * 10);
    el.style.filter = au > .05 ? `brightness(${1 - .1 * Math.min(au, 1.5)})` : 'none';
  });
  pick(slots[0].querySelector('.screen'), out((t - PICK + .06) / .2));
  $('wheel').style.transform = `translateY(${-56 * mix(2, 6, io((t - WHEEL[0]) / (WHEEL[1] - WHEEL[0])))}px)`;
  let done = 0;
  ['st1', 'st2', 'st3'].forEach((id, j) => {
    const el = $(id), sk = io((t - STRIKE[j] + .2) / .2), nk = j === 0 ? 1 : io((t - STRIKE[j - 1]) / .2);
    if (sk > .5) done++;
    el.style.setProperty('--strike', `${sk * 100}%`);
    el.querySelector('b').style.color = mixc('#1B2350', '#9AA0BA', sk);
    el.querySelector('.ic').style.background = mixc('#EFEBFF', '#E7F6F1', sk);
    el.querySelector('.ic').style.color = mixc('#7B61F2', '#45B39D', sk);
    const now = nk * (1 - sk);                                  // the step that is up next carries the lilac ring
    el.style.boxShadow = `inset 0 0 0 1.5px rgba(156,136,247,${now}), 0 ${2 + 10 * now}px ${8 + 24 * now}px rgba(123,97,242,${.04 + .1 * now})`;
  });
  $('count').textContent = COUNT[done];
  document.querySelectorAll('[data-bob]').forEach(img => img.style.transform = `translateY(${Math.sin(t * 1.6) * 6}px)`);

  // words and clock
  roll(['cp-a', 'cp-b'], STORY, t, capState);
  const b = clamp(big(t)), light = night < .5 && darkAt(t) < .5;
  $('cap').style.color = light ? '#1B2350' : '#fff';
  $('cap').querySelectorAll('span').forEach(e => e.style.textShadow = light ? 'none' : '');
  $('cap').style.transform = `translateY(${mix(0, 512, b)}px)`;
  roll(['ck-a', 'ck-b'], CLOCK, t, ckState, .3);
  const cs = clockAt(t);
  const tap = t - at(4, 1); if (tap > -.05 && tap < .3) { const p = Math.sin(Math.PI * clamp((tap + .05) / .35)); cs.w -= 24 * p; cs.h -= 8 * p; }   // the tap on Drift
  setLens($('clock'), cs);
  $('clock').classList.toggle('onlight', light); $('clock').style.color = light ? '#1B2350' : '#fff';
  $('clock').style.fontSize = `${Math.round(mix(24, 96, b))}px`;
  $('clock').style.opacity = out(t / .3) * (1 - seg(t, at(10) - .3, at(10)));

  // morning moon in glass, then the lockup
  const lens = $('lens'), L = lensAt(t), mo = t < at(9) ? 0 : out((t - at(9)) / .5);
  setLens(lens, L); lens.style.opacity = mo; lens.classList.add('onlight'); lens.style.setProperty('--tint', '.04');
  const rise = (1 - out((t - at(9)) / .6)) * 60, lk = io(seg(t, at(10), at(10, 1)));
  place($('moonA'), L.x - 150, L.y - 150 + rise, 1, mo * (1 - lk));
  place($('moon'), L.x - 150, L.y - 150 + rise, 1, mo * lk);
  const wk = out((t - at(10, 1) + .06) / .4); place($('word'), LX + 230 + (1 - wk) * 40, LY - 140, 1, wk);
  const nk = out((t - at(10, 2) + .06) / .5); place($('line'), LX + 240, LY + 80 + (1 - nk) * 16, 1, nk);
};

// sound cues: [time the sound should land, sound, gain]; a fourth field 'start' starts the file at that time instead.
// No file plays more than twice in a row; nothing plays on buttons.
window.CUES = [
  [at(0), 'a-notif', .28], [at(1), 'a-notif-lo', .3], [at(2), 'a-notif-hi', .32],
  [at(4, 1), 'a-tap', .2],
  [RISE[1], 'whoosh2', .45],
  [PICK, 'a-tap-lo', .6],
  [arrive[1], 'a-swipe', .55], [WHEEL[1], 'a-tap', .55],
  [arrive[2], 'a-swipe-b', .55],
  [STRIKE[0], 'bell0', .55], [STRIKE[1], 'bell4', .55], [STRIKE[2], 'bell7', .5],
  [OUT, 'a-switch', .7], [at(8, 2), 'a-duvet', .8],
  [at(9, 2), 'a-birds', 2.0],
  [at(10, 1), 'sparkle', .25],
];

filmReady(t => [lensAt(t), clockAt(t)]);
