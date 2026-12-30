import { busMarkers, busOrder } from './bus-markers.js'
import outlineUrl from './city-outline.json?url'
import { mapFrame } from './map-frame.js'
import { t, reduced, lang } from '../shared/ui.js'

const project = ([x, y]) => [(x - 80.07) * 1000, (13.19 - y) * 1025]
const point = (p) => project(p.coordinates)
const points = (list) => list.map((p) => point(p).join(',')).join(' ')

export async function localMap({
  canvas,
  current,
  tour,
  list,
  trace,
  metro,
  dense,
  choose,
  chosen,
  select,
  signal,
  overview,
  message,
  interrupt,
}) {
  const outline = await fetch(outlineUrl, { signal })
    .then((r) => r.json())
    .catch(() => null)
  if (signal.aborted) return
  if (!outline) {
    message(t('Map unavailable · use the place list', 'வரைபடம் கிடைக்கவில்லை · பட்டியலைப் பாருங்கள்'))
    canvas.parentElement.querySelector('.gpu').hidden = true
    return
  }
  const path = outline.features
    .map(({ geometry, properties }) => {
      const d = geometry.coordinates
        .map((line) => 'M' + line.map((c) => project(c).join(',')).join('L'))
        .join('')
      return `<path class="${properties.kind}" d="${d}"/>`
    })
    .join('')
  const pins = dense
    ? ''
    : list
        .map((p) => {
          const [x, y] = point(p)
          return `<circle cx="${x}" cy="${y}" data-select="${p.id}"><title></title></circle>`
        })
        .join('')
  const network = metro
    ? metro
        .map(
          ({ stops, color }) =>
            `<polyline class="metro-trace" style="stroke:${color}" points="${points(stops)}"/>`,
        )
        .join('')
    : ''
  canvas.innerHTML = `<svg class="local" aria-hidden="true">
    <defs><pattern id="sea-hatch" patternUnits="userSpaceOnUse" width="36" height="22">
      <rect width="36" height="22" fill="#87c6c1" stroke="none"/>
      <path d="M0 6 q4 -3 8 0t8 0t8 0 M21 17 q4 -3 8 0t8 0" fill="none" stroke="#f6eed7" stroke-width=".8" opacity=".34"/>
    </pattern></defs>
    ${path}${network}<polyline points="${points(trace)}"/>${pins}<circle id="focus-halo"/><circle id="focus-place"/>
    <g class="place-label"><rect x="-85" y="-54" width="170" height="32" rx="6"/><text text-anchor="middle" y="-33"/></g></svg>`
  const svg = canvas.querySelector('svg')
  svg.querySelectorAll('circle[data-select] title').forEach((title, i) => {
    title.textContent = list[i][lang].name
  })
  const focus = svg.querySelector('#focus-place')
  const halo = svg.querySelector('#focus-halo')
  const sea = svg.querySelector('#sea-hatch')
  const label = svg.querySelector('.place-label')
  const text = label.querySelector('text')
  const box = label.querySelector('rect')
  const projected = [...list, ...trace].map(point)
  const xs = projected.map((p) => p[0]),
    ys = projected.map((p) => p[1])
  const x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    y0 = Math.min(...ys),
    y1 = Math.max(...ys)
  let active = current
  function showFocus(visible) {
    for (const el of [focus, halo, label]) el.style.visibility = visible ? 'visible' : 'hidden'
  }
  showFocus(chosen && !dense)
  const order = dense ? busOrder(list) : null
  const busLayer = document.createElement('div')
  if (dense) {
    busLayer.className = 'bus-markers'
    canvas.append(busLayer)
  }
  let groups = [],
    settle
  let centerX, centerY
  function screenPoint(p) {
    const [x, y] = point(p)
    return {
      x: (x - camera.x) * camera.scale + centerX,
      y: (y - camera.y) * camera.scale + centerY,
    }
  }
  function zoomTo(p) {
    cancelAnimationFrame(frame)
    mode = 'free'
    const [x, y] = point(p)
    const { left, right, top, bottom } = mapFrame(canvas)
    const scale = Math.min(96, camera.scale * 4)
    paint({ x: x + (right - left) / 2 / scale, y: y + (bottom - top) / 2 / scale, scale })
  }
  function moveButtons() {
    for (const { p, button } of groups) {
      const { x, y } = screenPoint(p)
      button.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`
    }
  }
  function regroup() {
    const focus = document.activeElement?.dataset.pin
    groups = busMarkers(
      canvas,
      order,
      screenPoint,
      chosen ? active : null,
      camera.scale >= 95,
      zoomTo,
      choose,
      select,
    )
    busLayer.replaceChildren(...groups.map((g) => g.button))
    moveButtons()
    if (focus) busLayer.querySelector(`[data-pin="${focus}"]`)?.focus({ preventScroll: true })
  }
  let camera,
    frame,
    gesture,
    moved = false
  let mode = overview || (trace.length && !current.stop) ? 'fit' : 'focus'
  const touches = new Map()
  function paint(next, moving = false) {
    camera = next
    const { x, y, scale } = camera
    const w = canvas.clientWidth / scale,
      h = canvas.clientHeight / scale
    svg.setAttribute('viewBox', [x - w / 2, y - h / 2, w, h].join(' '))
    svg.style.setProperty('--pin-size', Math.min(7, 3 + scale) / scale + 'px')
    focus.setAttribute('r', 10 / scale)
    sea.setAttribute('patternTransform', 'scale(' + 1 / scale + ')')
    if (dense) {
      clearTimeout(settle)
      centerX = canvas.clientWidth / 2
      centerY = canvas.clientHeight / 2
      if (moving) {
        moveButtons()
        settle = setTimeout(regroup, 100)
      } else regroup()
      return
    }
    const [px, py] = point(active)
    const location = 'translate(' + px + ' ' + py + ') scale(' + 1 / scale + ')'
    halo.setAttribute('transform', location)
    halo.setAttribute('r', 18)
    label.setAttribute('transform', location)
    const offset = (px - x) * scale
    label.style.display =
      mode === 'focus' && Math.abs(offset) + 90 < canvas.clientWidth / 2 && canvas.clientHeight >= 330
        ? ''
        : 'none'
  }
  function position(animate = false) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    cancelAnimationFrame(frame)
    if (mode === 'free') return paint(camera)
    const [cx, cy] = point(active)
    focus.setAttribute('cx', cx)
    focus.setAttribute('cy', cy)
    text.textContent = active[lang].name
    label.style.display = ''
    const length = text.getComputedTextLength()
    if (length > 158) {
      const words = active[lang].name.split(' ')
      while (words.length > 1 && text.getComputedTextLength() > 158) {
        words.pop()
        text.textContent = words.join(' ') + '…'
      }
    }
    const width = text.getComputedTextLength() + 24
    box.setAttribute('width', width)
    box.setAttribute('x', -width / 2)
    message(
      chosen && (cy > 525 || cy < 78)
        ? t('Beyond the local coastline data · approximate pin', 'வரைவுக்கு வெளியே · தோராயமான இடம்')
        : t('Local map · limited detail', 'உள்ளூர் வரைவு · குறைந்த விவரங்கள்'),
    )
    const { top, bottom, left, right } = mapFrame(canvas)
    const fit = mode === 'fit'
    const scale = fit
      ? Math.min((w - left - right) / Math.max(1, x1 - x0), (h - top - bottom) / Math.max(1, y1 - y0), 18)
      : dense
        ? 48
        : Math.min(h / 102, w / 82) * (tour ? 2.8 : 1)
    const target = {
      x: (fit ? (x0 + x1) / 2 : cx) + (right - left) / 2 / scale,
      y: (fit ? (y0 + y1) / 2 : cy) + (bottom - top) / 2 / scale,
      scale,
    }
    if (!animate || !camera || reduced() || document.hidden) return paint(target)
    const from = camera
    const start = performance.now()
    // Pull out in proportion to the flight distance so long jumps stay legible.
    const travel = Math.hypot(target.x - from.x, target.y - from.y)
    const span = Math.min(w, h)
    const duration = tour ? 1450 : 620
    function move(now) {
      const time = Math.min(1, Math.max(0, (now - start) / duration))
      if (time === 1 || document.hidden || reduced()) return paint(target)
      const k = time * time * (3 - 2 * time)
      const depth = (1 - k) / from.scale + k / target.scale + (4 * k * (1 - k) * travel) / span
      paint(
        { x: from.x + (target.x - from.x) * k, y: from.y + (target.y - from.y) * k, scale: 1 / depth },
        true,
      )
      frame = requestAnimationFrame(move)
    }
    frame = requestAnimationFrame(move)
  }
  // Keep the same geographic point under the mouse or the pinch midpoint.
  function transform(from, anchor, to, factor) {
    cancelAnimationFrame(frame)
    mode = 'free'
    const box = svg.getBoundingClientRect()
    const cx = box.left + box.width / 2,
      cy = box.top + box.height / 2
    const scale = Math.max(0.1, Math.min(96, from.scale * factor))
    paint(
      {
        x: from.x + (anchor.x - cx) / from.scale - (to.x - cx) / scale,
        y: from.y + (anchor.y - cy) / from.scale - (to.y - cy) / scale,
        scale,
      },
      true,
    )
  }
  function midpoint() {
    const [a, b = a] = touches.values()
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) }
  }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || !camera || touches.size >= 2) return
      if (!touches.size) moved = false
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
      gesture = { camera, anchor: midpoint() }
    },
    { signal },
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (!touches.has(e.pointerId)) return
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
      const next = midpoint()
      const { anchor, camera: from } = gesture
      if (!moved) {
        if (touches.size === 1 && Math.hypot(next.x - anchor.x, next.y - anchor.y) < 4) return
        interrupt()
        moved = true
        canvas.setPointerCapture(e.pointerId)
      }
      transform(from, anchor, next, next.span / anchor.span)
    },
    { signal },
  )
  for (const event of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture'])
    canvas.addEventListener(
      event,
      (e) => {
        if (!touches.delete(e.pointerId)) return
        gesture = touches.size ? { camera, anchor: midpoint() } : null
      },
      { signal },
    )
  canvas.addEventListener(
    'click',
    (e) => {
      if (moved && e.detail) e.stopPropagation()
    },
    { signal, capture: true },
  )
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!camera || !e.deltaY) return
      e.preventDefault()
      interrupt()
      const anchor = { x: e.clientX, y: e.clientY }
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1)
      transform(
        camera,
        anchor,
        anchor,
        Math.exp(Math.max(-0.65, Math.min(0.65, -delta * (e.ctrlKey ? 0.011 : 0.0025)))),
      )
    },
    { signal, passive: false },
  )
  const resize = () => position()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  signal.addEventListener(
    'abort',
    () => {
      clearTimeout(settle)
      observer.disconnect()
      cancelAnimationFrame(frame)
    },
    { once: true },
  )
  resize()
  return {
    resize,
    select(p) {
      active = p
      chosen = true
      showFocus(!dense)
      mode = 'focus'
      position(true)
    },
    change(key) {
      if (key === 'fit' || key === 'reset') {
        mode = key === 'fit' || !chosen ? 'fit' : 'focus'
        position()
      } else if (camera && (key === 'in' || key === 'out')) {
        const box = svg.getBoundingClientRect()
        const center = { x: box.left + box.width / 2, y: box.top + box.height / 2 }
        transform(camera, center, center, key === 'in' ? 1.6 : 1 / 1.6)
      }
    },
  }
}
