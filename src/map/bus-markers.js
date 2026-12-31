import { groupMarkers, markerBounds } from './clusters.js'
import { t, icon, lang } from '../shared/ui.js'

export { groupMarkers as groupStops }

// Give the best connected stops first choice of screen space. The anchor
// stays at a real stop as the user zooms and the group breaks apart.
export function busOrder(list) {
  return list
    .map((p) => ({ p, services: new Set(p.stop.routes.map((r) => r.en)).size }))
    .sort((a, b) => b.services - a.services)
    .map(({ p }) => p)
}

export function busMarkers(canvas, order, project, active, maxZoom, zoom, choose, select) {
  const { rect, blocked } = markerBounds(canvas)
  const groups = groupMarkers(order, project, rect.width, rect.height, blocked, active)
  const offline = canvas.parentElement.classList.contains('offline-map')
  const occupied = [
    ...blocked,
    ...groups.map(({ x, y }) => ({ left: x - 25, right: x + 25, top: y - 25, bottom: y + 25 })),
  ]
  let labels = offline && rect.height > 350 ? 5 : 0
  for (const group of groups) {
    const { p, items, spread } = group
    const count = items.length
    const single = count === 1
    const expand = !maxZoom && count > 6 && spread > 16
    const label = p[lang].name
    const action = expand ? t('Zoom in', 'பெரிதாக்கு') : t('Choose a stop', 'நிறுத்தத்தைத் தேர்ந்தெடுக்கவும்')
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'pin bus-marker' + (single ? '' : ' cluster') + (p === active ? ' chosen' : '')
    button.dataset.pin = p.id
    button.dataset.count = count
    if (p === active) button.setAttribute('aria-current', 'location')
    if (single) {
      button.innerHTML = icon('BusFront', 18)
      button.title = label + ' · ' + p.id
    } else {
      button.textContent = count.toLocaleString('en-IN')
      button.title =
        button.textContent + ' ' + t('boarding points', 'ஏறும் இடங்கள்') + ' · ' + label + ' · ' + action
    }
    // Keep the visible count and stop name together for speech controls.
    button.setAttribute(
      'aria-label',
      single
        ? button.title
        : button.textContent + ' ' + label + ' · ' + t('Boarding points', 'ஏறும் இடங்கள்') + ' · ' + action,
    )
    const tip = document.createElement('span')
    tip.className = 'pin-name'
    tip.textContent = label
    // The offline basemap has no locality labels. Give a few anchor stops
    // permanent captions only where they fit clear of pins and controls.
    if (labels && label.length <= 24) {
      const { x, y } = group
      const half = Math.min(94, 14 + label.length * (lang === 'ta' ? 6 : 4))
      const left = x - half,
        right = x + half,
        top = y + 27,
        bottom = y + 52
      if (
        left > 3 &&
        right < rect.width - 3 &&
        bottom < rect.height &&
        !occupied.some((r) => left < r.right && right > r.left && top < r.bottom && bottom > r.top)
      ) {
        tip.className = 'bus-caption'
        tip.style.maxWidth = half * 2 + 'px'
        occupied.push({ left, right, top, bottom })
        labels--
      }
    }
    button.append(' ', tip)
    button.onclick = () => {
      if (single) select(p)
      else if (expand) zoom(p)
      else choose(items)
    }
    group.button = button
  }
  return groups
}
