import './screen.css'
import {
  routeReview,
  timetableOnly,
  routeNumbers,
  directions,
  neighbour,
  stopNames,
  distinctJourneys,
  orderedCalls,
} from './bus-directory.js'
import { connectionsPanel } from './places.js'
import { byId, places } from '../catalog/content.js'
import { stations } from '../planner/transit.js'
import { southern, mtc } from '../catalog/fieldwork.js'
import { stationImage, routeImage, hasSitePhoto } from './images.js'
import { credit, listing, imageNote } from '../catalog/cards.js'
import { t, href, link, get, save, pic, name, km, icon } from '../shared/ui.js'
import { escapeHTML as esc, nearest, distance } from '../shared/core.js'
import { load, normalize, nearby, journey, services } from './data.js'
import { label, ends, nav, stopLink, mapLink } from './common.js'

const stopWord = (db) => (db.rail ? t('Stations', 'நிலையங்கள்') : t('Bus stops', 'நிறுத்தங்கள்'))
const linesWord = (db) => (db.rail ? t('Corridors', 'வழித்தடங்கள்') : t('Routes', 'தடங்கள்'))
const time = (m) =>
  String(Math.floor(m / 60) % 24).padStart(2, '0') +
  ':' +
  String(m % 60).padStart(2, '0') +
  (m >= 1440 ? ' (+1)' : '')
const days = () => ({
  Daily: t('Daily', 'தினமும்'),
  Sunday: t('Sunday', 'ஞாயிறு'),
  MonSat: t('Mon–Sat', 'திங்கள்–சனி'),
  Regular: t('Check days', 'நாட்களைச் சரிபார்க்கவும்'),
})
const goPoint = (x, y, text) => link('https://www.google.com/maps/search/?api=1&query=' + y + ',' + x, text)
const caption = (db) =>
  db.rail
    ? t(
        'Corridors show connections. Check train stops, service days and platforms before travel.',
        'பாதைகள் இணைப்புகளைக் காட்டுகின்றன. ரயில் நிறுத்தங்கள், நாட்கள், நடைமேடையை உறுதிசெய்யவும்.',
      )
    : t(
        'Check the destination board and side of the road. Some services list only selected stops.',
        'சேருமிடம் மற்றும் சாலையின் பக்கத்தைச் சரிபார்க்கவும். சில சேவைகளில் சில நிறுத்தங்கள் மட்டுமே உள்ளன.',
      )
function source(db) {
  return `<p class="tr-note">${db.rail ? t('17 Oct 2026 · Includes older Sunday schedules', '17 அக் 2026 · பழைய ஞாயிறு அட்டவணைகளும் உள்ளன') : t('27 Dec 2026 · MTC', '27 டிச 2026 · மாநகரப் போக்குவரத்து')} · ${t('Scheduled data, no live tracking.', 'நேர அட்டவணை மட்டும்.')} ${caption(db)} ${db.rail ? link(southern, t('Southern Railway', 'தெற்கு ரயில்வே')) : link(mtc, t('MTC timings', 'பேருந்து நேரம்')) + ' · ' + link('https://mtcbus.tn.gov.in/Home/routewiseinfo', t('MTC routes', 'பேருந்துத் தடங்கள்'))}</p>`
}
function credits(db) {
  return `<small class="tr-note">${link('https://github.com/reclaimchennai/ChennaiGTFS/tree/chennai-one-feeds-v2/data/chennai-one', 'Reclaim Chennai')} · CUMTA (Government Open Data Licence – India) · Southern Railway · MTC · ${link('https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors')} · ${link('https://opendatacommons.org/licenses/odbl/1-0/', 'ODbL 1.0')} · <a class="inline" download href="./routes/${db.mode}.bin">${t('Download data', 'தரவைப் பதிவிறக்குக')} (gzip JSON)</a></small>`
}
function cover(db, stop, line) {
  const p = stop ? stationImage(db, stop) : routeImage(db, line)
  if (!p) return ''
  const title = name(p)
  const subject = p.transport ? title : `<button class="inline" data-story="${p.id}">${title}</button>`
  return `<figure class="tr-cover"><button class="tr-zoom" data-action="gallery" data-transport-photo="${p.id}" aria-label="${t('Enlarge photo', 'படத்தைப் பெரிதாக்கு')} · ${title}">${pic(p, false, true)}${icon('Images', 18)}</button><figcaption>${p.photo.context ? '' : subject + ' · '}${credit(p)}${p.photo.date && p.photo.context !== 'satellite' ? ' · ' + esc(String(p.photo.date).slice(0, 4)) : ''}</figcaption></figure>`
}
function stationRow(db, s, meta = '', line = null) {
  const p = stationImage(db, s)
  return nav(
    db,
    `${p ? pic(p) : ''}<span>${label(s)}<small>${meta || esc(s.code) + ' · ' + routeTags(s)}${p ? imageNote(p) : ''}</small></span>${icon('ArrowRight', 16)}`,
    { stop: s.code, ...(line ? { line: line.id } : {}) },
    'tr-item',
  )
}
function routeRow(db, line, s, via = '', compact = false) {
  const photo = routeImage(db, line)
  const i = line.stops.indexOf(s)
  const adj =
    i < 0
      ? ''
      : [line.stops[i - 1], line.stops[i + 1]]
          .map((p, j) =>
            p ? (j ? t('Next', 'அடுத்து') : t('Previous', 'முந்தைய')) + ' · ' + stopLink(db, p, line) : '',
          )
          .filter(Boolean)
          .join(' &nbsp; ')
  const count = line.stops.length + ' ' + stopWord(db)
  const first = db.rail ? '' : time(Math.min(line.daily[0] ?? Infinity, line.weekdays[0] ?? Infinity))
  const schedule = line.times
    ? days()[line.service] + ' · ' + time(line.times[0])
    : first
      ? t('First from origin', 'முதல் புறப்பாடு') + ' ' + first
      : ''
  const info = `<span><strong>${via || ends(line)}</strong><small>${count}${!db.rail && !compact ? routeTag(line.en) : ''}${schedule ? ' · ' + schedule : ''}</small></span>`
  const title = photo
    ? `${pic(photo)}<span><b>${label(line)}</b><small>${ends(line)}</small><small>${count} · ${t('Pictured', 'படம்')} · ${name(photo)}</small></span>`
    : compact
      ? info
      : `<b class="tr-number">${label(line)}</b>${info}`
  return `<div class="tr-route">${nav(db, title + icon('ArrowRight', 16), { line: line.id }, 'tr-item')}${adj ? '<small>' + adj + '</small>' : ''}</div>`
}

