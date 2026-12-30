import {
  $,
  $$,
  pad,
  money,
  mod,
  clamp,
  mark,
  img,
  spices,
  reduced,
  narrow,
  pressed,
  watch,
  pop,
  scrollToY,
} from './ui.js'
import { strips, drinks, nights, offers, chapters, catalog, menuNotes } from './data.js'

function gallery() {
  const holder = $('.strips')
  holder.innerHTML = strips
    .map(
      ([name, image]) => `<button aria-label="${name}">${img(image)}
    <span>${name}</span><strong><small>The Wok</small>${name}</strong></button>`,
    )
    .join('')
  const buttons = $$('button', holder)
  let active = -1,
    manual = -Infinity
  function open(i) {
    if (active === i) return
    active = i
    buttons.forEach((b, n) => pressed(b, n === i))
  }
  buttons.forEach((b, i) => {
    b.onpointerenter = (e) => {
      if (e.pointerType === 'mouse') open(i)
    }
    b.onclick = () => {
      manual = scrollY
      open(i)
    }
    b.onfocus = () => open(i)
  })
  open(1)
  return (top, height) => {
    if (!narrow.matches || reduced.matches || Math.abs(scrollY - manual) < innerHeight / 3) return
    const p = (scrollY + 0.55 * innerHeight - top) / height
    if (p >= 0 && p < 1) open(Math.floor(p * buttons.length))
  }
}

function reel(view) {
  const section = $('#cocktails'),
    track = $('.reel'),
    typed = $('#typed')
  track.innerHTML = drinks
    .map(
      (d, i) => `<button aria-label="View ${d.name}">${img(d.img)}
    <b>${pad(i + 1)}</b>
    <svg viewBox="0 0 320 105" aria-hidden="true">
      <path id="arc${i}" fill="none" d="M12,84 Q160,43 308,84"/>
      <text text-anchor="middle" font-size="${Math.min(60, 590 / d.name.length)}"><textPath href="#arc${i}" startOffset="50%">${d.name.toUpperCase()}</textPath></text>
    </svg></button>`,
    )
    .join('')
  const cards = $$('button', track)
  cards.forEach((button, i) => (button.onclick = () => view(drinks[i].id)))
  const text = $('.ribbon textPath')
  text.innerHTML =
    'Jasmine Negroni <tspan>◆</tspan> Lychee Spritz <tspan>◆</tspan> Champagne Nights <tspan>◆</tspan> Sunset Sessions <tspan>◆</tspan> Neon Fridays <tspan>◆</tspan> '.repeat(
      3,
    )
  let timer,
    word = 0,
    back = true,
    frame,
    length,
    offset = 0,
    last,
    hover = 0
  const words = ['Wildly', 'Seriously', 'Deliciously']
  function type() {
    let value = typed.textContent
    value = back ? value.slice(0, -1) : words[word].slice(0, value.length + 1)
    if (!value) {
      back = false
      word = mod(word + 1, words.length)
    }
    if (value === words[word]) back = true
    typed.textContent = value
    timer = setTimeout(type, value === words[word] ? 1600 : back ? 80 : 120)
  }
  const svg = $('.ribbon svg')
  const wave = $('#wave')
  svg.onpointermove = (e) => {
    hover = (e.clientX / innerWidth) * 1680
  }
  function tick(now) {
    if (now - last >= 40) {
      offset = (offset + Math.min(now - last, 80) * 0.055) % length
      text.setAttribute('startOffset', -offset)
      const y = 12 * Math.sin(now / 900)
      const bend = (x) => (hover ? Math.max(0, 26 - Math.abs(x - hover) * 0.055) : 0)
      wave.setAttribute(
        'd',
        `M-50 55 Q200 ${45 + y - bend(200)} 450 ${64 - y - bend(450)} S770 ${48 + y - bend(770)} 900 60 S1190 ${40 - y - bend(1190)} 1350 56 T1800 60`,
      )
      last = now
    }
    frame = requestAnimationFrame(tick)
  }
  svg.onpointerleave = () => (hover = 0)
  watch(section, (visible) => {
    clearTimeout(timer)
    cancelAnimationFrame(frame)
    if (!visible || reduced.matches) return
    length = text.getComputedTextLength() / 3 || 1620
    last = performance.now()
    frame = requestAnimationFrame(tick)
    timer = setTimeout(type, 1200)
  })
  let maxX = 0,
    active = -1,
    drag
  const progress = $('.progress i'),
    output = $('.progress output')
  function measure() {
    maxX = Math.max(1, track.offsetWidth - innerWidth)
    section.style.height = `calc(100svh + ${Math.round(maxX * 0.9 + innerHeight * 0.25)}px)`
  }
  function move(p, velocity) {
    track.style.transform = `translate3d(${-maxX * p}px,0,0)`
    track.style.setProperty('--tilt', clamp(velocity * maxX * 0.24, 5, -5) + 'deg')
    progress.style.transform = `scaleX(${Math.max(0.02, p)})`
    const i = Math.round(p * 7)
    if (active !== i) {
      active = i
      output.textContent = pad(i + 1) + ' / 08'
      cards.forEach((card, n) => (card.tabIndex = n === i ? 0 : -1))
    }
  }
  track.onpointerdown = (e) => {
    drag = { x: e.clientX, y: scrollY }
  }
  track.onpointermove = (e) => {
    if (!drag || Math.abs(e.clientX - drag.x) < 8) return
    track.setPointerCapture(e.pointerId)
    window.scrollTo({ top: drag.y + (drag.x - e.clientX) * 1.2, behavior: 'instant' })
  }
  track.onpointercancel = track.onpointerup = () => (drag = null)
  track.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    const i = clamp(active + (e.key === 'ArrowLeft' ? -1 : 1), 7)
    cards[i].focus({ preventScroll: true })
    scrollToY(
      section.offsetTop + (0.05 + (i * 0.9) / 7) * (section.offsetHeight - $('.pin', section).offsetHeight),
    )
  }
  return { move, measure }
}

