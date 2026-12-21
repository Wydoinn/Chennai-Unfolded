import alignment from '../../data/alignment.json' with { type: 'json' }
import { byId } from '../catalog/content.js'
import { t, name, icon, link, href } from '../shared/ui.js'

// The inset in the SW corner has a different scale. These four windows exclude it.
const scenes = [
  {
    id: 'mary',
    center: [1050, 838],
    width: 600,
    title: ['The fort and George Town', 'கோட்டையும் ஜார்ஜ் டவுனும்'],
    note: [
      'Find the fort between the river and the sea. North of it, the High Court and the streets of George Town appear on both maps.',
      'ஆற்றுக்கும் கடலுக்கும் இடையில் கோட்டையைப் பாருங்கள். அதற்கு வடக்கே உயர் நீதிமன்றமும் ஜார்ஜ் டவுன் தெருக்களும் இரு வரைபடங்களிலும் தெரிகின்றன.',
    ],
  },
  {
    id: 'museum',
    center: [735, 941],
    width: 720,
    title: ['Egmore and Park Town', 'எழும்பூரும் பார்க் டவுனும்'],
    note: [
      'Follow the railway east from Egmore. The bending track, the river and the station at Central give you three points of reference.',
      'எழும்பூரிலிருந்து கிழக்கே ரயில் பாதையைப் பின்தொடருங்கள். பாதையின் வளைவு, ஆறு, சென்ட்ரல் நிலையம் ஆகியவற்றை ஒப்பிடுங்கள்.',
    ],
  },
  {
    id: 'senate',
    center: [1030, 1195],
    width: 610,
    title: ['Along the Marina', 'மெரினா நெடுக'],
    note: [
      'The old sheet prints “The Marina” along the shore. Look for Senate House and Presidency College beside the long coastal road.',
      'பழைய வரைபடத்தில் கடற்கரையோரம் “The Marina” எனக் குறிக்கப்பட்டுள்ளது. கடற்கரைச் சாலையோரம் செனட் மாளிகையையும் மாநிலக் கல்லூரியையும் பாருங்கள்.',
    ],
  },
  {
    id: 'kapali',
    center: [898, 1768],
    width: 610,
    title: ['Mylapore to San Thome', 'மயிலாப்பூரிலிருந்து சாந்தோம் வரை'],
    note: [
      'The temple and the cathedral sit west and east of each other. Trace the streets between the two landmarks in each period.',
      'மேற்கில் கோயில், கிழக்கில் பேராலயம். இரண்டையும் இணைக்கும் தெருக்களை இரு காலங்களின் வரைபடங்களிலும் பாருங்கள்.',
    ],
  },
]
let layer
async function loadMap() {
  if (!layer)
    layer = (async () => {
      const response = await fetch('./routes/madras.bin', { signal: AbortSignal.timeout(10000) })
      if (!response.ok || !response.body) throw Error('Street comparison unavailable')
      const data = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json()
      const paths = {}
      for (const k of ['sea', 'rivers', 'local', 'main', 'rail']) {
        if (typeof data[k] !== 'string' || data[k].length > 2200000 || !/^[ML0-9 ]+$/.test(data[k]))
          throw Error('Invalid map')
        paths[k] = new Path2D(data[k])
      }
      const labels = Object.entries(data.labels).filter(
        ([id, point]) =>
          byId.has(id) && Array.isArray(point) && point.length === 2 && point.every(Number.isFinite),
      )
      return { paths, labels }
    })().catch((error) => {
      layer = null
      throw error
    })
  return layer
}