function routeTag(number) {
  return timetableOnly(number) ? ' · ' + t('Extra timetable code', 'கூடுதல் அட்டவணைக் குறியீடு') : ''
}

function numberRow(db, { line, number, lines }, stop) {
  if (lines.length === 1) return routeRow(db, line, stop)
  const count = directions(lines).length
  const meta = count + ' ' + t(count === 1 ? 'direction' : 'directions', 'திசைகள்') + routeTag(number)
  const title = `<b class="tr-number">${label(line)}</b><span><strong>${ends(line)}</strong><small>${meta}</small></span>`
  if (stop)
    return `<details class="tr-group"><summary>${title}</summary>${directions(lines)
      .map((item) => directionRow(db, item, stop, true))
      .join('')}</details>`
  return nav(db, title + icon('ArrowRight', 16), { q: number, tab: 'routes' }, 'tr-item')
}
function directionRow(db, { line, variants }, stop, compact = false) {
  if (variants.length === 1) return routeRow(db, line, stop, '', compact)
  return `<details class="tr-group"><summary>${compact ? '' : `<b class="tr-number">${label(line)}</b>`}<span>${ends(line)}<small>${variants.length} ${t('stop patterns', 'நிறுத்த வரிசைகள்')}</small></span></summary>${variants
    .map((r) => {
      const diff = r.stops.find((s, i) => variants.some((v) => v.stops[i] !== s))
      const via = diff ? t('Via ', 'வழி ') + label(diff) + ' · ' + esc(diff.code) : ''
      return routeRow(db, r, stop, via, true)
    })
    .join('')}</details>`
}
function pointHint(stop) {
  const { next, previous } = neighbour(stop)
  if (next) return t('Next · ', 'அடுத்து · ') + label(next)
  return previous ? t('Previous · ', 'முந்தைய · ') + label(previous) : ''
}
function stopGroup(db, { stop, points }, gaps) {
  const gap = (s) => (gaps ? km(gaps.get(s)) + ' · ' : '')
  if (points.length === 1) return stationRow(db, stop, gaps ? gap(stop) + esc(stop.code) : '')
  const pins = new Set(points.map((p) => p.coordinates.join(','))).size
  const count =
    pins === points.length ? t('boarding points', 'ஏறும் இடங்கள்') : t('stop codes', 'நிறுத்தக் குறியீடுகள்')
  const spread = points.some((p) => distance(p.coordinates, stop.coordinates) > 1)
  const numbers = new Set(points.flatMap((p) => p.routes.map((r) => r.en)))
  return `<details class="tr-group"><summary><span>${label(stop)}<small>${gap(stop)}${points.length} ${count} · ${numbers.size} ${t(numbers.size === 1 ? 'route' : 'routes', 'தடங்கள்')}${spread ? t(' · Different areas', ' · வெவ்வேறு பகுதிகள்') : ''}</small></span></summary>
 ${points.map((s) => nav(db, `<span>${[esc(s.code), pointHint(s)].filter(Boolean).join(' · ')}<small>${gap(s)}${routeTags(s)}</small></span>${icon('ArrowRight', 16)}`, { stop: s.code }, 'tr-item')).join('')}</details>`
}
function routeTags(stop) {
  const tags = [...new Set(stop.routes.map(label))]
  return tags.slice(0, 4).join(' · ') + (tags.length > 4 ? ' +' + (tags.length - 4) : '')
}
function nearbyRows(db, rows) {
  if (db.rail)
    return rows.map(({ stop, gap }) => stationRow(db, stop, km(gap) + ' · ' + esc(stop.code))).join('')
  const gaps = new Map(rows.map(({ stop, gap }) => [stop, gap]))
  return stopNames([...gaps.keys()])
    .map((group) => stopGroup(db, group, gaps))
    .join('')
}
function busSummary(db) {
  return `<p>${t('Chennai metropolitan area', 'சென்னைப் பெருநகரப் பகுதி')} · ${stopNames(db.stops).length.toLocaleString('en-IN')} ${t('stop names', 'நிறுத்தப் பெயர்கள்')}</p>`
}
function busControls(db) {
  const { listed, matched, timetableOnly, missing, source } = routeReview
  const points = db.stops.length.toLocaleString('en-IN')
  return `<div class="tr-bus-controls">
 <label data-more-codes><input type="checkbox"> ${t('Include extra timetable codes', 'கூடுதல் அட்டவணைக் குறியீடுகளையும் காட்டு')}</label>
 <details><summary>${t('How we count', 'எண்ணிக்கை விவரம்')}</summary>
 <p>${t(`MTC lists ${listed} route numbers. We have matching schedules for ${matched}. Another ${timetableOnly.length} codes appear only in the timetable. Search an exact code to see its departures.`, `மாநகரப் பேருந்துப் பட்டியலில் உள்ள ${listed} தடங்களில் ${matched} தடங்களுக்கான நேரங்கள் இங்கு உள்ளன. மேலும் ${timetableOnly.length} குறியீடுகள் கால அட்டவணையில் மட்டும் உள்ளன. நேரத்தைக் காண முழுக் குறியீட்டைத் தேடுங்கள்.`)}</p>
 <p>${t('Listed without a matching local timetable', 'இங்கு கால அட்டவணை இல்லாத தடங்கள்')} · ${missing.map(esc).join(', ')} · ${link(source, t('MTC route list', 'மாநகரப் பேருந்து தடப் பட்டியல்'))}</p>
 <p>${t(`The ${points} boarding codes are grouped by stop name. A name can cover opposite sides of the road or different neighbourhoods. Check the code and direction before boarding.`, `${points} நிறுத்தக் குறியீடுகள் பெயரின்படி தொகுக்கப்பட்டுள்ளன. சாலையின் இருபுறங்களிலும் வெவ்வேறு பகுதிகளிலும் ஒரே பெயர் இருக்கலாம். ஏறுவதற்கு முன் குறியீட்டையும் திசையையும் சரிபாருங்கள்.`)}</p>
 </details></div>`
}
function paginate(node, rows, render) {
  let shown = 0
  node.innerHTML = `<div class="tr-grid"></div>`
  const grid = node.firstChild
  const more = document.createElement('button')
  more.className = 'outline'
  function append() {
    const batch = rows.slice(shown, shown + 24)
    grid.insertAdjacentHTML('beforeend', batch.map((row) => render(row)).join(''))
    if (shown) (grid.children[shown]?.querySelector('summary, a') || grid.children[shown])?.focus()
    shown += batch.length
    if (shown < rows.length) {
      more.textContent = t('Show more', 'மேலும்') + ' · ' + shown + ' / ' + rows.length
      node.append(more)
    } else more.remove()
  }
  more.onclick = append
  append()
}
function directory(root, db, query, saved) {
  const q = (query.get('q') || '').slice(0, 100)
  let tab = query.get('tab')
  if (!['routes', 'stops', 'saved'].includes(tab))
    tab = q && !db.routes.some((r) => normalize(r.en) === normalize(q)) ? 'stops' : 'routes'
  root.innerHTML = `<div class="tr-searchbar"><div><h2>${db.rail ? t('Suburban lines', 'புறநகர் ரயில் தடங்கள்') : t('MTC route finder', 'பேருந்துத் தடம் தேடுக')}</h2>${db.rail ? `<p>${db.stops.length} ${stopWord(db)} · ${db.routes.length} ${linesWord(db)}</p>` : busSummary(db)}
 ${href('map', icon('Map', 17) + (db.rail ? t('Rail network', 'ரயில் வரைபடம்') : t('Bus stops map', 'நிறுத்த வரைபடம்')), 'outline', '&amp;layer=' + db.mode)}
 </div><div><label>${db.rail ? t('Station, code, train number or corridor', 'நிலையம், குறியீடு, ரயில் எண் அல்லது தடம்') : t('Route number or stop name', 'தட எண் அல்லது நிறுத்தம்')}<input id="tr-search" type="search" maxlength="100" placeholder="${db.rail ? 'MAS, Tambaram, MRTS…' : '21G, Koyambedu…'}" value="${esc(q)}"></label>
 <div class="row">${(db.rail ? ['MAS', 'MS', 'TBM', 'MRTS'] : ['21G', '29C', '570', 'M70', 'CMBT']).map((k) => nav(db, k, { q: k })).join('')}</div>
 </div></div><div class="row tabs">${Object.entries({
   routes: linesWord(db),
   stops: stopWord(db),
   saved: t('Saved', 'சேமித்தவை'),
 })
   .map(([key, name]) => `<button data-kind="${key}">${name}</button>`)
   .join(
     '',
   )}</div>${db.rail ? `<div data-photo-filter><label><input type="checkbox" data-site-photos> ${t('Station photos only', 'நிலையப் புகைப்படங்கள் மட்டும்')}</label></div>` : busControls(db)}<p role="status"></p><div data-index></div>`
  const input = root.querySelector('#tr-search')
  const onlySite = root.querySelector('[data-site-photos]')
  if (onlySite) {
    onlySite.checked = query.get('photos') === 'site'
    onlySite.onchange = () => draw()
  }
  const moreCodes = root.querySelector('[data-more-codes] input')
  if (moreCodes) {
    moreCodes.checked = query.get('codes') === 'all'
    moreCodes.onchange = () => draw()
  }
  function draw(auto = false) {
    const term = normalize(input.value)
    const operatorOnly = !db.rail && routeReview.missing.some((n) => normalize(n) === term)
    const routes = db.routes.filter(
      (r) => r.terms.includes(term) || r.stops.some((s) => s.terms.includes(term)),
    )
    if (db.rail)
      routes.unshift(
        ...db.trains.filter(
          (run) => run.en === term || (tab === 'saved' && saved.has(run.id) && run.en.includes(term)),
        ),
      )
    const stops = db.stops.filter(
      (s) =>
        s.terms.includes(term) ||
        (db.rail && term.length >= 4 && db.board[s.code]?.some((row) => row.run.en === term)),
    )
    if (term) {
      const rank = (x) =>
        [x.code, x.en, x.ta].some((n) => n && normalize(n) === term)
          ? 0
          : normalize(x.en).startsWith(term)
            ? 1
            : 2
      routes.sort((a, b) => rank(a) - rank(b))
      stops.sort((a, b) => rank(a) - rank(b))
      if (auto && tab !== 'saved')
        tab = operatorOnly || routes.some((r) => rank(r) === 0) || !stops.length ? 'routes' : 'stops'
    }
    for (const el of root.querySelectorAll('[data-kind]'))
      el.setAttribute('aria-pressed', el.dataset.kind === tab)
    if (onlySite) onlySite.closest('[data-photo-filter]').hidden = tab !== 'stops'
    const exact = !db.rail && tab === 'routes' && term ? routes.filter((r) => normalize(r.en) === term) : []
    const busRoutes = !db.rail && tab === 'routes'
    const busStops = !db.rail && tab === 'stops'
    if (moreCodes) {
      moreCodes.parentElement.hidden = !busRoutes || !!exact.length
      moreCodes.closest('.tr-bus-controls').hidden = tab === 'saved'
    }
    let rows,
      unit = t('results', 'முடிவுகள்')
    if (tab === 'saved') rows = [...stops, ...routes].filter((x) => saved.has(x.code || x.id))
    else if (busStops) {
      const code = term && stops.find((s) => normalize(s.code) === term)
      rows = stopNames(code ? [code] : stops)
      unit = t(rows.length === 1 ? 'stop name' : 'stop names', 'நிறுத்தப் பெயர்கள்')
    } else if (busRoutes) {
      rows = exact.length ? directions(exact) : routeNumbers(routes, moreCodes.checked)
      unit = exact.length
        ? t(rows.length === 1 ? 'direction' : 'directions', 'திசைகள்')
        : t('route numbers', 'தட எண்கள்')
    } else if (tab === 'routes') rows = routes
    else rows = onlySite.checked ? stops.filter((s) => hasSitePhoto(db, s)) : stops
    const missing = busRoutes && operatorOnly
    root.querySelector('[role=status]').textContent = rows.length
      ? (exact.length ? exact[0].en + ' · ' : '') +
        rows.length.toLocaleString('en-IN') +
        ' ' +
        unit +
        (exact.length ? routeTag(exact[0].en) : '')
      : tab === 'saved'
        ? t('Save a stop or route from its details.', 'நிலையம் அல்லது தடத்தின் பக்கத்தில் சேமிக்கவும்.')
        : tab === 'stops' && onlySite?.checked && stops.length
          ? t(
              'No site photo for this search. Clear the photo filter to see all stops.',
              'நேரடிப் புகைப்படம் இல்லை. அனைத்து நிறுத்தங்களுக்கும் வடிகட்டியை நீக்கவும்.',
            )
          : busRoutes && routes.length
            ? t(
                'Include extra timetable codes to see these matches.',
                'கூடுதல் அட்டவணைக் குறியீடுகளையும் காட்டவும்.',
              )
            : t('No matches. Try a shorter name.', 'முடிவுகள் இல்லை. குறுகிய பெயரை முயலவும்.')
    if (missing && !rows.length)
      root.querySelector('[role=status]').textContent = t('No local timetable.', 'உள்ளூர் கால அட்டவணை இல்லை.')
    const index = root.querySelector('[data-index]')
    paginate(index, rows, (x) => {
      if (x.points) return stopGroup(db, x)
      if (x.number) return numberRow(db, x)
      if (x.variants) return directionRow(db, x, undefined, true)
      return x.code ? stationRow(db, x) : routeRow(db, x)
    })
    if (missing)
      index.insertAdjacentHTML(
        'afterbegin',
        `<p>${esc(input.value)} · ${link(routeReview.source, t('Listed by MTC. Check the operator for stops and times.', 'மாநகரப் பேருந்து பட்டியலில் உள்ளது. நிறுத்தங்களையும் நேரங்களையும் அங்கு பார்க்கவும்.'))}</p>`,
      )
    const url = new URL(location.href)
    if (input.value) url.searchParams.set('q', input.value)
    else url.searchParams.delete('q')
    if (onlySite?.checked) url.searchParams.set('photos', 'site')
    else url.searchParams.delete('photos')
    if (moreCodes?.checked) url.searchParams.set('codes', 'all')
    else url.searchParams.delete('codes')
    url.searchParams.set('tab', tab)
    history.replaceState(history.state, '', url)
  }
  input.oninput = () => draw(true)
  for (const el of root.querySelectorAll('[data-kind]'))
    el.onclick = () => {
      tab = el.dataset.kind
      draw()
    }
  draw(!query.has('tab'))
}
function departures(db, s) {
  const board = db.board[s.code] || []
  const entrances = db.entrances[s.code] || []
  return `<div class="row">${entrances.map(([key, x, y]) => goPoint(x, y, t('Entrance ', 'நுழைவாயில் ') + esc(key))).join('')}</div>
 <details class="fold"><summary>${t('Scheduled departures', 'ரயில் புறப்பாடுகள்')} · ${board.length}</summary>
 <p>${t('IST · Train · Scheduled endpoints · Service days. Some calls are missing. (+1) means after midnight.', 'இந்திய நேரம் · ரயில் · முனையங்கள் · நாட்கள். சில நேரங்கள் இல்லை. (+1) மறுநாள்.')}</p>
 <div class="tr-board" tabindex="0"></div></details>`
}
// Keep hundreds of links out of the station view until the board is requested.
function prepareBoard(root, db, s) {
  const board = db.board[s.code]
  const output = root.querySelector('.tr-board')
  const fold = output.closest('details')
  fold.ontoggle = () => {
    if (!fold.open) return
    output.innerHTML = board
      .map(
        ({ minute: m, run: { id, en: n, head, service } }) =>
          `<div>${time(m)} · ${nav(db, esc(n), { line: id })} · ${head
            .split('-')
            .map((code) => (db.index.has(code) ? stopLink(db, db.index.get(code)) : esc(code)))
            .join(' → ')} · ${days()[service] || esc(service)}</div>`,
      )
      .join('')
    fold.ontoggle = null
  }
}
function stopOrder(db, line) {
  const calls = db.rail ? line.stops.map((s, index) => ({ index, points: [s] })) : orderedCalls(line.stops)
  return calls
    .map(({ index, points }) => {
      if (points.length === 1) {
        const [s] = points
        const meta =
          (line.times ? time(line.times[index]) + ' · ' : '') +
          esc(s.code) +
          ' · ' +
          new Set(s.routes.map((r) => r.en)).size +
          ' ' +
          linesWord(db)
        return `<li value="${index + 1}">${stationRow(db, s, meta, line)}</li>`
      }
      const links = points.map((s, i) => {
        const metres = i ? Math.round(distance(points[i - 1].coordinates, s.coordinates) * 1000) : 0
        const gap = i ? ' · ' + metres + t(' m from previous pin', ' மீ. முந்தைய குறியிலிருந்து') : ''
        return nav(
          db,
          `<span>${esc(s.code)}${gap}</span>${icon('ArrowRight', 16)}`,
          { stop: s.code, line: line.id },
          'tr-item',
        )
      })
      return `<li value="${index + 1}" class="tr-calls"><strong>${label(points[0])}</strong><small>${points.length} ${t('boarding points', 'ஏறும் இடங்கள்')}</small>${links.join('')}</li>`
    })
    .join('')
}
function detail(root, db, s, line) {
  const options = s ? s.routes : db.rail ? [] : db.routes.filter((r) => r.en === line.en && r !== line)
  const ordered = line && s && !line.times ? [line, ...options.filter((r) => r !== line)] : options
  const choices = db.rail ? ordered : s ? routeNumbers(ordered) : directions(ordered)
  const reverse =
    !s &&
    options.find(
      (r) =>
        distance(r.stops[0].coordinates, line.stops.at(-1).coordinates) < 0.45 &&
        distance(r.stops.at(-1).coordinates, line.stops[0].coordinates) < 0.45,
    )
  const placesNear = s
    ? nearest(
        s.coordinates,
        places.filter((p) => p.id !== s.place && p.category !== 'metro'),
      )
        .filter((x) => x.km < 3)
        .slice(0, 4)
    : []
  const metro = s
    ? nearest(s.coordinates, stations)
        .filter((x) => x.km < 2)
        .slice(0, 2)
    : []
  const close = s ? nearby(db, s.coordinates, 0.5).filter((x) => x.stop !== s) : []
  const p = byId.get(s?.place)
  root.innerHTML = `<div class="row">${nav(db, '← ' + linesWord(db), {})}${s && line ? nav(db, label(line) + ' · ' + ends(line), { line: line.id }) : ''}</div>
 <div class="tr-top"><div><small>${db.rail ? t('17 Oct 2026 · Timetable only', '17 அக் 2026 · அட்டவணை மட்டும்') : t('27 Dec 2026 · Timetable only', '27 டிச 2026 · அட்டவணை மட்டும்')}</small><h2>${label(s || line)}</h2><p>${s ? esc(s.code) + ' · ' + [...new Set(s.routes.map(label))].slice(0, 6).join(' · ') : ends(line) + (!db.rail ? routeTag(line.en) : '')}</p>
 <div class="row">${mapLink(db, line, s)}<button class="outline" data-keep></button><button class="outline" data-send>${t('Share', 'பகிர்')}</button>${p ? `<button class="outline" data-add="${p.id}">${t('Add to day', 'நாளில் சேர்')}</button>` : ''}</div>
 <div class="row">${s ? goPoint(...s.coordinates, t('Directions', 'வழிகாட்டல்')) : reverse ? nav(db, t('Return direction', 'திரும்பும் திசை'), { line: reverse.id }) : ''}${!db.rail && !s ? nav(db, t('All directions', 'எல்லாத் திசைகள்'), { q: line.en }) : ''}</div>
 ${s ? '<p>' + t('Step-free access is unconfirmed. Check with the operator before departure.', 'படிகளற்ற அணுகலைப் பயணத்திற்கு முன் உறுதிசெய்யவும்.') + '</p>' : ''}
 </div>${cover(db, s, line)}</div>
 ${
   s
     ? (db.rail
         ? departures(db, s)
         : '<p>' +
           t('Open a route for scheduled departures at its origin.', 'தொடக்க நேரத்திற்கு ஒரு தடத்தைத் திறக்கவும்.') +
           '</p>') +
       (close.length
         ? '<p>' +
           t('Other stops nearby', 'அருகிலுள்ள பிற நிறுத்தங்கள்') +
           ' · ' +
           close
             .map((x) => stopLink(db, x.stop) + ' (' + esc(x.stop.code) + ' · ' + km(x.gap) + ')')
             .join(' / ') +
           '</p>'
         : '')
     : `
 ${line.times ? `<p>${days()[line.service]} · ${t('Reported times in IST. Some calls may be missing. (+1) means after midnight.', 'பதிவான இந்திய நேரங்கள். சில நிறுத்தங்கள் விடுபடலாம். (+1) மறுநாள்.')}</p>` : db.rail ? '' : `<details class="fold"><summary>${t('Departures from', 'புறப்பாடுகள்')} ${label(line.stops[0])} · IST</summary>${[line.daily, line.weekdays].map((times, i) => (times.length ? `<p><b>${i ? days().MonSat : days().Daily}</b> · ${times.map(time).join(' · ')}</p>` : '')).join('')}</details>`}
 <h3>${line.stops.length} ${stopWord(db)}</h3><ol class="tr-order">${stopOrder(db, line)}</ol>`
 }
 ${options.length ? `<h3>${s ? linesWord(db) : t('Other directions & patterns', 'பிற திசைகளும் சேவைகளும்')} · ${choices.length}</h3><div data-options></div>` : ''}
 ${metro.length || placesNear.length ? `<h3>${t('Metro & places nearby', 'அருகிலுள்ள மெட்ரோவும் இடங்களும்')}</h3><p>${t('Straight-line distances. Check street access.', 'நேர்கோட்டுத் தொலைவு. நடைபாதையைச் சரிபார்க்கவும்.')}</p><div class="tr-grid">${[...metro, ...placesNear].map((x) => (db.rail ? listing(x.p, km(x.km)) : `<button class="tr-item" data-story="${x.p.id}"><span>${name(x.p)}<small>${km(x.km)}</small></span>${icon('ArrowUpRight', 16)}</button>`)).join('')}</div>` : ''}`
  if (options.length)
    paginate(root.querySelector('[data-options]'), choices, (r) =>
      db.rail ? routeRow(db, r, s) : s ? numberRow(db, r, s) : directionRow(db, r),
    )
}

