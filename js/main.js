import { $, $$, pad, money, mod, mark, img, spices, narrow, pop, show, pressed } from './ui.js'
import { dishes, categories, combos, catalog, ticker } from './data.js'
import { initExperience } from './experience.js'
import { initBooking } from './booking.js'

const menu = $('#hamburger')
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open))
  $('.nav').classList.toggle('expanded', open)
}
menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true')
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) toggleMenu(false)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') toggleMenu(false)
})
$('.ticker div').innerHTML = ('<span>' + ticker.map((t) => t + ' <b>✦</b> ').join('') + '</span>').repeat(4)

const order = new Map()
const summary = () => {
  const lines = [...order].map(([id, qty]) => ({ ...catalog[id], qty }))
  return { lines, total: lines.reduce((sum, d) => sum + d.qty * d.price, 0) }
}
const updateBooking = initBooking(summary)
let category = 0
const detail = $('#detail')
function view(id) {
  const d = catalog[id]
  const isPlate = !!d.spices
  show(
    detail,
    `<div class="detail-photo ${isPlate ? 'linen' : ''}">${img(d.img, d.name)}${isPlate ? spices(d.spices) : ''}</div>
  <div class="detail-copy"><div class="eyebrow">${categories[d.group] || d.tag || 'At the bar'}</div>
  <h2 id="detail-title">${d.name}</h2><p>${d.description}</p>
  <div class="price">${mark(d)} ${money(d.price)}</div>
  <button class="btn gold" id="add-dish">Add to my table <b class="arrow">+</b></button>
  <a href="#table" class="text-btn">View my table →</a></div>`,
  )
  $('#add-dish').onclick = () => {
    if (d.group !== undefined && d.group !== category) selectGroup(d.group)
    change(id, 1)
    detail.close()
    const link = document.createElement('a')
    link.className = 'toast'
    link.href = '#table'
    link.textContent = d.name + ' added · View table →'
    $('.toast')?.remove()
    document.body.append(link)
    const dismiss = () => {
      link.remove()
      window.removeEventListener('scroll', dismiss)
    }
    link.onclick = dismiss
    window.addEventListener('scroll', dismiss, { once: true, passive: true })
    setTimeout(dismiss, 3200)
  }
  $('a', detail).onclick = () => detail.close()
}

function spinner() {
  const ring = dishes.slice(0, 8),
    dinner = $('#dinner'),
    wheel = $('#wheel')
  let position = 2,
    drag = null,
    moved = false
  const plates = ring.map((d, i) => {
    const el = document.createElement('button')
    el.className = 'plate'
    el.setAttribute('aria-label', d.name)
    el.innerHTML = `<img src="images/${d.img}${i === 2 || i === 3 ? '' : '-sm'}.webp" alt="" draggable="false" decoding="async" fetchpriority="${i === 2 ? 'high' : 'low'}">`
    el.onclick = (e) => {
      if (moved && e.detail) return
      const delta = mod(i - position + 4, 8) - 4
      if (!delta) view(d.id)
      else set(position + delta)
    }
    wheel.append(el)
    const dot = document.createElement('button')
    dot.setAttribute('aria-label', 'Show ' + d.name)
    dot.onclick = () => set(position + mod(i - position + 4, 8) - 4)
    $('#dots').append(dot)
    return el
  })
  function arrange() {
    plates.forEach((button, i) => {
      const angle = (((narrow.matches ? -90 : -141.8) + (i - 2) * 45) * Math.PI) / 180
      const radius = narrow.matches ? 32 : 32.1
      button.style.left = 50 + Math.cos(angle) * radius + '%'
      button.style.top = 50 + Math.sin(angle) * radius + '%'
    })
  }
  function turn(value) {
    const deg = (2 - value) * 45
    wheel.style.transform = `rotate(${deg}deg)`
    for (const el of plates) el.style.transform = `translate(-50%,-50%) rotate(${-deg}deg)`
  }
  function set(value) {
    const i = mod(value, 8),
      d = ring[i]
    if (position !== value) pop($('.hero-info'))
    position = value
    turn(value)
    plates.forEach((button, n) => {
      const active = n === i
      button.classList.toggle('active', active)
      button.tabIndex = active ? 0 : -1
      if ([0, 1, 7].includes(mod(n - i, 8)) && (active || value !== 2 || n === 3)) {
        const image = $('img', button)
        if (image.src.endsWith('-sm.webp')) {
          const big = new Image()
          big.src = `images/${ring[n].img}.webp`
          big
            .decode()
            .then(() => (image.src = big.src))
            .catch(() => {})
        }
      }
    })
    $$('#dots button').forEach((dot, n) => pressed(dot, n === i))
    $('#dish-num').textContent = pad(i + 1)
    $('#dish-cat').textContent = categories[d.group]
    $('h1').innerHTML = d.first + ' <em>' + d.last + '</em>'
    $('#dish-text').textContent = d.description
    $('#dish-price').textContent = money(d.price)
    $('.price .food-mark').classList.toggle('veg', d.veg)
    $('#view-dish').onclick = () => view(d.id)
  }
  $('#prev').onclick = () => set(position - 1)
  $('#next').onclick = () => set(position + 1)
  document.addEventListener('keydown', (e) => {
    if ($('dialog[open]') || scrollY > innerHeight * 0.6 || !['ArrowRight', 'ArrowLeft'].includes(e.key))
      return
    e.preventDefault()
    set(position + (e.key === 'ArrowRight' ? 1 : -1))
  })
  dinner.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    moved = false
    drag = { start: e.clientX, distance: 0, scale: dinner.clientWidth * 0.2 }
  }
  dinner.onpointermove = (e) => {
    if (!drag || !e.isPrimary) return
    const delta = drag.start - e.clientX
    if (!moved && Math.abs(delta) < 5) return
    moved = true
    dinner.setPointerCapture(e.pointerId)
    dinner.classList.add('dragging')
    drag.distance = delta / drag.scale
    turn(position + drag.distance)
  }
  dinner.onpointerup = dinner.onpointercancel = (e) => {
    if (!drag || !e.isPrimary) return
    dinner.classList.remove('dragging')
    const delta = drag.distance
    drag = null
    if (moved)
      set(
        position + (Math.abs(delta) > 0.14 ? Math.sign(delta) * Math.max(1, Math.round(Math.abs(delta))) : 0),
      )
  }
  narrow.addEventListener('change', arrange)
  arrange()
  set(position)
}

