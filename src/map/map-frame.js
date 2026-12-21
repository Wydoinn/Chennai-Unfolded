// Fit into the unobstructed part of the map. The sheet sits below the map on
// phones and beside it on a landscape screen. Measure it in the current language.
export function mapFrame(container) {
  const shell = container.parentElement
  const { clientWidth: w, clientHeight: h } = container
  const card = shell.querySelector('.map-card')
  const tools = shell.querySelector('.map-tools')
  const header = shell.querySelector('.map-top')
  const status = shell.querySelector('.map-status')
  const side = w > 820 || (w > h && h < 500)
  const left = side ? Math.min(card.offsetLeft + card.offsetWidth + 28, w * 0.46) : 28
  const right = Math.min(w - tools.offsetLeft + 26, w * 0.29)
  const bottom = side ? 50 : Math.min(h * 0.46, h - card.offsetTop + 25)
  const top = Math.min(
    h * 0.36,
    Math.max(
      header.offsetTop + header.offsetHeight,
      status.textContent ? status.offsetTop + status.offsetHeight : 0,
    ) + 32,
  )
  return { top, bottom, left, right }
}