function draw(canvas, scene, image, { paths, labels }) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  if (!w || !h) return
  const density = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = w * density
  canvas.height = h * density
  const ctx = canvas.getContext('2d')
  const zoom = Math.max(w / scene.width, h / 465)
  const x = scene.center[0] - w / zoom / 2,
    y = scene.center[1] - h / zoom / 2
  // One projection and viewport for the archival raster and modern vectors.
  Object.assign(image.style, {
    width: 1432 * zoom + 'px',
    height: 2380 * zoom + 'px',
    left: -x * zoom + 'px',
    top: -y * zoom + 'px',
  })
  ctx.scale(density, density)
  ctx.fillStyle = '#e8dfcc'
  ctx.fillRect(0, 0, w, h)
  ctx.save()
  ctx.scale(zoom, zoom)
  ctx.translate(-x, -y)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const stroke = (path, width, color) => {
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke(path)
  }
  ctx.fillStyle = '#79b7b6'
  ctx.fill(paths.sea)
  stroke(paths.rivers, 10, '#79b7b6')
  stroke(paths.local, 1.55, '#fffaf0')
  stroke(paths.main, 4.6, '#d4b290')
  stroke(paths.main, 3.2, '#fff8da')
  stroke(paths.rail, 1.6, '#909887')
  ctx.setLineDash([2, 3])
  stroke(paths.rail, 0.75, '#faf4df')
  ctx.restore()
  ctx.font =
    '600 ' +
    (matchMedia('(max-width: 900px)').matches ? 12 : 14) +
    'px "Inter", "Noto Sans Tamil", sans-serif'
  ctx.textBaseline = 'middle'
  ctx.lineWidth = 4
  ctx.lineJoin = 'round'
  const pinLayer = canvas.parentNode.querySelector('.sheet-pins')
  pinLayer.replaceChildren()
  const taken = []
  const labelBottom =
    canvas.parentNode.querySelector('.sheet-labels').getBoundingClientRect().bottom -
    canvas.getBoundingClientRect().top
  const priority = ([id, [px]]) => Number(px >= scene.center[0]) * 2 + Number(id === scene.id)
  const list = labels.slice().sort((a, b) => priority(b) - priority(a))
  for (const [id, [px, py]] of list) {
    const cx = (px - x) * zoom,
      cy = (py - y) * zoom
    if (cx < 7 || cx > w - 7 || cy < labelBottom + 7 || cy > h - 15) continue
    const location = byId.get(id)
    const short = {
      senate: ['Senate House', 'செனட் மாளிகை'],
      ripon: ['Ripon', 'ரிப்பன்'],
      santhome: ['San Thome', 'சாந்தோம்'],
      kapali: ['Mylapore', 'மயிலாப்பூர்'],
      'station-egmore': ['Egmore', 'எழும்பூர்'],
      central: ['Central', 'சென்ட்ரல்'],
      mary: ['St Mary’s', 'புனித மேரி'],
      highcourt: ['High Court', 'உயர் நீதிமன்றம்'],
      presidency: ['Presidency', 'மாநிலக் கல்லூரி'],
    }
    const label = w < 540 && short[id] ? t(...short[id]) : t(location.en.name, location.ta.name)
    const length = ctx.measureText(label).width
    // Move captions away from the year badges and the right edge.
    const below = cy < labelBottom + 16 || (cx >= w * 0.48 && cx + length + 16 >= w)
    const textY = below ? cy + (cy > h - 40 ? -23 : 23) : cy
    const textX = below
      ? Math.min(w - length - 6, Math.max(cx < w * 0.48 ? 6 : w * 0.52, cx - length / 2))
      : cx < w * 0.48 && cx > length + 15
        ? cx - 9 - length
        : cx + 9
    const start = Math.min(cx - 4, textX),
      end = Math.max(cx + 4, textX + length)
    if (
      start < 0 ||
      end > w - 1 ||
      taken.some(([a, b, c]) => Math.abs(textY - c) < 25 && a < end + 8 && b > start - 8)
    )
      continue
    taken.push([start, end, textY])
    const pin = document.createElement('span')
    pin.style.left = textX + 'px'
    pin.style.top = textY + 'px'
    pin.textContent = label
    const gap = Math.abs(textY - h / 2) < 37 ? 27 : 5
    pin.dataset.left = (100 * Math.min(cx - 5, textX - gap)) / w
    pinLayer.append(pin)
    ctx.strokeStyle = '#fffbf0'
    ctx.beginPath()
    ctx.arc(cx, cy, 4, 0, 2 * Math.PI)
    ctx.stroke()
    ctx.fillStyle = '#b04020'
    ctx.fill()
  }
}

