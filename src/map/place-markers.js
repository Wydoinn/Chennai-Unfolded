import { t, name, icon, area, lang } from '../shared/ui.js'
import { groupMarkers, markerBounds } from './clusters.js'

export function placeMarkers(
  canvas,
  list,
  project,
  active,
  { metro, route, hubs, maxZoom, zoom, choose, select },
) {
  const { rect, blocked } = markerBounds(canvas)
  // At city scale the network already draws each station. Label only the hubs.
  const visible = hubs
    ? list.filter((p) => p === active || p.stop || [3, 13, 16, 25, 28, 40, 41, 50].includes(p.order))
    : list
  const groups = groupMarkers(visible, project, rect.width, rect.height, blocked, active, 54)
  for (const group of groups) {
    const { p, items, spread } = group
    const chosen = p === active
    const cluster = items.length > 1 && !chosen
    const el = document.createElement('button')
    el.className = 'pin' + (chosen ? ' chosen' : '') + (cluster ? ' cluster' : '')
    el.dataset.pin = p.id
    el.dataset.kind = p.category
    el.dataset.count = items.length
    if (chosen) el.setAttribute('aria-current', 'location')
    const label = metro && !p.stop ? p[lang].area : p[lang].name
    const expand = items.length > 5 && spread > 16 && !maxZoom
    if (expand) el.classList.add('zoom-in')
    const action = expand ? t('Zoom in', 'பெரிதாக்கு') : t('Choose a place', 'இடத்தைத் தேர்ந்தெடுக்கவும்')
    const groupLabel = t(' places · ', ' இடங்கள் · ') + action
    if (cluster) el.setAttribute('aria-label', items.length + groupLabel + ' · ' + label)
    else if (chosen && items.length > 1)
      el.setAttribute('aria-label', label + ' +' + (items.length - 1) + groupLabel)
    else if (metro) el.setAttribute('aria-label', label + ' · ' + p[lang].name)
    else if (route.length && !chosen) el.setAttribute('aria-label', list.indexOf(p) + 1 + ' ' + label)
    else el.setAttribute('aria-label', label)
    el.title = items
      .slice(0, 5)
      .map((p) => p[lang].name)
      .join(' · ')
    el.innerHTML = chosen
      ? icon('MapPin', 19) + `<span>${metro && !p.stop ? area(p) : name(p)}</span>`
      : cluster
        ? String(items.length)
        : route.length
          ? String(list.indexOf(p) + 1)
          : icon(
              {
                coast: 'Waves',
                heritage: 'Landmark',
                nature: 'Trees',
                culture: 'Feather',
                transit: 'TrainFront',
                food: 'MapPin',
                markets: 'ShoppingBag',
                metro: 'TrainFront',
              }[p.category],
              17,
            )
    if (chosen && items.length > 1) {
      const badge = document.createElement('b')
      badge.textContent = '+' + (items.length - 1)
      el.append(badge)
    } else if (cluster || (!chosen && !metro)) {
      const tip = document.createElement('span')
      tip.textContent = cluster ? groupLabel : label
      tip.className = 'pin-name'
      el.append(tip)
    }
    if (metro && !p.stop && !chosen && hubs && !cluster) {
      el.classList.add('hub')
      const label = document.createElement('span')
      label.textContent = p[lang].area
      el.append(label)
    }

    el.onclick = () => {
      if (items.length === 1) select(p)
      else if (expand) zoom(p)
      else choose(items)
    }
    group.button = el
  }
  return groups
}

// Keep the selected place legible near the edge of a fitted route. The
// photo card still identifies it when there is no room for a separate label.
export function positionLabel(canvas, groups) {
  const label = canvas.querySelector('.pin.chosen:not(.bus-marker) span')
  if (!label) return
  const { blocked: controls, rect } = markerBounds(canvas)
  const { x, y } = groups[0]
  const w = label.offsetWidth,
    h = label.offsetHeight
  const centered = Math.max(6, Math.min(x - w / 2, rect.width - w - 6))
  const sides = [
    [x - 30 - w, y - h / 2],
    [x + (groups[0].items.length > 1 ? 54 : 30), y - h / 2],
  ]
  const options = [[centered, y - h - 29], [centered, y + 33], ...sides]
  let best = Infinity
  for (const [l, t] of options) {
    if (l < 4 || t < 4 || l + w > rect.width - 4 || t + h > rect.height - 4) continue
    if (controls.some((r) => l < r.right + 3 && l + w > r.left - 3 && t < r.bottom + 3 && t + h > r.top - 3))
      continue
    const hits = groups
      .slice(1)
      .filter((pt) => pt.x > l - 22 && pt.x < l + w + 22 && pt.y > t - 22 && pt.y < t + h + 22).length
    if (hits >= best) continue
    best = hits
    label.style.left = 'calc(50% + ' + (l - x) + 'px)'
    label.style.top = 'calc(50% + ' + (t - y) + 'px)'
    label.style.bottom = 'auto'
    if (!hits) break
  }
  if (best === Infinity) label.hidden = true
  else if (best > 0) label.classList.add('pin-name')
}
