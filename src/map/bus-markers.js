import { t, icon, lang } from '../shared/ui.js'

// Give the best connected stops first choice of screen space. The anchor
// stays at a real stop as the user zooms and the group breaks apart.
export function busOrder(list) {
  return list
    .map((p) => ({ p, services: new Set(p.stop.routes.map((r) => r.en)).size }))
    .sort((a, b) => b.services - a.services)
    .map(({ p }) => p)
}

export function groupStops(order, project, width, height, blocked, active) {
  const groups = []
  const visible = []
  const margin = 23
  for (const p of order) {
    const { x, y } = project(p)
    if (x < margin || y < margin || x > width - margin || y > height - margin) continue
    if (
      p !== active &&
      blocked.some(
        (r) => x > r.left - margin && x < r.right + margin && y > r.top - margin && y < r.bottom + margin,
      )
    )
      continue
    const point = { p, x, y }
    if (p === active) visible.unshift(point)
    else visible.push(point)
  }
  // Keep groups separated on a phone and across a wide desktop. At street
  // scale, shrink the grouping radius so opposite kerbs separate sooner.
  const spacing = Math.max(52, Math.min(Math.sqrt(width * height) / 5.8, 126, 52 + visible.length / 4))
  for (const { p, x, y } of visible) {
    let closest,
      distance = spacing ** 2
    for (const group of groups) {
      const d = (x - group.x) ** 2 + (y - group.y) ** 2
      if (d < distance) {
        closest = group
        distance = d
      }
    }
    if (closest) {
      closest.items.push(p)
      closest.spread = Math.max(closest.spread, distance)
    } else groups.push({ p, x, y, items: [p], spread: 0 })
  }
  return groups
}

export function busMarkers(canvas, order, project, active, maxZoom, zoom, choose, select) {
  const rect = canvas.getBoundingClientRect()
  const blocked = [
    ...canvas.parentElement.querySelectorAll(
      '.map-top,.map-tools,.map-card,.map-status:not(:empty),.attributes',
    ),
  ].map((el) => {
    const r = el.getBoundingClientRect()
    return {
      left: r.left - rect.left,
      right: r.right - rect.left,
      top: r.top - rect.top,
      bottom: r.bottom - rect.top,
    }
  })
  const groups = groupStops(order, project, rect.width, rect.height, blocked, active)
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