function change(id, delta) {
  const qty = (order.get(id) || 0) + delta
  if (qty > 0) order.set(id, Math.min(qty, 99))
  else order.delete(id)
  drawOrder(id)
}
function drawOrder(changed) {
  const { lines, total } = summary()
  const count = lines.reduce((sum, d) => sum + d.qty, 0)
  $('#item-count').textContent = `— ${count} item${count === 1 ? '' : 's'}`
  $('#clear').disabled = !count
  $('#total').textContent = money(total)
  $('.ticket-foot a').firstChild.textContent = count ? 'Order with my booking ' : 'Book a table '
  $('#items').innerHTML =
    lines
      .map(
        (d) => `<div class="line">
    <span>${d.qty > 1 ? '<b>' + d.qty + ' × </b>' : ''}${d.name}</span><strong>${money(d.price * d.qty)}</strong>
    <button class="round" aria-label="Remove one ${d.name}" data-id="${d.id}">−</button></div>`,
      )
      .join('') || '<p>Tap + beside a dish to add it to your table.</p>'
  for (const button of $$('#items button')) button.onclick = () => change(button.dataset.id, -1)
  for (const el of $$('#choices [data-count]')) {
    const n = order.get(el.dataset.count)
    el.textContent = n || ''
    el.closest('.dish-row').classList.toggle('ordered', !!n)
  }
  const placed = $('#placed')
  const num = lines.length
  const size =
    num === 1
      ? 45
      : num < 5
        ? 35
        : num < 7
          ? 28
          : num <= 9
            ? 23
            : Math.min(20, 82 / Math.ceil(Math.sqrt(num)))
  const columns = Math.ceil(Math.sqrt(num))
  for (const el of $$('.on-table', placed)) if (!order.has(el.dataset.id)) el.remove()
  placed.classList.toggle('empty', !num)
  lines.forEach((d, i) => {
    const angle = (i * Math.PI * 2) / num - Math.PI / 2
    const radius = num === 1 ? 0 : num === 2 ? 22 : num < 6 ? 28 : 34
    const x = num > 9 ? 50 + ((i % columns) - (columns - 1) / 2) * size : 50 + radius * Math.cos(angle)
    const y =
      num > 9
        ? 50 + (Math.floor(i / columns) - (Math.ceil(num / columns) - 1) / 2) * size
        : 50 + radius * Math.sin(angle)
    let el = $(`[data-id="${d.id}"]`, placed)
    if (!el) {
      el = document.createElement('button')
      el.className = 'on-table'
      el.dataset.id = d.id
      el.innerHTML = img(d.img, d.name) + '<b></b>'
      el.onclick = () => view(d.id)
      placed.append(el)
    }
    el.style.cssText = `left:${x}%;top:${y}%;width:${size}%`
    $('b', el).textContent = d.qty > 1 ? '× ' + d.qty : ''
    if (d.id === changed) pop($('b', el))
  })
  updateBooking()
}
function selectGroup(i) {
  category = i
  $$('.categories button').forEach((b, n) => pressed(b, n === i))
  const list = $('#choices')
  list.innerHTML = dishes
    .filter((d) => d.group === i)
    .map(
      (d) => `<div class="dish-row" data-id="${d.id}">
    <button class="read-dish"><span>${img(d.img + '-sm')}<b data-count="${d.id}">${order.get(d.id) || ''}</b></span>
    <span><strong>${d.name} ${mark(d)}</strong><span class="desc">${d.description}</span></span></button>
    <strong>${money(d.price)}</strong><button class="round" aria-label="Add ${d.name}">+</button></div>`,
    )
    .join('')
  for (const row of $$('.dish-row')) {
    const { id } = row.dataset
    row.classList.toggle('ordered', order.has(id))
    $('.read-dish', row).onclick = () => view(id)
    $('.round', row).onclick = () => change(id, 1)
  }
  list.scrollTop = 0
  pop(list)
}
$('.categories').innerHTML = categories.map((c) => `<button>${c}</button>`).join('')
$$('.categories button').forEach((b, i) => (b.onclick = () => selectGroup(i)))
$('#clear').onclick = () => {
  order.clear()
  drawOrder()
}
$('#combos').innerHTML = combos
  .map(
    (c) => `<button class="combo">
  <span class="combo-photo">${img(c.img)}<b>${c.tag}</b><b>${c.type}</b><span>${c.rating} ★ &nbsp; | &nbsp; ${c.votes}</span></span>
  <span class="combo-copy"><strong>${c.name}</strong>${c.description}
    <span><del>${money(c.was)}</del> ${money(c.price)} <small>Save ${money(c.was - c.price)}</small></span>
  </span></button>`,
  )
  .join('')
$$('.combo').forEach((b, i) => (b.onclick = () => view(combos[i].id)))
spinner()
selectGroup(0)
drawOrder()
initExperience(view)
