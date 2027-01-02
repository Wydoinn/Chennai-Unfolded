import { connectionsPanel } from '../transit/places.js'
import './plan.css'
import { saved, imageNote } from '../catalog/cards.js'
import { guides } from '../catalog/walks.js'
import { updatesFor } from '../live/events.js'
import { estimateItinerary, compareOrders, cycleLimit } from './streets.js'
import { metroLeg, timetable, stations, metroLines } from './transit.js'
import { byId, sources, tours, places } from '../catalog/content.js'
import { t, button, icon, link, pic, href, name, km, get, save, toast } from '../shared/ui.js'
import {
  nearest,
  normalizeDays,
  mergeDays,
  serialize,
  fromLink,
  distance,
  directions,
} from '../shared/core.js'
let local = normalizeDays(get('plan', []))
let days = local
export let day = 0
let shared = false
let localDay = 0
const edits = new WeakMap()
export function openPlan(value) {
  const input = fromLink(value)
  if (!shared) localDay = day
  shared = !!input
  days = input || local
  day = shared ? 0 : localDay
  if (value && !input)
    toast(t('Invalid plan link. Your saved plan is unchanged.', 'தவறான இணைப்பு. சேமித்த திட்டம் மாறவில்லை.'))
}
function availableDay(preferActive = true) {
  if (preferActive && local[localDay].length === 0) return localDay
  const empty = local.findIndex((stops) => stops.length === 0)
  if (empty !== -1) return empty
  return local.length < 7 ? local.length : -1
}
export function copyDays(all) {
  if (!shared) return null
  const incoming = (all ? days : [days[day]]).filter((stops) => stops.length)
  const targets = []
  for (const stops of incoming) {
    // Keep preview order when filling gaps. Single copies prefer the active day.
    const target = availableDay(!all)
    if (target < 0) break
    local[target] = [...stops]
    targets.push(target)
  }
  if (!targets.length) return null
  localDay = targets[0]
  openPlan(null)
  persist()
  return { copied: targets.length, skipped: incoming.length - targets.length }
}
function copySummary({ copied, skipped }) {
  const count = copied
    ? t(
        copied + (copied === 1 ? ' day copied.' : ' days copied.'),
        copied + (copied === 1 ? ' நாள் நகலெடுக்கப்பட்டது.' : ' நாட்கள் நகலெடுக்கப்பட்டன.'),
      )
    : ''
  if (!skipped) return count
  return (
    count +
    ' ' +
    t(
      skipped + (skipped === 1 ? ' day did not fit' : ' days did not fit') + ' in the 7-day plan.',
      '7 நாள் திட்டத்தில் ' + skipped + (skipped === 1 ? ' நாளுக்கு இடமில்லை.' : ' நாட்களுக்கு இடமில்லை.'),
    )
  )
}
export const savedDays = () => local
export function restoreDays(incoming) {
  const result = mergeDays(local, incoming)
  local = result.days
  if (!shared) days = local
  save('plan', local)
  return result.skipped
}
function persist() {
  if (shared) return
  local = days
  save('plan', local)
}
export function add(id, replace = null) {
  if (shared)
    return t('Close the shared preview to edit your plan.', 'உங்கள் திட்டத்தை மாற்ற பகிர்ந்த காட்சியை மூடவும்.')
  if (days[day].includes(id)) return t('Already on this day', 'இந்த நாளில் ஏற்கெனவே உள்ளது')
  if (Number.isInteger(replace) && days[day][replace]) {
    edits.set(days[day], { index: replace, id: days[day][replace], replaced: true })
    days[day][replace] = id
    persist()
    return t('Stop replaced', 'இடம் மாற்றப்பட்டது')
  }
  if (days[day].length >= 5)
    return t(
      'Five stops per day. Select another day in Plan.',
      'ஒரு நாளுக்கு ஐந்து இடங்கள். வேறு நாளைத் தேர்வு செய்யவும்.',
    )
  edits.delete(days[day])
  days[day].push(id)
  persist()
  return t('Added to day ', 'சேர்க்கப்பட்ட நாள் ') + (day + 1)
}
function removeDayPreferences(index, length) {
  // Keep the existing zero-based storage keys, including gaps between saved days.
  try {
    for (let i = index; i < length; i++) {
      const next = localStorage.getItem('scape:schedule-' + (i + 1))
      const key = 'scape:schedule-' + i
      if (next === null) localStorage.removeItem(key)
      else localStorage.setItem(key, next)
    }
    localStorage.removeItem('scape:schedule-' + length)
  } catch {
    toast(t('Could not update saved schedule preferences.', 'சேமித்த நேர விருப்பங்களைப் புதுப்பிக்க முடியவில்லை.'))
  }
}
export function change(action, i) {
  if (action === 'day') day = i
  else if (action === 'mine') return openPlan(null)
  else if (shared) return
  else if (action === 'more' && days.length < 7) {
    day = days.length
    days.push([])
  } else if (action === 'less' && days.length > 1 && !days[day].length) {
    days.splice(day, 1)
    removeDayPreferences(day, days.length)
    day = Math.max(0, day - 1)
  } else if (action === 'remove' && days[day][i]) {
    edits.set(days[day], { index: i, id: days[day][i], replaced: false })
    days[day].splice(i, 1)
  } else if (action === 'undo') {
    const edit = edits.get(days[day])
    if (!edit) return
    days[day].splice(edit.index, edit.replaced ? 1 : 0, edit.id)
    edits.delete(days[day])
  } else if (['up', 'down'].includes(action)) {
    const target = i + (action === 'up' ? -1 : 1)
    if (days[day][target]) {
      edits.delete(days[day])
      days[day].splice(target, 0, ...days[day].splice(i, 1))
    }
  }
  persist()
}
export function ideas(cards = false) {
  return tours
    .map(({ title, ids }) =>
      href(
        'plan',
        pic(byId.get(ids[0])) +
          `<span>${t(...title)}<small>${ids.length} ${t('stops · Preview', 'இடங்கள் · முன்னோட்டம்')}${imageNote(byId.get(ids[0]))}</small></span>` +
          icon('ArrowUpRight', 18),
        cards ? 'route-idea' : 'listing',
        '&amp;days=' + ids.join(','),
      ),
    )
    .join('')
}
function dayActions(list) {
  if (shared) {
    const target = availableDay()
    const count = days.filter((stops) => stops.length).length
    if (target < 0)
      return `<p class="text">${t('All seven days have stops. Empty a day in your plan before copying.', 'ஏழு நாட்களிலும் இடங்கள் உள்ளன. நகலெடுக்க உங்கள் திட்டத்தில் ஒரு நாளைக் காலி செய்யவும்.')} ${days.length > 1 ? copySummary({ copied: 0, skipped: count }) : ''}</p>`
    const single = list.length
      ? `<button class="primary" data-action="copy-day">${icon('Plus', 18)} ${t('Copy to my plan · Day', 'என் திட்டத்தில் சேர்க்க · நாள்')} ${target + 1}</button>`
      : ''
    const all =
      days.length > 1
        ? `<button class="outline" data-action="copy-all">${t('Copy all days', 'எல்லா நாட்களையும் நகலெடு')}</button>`
        : ''
    return single + all
  }
  if (list.length === 5) return ''
  const addStop = `<button class="primary" data-action="pick">${icon('Plus', 18)} ${t('Add a stop', 'இடம் சேர்')}</button>`
  return addStop
}
function suggestions(list) {
  if (shared || list.length === 5) return ''
  const last = byId.get(list.at(-1))
  const nearby = last
    ? nearest(
        last.coordinates,
        places.filter((p) => p.category !== 'metro' && !list.includes(p.id)),
      ).slice(0, 3)
    : []
  const bookmarks = [...saved].filter((id) => !list.includes(id)).slice(0, 4)
  if (!last && !bookmarks.length) return ''
  return `<section class="next-stops">
 ${
   bookmarks.length
     ? `<h2>${icon('Bookmark', 18)} ${t('From your saved places', 'சேமித்த இடங்களிலிருந்து')}</h2>
 <div class="row">${bookmarks.map((id) => `<button data-add="${id}" class="outline">${name(byId.get(id))} ${icon('Plus', 16)}</button>`).join('')}</div>`
     : ''
 }
 ${
   last
     ? `<h2>${icon('MapPin', 18)} ${t('Near your last stop', 'கடைசி இடத்திற்கு அருகில்')}</h2>
 ${nearby
   .map(
     ({
       p,
       km: d,
     }) => `<div class="nearby-stop"><button class="listing" data-story="${p.id}">${pic(p)}<span>${name(p)}<small>${km(d)} · ${t('straight line', 'நேர்கோடு')}${imageNote(p)}</small></span></button>
 <button class="round" data-add="${p.id}" aria-label="${t('Add ', 'சேர் ')}${name(p)}">${icon('Plus', 18)}</button></div>`,
   )
   .join('')}`
     : ''
 }
 </section>`
}
function emptyDay() {
  return `<div class="departure-board"><div><div class="plan-start"><div>
 <h2>${t('Where will you start?', 'எங்கிருந்து தொடங்கலாம்?')}</h2>
 <p>${t('Choose up to five stops. Add a second to compare walking, cycling and driving times.', 'ஐந்து இடங்கள் வரை தேர்வு செய்யலாம். இரண்டாவது இடத்தைச் சேர்த்த பின் நடை, மிதிவண்டி மற்றும் வாகனப் பயண நேரங்களை ஒப்பிடலாம்.')}</p>
 <div class="row">${dayActions([])}${href('atlas', t('Browse places', 'இடங்களைப் பார்') + icon('ArrowRight', 17), 'inline')}</div></div>
 <img src="./images/art/prints/metro.webp" alt=""></div>
 ${suggestions([])}</div>
 <section class="ideas"><h2>${t('Ready-made days', 'ஒரு நாள் பயணங்கள்')}</h2><div class="route-ideas">${ideas(true)}</div></section></div>
 ${updatesFor('season')}`
}
export function schedulePanel(node) {
  const stops = days[day],
    index = day
  import('./assistant.js')
    .then(({ setup }) => {
      if (!node.isConnected) return
      setup(node, stops, index)
      // Restoring the form can push a newly focused stop or Undo below the fold.
      const focus = document.activeElement
      if (focus.matches('.planner .stop button, .planner .plan-notice button'))
        focus.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    })
    .catch(() => {
      node.textContent = t('Planner unavailable. Reload when online.', 'இணையம் வந்ததும் மீண்டும் முயலுங்கள்.')
    })
}
// North-up, local equirectangular projection. Only draw the direct legs
// between stops, separately from the asynchronously routed journeys.
function routeSketch(list, total) {
  const origin = byId.get(list[0]).coordinates
  const cos = Math.cos((origin[1] * Math.PI) / 180)
  const points = list.map((id) => {
    const [lng, lat] = byId.get(id).coordinates
    return [(lng - origin[0]) * cos, origin[1] - lat]
  })
  const axis = (i) => points.map((p) => p[i])
  const spans = [0, 1].map((i) => Math.max(...axis(i)) - Math.min(...axis(i)))
  const scale = 1 / Math.max(spans[0] / 150, spans[1] / 87, 1e-7)
  const offset = [90, 58].map((c, i) => c - (Math.min(...axis(i)) + spans[i] / 2) * scale)
  const projected = points.map((point) => point.map((n, i) => (n * scale + offset[i]).toFixed(2)))
  return `<div class="route-sketch"><div><small>${list.length} ${t('stops', 'இடங்கள்')}</small><strong>${km(total)}</strong>${t('Straight line', 'நேர்கோடு')}</div>
  <svg viewBox="0 0 180 116" aria-hidden="true">
    <polyline points="${projected.join(' ')}" stroke="#ffaf6b" stroke-width="3" fill="none" />
    ${projected.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="6" stroke="#fff1d2" stroke-width="2.5" fill="${i === 0 ? '#d64719' : '#0b3538'}"/>`).join('')}
  </svg></div>`
}

export function planner(copyResult) {
  const list = days[day]
  const expanded = document.querySelector('#schedule-plan')?.open
  const edit = edits.get(list)
  const undo = edit
    ? `<div class="plan-notice"><span id="undo-description">${name(byId.get(edit.id))} · ${edit.replaced ? t('Replaced', 'மாற்றப்பட்டது') : t('Removed', 'நீக்கப்பட்டது')}</span>
    <button class="inline" data-action="undo" aria-describedby="undo-description" data-index="${edit.index}">${t('Undo', 'செயல்தவிர்')}</button></div>`
    : ''
  let total = 0
  const stop = (id, i) => {
    const p = byId.get(id),
      d = i ? distance(p.coordinates, byId.get(list[i - 1]).coordinates) : 0
    total += d
    const attrs = `data-index="${i}"`
    return `<div class="stop">
 ${
   i === list.length - 1
     ? ''
     : `<svg class="route-thread" viewBox="0 0 32 100" preserveAspectRatio="none" aria-hidden="true">
 <path d="M16 0 C16 20 3 25 6 42 S31 70 16 100" vector-effect="non-scaling-stroke"/></svg>`
 }
 <button class="listing" data-story="${id}"><span class="stop-index">${i + 1}</span>${pic(p)}<span>${name(p)}<small>${i ? km(d) + ' · ' + t('direct', 'நேர்கோடு') : t('Start', 'தொடக்கம்')}${imageNote(p)}</small></span></button>
 ${shared ? '' : `<div>${button('replace', t('Replace stop', 'இடத்தை மாற்று'), 'Search', 'bare', attrs)}${button('up', t('Move up', 'மேலே'), 'ArrowUp', 'bare', attrs + (i ? '' : ' disabled'))}${button('down', t('Move down', 'கீழே'), 'ArrowDown', 'bare', attrs + (i === list.length - 1 ? ' disabled' : ''))}${button('remove', t('Remove', 'நீக்கு'), 'Trash2', 'bare', attrs)}</div>`}</div>`
  }
  const stops = list.map(stop).join('')
  const idea =
    shared && days.length === 1 && [...tours, ...guides].find(({ ids }) => ids.join(',') === list.join(','))
  return `<section class="wrap page planner"><div class="section-line"><h1>${idea ? t(...idea.title) : shared ? t('Shared itinerary', 'பகிரப்பட்ட பயணம்') : t('Plan your trip', 'பயணத் திட்டம்')}</h1>${days.flat().length ? `<button class="outline share-plan" data-action="share-plan" aria-label="${t('Share itinerary', 'திட்டத்தைப் பகிர்')}">${icon('Share2', 18)}${t('Share', 'பகிர்')}</button>` : ''}</div>
 <div class="tabs day-tabs">${days.map((stops, i) => `<button data-index="${i}" data-action="day" aria-pressed="${i === day}">${t('Day', 'நாள்')} ${i + 1} <span>${stops.length}/5</span></button>`).join('')}
 ${shared ? `<button data-action="mine">${t('My own plan', 'என் திட்டம்')}</button>` : `${days.length < 7 ? `<button data-action="more">${icon('Plus', 16)}${t('Add day', 'நாள் சேர்')}</button>` : ''}${days.length > 1 && !list.length ? button('less', t('Remove empty day', 'காலி நாளை நீக்கு'), 'Minus') : ''}`}</div>
 <h2 class="sr">${t('Day', 'நாள்')} ${day + 1}</h2>
 ${copyResult ? `<p class="plan-notice" role="status" tabindex="-1">${copySummary(copyResult)}</p>` : ''}
 <details class="fold" id="schedule-plan" ${expanded ? 'open' : ''}><summary>${t('Time, budget & access', 'நேரம், செலவு, வசதிகள்')}</summary><div></div></details>
 ${
   !list.length && !shared
     ? undo + emptyDay()
     : `<div class="plan"><div>
 ${undo}${list.length > 1 ? routeSketch(list, total) : ''}<div class="row day-actions">${dayActions(list)}${list.length ? `<button class="inline" data-action="print">${t('Print this day', 'அச்சிடு')}</button>` : ''}</div>
 ${stops || `<p>${t('No stops on this day', 'இந்த நாளில் இடங்கள் இல்லை')}</p>`}
 ${updatesFor('plan', list)}</div>
 ${
   list.length
     ? `<aside>
 ${
   list.length > 1
     ? routePanel(list, total)
     : `<h2>${t('First stop', 'முதல் இடம்')}</h2><p>${name(byId.get(list[0]))}</p>
 ${href('map', icon('Map', 18) + t('Show on map', 'வரைபடத்தில் காண்க'), 'primary', '&amp;place=' + list[0])}
 ${shared ? '' : `<p>${t('Add one more stop for a route and travel times.', 'வழித்தடம் மற்றும் பயண நேரத்தைக் காண இன்னொரு இடம் சேர்க்கவும்.')}</p>`}`
 }
 ${transport(list)}${connectionsPanel(list.join(','))}<details class="fold" data-buses="${list.join(',')}"><summary>${t('Bus stops & route references', 'பேருந்து நிறுத்தங்களும் தடங்களும்')}</summary><div data-bus-output></div></details></aside>`
     : ''
 }${suggestions(list)}</div>`
 }</section>`
}
export const planLink = () => '?view=plan&days=' + encodeURIComponent(serialize(days))
function transport(list) {
  if (list.length < 2) return ''
  const legs = list
    .slice(1)
    .map((id, i) => {
      const route = metroLeg(list[i], id)
      let text = t(
        'No distinct station pair within 2 km in this guide.',
        'இத்தொகுப்பில் 2 கி.மீ.க்குள் இரு தனித்த நிலையங்கள் இல்லை.',
      )
      if (route) {
        const { start, finish, edges } = route
        text = `<small>${t('Direct to station', 'நிலையத்துக்கு நேர்கோடு')} · ${km(start.km)}</small>${name(start.p)}`
        for (const [j, { p, line }] of edges.entries()) {
          if (line !== edges[j - 1]?.line)
            text += `<b class="${line}">${t(...metroLines.find((l) => l.line === line).label)}</b>`
          text += ' → ' + name(p)
        }
        text += `<small>${t('Direct from station', 'நிலையத்திலிருந்து நேர்கோடு')} · ${km(finish.km)}</small>`
      }
      return `<details><summary>${name(byId.get(list[i]))} → ${name(byId.get(id))}</summary>${text}</details>`
    })
    .join('')
  return `<section class="transit"><h3>${t('Metro options', 'மெட்ரோ வழிகள்')}</h3><p>${t('Station sequence from ' + stations.length + ' mapped stations. Check connections, access and service with CMRL.', stations.length + ' நிலையங்களின் அடிப்படையில் வரிசை. இணைப்புகள், நுழைவு மற்றும் சேவையைச் சரிபார்க்கவும்.')}</p>${legs}${updatesFor('metro')}<div class="row">${link(sources.metro, t('Journey planner', 'பயணத் திட்டம்'))}${link(timetable, t('CMRL timetable', 'ரயில் அட்டவணை'))}${href('map', icon('TrainFront', 17) + t('Stations', 'நிலையங்கள்'), 'inline', '&amp;layer=metro')}</div></section>`
}

const modes = ['walk', 'drive', 'cycle']
let mode = modes.includes(get('travel')) ? get('travel') : 'walk'
function routePanel(list, total) {
  return `<h2 id="compare-times">${t('Compare travel times', 'பயண நேர ஒப்பீடு')}</h2>
    <small>${t('Estimates exclude time at stops.', 'இடங்களில் செலவிடும் நேரம் நீங்கலாக.')}</small>
    <div class="tabs travel-modes" role="group" aria-labelledby="compare-times">${modes.map((m, i) => `<button data-action="travel" data-mode="${m}" aria-pressed="${mode === m}">${i === 2 ? t('Cycle', 'மிதிவண்டி') : i ? t('Drive', 'வாகனம்') : t('Walk', 'நடை')}<b>…</b></button>`).join('')}</div>
    <div id="road" data-total="${total}" aria-live="polite"></div>
    <div class="refs row">${link(directions(list), t('Google Maps · Walk', 'கூகுள் வரைபடம் · நடை'))} ${link(directions(list, 'driving'), t('Drive', 'வாகனம்'))}</div>`
}
const duration = (seconds) => {
  const m = Math.ceil(seconds / 60)
  return (
    (m >= 60 ? Math.floor(m / 60) + t(' h ', ' மணி ') : '') +
    (m % 60 || !m ? (m % 60) + t(' min', ' நிமி') : '')
  )
}
const intervals = [0, 15, 30, 45, 60, 90, 120, 180, 240, 300]
let allowance = get('stopMinutes', 0)
if (!intervals.includes(allowance)) allowance = 0
function budget(travelSeconds, count) {
  const combined = (minutes) => duration(travelSeconds + count * minutes * 60)
  return `<div class="time-budget">
 <label>${t('Time to allow at each stop', 'ஒவ்வோர் இடத்திலும் செலவிடும் நேரம்')}
 <span class="stop-allowance"><select id="stop-minutes">${intervals.map((n) => `<option value="${n}" ${n === allowance ? 'selected' : ''}>${n ? duration(n * 60) : t('Travel only', 'பயணம் மட்டும்')}</option>`).join('')}</select></span></label>
 <div>${t('Estimated total', 'மொத்த நேர மதிப்பீடு')} <output for="stop-minutes">${combined(allowance)}</output></div>
 </div>`
}
// Match the whole-minute legs used in the schedule and calendar export.
function travelTime(route) {
  return route.legs.reduce((sum, leg) => sum + 60 * Math.ceil(leg.seconds / 60), 0)
}
const cycleLimitKm = cycleLimit / 1000
async function estimate(list, button, directKm) {
  const mode = button.dataset.mode
  const result = await estimateItinerary(list, mode).catch(() => ({ route: null }))
  // With an unmapped stop we can only compare the straight-line distance.
  if (mode === 'cycle' && !result.route && !result.reason && directKm > cycleLimitKm)
    result.reason = 'direct-limit'
  const { route, reason } = result
  if (button.isConnected) {
    const time = button.querySelector('b')
    time.textContent = route
      ? duration(travelTime(route))
      : reason === 'cycle-limit' || reason === 'direct-limit'
        ? t('Over ' + km(cycleLimitKm), km(cycleLimitKm) + ' மேல்')
        : t('No estimate', 'தகவல் இல்லை')
    time.classList.toggle('unavailable', !route)
  }
  return result
}
export async function loadRoad(selected) {
  const box = document.querySelector('#road')
  if (!box) return
  if (modes.includes(selected)) {
    mode = selected
    save('travel', mode)
  }
  const here = mode,
    list = days[day].slice(),
    directKm = Number(box.dataset.total)
  box.setAttribute('aria-busy', 'true')
  box.innerHTML = `<small>${t('Tracing streets…', 'வழித்தடம் தேடப்படுகிறது…')}</small>`
  let current
  for (const button of document.querySelectorAll('[data-action=travel]')) {
    const active = button.dataset.mode === here
    button.setAttribute('aria-pressed', String(active))
    // Each new plan has fresh buttons. Switching modes reuses the other estimates.
    if (active) current = estimate(list, button, directKm)
    else if (!selected) void estimate(list, button, directKm)
  }
  const { route, reason } = await current
  if (!box.isConnected || mode !== here) return
  const url = '&amp;route=' + list.join(',') + (route ? '&amp;mode=' + here : '')
  const action = href(
    'map',
    icon('Route', 18) + (route ? t('Trace route', 'வழியைக் காட்டு') : t('View stops', 'இடங்களைப் பார்')),
    'primary',
    url,
  )
  const travelSeconds = route && travelTime(route)
  box.dataset.duration = route?.seconds ?? ''
  const unavailable =
    reason === 'cycle-limit'
      ? t(
          'The mapped cycling route exceeds the ' + km(cycleLimitKm) + ' estimate limit.',
          'வரைபடத்தில் மிதிவண்டி வழித்தடம் ' + km(cycleLimitKm) + ' கணிப்பு வரம்பை மீறுகிறது.',
        )
      : reason === 'direct-limit'
        ? t(
            'Cycling estimates cover mapped routes up to ' + km(cycleLimitKm) + '.',
            'வரைபடத்தில் உள்ள வழித்தடங்களுக்கு ' + km(cycleLimitKm) + ' வரை மட்டுமே மிதிவண்டிப் பயண நேரம் கணிக்கப்படும்.',
          )
        : t('Street estimate unavailable.', 'சாலை மதிப்பீடு கிடைக்கவில்லை.')
  box.innerHTML = route
    ? `<div class="row route-total"><h2>${duration(travelSeconds)}</h2><strong>${km(route.metres / 1000)}</strong></div>
 <ol class="road-legs">${route.legs.map((leg, i) => `<li><span>${name(byId.get(list[i + 1]))}</span><b>${leg.seconds ? duration(leg.seconds) : t('Same road point', 'அதே சாலைப் புள்ளி')}</b></li>`).join('')}</ol>
 ${here === 'cycle' ? '<p class="route-note">' + t('Estimated at 12 km/h on mapped streets, including mixed traffic. No protected lane or safe crossing is implied. Check signs and current access before riding.', 'மணிக்கு 12 கி.மீ. வேகத்தில் பொதுச் சாலைகளுக்கான மதிப்பீடு. தனி மிதிவண்டிப் பாதையோ பாதுகாப்பான கடப்பிடமோ உறுதியில்லை. பயணத்துக்கு முன் அறிவிப்புகளைப் பாருங்கள்.') + '</p>' : compareButton(list)}
 ${budget(travelSeconds, list.length)}
 ${action}
 <p class="route-note">${t('Between mapped road points, up to ', 'வரைபடச் சாலைப் புள்ளிகள் இடையே. இடத்திலிருந்து அதிகபட்சம் ')}${route.offset}${t(' m from a pin. Traffic, turns and entrance access can change the trip. Confirm directions before leaving.', ' மீ வரை விலகலாம். போக்குவரத்து, திருப்பங்கள், நுழைவாயில்களைச் சரிபார்க்கவும்.')}</p>
 <small class="road-credit">${link('./routes/README.txt', 'Geofabrik · 2026-12-28')} ${link('https://www.openstreetmap.org/copyright', '© OpenStreetMap · ODbL')}</small>`
    : `<h2>${km(directKm)}</h2><p>${t('This is the straight-line distance between stops.', 'இடங்களுக்கு இடையிலான நேர்கோட்டுத் தொலைவு.')} ${unavailable}</p>${action}`
  if (route)
    box.querySelector('#stop-minutes').addEventListener('change', (event) => {
      const minutes = Number(event.target.value)
      if (!intervals.includes(minutes)) return
      allowance = minutes
      save('stopMinutes', minutes)
      box.querySelector('output').textContent = duration(travelSeconds + list.length * minutes * 60)
    })
  box.setAttribute('aria-busy', 'false')
}

// An explicit preview protects the order of saved days and shared links.
function compareButton(list) {
  return list.length < 3
    ? ''
    : `<div class="order-check"><button data-action="compare-order" class="inline">${icon('Route', 17)} ${t('Find the fastest order', 'விரைவான வரிசையைக் காண்க')}</button><div role="status"></div></div>`
}
export async function compareDay(button) {
  const list = days[day].slice(),
    selected = mode
  const status = button.nextElementSibling
  button.disabled = true
  status.textContent = t('Comparing routes…', 'வழித்தடங்களை ஒப்பிடுகிறது…')
  await new Promise((resolve) => setTimeout(resolve, 30))
  if (!button.isConnected) return
  const best = await compareOrders(list, selected).catch(() => null)
  if (!button.isConnected) return
  button.hidden = true
  if (!best) {
    status.textContent = t('Route comparison unavailable.', 'வழித்தடங்களை ஒப்பிட முடியவில்லை.')
    return
  }
  const start = t('Starting at ', 'தொடக்கம் · ') + name(byId.get(list[0]))
  if (best.ids.join() === list.join()) {
    status.innerHTML =
      start +
      ' · ' +
      t('This order already has the lowest estimated travel time.', 'இந்த வரிசையில் பயண நேரம் மிகக் குறைவு.')
    return
  }
  const original = Number(button.closest('#road').dataset.duration)
  const delta = Math.max(0, Math.floor((original - best.seconds) / 60))
  status.innerHTML = `<strong>${delta ? duration(delta * 60) + t(' saved', ' மிச்சம்') : t('Under a minute saved', 'ஒரு நிமிடத்திற்கும் குறைவான சேமிப்பு')}</strong>
  <p>${best.ids.map((id) => name(byId.get(id))).join(' → ')}</p>
  ${href('plan', t('Preview faster day', 'முன்னோட்டம்') + icon('ArrowRight', 16), 'outline', '&amp;days=' + best.ids.join(','))}`
}