function promos(view) {
  const dots = $('.promo-dots'),
    panel = $('#promo')
  let index = 0
  function choose(i) {
    index = mod(i, offers.length)
    const [tag, line1, line2, day, image, amount, id] = offers[index]
    panel.innerHTML = `<div class="ad-copy">
      <strong>The Wok<small>Chinese kitchen</small></strong>
      <div><i>${tag}</i><h2>${line1}<em>${line2}</em></h2><u>${day}</u></div>
      <button class="btn gold">Order now</button>
    </div>
    <div class="ad-art">${img(image)}${spices(index === 1 ? [3, 8, 7, 3] : [6, 2, 5, 1])}</div>
    <div class="seal">${index === 1 ? 'Sunset' : index === 0 ? 'Up to' : 'Save'}<b>${amount}</b>${index === 1 ? 'Spritz' : 'Off'}</div>`
    $('button', panel).onclick = () => view(id)
    $$('button', dots).forEach((dot, n) => pressed(dot, n === index))
    pop(panel)
  }
  dots.innerHTML = offers.map((o, i) => `<button aria-label="Offer ${i + 1}"></button>`).join('')
  $$('button', dots).forEach((dot, i) => (dot.onclick = () => choose(i)))
  $$('.banner>.round').forEach((b, i) => (b.onclick = () => choose(index + (i ? 1 : -1))))
  watch(
    $('#offers'),
    (near, observer) => {
      if (!near) return
      observer.disconnect()
      choose(index)
    },
    { rootMargin: '650px' },
  )
}

function nightStrip() {
  const strip = $('.nights-track')
  strip.innerHTML = nights
    .map(
      ([title, day, description, image]) => `<button class="night" aria-expanded="false">
    <span class="night-pic">${img(image)}<small>${day}</small></span>
    <strong>${title}<i>→</i></strong>
    <span class="explain"><span>When <b>${day}</b></span>${description}</span></button>`,
    )
    .join('')
    .repeat(2)
  let active
  function open(card) {
    active?.setAttribute('aria-expanded', 'false')
    active = card
    card?.setAttribute('aria-expanded', 'true')
    strip.classList.toggle('paused', !!card)
  }
  $$('.night').forEach((b, i) => {
    if (i >= nights.length) b.tabIndex = -1
    b.onpointerenter = (e) => {
      if (e.pointerType === 'mouse') open(b)
    }
    b.onpointerleave = (e) => {
      if (e.pointerType === 'mouse') open(null)
    }
    b.onfocus = () => {
      if (b.matches(':focus-visible')) open(b)
    }
    b.onblur = () => open(null)
    b.onclick = (e) => open(e.pointerType === 'mouse' || active !== b ? b : null)
  })
  watch(strip, (on) => strip.classList.toggle('visible', on))
  document.addEventListener('pointerdown', (e) => {
    if (active && !active.contains(e.target)) open(null)
  })
}

