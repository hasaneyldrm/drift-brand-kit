// Liquid glass for the web.
// Each [data-glass] element gets its own SVG filter: a displacement map bends the backdrop near the rim
// like the edge of a lens, with a little colour split, so content passing underneath visibly refracts.
// Chromium renders backdrop-filter: url(); other browsers keep the frosted fallback from the CSS.
(() => {
  const defs = document.getElementById('glass-defs')
  const NS = 'http://www.w3.org/2000/svg'
  const supported = (() => {
    const ua = navigator.userAgent
    return /Chrome|Chromium|Edg\//.test(ua) && !/Firefox/.test(ua) && CSS.supports('backdrop-filter', 'url(#x)')
  })()
  if (!supported) { document.documentElement.classList.add('no-refract'); return }
  document.documentElement.classList.add('refract')

  // Signed distance from a point to a rounded rectangle, negative inside
  function sdf(x, y, w, h, r) {
    const qx = Math.abs(x - w / 2) - (w / 2 - r), qy = Math.abs(y - h / 2) - (h / 2 - r)
    return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r
  }

  function mapFor(w, h, r, bezel) {
    const c = document.createElement('canvas'); c.width = w; c.height = h
    const ctx = c.getContext('2d'), img = ctx.createImageData(w, h), d = img.data
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const dist = -sdf(x + .5, y + .5, w, h, r)          // distance inside the edge
      let dx = 0, dy = 0
      if (dist > 0 && dist < bezel) {
        // outward normal from the gradient of the distance field
        const e = .5
        let nx = sdf(x + .5 + e, y + .5, w, h, r) - sdf(x + .5 - e, y + .5, w, h, r)
        let ny = sdf(x + .5, y + .5 + e, w, h, r) - sdf(x + .5, y + .5 - e, w, h, r)
        const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len
        const t = 1 - dist / bezel
        const m = t * t * (3 - 2 * t)                        // smooth convex profile, strongest at the rim
        dx = nx * m; dy = ny * m                              // sample from further out: the rim magnifies
      }
      d[i] = 128 + dx * 127; d[i + 1] = 128 + dy * 127; d[i + 2] = 128; d[i + 3] = 255
    }
    ctx.putImageData(img, 0, 0)
    return c.toDataURL()
  }

  let n = 0
  function build(el) {
    const r0 = el.getBoundingClientRect()
    const w = Math.round(r0.width), h = Math.round(r0.height)
    if (!w || !h) return
    const radius = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, h / 2, w / 2)
    const bezel = Math.min(+el.dataset.glass || 14, h / 2 - 1)
    const strength = bezel * 2.2
    const id = el._glassId || (el._glassId = `lg${++n}`)
    let f = document.getElementById(id)
    if (!f) { f = document.createElementNS(NS, 'filter'); f.id = id; defs.appendChild(f) }
    f.setAttribute('x', 0); f.setAttribute('y', 0); f.setAttribute('width', w); f.setAttribute('height', h)
    f.setAttribute('filterUnits', 'userSpaceOnUse'); f.setAttribute('primitiveUnits', 'userSpaceOnUse')
    f.setAttribute('color-interpolation-filters', 'sRGB')
    const url = mapFor(w, h, radius, bezel)
    f.innerHTML = `
      <feImage href="${url}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale="${strength}" xChannelSelector="R" yChannelSelector="G" result="dr"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale="${strength * 1.06}" xChannelSelector="R" yChannelSelector="G" result="dg"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale="${strength * 1.12}" xChannelSelector="R" yChannelSelector="G" result="db"/>
      <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>
      <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>
      <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>
      <feBlend in="r" in2="g" mode="screen" result="rg"/>
      <feBlend in="rg" in2="b" mode="screen" result="rgb"/>
      <feGaussianBlur in="rgb" stdDeviation="${el.classList.contains('glass-light') ? 6 : 3}" result="soft"/>
      <feColorMatrix in="soft" type="saturate" values="1.35"/>`
    el.style.setProperty('--refract', `url(#${id})`)
  }

  const els = [...document.querySelectorAll('[data-glass]')]
  const ro = new ResizeObserver(entries => entries.forEach(e => build(e.target)))
  els.forEach(el => ro.observe(el))
})()
