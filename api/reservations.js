import { availableDays, validPhone } from '../js/service.js'
import { service, catalog } from '../js/data.js'

export function buildRequest(data, now = new Date()) {
  if (
    !data ||
    typeof data.guest !== 'string' ||
    !data.guest.trim() ||
    data.guest.length > 70 ||
    !validPhone(data.phone) ||
    !Number.isInteger(data.guests) ||
    data.guests < 1 ||
    data.guests > 20 ||
    !service.zones.some(([zone]) => zone === data.zone) ||
    !availableDays(now).some((d) => d.date === data.date && d.slots.includes(data.time)) ||
    !Array.isArray(data.items) ||
    data.items.length > Object.keys(catalog).length
  )
    return null
  const ids = new Set(),
    items = []
  for (const row of data.items) {
    if (
      !row ||
      typeof row.id !== 'string' ||
      !Object.hasOwn(catalog, row.id) ||
      ids.has(row.id) ||
      !Number.isInteger(row.qty) ||
      row.qty < 1 ||
      row.qty > 99
    )
      return null
    ids.add(row.id)
    const { id, name, price } = catalog[row.id]
    items.push({ id, name, price, qty: row.qty })
  }
  return {
    guest: data.guest.trim(),
    phone: data.phone,
    guests: data.guests,
    date: data.date,
    time: data.time,
    timeZone: service.timeZone,
    zone: data.zone,
    items,
    currency: 'INR',
    total: items.reduce((sum, d) => sum + d.price * d.qty, 0),
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Type', 'application/json')
  function send(status, body) {
    res.statusCode = status
    res.end(JSON.stringify(body))
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return send(405, { error: 'Use POST' })
  }
  if (
    !req.headers['content-type']?.startsWith('application/json') ||
    req.headers['sec-fetch-site'] === 'cross-site'
  )
    return send(403, { error: 'Bad origin or content type' })
  if (Number(req.headers['content-length']) > 8192) return send(413, { error: 'Too large' })
  const booking = buildRequest(req.body)
  if (!booking) return send(400, { error: 'Invalid reservation details' })
  const url = process.env.RESERVATION_WEBHOOK_URL
  if (!url) return send(200, { draft: true })
  try {
    if (new URL(url).protocol !== 'https:') throw Error('HTTPS required')
    const headers = { 'Content-Type': 'application/json' }
    const token = process.env.RESERVATION_WEBHOOK_TOKEN
    if (token) headers.Authorization = 'Bearer ' + token
    const result = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(booking),
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    })
    if (!result.ok) throw Error('Delivery error')
    send(200, { sent: true })
  } catch {
    send(502, { error: 'Could not verify delivery' })
  }
}