function films() {
  const station = $('#stations .cinema'),
    range = $('input', station)
  let sweep,
    manual = false
  function divide(val) {
    station.style.setProperty('--split', val + '%')
    range.value = val
  }
  function wipe(now) {
    divide(50 + 41 * Math.sin(now * 0.0006))
    sweep = requestAnimationFrame(wipe)
  }
  const stop = () => {
    manual = true
    cancelAnimationFrame(sweep)
  }
  range.onpointerdown = range.onkeydown = stop
  range.oninput = () => divide(range.value)
  watch(station, (visible) => {
    cancelAnimationFrame(sweep)
    if (visible && !manual && !reduced.matches) sweep = requestAnimationFrame(wipe)
  })
  for (const panel of $$('.cinema')) {
    const button = $('.playback', panel),
      videos = $$('video', panel)
    let paused = reduced.matches || !!navigator.connection?.saveData,
      visible = false
    const load = () => {
      for (const v of videos)
        if (!v.src) {
          v.src = `video/${v.dataset.video}-${narrow.matches || navigator.connection?.saveData ? 768 : 1280}.mp4`
          v.muted = true
          v.preload = 'metadata'
        }
    }
    let delay
    const play = () => {
      clearTimeout(delay)
      const on = !paused && visible && !document.hidden
      if (on) load()
      for (const v of videos) {
        if (!on) v.pause()
        else v.play().catch(() => {})
      }
      button.textContent = paused ? '▶' : 'Ⅱ'
      button.setAttribute(
        'aria-label',
        (paused ? 'Play' : 'Pause') + (panel === station ? ' station videos' : ' kitchen video'),
      )
    }
    button.onclick = () => {
      paused = !paused
      play()
    }
    watch(
      panel,
      (near, observer) => {
        if (!near) return
        for (const v of videos) v.poster = 'images/' + v.dataset.video + '.webp'
        observer.disconnect()
      },
      { rootMargin: '360px' },
    )
    watch(panel, (on) => {
      visible = on
      if (on && !paused) delay = setTimeout(play, 140)
      else play()
    })
    document.addEventListener('visibilitychange', play)
  }
}

function menuBook(view) {
  const book = $('#book'),
    section = $('#menu')
  const titles = ['Cover', ...chapters.map((c) => c[0])]
  const nav = $('.chapters div')
  nav.innerHTML = titles.map((t) => `<button>${t}</button>`).join('')
  const tabs = $$('button', nav),
    arrows = $$('.chapters>.round')
  const index = chapters
    .slice(0, 5)
    .map(
      ([name, ch], i) =>
        `<button data-chapter="${i + 1}"><b>${ch}</b>${name}<i></i>${pad(3 + i * 2)}</button>`,
    )
    .join('')
  const left = (i) => {
    const [title, ch, desc, pic] = chapters[i - 1]
    return `<div class="left-page ${i === 1 ? 'intro' : ''}">
      ${img(pic)}<b lang="zh">${i === 1 ? '鑊气' : ch}</b>
      ${i === 1 ? `<h3>Welcome to <em>The Wok</em></h3><p>Wok hei is the smoky breath a seasoned wok gives food only at full fire. Everything on these pages is cooked for it: fast, hot, and to order.</p>${index}` : `<h3>${title}</h3><p>${desc}.</p>`}
      <small>${pad(i * 2)}</small></div>`
  }
  const right = (i) => {
    if (!i)
      return `<button class="cover" data-chapter="1"><span lang="zh">鑊气</span><strong>The Wok</strong>Chinese kitchen by the sea<b>Open the menu →</b></button>`
    const [title, ch, desc, , ids] = chapters[i - 1]
    return `<div class="right-page"><div class="chapter-head"><b lang="zh">${ch}</b>
      <div><small>Chapter ${['I', 'II', 'III', 'IV', 'V', 'VI'][i - 1]}</small><h3>${title}</h3></div><i>${ch[0]}</i></div>
      <div class="squiggle"></div>
      <p>${desc}</p>
      <div class="food-list">${ids
        .map((id) => {
          const d = catalog[id]
          return `<button data-food="${id}"><span>${mark(d)}<strong>${d.name}</strong><i></i><b>${money(d.price)}</b></span>
        <span>${menuNotes[id] || d.description}</span></button>`
        })
        .join(
          '',
        )}</div><div class="key">${mark({ veg: true })} Veg &nbsp; ${mark({ veg: false })} Non-veg &nbsp; · &nbsp; ₹, taxes extra</div><small>${pad(i * 2 + 1)}</small></div>`
  }
  book.innerHTML = titles
    .map(
      (_, i) =>
        `<div class="sheet"><div class="front">${right(i)}</div>${i < chapters.length ? `<div class="back">${left(i + 1)}</div>` : ''}</div>`,
    )
    .join('')
  const pages = $$('.sheet', book)
  let current = 0,
    previous = -1,
    layout
  function go(i) {
    if (i < 0 || i >= titles.length) return
    const span = section.offsetHeight - $('.pin', section).offsetHeight
    scrollToY(section.offsetTop + (i * span) / chapters.length)
  }
  tabs.forEach((b, i) => (b.onclick = () => go(i)))
  arrows.forEach((b, i) => (b.onclick = () => go(current + (i ? 1 : -1))))
  book.onclick = (e) => {
    const data = e.target.closest('button')?.dataset
    if (data?.food) view(data.food)
    if (data?.chapter) go(Number(data.chapter))
  }
  function move(p) {
    const value = clamp(p) * chapters.length
    const base = Math.floor(value),
      part = clamp((value - base - 0.12) / 0.76)
    const flip = part ** 2 * (3 - 2 * part)
    current = Math.round(value)
    if (previous !== current) {
      arrows[0].disabled = !current
      arrows[1].disabled = current === chapters.length
      tabs.forEach((tab, i) => pressed(tab, i === current))
      const selected = tabs[current]
      nav.scrollLeft = selected.offsetLeft - (nav.clientWidth - selected.offsetWidth) / 2
      previous = current
    }
    const key = base + ':' + flip + ':' + narrow.matches
    if (layout === key) return
    layout = key
    book.style.transform = narrow.matches ? 'none' : `translateX(${base ? 0 : -(1 - flip) * 25}%)`
    pages.forEach((page, i) => {
      const turn = i === base ? flip : i < base ? 1 : 0
      const visible =
        (i === base || (i === base + 1 && flip > 0) || (i === base - 1 && flip < 1)) &&
        (!narrow.matches || turn < 1)
      page.hidden = !visible
      if (!visible) return
      page.inert = i !== current && i !== current - 1
      page.style.zIndex = i === base ? 3 : 1
      page.style.transform =
        turn === 0
          ? 'none'
          : turn === 1
            ? 'rotateY(-180deg)'
            : `translateZ(${Math.sin(turn * Math.PI) * 18}px) rotateY(${-180 * turn}deg)`
      page.style.setProperty('--shade', 0.25 * Math.sin(turn * Math.PI))
    })
  }
  return move
}

