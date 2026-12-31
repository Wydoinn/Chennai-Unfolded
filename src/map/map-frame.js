// Fit into the unobstructed part of the map. The sheet sits below the map on
// phones and beside it on a landscape screen. Measure it in the current language.
export function mapFrame(container) {
  const shell = container.parentElement
  const { clientWidth: w, clientHeight: h } = container
  const card = shell.querySelector('.map-card')
  const tools = shell.querySelector('.map-tools')
  const header = shell.querySelector('.map-top')
  const status = shell.querySelector('.map-status')
  // On short phones, fit the bus network in the space between the two
  // columns of controls instead of squeezing it below the search bar.
  if (shell.classList.contains('bus-overview') && w > h && h < 500) {
    const left =
      Math.max(
        header.offsetLeft + header.offsetWidth,
        card.offsetLeft + card.offsetWidth,
        status.textContent ? status.offsetLeft + status.offsetWidth : 0,
      ) + 26
    const right = w - tools.offsetLeft + 26
    if (w - left - right > 52) return { left, right, top: 26, bottom: 50 }
  }
  const side = w > 820 || (w > h && h < 500)
  const left = side ? Math.min(card.offsetLeft + card.offsetWidth + 28, w * 0.46) : 28
  const right = Math.min(w - tools.offsetLeft + 26, w * 0.29)
  const top = Math.min(
    h * 0.36,
    Math.max(
      header.offsetTop + header.offsetHeight,
      status.textContent ? status.offsetTop + status.offsetHeight : 0,
    ) + 32,
  )
  // Tall selected cards may occupy more than half of a small screen.
  const bottom = side ? 50 : Math.min(h - top - 32, h - card.offsetTop + 28)
  return { top, bottom, left, right }
}
