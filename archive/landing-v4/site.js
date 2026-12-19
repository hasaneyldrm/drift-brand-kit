const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)]

// Headline words rise one after another
$$('[data-split]').forEach(h => {
  h.innerHTML = h.textContent.split(' ').map((w, i) => `<span class="w"><span style="--d:${(i * .06).toFixed(2)}s">${w}</span></span>`).join(' ')
})
requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('ready')))

// Sections fade up as they arrive
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -12% 0px' })
$$('.reveal').forEach(el => io.observe(el))

// Mia keeps her own rhythm. The calm face stays underneath, so a change never shows the sky through her.
const faces = $$('#mia img')
const show = m => faces.forEach(i => i.classList.toggle('on', i.dataset.mood === m))
let mood = 'calm'
const setMood = (m, ms) => { mood = m; show(m); if (ms) setTimeout(() => { mood = 'calm'; show('calm') }, ms) }
;(function blink() {
  setTimeout(() => { if (mood === 'calm') { show('blink'); setTimeout(() => mood === 'calm' && show('calm'), 140) } blink() }, 3000 + Math.random() * 2500)
})()

// The hero card walks through tonight's plan; the ring closes, Mia smiles
const plan = [['Tonight', 'Wind down at 10:45 pm', 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z'],
  ['Before bed', 'Phone sleeps in the hallway', 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM11 18h2'],
  ['In the morning', 'Daylight within 10 minutes', 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8ZM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4']]
const when = $('#chip-when'), what = $('#chip-what'), path = $('#chip-path'), ring = $('#ring')
let step = 0
function fill(el, ms) {
  el.style.transition = 'none'; el.style.strokeDashoffset = 56.55
  requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = `stroke-dashoffset ${ms}ms cubic-bezier(.65,0,.35,1)`; el.style.strokeDashoffset = 0 }))
}
function cycle() {
  fill(ring, 2600)
  if (step % 2 === 1) setTimeout(() => mood === 'calm' && setMood('think', 1500), 500)
  setTimeout(() => setMood('happy', 1100), 2700)
  setTimeout(() => {
    step = (step + 1) % plan.length
    ;[when, what].forEach(el => el.classList.add('out'))
    setTimeout(() => {
      when.textContent = plan[step][0]; what.textContent = plan[step][1]; path.setAttribute('d', plan[step][2])
      ;[when, what].forEach(el => { el.classList.remove('out'); el.classList.add('pre') })
      requestAnimationFrame(() => requestAnimationFrame(() => [when, what].forEach(el => el.classList.remove('pre'))))
      cycle()
    }, 380)
  }, 4200)
}
if (!still) setTimeout(cycle, 1400)

// The analyzing screen counts up, like the real app
const count = $('[data-count]'), mini = $('[data-ring]')
function analyze() {
  const t0 = performance.now(), dur = 2200
  fill(mini, dur)
  ;(function tick(now) {
    const p = Math.min(1, (now - t0) / dur), e = p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2
    count.textContent = `${Math.round(e * 100)}%`
    p < 1 ? requestAnimationFrame(tick) : setTimeout(analyze, 1600)
  })(t0)
}
if (count && mini) { if (!still) analyze(); else count.textContent = '100%' }

// ---------- Scroll: sky from day to night, clouds at their own depth, glass sheen, the thread ----------
const sky = [  // top, middle, bottom of the sky at each point of the page
  [0, '#3C7EE2', '#6FA5EE', '#E6E2FA'],
  [.38, '#4A7FE0', '#7E98E6', '#B7A6E8'],
  [.66, '#3E3F9C', '#8A6FC9', '#F0B9C8'],
  [.86, '#151A52', '#2E2C78', '#5B4A9A'],
  [1, '#0B1038', '#1A1E58', '#2C2970']]
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const mix = (a, b, t) => `rgb(${hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t)).join(',')})`
const root = document.documentElement.style
const clouds = $$('.cl'), glasses = $$('.glass'), dock = $('.dock'), hero = $('.hero')
const thread = $('#thread-path'), dot = $('#thread-dot'), svg = $('.thread')
let len = 0

function layoutThread() {
  const m = $('main').getBoundingClientRect(), top = m.top
  const pts = ['#chip', '#how .step', '#evening .step', '#start .step'].map(s => {
    const r = $(s).getBoundingClientRect()
    const x = innerWidth < 960 ? 8 : r.left - 28 - m.left   // runs in the left gutter, never through text
    return [x, r.top + r.height / 2 - top]
  })
  pts[0][1] += 40
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], k = (y1 - y0) * .5
    d += ` C${x0} ${y0 + k} ${x1} ${y1 - k} ${x1} ${y1 - 20}`
    if (i < pts.length - 1) d += ` M${x1} ${y1 + 20}`
  }
  thread.setAttribute('d', d)
  len = thread.getTotalLength()
  thread.style.strokeDasharray = `${len}`
}

function frame() {
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? y / max : 0
  let i = 0; while (i < sky.length - 2 && p > sky[i + 1][0]) i++
  const [a, b] = [sky[i], sky[i + 1]], t = Math.min(1, Math.max(0, (p - a[0]) / (b[0] - a[0])))
  root.setProperty('--sky-top', mix(a[1], b[1], t)); root.setProperty('--sky-mid', mix(a[2], b[2], t)); root.setProperty('--sky-low', mix(a[3], b[3], t))
  root.setProperty('--sun', Math.max(0, 1 - p * 1.8).toFixed(3))
  root.setProperty('--stars', Math.max(0, (p - .7) / .25).toFixed(3))
  document.body.classList.toggle('night-mode', p > .78)
  clouds.forEach(c => c.style.setProperty('--py', `${(y * (+c.dataset.speed || 0)).toFixed(1)}px`))
  glasses.forEach(g => g.style.setProperty('--sheen', (Math.sin(y / 420)).toFixed(3)))
  dock.classList.toggle('show', y > hero.offsetHeight * .6 && p < .97)
  if (len) {
    // the thread is drawn down to the middle of the screen
    const target = y + innerHeight * .55 - ($('main').getBoundingClientRect().top + y)
    let lo = 0, hi = len
    for (let k = 0; k < 18; k++) { const mid = (lo + hi) / 2; thread.getPointAtLength(mid).y < target ? lo = mid : hi = mid }
    thread.style.strokeDashoffset = `${len - lo}`
    const pt = thread.getPointAtLength(lo); dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y)
    dot.style.opacity = lo > 4 && lo < len - 4 ? 1 : 0
  }
}
let queued = false
const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; frame() }) } }
addEventListener('scroll', onScroll, { passive: true })
addEventListener('resize', () => { layoutThread(); frame() })
addEventListener('load', () => { layoutThread(); frame() })
layoutThread(); frame()