function paths(db, a, b) {
  const pathsFound = journey(db, a, b)
  const matches = (db.rail ? pathsFound : distinctJourneys(pathsFound)).slice(0, 5)
  const trains = db.rail ? services(db, a, b) : []
  const reported = trains.length
    ? `<details class="fold" open><summary>${t('Trains calling at both stations', 'இரு நிலையங்களிலும் நிற்கும் ரயில்கள்')} · ${trains.length}</summary><p>${t('Recorded departures in IST. Select a train for its stops. (+1) means after midnight.', 'இந்திய நேரம். நிறுத்தங்களுக்கு ரயிலைத் தேர்ந்தெடுக்கவும். (+1) மறுநாள்.')}</p><div class="tr-board" tabindex="0">${trains.map(({ minute, run }) => `<div>${time(minute)} · ${nav(db, label(run), { line: run.id })} · ${days()[run.service]} · ${ends(run)}</div>`).join('')}</div></details>`
    : ''
  // Nearby boarding alternatives, never treated as the same platform.
  const alternatives =
    !matches.length && !trains.length
      ? [
          ...nearby(db, a.coordinates, 0.5)
            .filter((x) => x.stop !== a && journey(db, x.stop, b, false).length)
            .map((x) => [x.stop, b, x.gap]),
          ...nearby(db, b.coordinates, 0.5)
            .filter((x) => x.stop !== b && journey(db, a, x.stop, false).length)
            .map((x) => [a, x.stop, x.gap]),
        ]
      : []

  const price = db.fares?.[a.code + '-' + b.code]
  const fare = price
    ? `<p>${t('Adult single', 'பெரியவர் ஒரு வழி')} · ${t('Second', 'இரண்டாம் வகுப்பு')} ₹${price.second}${price.first ? ' · ' + t('First', 'முதல் வகுப்பு') + ' ₹' + price.first : ''}</p>`
    : ''
  return (
    fare +
    reported +
    (alternatives.length
      ? `<p>${t('Nearby alternatives · straight-line gap. Check walking access.', 'அருகிலுள்ள மாற்று வழிகள் · நேர்கோட்டுத் தூரம். நடைபாதையைச் சரிபார்க்கவும்.')}</p>${alternatives.map(([start, end, gap]) => `<p>${nav(db, label(start) + ' → ' + label(end), { from: start.code, to: end.code })} · ${km(gap)}</p>`).join('')}`
      : '') +
    (matches.length
      ? `<h3>${matches[0].length === 1 ? (db.rail ? t('Same corridor', 'ஒரே வழித்தடம்') : t('Direct options', 'நேரடி வழிகள்')) : t('One change', 'ஒரு மாற்றம்')}</h3><p>${t('By listed stops. Check departures and connections separately.', 'நிறுத்த எண்ணிக்கை வரிசையில். நேரம், இணைப்பை உறுதிசெய்யவும்.')}</p>${matches.map((path) => `<div class="tr-path">${path.map(({ a, b, line, count }) => `<p>${nav(db, label(line), { line: line.id }, 'outline')} ${stopLink(db, a, line)} → ${stopLink(db, b, line)} · ${stopWord(db)} ${count} ${mapLink(db, line, a)}</p>`).join('')}</div>`).join('')}`
      : trains.length
        ? ''
        : `<p>${t('No direct or single-change option for these stops. Try another boarding point.', 'இந்த நிறுத்தங்களுக்கு நேரடி அல்லது ஒரு மாற்றப் பாதை இல்லை. வேறு நிறுத்தத்தைத் தேர்ந்தெடுக்கவும்.')}</p>`)
  )
}
function finder(root, db, query, go, s) {
  const a = db.index.get(query.get('from')),
    b = db.index.get(query.get('to'))
  const value = (x) => (x ? t(x.en, x.ta || x.en) + ' · ' + x.code : '')
  function option(x) {
    const hint = !db.rail && pointHint(x)
    return `<option value="${esc(value(x))}"${hint ? ` label="${hint}"` : ''}></option>`
  }
  const field = (id, title, start) =>
    `<label>${title}<input required autocomplete="off" name="${id}" list="tr-${id}" value="${esc(value(start))}"><datalist id="tr-${id}"></datalist></label>`
  root.innerHTML = `<details class="fold" ${a || b ? 'open' : ''}><summary>${t('Find a connection', 'பயண வழி தேடுக')}</summary><form class="tr-form">${field('from', t('From', 'புறப்படும் இடம்'), a || s)}<button class="outline" type="button" aria-label="${t('Swap stops', 'இடங்களை மாற்று')}">⇄</button>${field('to', t('To', 'சேருமிடம்'), b)}<button class="primary">${t('Find routes', 'தடங்கள் தேடு')}</button></form><p role="status">${db.rail ? '17 Oct 2026 · ' : '27 Dec 2026 · '}${t('Choose the stop with its code. Transfers use the same stop.', 'குறியீட்டுடன் நிறுத்தத்தைத் தேர்ந்தெடுங்கள். ஒரே நிறுத்தத்தில் மாற்றலாம்.')}</p>${a && b ? paths(db, a, b) : ''}</details>`
  const form = root.querySelector('form')
  const [from, to] = [form.elements.from, form.elements.to]
  const options = (input) => {
    const term = normalize(input.value)
    return db.stops.filter((x) => x.terms.includes(term) || value(x) === input.value)
  }
  function suggest(input) {
    input.list.innerHTML = options(input).slice(0, 35).map(option).join('')
  }
  for (const input of [from, to]) {
    input.oninput = () => suggest(input)
    input.onfocus = () => suggest(input)
  }
  form.querySelector('button').onclick = () => {
    ;[from.value, to.value] = [to.value, from.value]
    suggest(from)
    suggest(to)
  }
  function resolve(input) {
    const term = normalize(input.value)
    const rows = options(input)
    const match = rows.filter(
      (x) => value(x) === input.value || [x.en, x.ta, x.code].some((n) => n && normalize(n) === term),
    )
    return match.length === 1 ? match[0] : rows.length === 1 ? rows[0] : null
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    const start = resolve(from),
      end = resolve(to)
    if (!start || !end || start === end) {
      root.querySelector('[role=status]').textContent = t(
        'Choose two different stops from the suggestions, including their codes.',
        'பரிந்துரைகளிலிருந்து குறியீடுகளுடன் இரு வேறு நிறுத்தங்களைத் தேர்ந்தெடுங்கள்.',
      )
      ;(!start ? from : to).focus()
      return
    }
    go('?view=atlas&' + new URLSearchParams({ section: db.mode, from: start.code, to: end.code }))
  }
}
const memory = new Map()
export async function mount(root, query, share, go) {
  const db = await load(query.get('section'))
  if (!root.isConnected) return
  root.dataset.mode = db.mode
  const s = db.index.get(query.get('stop'))
  const candidate = db.lines.get(query.get('line'))
  const line = !s || candidate?.stops.includes(s) ? candidate : null
  const key = 'transit-' + db.mode
  const stored = get(key, [])
  const saved = memory.get(key) || new Set(Array.isArray(stored) ? stored : [])
  memory.set(key, saved)
  root.innerHTML = `<div data-find></div><div data-body></div>${source(db)}${credits(db)}`
  const body = root.querySelector('[data-body]')
  if ((query.has('line') && !line) || (query.has('stop') && !s))
    root.insertAdjacentHTML(
      'afterbegin',
      `<p role="alert">${t('That stop or route could not be matched. Search the current directory.', 'நிறுத்தம் அல்லது தடம் கிடைக்கவில்லை. மீண்டும் தேடவும்.')}</p>`,
    )
  finder(root.querySelector('[data-find]'), db, query, go, s)
  if (s || line) {
    detail(body, db, s, line)
    if (s && db.rail) prepareBoard(body, db, s)
    if (s) body.insertAdjacentHTML('beforeend', connectionsPanel(s.code, db.rail ? 'bus' : 'rail'))
    const keep = root.querySelector('[data-keep]')
    const id = s?.code || line.id
    function paint() {
      keep.setAttribute('aria-pressed', saved.has(id))
      keep.textContent = saved.has(id) ? t('Saved', 'சேமித்தவை') : t('Save', 'சேமி')
    }
    paint()
    keep.onclick = () => {
      if (saved.has(id)) saved.delete(id)
      else saved.add(id)
      save(key, [...saved])
      paint()
    }
    root.querySelector('[data-send]').onclick = () => share(location.href)
  } else directory(body, db, query, saved)
  document.title = (root.querySelector('h2')?.textContent || db.mode) + ' · Chennai Unfolded'
}

