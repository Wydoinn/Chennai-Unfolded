import { t, href, link, lang, km, name } from '../shared/ui.js'
import { byId } from '../catalog/content.js'
import { escapeHTML as esc } from '../shared/core.js'
import { mtc } from '../catalog/fieldwork.js'
import { busIndex } from './buses.js'
let db
const stop = (p) =>
  link(
    'https://www.openstreetmap.org/' + (p.id.startsWith('n') ? 'node/' : 'way/') + p.id.slice(1),
    esc(p[lang] || p.en),
  )
function list(rows) {
  const groups = new Map()
  for (const row of rows) {
    const key = (row.p[lang] || row.p.en).toLowerCase()
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(row)
  }
  const pin = ({ p, gap }) =>
    `${stop(p)}${gap != null ? ' · ' + km(gap) : ''}<small>${[...p.routes].map(esc).join(' · ')}</small>`
  const visible = [...groups.values()].slice(0, 5).map((points) => {
    if (points.length === 1) return `<li>${pin(points[0])}</li>`
    const first = points[0].p
    return `<li><details><summary>${esc(first[lang] || first.en)} · ${points.length} ${t('map pins', 'வரைபடக் குறிகள்')}</summary>${points.map((row) => `<p>${pin(row)}</p>`).join('')}</details></li>`
  })
  return `<ol>${visible.join('')}</ol>`
}
export async function buses(node) {
  const out = node.querySelector('[data-bus-output]')
  if (!out || out.dataset.ready) return
  out.textContent = t('Finding bus stops…', 'பேருந்து நிறுத்தங்களைத் தேடுகிறோம்…')
  try {
    db ??= fetch('./routes/stops.json')
      .then((r) => {
        if (!r.ok) throw Error()
        return r.json()
      })
      .then(busIndex)
    const data = await db
    const pins = node.dataset.buses
      .split(',')
      .map((id) => byId.get(id))
      .filter(Boolean)
    const empty = t('No nearby stop in this extract.', 'இத்தரவுகளில் அருகில் நிறுத்தம் கிடைக்கவில்லை.')
    const notes = `<p>${href('atlas', t('Explore MTC routes & departures', 'மாநகரப் பேருந்து தடங்கள் மற்றும் நேரங்கள்'), 'inline', '&amp;section=bus')}</p><p>OpenStreetMap · ${t('Mapped stops and partial route references · 28 Dec 2026. Distances are straight lines. Confirm the boarding side, service and fares with MTC.', 'வரைபட நிறுத்தங்களும் சில தட எண்களும் · 28 டிசம்பர் 2026. நேர்கோட்டுத் தொலைவுகள். ஏறும் பக்கம், சேவை, கட்டணத்தை உறுதிசெய்யுங்கள்.')}</p>${link(mtc, t('Check MTC', 'மாநகரப் பேருந்து அட்டவணை'))} · ${link('https://www.openstreetmap.org/copyright', '© OpenStreetMap · ODbL')}`
    let html = ''
    for (const [i, p] of pins.entries()) {
      const rows = data.nearby(p.coordinates)
      html += `<h4>${name(p)} · ${km(1)}</h4>${rows.length ? list(rows) : empty}`
      if (i + 1 < pins.length) {
        const next = pins[i + 1]
        const pairs = data.connections(p.coordinates, next.coordinates)
        html += `<p>${t('Possible connections to ', 'செல்லக்கூடிய தடங்கள் · ')}${name(next)} · ${km(0.75)} ${t('at each end', 'இரு முனைகளிலும்')}</p>`
        html += pairs.length
          ? pairs
              .slice(0, 3)
              .map(
                ({ route, from, to }) =>
                  `<p>${link('https://www.openstreetmap.org/relation/' + route.id, esc(route.number))} · ${stop(from.p)} (${km(from.gap)}) → ${stop(to.p)} (${km(to.gap)})</p>`,
              )
              .join('')
          : `<small>${t('No matching stop pair in this sample. Other routes may exist.', 'இத்தரவுகளில் பொருந்தும் நிறுத்தங்கள் இல்லை. வேறு தடங்கள் இருக்கலாம்.')}</small>`
      }
    }
    out.innerHTML = notes + html
    if (!pins.length) {
      const label = document.createElement('label')
      label.textContent = t('Stop name or route number', 'நிறுத்தம் அல்லது தட எண்')
      const input = document.createElement('input')
      input.type = 'search'
      input.maxLength = 70
      label.append(input)
      const results = document.createElement('div')
      results.setAttribute('role', 'status')
      out.append(label, results)
      input.oninput = () => {
        const q = input.value.toLowerCase().trim()
        if (!q) {
          results.replaceChildren()
          return
        }
        const rows = data.stops.filter(
          (p) => [p.en, p.ta].some((n) => n.toLowerCase().includes(q)) || p.routes.has(q.toUpperCase()),
        )
        results.innerHTML = rows.length
          ? `<small>${t('Showing up to five of ', 'முதல் ஐந்து முடிவுகள் வரை · மொத்தம் ')}${new Set(rows.map((p) => (p[lang] || p.en).toLowerCase())).size} ${t('stop names', 'நிறுத்தப் பெயர்கள்')}</small>` +
            list(rows.map((p) => ({ p })))
          : t('No matching stop in this extract.', 'பொருந்தும் நிறுத்தம் இல்லை.')
      }
    }
    out.dataset.ready = '1'
  } catch {
    db = null
    out.innerHTML = link(
      mtc,
      t('Local data unavailable. Check MTC.', 'உள்ளூர் தரவு கிடைக்கவில்லை. பேருந்து அட்டவணையைப் பாருங்கள்.'),
    )
  }
}
