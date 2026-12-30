import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { availableDays, localTime, validPhone } from '../js/service.js'
import { service, catalog, chapters, offers, strips, nights } from '../js/data.js'
import handler, { buildRequest } from '../api/reservations.js'

const clock = new Date('2026-01-31T16:15:00Z')
const booking = {
  guest: 'Example',
  phone: '+91 00000 00000',
  guests: 2,
  zone: 'Terrace',
  date: '2026-01-31',
  time: '22:00',
  items: [
    { id: 'bao', qty: 3 },
    { id: 'prawn', qty: 2 },
    { id: 'mango', qty: 2 },
    { id: 'dan', qty: 1 },
    { id: 'wonton', qty: 1 },
  ],
}

test('Indian local time, date rollover and exclusion of past slots', () => {
  assert.deepEqual(localTime(clock), { date: '2026-01-31', time: '21:45' })
  const days = availableDays(clock)
  assert.equal(days.length, 7)
  assert.deepEqual(days[0].slots, ['22:00'])
  assert.equal(days[1].date, '2026-02-01')
  assert.deepEqual(availableDays(new Date('2026-01-31T16:30Z'))[0].slots, [])
})
test('recomputes the reference ticket from server prices', () => {
  assert.equal(buildRequest({ ...booking, total: 0 }, clock).total, 5385)
  assert.equal(buildRequest({ ...booking, items: [] }, clock).total, 0)
})
test('rejects incorrect contact, seat, time, order and guest data', () => {
  for (const change of [
    { phone: '123' },
    { guest: ' ' },
    { zone: 'Beach' },
    { guests: 21 },
    { guests: 0 },
    { guests: 1.2 },
    { time: '21:30' },
    { date: '2026-03-05' },
    { items: [null] },
    { items: [{ id: 'constructor', qty: 1 }] },
    { items: [{ id: 'dan', qty: -5 }] },
    {
      items: [
        { id: 'bao', qty: 1 },
        { id: 'bao', qty: 1 },
      ],
    },
  ])
    assert.equal(buildRequest({ ...booking, ...change }, clock), null)
  assert(!validPhone('abc12345678'))
})
test('draft mode, successful webhook, upstream failure and bad method', async (t) => {
  const data = { ...booking, date: availableDays()[1].date }
  const req = { method: 'POST', headers: { 'content-type': 'application/json' }, body: data }
  const res = {
    setHeader() {},
    end(s) {
      this.body = JSON.parse(s)
    },
  }
  const env = { ...process.env }
  delete process.env.RESERVATION_WEBHOOK_URL
  delete process.env.RESERVATION_WEBHOOK_TOKEN
  t.after(() => {
    delete process.env.RESERVATION_WEBHOOK_URL
    Object.assign(process.env, env)
  })
  await handler(req, res)
  assert.equal(res.body.draft, true)
  process.env.RESERVATION_WEBHOOK_URL = 'https://example.invalid/booking'
  const mock = t.mock.method(globalThis, 'fetch', async () => ({ ok: true }))
  await handler(req, res)
  assert.equal(res.body.sent, true)
  assert.equal(JSON.parse(mock.mock.calls[0].arguments[1].body).total, 5385)
  mock.mock.mockImplementation(async () => ({ ok: false }))
  await handler(req, res)
  assert.equal(res.statusCode, 502)
  await handler({ ...req, method: 'GET' }, res)
  assert.equal(res.statusCode, 405)
})
test('catalog and local assets are consistent', () => {
  for (const [, , , , ids] of chapters) for (const id of ids) assert(catalog[id])
  for (const offer of offers) assert(catalog[offer.at(-1)])
  for (const image of [
    ...Object.values(catalog).map((d) => d.img),
    ...service.zones.map((z) => z[1]),
    ...strips.map((s) => s[1]),
    ...nights.map((n) => n[3]),
  ]) {
    assert(existsSync('images/' + image + '.webp'), image)
  }
  JSON.parse(readFileSync('vercel.json'))
})
