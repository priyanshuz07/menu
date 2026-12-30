export const $ = (s, root = document) => root.querySelector(s)
export const $$ = (s, root = document) => [...root.querySelectorAll(s)]
export const money = (n) => '₹' + n.toLocaleString('en-IN')
export const pad = (n) => String(n).padStart(2, '0')
export const mod = (n, count) => ((n % count) + count) % count
export const clamp = (n, max = 1, min = 0) => Math.min(max, Math.max(min, n))
export const reduced = matchMedia('(prefers-reduced-motion: reduce)')
export const narrow = matchMedia('(max-width: 760px)')
export const closeButton = '<button aria-label="Close" class="round close" autofocus>×</button>'
export const mark = (item) =>
  item.veg === undefined
    ? ''
    : `<i class="food-mark ${item.veg ? 'veg' : ''}" aria-label="${item.veg ? 'Vegetarian' : 'Non-vegetarian'}"></i>`
export const img = (id, alt = '', cls = '') =>
  `<img class="${cls}" alt="${alt}" loading="lazy" decoding="async" src="images/${id}.webp">`
export const spices = (ids) =>
  ids
    .map(
      (n) => `<i class="spice" style="background-position:${(n % 3) * 50}% ${Math.floor(n / 3) * 50}%"></i>`,
    )
    .join('')
export function watch(el, cb, options) {
  const observer = new IntersectionObserver(([entry]) => cb(entry.isIntersecting, observer), options)
  observer.observe(el)
}
export function pressed(el, on) {
  el.setAttribute('aria-pressed', String(on))
}
export function scrollToY(top) {
  window.scrollTo({ top, behavior: reduced.matches ? 'instant' : 'smooth' })
}
export function pop(el) {
  if (!reduced.matches)
    el.animate(
      [
        { opacity: 0.4, transform: 'translateY(10px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 280, easing: 'ease-out' },
    )
}
export function show(dialog, html) {
  dialog.innerHTML = closeButton + html
  $('.close', dialog).onclick = () => dialog.close()
  dialog.onclick = (e) => {
    if (e.target !== dialog) return
    const { left, right, top, bottom } = dialog.getBoundingClientRect()
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) dialog.close()
  }
  dialog.showModal()
}