export async function plan(node) {
  const db = await load(node.dataset.transit)
  if (node.dataset.origin) {
    const other = await load(db.rail ? 'bus' : 'rail')
    const s = other.index.get(node.dataset.origin)
    const rows = nearby(db, s.coordinates, db.rail ? 2 : 0.75)
    node.querySelector('div').innerHTML =
      '<div class="tr-grid">' +
      nearbyRows(db, rows) +
      '</div>' +
      (rows.length
        ? t('Straight-line distances. Check street access.', 'நேர்கோட்டுத் தொலைவு. நடைபாதையைச் சரிபார்க்கவும்.')
        : t('No stops in range.', 'அருகில் நிறுத்தங்கள் இல்லை.')) +
      credits(db)
    return
  }
  if (!node.isConnected) return
  let last
  node.querySelector('div').innerHTML =
    node.dataset.days
      .split(',')
      .map((id) => byId.get(id))
      .filter(Boolean)
      .map((p) => {
        const near = nearby(db, p.coordinates, db.rail ? 2 : 0.75, 3)
        const start = last
        last = near[0]?.stop
        const direct =
          start && last && start !== last
            ? nav(db, label(start) + ' → ' + label(last), { from: start.code, to: last.code }, 'outline')
            : ''
        return `${direct}<h4>${name(p)}</h4><div class="tr-grid">${nearbyRows(db, near) || t('No stops in range.', 'அருகில் நிறுத்தங்கள் இல்லை.')}</div>`
      })
      .join('') +
    `<p>${db.rail ? '2' : '0.75'} ${t('km radius · Straight line. Check street access.', 'கி.மீ. ஆரம் · நேர்கோடு. நடைபாதையைச் சரிபார்க்கவும்.')}</p>` +
    nav(db, linesWord(db), {}) +
    source(db) +
    credits(db)
}
