import { $, $$, money, show, pressed, img } from './ui.js'
import { service } from './data.js'
import { availableDays, localTime, validPhone } from './service.js'

function dayName(date, args = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return new Date(date + 'T12:00:00Z').toLocaleDateString('en-GB', { ...args, timeZone: 'UTC' })
}

export function initBooking(summary) {
  const form = $('#reservation'),
    msg = $('#form-message'),
    guests = $('.stepper output')
  const zoneNames = service.zones.map((z) => z[0])
  const floor = $('#floor')
  let zone = 1,
    days,
    date,
    time,
    angle = -15
  const slotButtons = (el, values, action) => {
    $(el).innerHTML = values.map((value) => `<button type="button">${value}</button>`).join('')
    $$('button', $(el)).forEach((b, i) => (b.onclick = () => action(i)))
  }
  function render() {
    const { lines, total } = summary()
    $('.stepper button').disabled = guests.value <= 1
    $('.stepper button:last-child').disabled = guests.value >= 20
    $$('.zones button').forEach((b, i) => pressed(b, i === zone))
    $$('.dates button').forEach((b, i) => pressed(b, date === days[i].date))
    $$('.times button').forEach((b) => pressed(b, b.textContent === time))
    const photo = $('.booking-photo img')
    const filename = 'images/' + service.zones[zone][1] + '.webp'
    if (photo.getAttribute('src') !== filename) photo.src = filename
    $('#summary').innerHTML = `<strong>${dayName(date)} · ${time}</strong>
      <span>${guests.value} guest${guests.value === '1' ? '' : 's'} · ${zoneNames[zone]}</span>`
    $('#preorder').innerHTML = lines.length
      ? `<a href="#table"><strong>Pre-order · ${money(total)} &nbsp; ↗</strong>
      <span>${lines.map((d) => d.qty + ' × ' + d.name).join(', ')}</span></a>`
      : ''
    msg.textContent = ''
  }
  function pickDay(i) {
    date = days[i].date
    const slots = days[i].slots
    if (!slots.includes(time)) time = slots.includes('19:30') ? '19:30' : slots[0]
    slotButtons('.times', slots, (index) => {
      time = slots[index]
      render()
    })
    render()
  }
  function refresh() {
    days = availableDays()
    updateHours()
    renderDates()
  }
  function updateHours() {
    const clock = localTime()
    const open = !service.closedDays.includes(new Date(clock.date + 'T12:00Z').getUTCDay())
    const now = open && clock.time >= service.opens && clock.time < service.closes
    $('.status').textContent = now
      ? 'Open now · Until ' + service.closes
      : (open && clock.time < service.opens
          ? 'Opens today · '
          : 'Next opening · ' +
            dayName((days.slice(1).find((d) => d.slots.length) || days[0]).date, { weekday: 'short' }) +
            ' ') + service.opens
  }
  function renderDates() {
    slotButtons(
      '.dates',
      days.map(
        (d, i) => `<span>${i ? dayName(d.date, { weekday: 'short' }) : 'Today'}</span>${d.date.slice(-2)}`,
      ),
      pickDay,
    )
    $$('.dates button').forEach((b, i) => {
      b.disabled = !days[i].slots.length
      b.setAttribute('aria-label', dayName(days[i].date))
    })
    const selected = days.findIndex((d) => d.date === date && d.slots.length)
    pickDay(selected < 0 ? days.findIndex((d) => d.slots.length) : selected)
  }
  slotButtons(
    '.zones',
    service.zones.map(([name, pic]) => img(pic) + name),
    (i) => {
      zone = i
      render()
    },
  )
  $$('.stepper button').forEach(
    (b, i) =>
      (b.onclick = () => {
        guests.value = Number(guests.value) + (i ? 1 : -1)
        render()
      }),
  )
  refresh()
  setInterval(() => {
    if (JSON.stringify(days) !== JSON.stringify(availableDays())) refresh()
    else updateHours()
  }, 60000)

  function plan() {
    let choice = zone
    show(
      floor,
      `<div class="eyebrow center">The Wok · Seating</div>
      <h2 id="floor-title">Pick your seat</h2>
      <div class="room"><div class="floor-map">
        <span>Sea view</span>
        ${zoneNames.map((name, i) => `<button aria-label="${name}" data-zone="${i}"><i></i><i></i><strong>${name}</strong></button>`).join('')}
      </div></div>
      <div class="rotation"><button class="round" aria-label="Rotate left">↶</button><strong></strong><button class="round" aria-label="Rotate right">↷</button></div>
      <button class="btn gold">Choose this area →</button>`,
    )
    const map = $('.floor-map')
    function draw() {
      map.style.transform = `rotateX(49deg) rotateZ(${angle}deg)`
      map.style.setProperty('--back', -angle + 'deg')
      $$('.floor-map button').forEach((b, i) => pressed(b, i === choice))
      $('.rotation strong').textContent = zoneNames[choice]
    }
    $$('.floor-map button').forEach(
      (b, i) =>
        (b.onclick = () => {
          choice = i
          draw()
        }),
    )
    $$('.rotation button').forEach(
      (b, i) =>
        (b.onclick = () => {
          angle += i ? 45 : -45
          draw()
        }),
    )
    $('.gold', floor).onclick = () => {
      zone = choice
      floor.close()
      render()
      $('#booking').scrollIntoView({ block: 'start' })
    }
    draw()
  }
  $$('[data-floor]').forEach((b) => (b.onclick = plan))

  const phone = form.elements.phone,
    guest = form.elements.guest
  phone.oninput = () =>
    phone.setCustomValidity(validPhone(phone.value) ? '' : 'Enter a phone number with 7 to 15 digits.')
  guest.oninput = () => guest.setCustomValidity(guest.value.trim() ? '' : 'Please enter your name.')
  form.onsubmit = async (e) => {
    e.preventDefault()
    phone.oninput()
    guest.oninput()
    if (!form.reportValidity()) return
    if (!availableDays().some((d) => d.date === date && d.slots.includes(time))) {
      refresh()
      msg.textContent = 'That time has passed. Please review your new time.'
      return
    }
    const { lines, total } = summary()
    const data = {
      guest: guest.value.trim(),
      phone: phone.value.trim(),
      date,
      time,
      zone: zoneNames[zone],
      guests: Number(guests.value),
      items: lines.map(({ id, qty }) => ({ id, qty })),
    }
    const text = [
      'The Wok · Table request',
      data.guest + ' · ' + data.phone,
      dayName(date) + ' · ' + time,
      data.guests + ' guest(s) · ' + data.zone,
      ...lines.map((d) => d.qty + ' × ' + d.name),
      ...(total ? ['Pre-order ' + money(total)] : []),
    ].join('\n')
    const submit = $('[type="submit"]', form)
    submit.disabled = true
    msg.textContent = 'Preparing your request…'
    try {
      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(12500),
      })
      const draft = [404, 405, 501].includes(res.status)
      const result = draft ? { draft: true } : await res.json()
      if (!draft && (!res.ok || (!result.sent && !result.draft))) throw new Error('Request failed')
      msg.textContent = ''
      const receipt = $('#receipt')
      show(
        receipt,
        `<div class="eyebrow">The Wok</div>
        <h2 id="receipt-title">${result.sent ? 'Requested' : 'Request ready'}</h2>
        <p>${result.sent ? 'Your request was sent. Please wait for confirmation from the restaurant.' : 'Online reservations are not connected. Nothing has been sent. Copy these details to share with the restaurant.'}</p>
        <pre></pre><button class="btn gold">Copy details</button>`,
      )
      $('pre', receipt).textContent = text
      $('.gold', receipt).onclick = async (e) => {
        const button = e.currentTarget
        try {
          await navigator.clipboard.writeText(text)
          button.textContent = 'Copied ✓'
        } catch {
          window.getSelection().selectAllChildren($('pre', receipt))
          button.textContent = 'Select & copy'
        }
      }
    } catch {
      msg.textContent = 'Delivery could not be verified. Please check with the restaurant before retrying.'
    } finally {
      submit.disabled = false
    }
  }
  return render
}
