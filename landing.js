(() => {
  // reveal on scroll
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: .2 })
  document.querySelectorAll('.reveal').forEach(el => io.observe(el))

  // option cards behave like the app
  const opts = [...document.querySelectorAll('#options .option')]
  opts.forEach(o => o.addEventListener('click', () => opts.forEach(x => x.classList.toggle('sel', x === o))))

  // evening steps: check off one by one, countdown follows
  const steps = [...document.querySelectorAll('#steps .step')]
  const count = document.getElementById('count')
  const left = ['1 h 00 min', '30 min', '15 min', 'Good night']
  let i = 0, timer = null
  function paint() {
    steps.forEach((s, k) => { s.classList.toggle('done', k < i); s.classList.toggle('now', k === i); s.classList.toggle('wait', k > i) })
    if (count) count.textContent = left[Math.min(i, left.length - 1)]
  }
  function tick() { i = i >= steps.length - 1 ? 0 : i + 1; paint() }
  paint()
  const evening = document.getElementById('evening')
  if (evening) new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !timer) timer = setInterval(tick, 2200)
    if (!e.isIntersecting && timer) { clearInterval(timer); timer = null }
  }, { threshold: .3 }).observe(evening)

  // phone dock after the hero
  const dock = document.querySelector('.dock'), hero = document.querySelector('.hero')
  const end = document.getElementById('get')
  addEventListener('scroll', () => dock.classList.toggle('show', scrollY > hero.offsetHeight * .6 && end.getBoundingClientRect().top > innerHeight * .8), { passive: true })
})()
