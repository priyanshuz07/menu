import { service } from './data.js'

export function localTime(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: service.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(now)
  const values = Object.fromEntries(parts.map((p) => [p.type, p.value]))
  return {
    date: values.year + '-' + values.month + '-' + values.day,
    time: values.hour + ':' + values.minute,
  }
}

export function availableDays(now = new Date()) {
  const { date, time } = localTime(now)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(date + 'T12:00:00Z')
    d.setUTCDate(d.getUTCDate() + i)
    const slots = service.closedDays.includes(d.getUTCDay())
      ? []
      : service.slots.filter((t) => t >= service.opens && t < service.closes && (i > 0 || t > time))
    return { date: d.toISOString().slice(0, 10), slots }
  })
}
export function validPhone(phone) {
  return (
    typeof phone === 'string' &&
    /^\+?[\d ()-]{7,23}$/.test(phone) &&
    /^\d{7,15}$/.test(phone.replace(/\D/g, ''))
  )
}