export function initExperience(view) {
  const openStrip = gallery(),
    cocktail = reel(view),
    flip = menuBook(view)
  promos(view)
  nightStrip()
  films()
  const header = $('.nav'),
    links = $$('#links a:not(.compact)')
  const holder = $('.strips')
  const tracked = [
    ['#cocktails', cocktail.move],
    ['#menu', flip],
  ].map(([id, move]) => ({ el: $(id), move, p: NaN }))
  let positions,
    stripTop,
    stripHeight,
    frame = 0,
    last = scrollY,
    direction = 0,
    travel = 0
  function measure() {
    cocktail.measure()
    tracked.forEach((s) => {
      s.top = s.el.offsetTop
      s.span = s.el.offsetHeight - $('.pin', s.el).offsetHeight
      s.p = NaN
    })
    stripTop = holder.getBoundingClientRect().top + scrollY
    stripHeight = holder.offsetHeight
    positions = links.map((link) => ({ link, top: $(link.hash).offsetTop })).sort((a, b) => a.top - b.top)
    schedule()
  }
  function update() {
    frame = 0
    const y = scrollY,
      dy = y - last
    if (dy && Math.sign(dy) !== direction) {
      direction = Math.sign(dy)
      travel = 0
    }
    travel += Math.abs(dy)
    if (travel > 55 || y < 120) header.classList.toggle('away', direction > 0 && y > innerHeight * 0.65)
    header.classList.toggle('small', y > 90)
    const active = positions.filter((l) => l.top <= y + innerHeight * 0.38).at(-1)?.link || links[0]
    if (!active.hasAttribute('aria-current')) {
      for (const l of links) l.removeAttribute('aria-current')
      active.setAttribute('aria-current', 'location')
    }
    last = y
    openStrip(stripTop, stripHeight)
    for (const s of tracked) {
      const progress = clamp((y - s.top) / s.span)
      const target = s.el.id === 'cocktails' ? clamp((progress - 0.05) / 0.9) : progress
      if (s.p === target) continue
      const dt = target - s.p
      if (!Number.isFinite(dt) || reduced.matches || Math.abs(dt) < 0.0003 || Math.abs(dt) > 0.45) {
        s.p = target
        s.move(s.p, 0)
      } else {
        s.p += dt * 0.18
        s.move(s.p, dt)
        schedule()
      }
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update)
  }
  addEventListener('scroll', schedule, { passive: true })
  addEventListener('resize', measure, { passive: true })
  new ResizeObserver(measure).observe($('main'))
  document.fonts.ready.then(measure)
  measure()
}
