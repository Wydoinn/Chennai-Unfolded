// Both renderers work in CSS pixels relative to the map, including in full screen.
export function markerBounds(canvas) {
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
  return { rect, blocked }
}

export function groupMarkers(order, project, width, height, blocked, active, maxSpacing = 126) {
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
  const spacing = Math.max(52, Math.min(Math.sqrt(width * height) / 5.8, maxSpacing, 52 + visible.length / 4))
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