export async function mountTimeMap(root, signal, image) {
  const [data] = await Promise.all([loadMap(), document.fonts.ready])
  if (signal.aborted) return
  const copy = t(
    'Drag the divider or use the arrow keys to compare the maps.',
    'இரு வரைபடங்களையும் ஒப்பிட நடுக்கோட்டை இழுக்கவும் அல்லது அம்புக்குறி விசைகளைப் பயன்படுத்தவும்.',
  )
  root.innerHTML = `<div class="sheet-heading"><div><p class="eyebrow">1914 — ${alignment.release.slice(0, 4)}</p>
  <h2>${t('The streets of Madras', 'மதராசின் தெருக்கள்')}</h2></div><p id="sheet-help">${copy}</p></div>
  <div class="sheet-layout"><div class="sheet-view">
  <canvas aria-hidden="true"></canvas><div aria-hidden="true" class="sheet-pins"></div><div class="sheet-old"></div>
  <div class="sheet-labels" aria-hidden="true"><span>${t('Madras', 'மதராஸ்')} · 1914</span><span>${t('Chennai', 'சென்னை')} · ${alignment.release.slice(0, 4)}</span></div>
  <div class="sheet-divider" aria-hidden="true"><b>${icon('ChevronLeft', 18)}${icon('ChevronRight', 18)}</b></div>
  <input type="range" min="0" max="100" value="48" aria-label="${t('1914 map coverage', '1914 வரைபடத்தின் அளவு')}" aria-describedby="sheet-help sheet-text">
  </div><div class="sheet-aside">
  <div class="row">${scenes.map((scene, i) => `<button class="round" aria-label="0${i + 1} · ${t(...scene.title)}" data-sheet="${i}">0${i + 1}</button>`).join('')}</div>
  <div aria-live="polite" id="sheet-text"></div></div></div>
  <figcaption>${t('Approximate alignment for historical comparison only.', 'வரலாற்று ஒப்பீட்டுக்கான தோராயமான பொருத்தம்.')}
  ${link('https://commons.wikimedia.org/wiki/File:Madras_1914.jpg', '1914 · Wagner &amp; Debes')} · ${t('Public domain', 'பொதுக் களம்')} · ${link('./images/art/madras-1914.webp', t('View full sheet', 'முழு வரைபடம்'))}
  <br>${link('https://docs.overturemaps.org/attribution/', 'Overture Maps · TomTom')} · ${link('https://www.openstreetmap.org/copyright', '© OpenStreetMap')} · ${link('./routes/README.txt', 'ODbL 1.0')}</figcaption>`
  const viewer = root.querySelector('.sheet-view'),
    range = viewer.querySelector('input'),
    canvas = viewer.querySelector('canvas')
  viewer.querySelector('.sheet-old').append(image)
  const [oldLabel, newLabel] = viewer.querySelectorAll('.sheet-labels span')
  let leftLimit, rightLimit
  let current = scenes[0]
  const paint = () => {
    draw(canvas, current, image, data)
    // Each year stays fully on its own side of the divider, even with Tamil text.
    const frame = viewer.getBoundingClientRect()
    leftLimit = (100 * (oldLabel.getBoundingClientRect().right + 4 - frame.left)) / frame.width
    rightLimit = (100 * (newLabel.getBoundingClientRect().left - 4 - frame.left)) / frame.width
    clip()
  }
  function select(index) {
    current = scenes[index]
    root
      .querySelectorAll('[data-sheet]')
      .forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)))
    root.querySelector('#sheet-text').innerHTML = `<h3>${t(...current.title)}</h3><p>${t(...current.note)}</p>
    ${href('map', icon('MapPin', 16) + name(byId.get(current.id)), 'inline', '&amp;place=' + current.id)}`
    paint()
  }
  const clip = () => {
    viewer.style.setProperty('--cut', range.value + '%')
    for (const pin of viewer.querySelectorAll('.sheet-pins span'))
      pin.hidden = Number(pin.dataset.left) < range.valueAsNumber
    oldLabel.style.visibility = range.valueAsNumber < leftLimit ? 'hidden' : 'visible'
    newLabel.style.visibility = range.valueAsNumber > rightLimit ? 'hidden' : 'visible'
    range.setAttribute(
      'aria-valuetext',
      range.value + '% ' + t('Madras', 'மதராஸ்') + ', ' + (100 - range.value) + '% ' + t('Chennai', 'சென்னை'),
    )
  }
  root.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('button[data-sheet]')
      if (b) select(Number(b.dataset.sheet))
    },
    { signal },
  )
  range.addEventListener('input', clip, { signal })
  const resize = new ResizeObserver(paint)
  signal.addEventListener('abort', () => resize.disconnect(), { once: true })
  resize.observe(viewer)
  select(0)
  root.classList.add('available')
}
