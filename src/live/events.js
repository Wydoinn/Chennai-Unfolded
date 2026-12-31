import { editorial } from './editorial.js'
import { t, link, date, icon, name } from '../shared/ui.js'
import { escapeHTML as esc } from '../shared/core.js'
import { byId } from '../catalog/content.js'
import { visits } from '../catalog/visits.js'
import { cityData, readCity, publisherLink } from './feeds.js'
import { localDate } from '../../server/dates.js'

const categories = {
  all: ['All events', 'அனைத்து நிகழ்வுகள்'],
  season: ['Seasonal programmes', 'பருவ விழாக்கள்'],
  festival: ['Festivals', 'விழாக்கள்'],
  music: ['Music', 'இசை'],
  dance: ['Dance', 'நடனம்'],
  theatre: ['Theatre', 'நாடகம்'],
  walk: ['Walks', 'நடைப்பயணங்கள்'],
  workshop: ['Workshops', 'பயிலரங்குகள்'],
  exhibition: ['Exhibitions', 'கண்காட்சிகள்'],
  museum: ['Museum events', 'அருங்காட்சியக நிகழ்வுகள்'],
  city: ['Around Chennai', 'நகர நிகழ்வுகள்'],
}
export const updatesFor = (mode, ids = [], area = '') =>
  `<div data-city="${mode}" data-places="${esc(ids.join(','))}" data-area="${esc(area.split(' · ')[0])}"></div>`
// Preserve a visitor's search when changing language or display mode without
// storing the query in browser storage, the shared URL or a publisher request.
export function keepCalendarState() {
  const panel = document.querySelector('[data-city=calendar]')
  if (!panel) return
  const filters = [...document.querySelectorAll('.city-filters [id]')].map((el) => [el.id, el.value])
  const limit = panel.limit
  return () => {
    for (const [id, value] of filters) document.getElementById(id).value = value
    document.querySelector('[data-city=calendar]').limit = limit
  }
}
export function calendar() {
  return `<section id="schedule">
    ${updatesFor('notices')}
    <div class="section-line"><h2>${t('What’s on', 'நிகழ்ச்சி நிரல்')}</h2></div>
    <p>${t('Chennai time · Confirm access and admission with the organizer.', 'சென்னை நேரம் · அனுமதி மற்றும் கட்டணத்தை அமைப்பாளரிடம் உறுதிப்படுத்துங்கள்.')}</p>
    <div class="city-filters">
    <input type="search" id="event-search" aria-label="${t('Search events', 'நிகழ்வுகளைத் தேடு')}" placeholder="${t('Event, venue or neighbourhood', 'நிகழ்வு, இடம் அல்லது பகுதி')}">
    <span class="city-category"><select id="event-category" aria-label="${t('Event type', 'நிகழ்வு வகை')}">${Object.entries(
      categories,
    )
      .map(([id, pair]) => `<option value="${id}">${t(...pair)}</option>`)
      .join('')}</select></span>
    <input id="event-date" type="date" min="${localDate(Date.now())}" aria-label="${t('Event date', 'நிகழ்வு நாள்')}">
    <button class="inline" data-reset-events>${t('Reset', 'மீட்டமை')}</button></div>
    ${updatesFor('calendar')}
    <details class="publisher-list"><summary>${t('Sources and refresh status', 'ஆதாரங்களும் புதுப்பிப்பு நிலையும்')}</summary>${updatesFor('sources')}</details>
  </section>`
}

const stamp = (ms) => date(ms, { dateStyle: 'medium', timeStyle: 'short' }) + ' IST'
const original = (s) => `<span lang="${/[அ-௿]/.test(s) ? 'ta' : 'en'}">${esc(s)}</span>`
function attribution(r) {
  return `<div class="city-source">${link(r.url, esc(r.publisher))}
  ${r.officialUrl ? link(r.officialUrl, t('Official programme', 'அதிகாரப்பூர்வ நிரல்')) : ''}
  <small class="${r.stale ? 'stale' : ''}">${r.stale ? t('Stale · last checked', 'பழைய தகவல் · கடைசி சரிபார்ப்பு') : t('Checked', 'சரிபார்ப்பு')} · ${stamp(r.checked)}</small></div>`
}
function when(row) {
  const { start, end, time, endTime } = row
  const multiple = start !== end
  const show = (value) => `<time datetime="${value}">${date(value)}</time>`
  const timing = time
    ? `<span>${esc(time)}${endTime && !multiple ? ' – ' + esc(endTime) : ''} IST</span>`
    : ''
  return (
    show(start) +
    (multiple && timing ? ' · ' + esc(time) + ' IST' : '') +
    (multiple ? ' – ' + show(end) + (endTime ? ' · ' + esc(endTime) + ' IST' : '') : '') +
    (!multiple && timing ? '<br>' + timing : '')
  )
}
// Describe only currently displayed, fresh calendar listings. Keep date-only
// listings date-only instead of assigning an arbitrary local start time.
function eventMetadata(row) {
  const iso = (date, time) => esc(date + (time ? 'T' + time + ':00+05:30' : ''))
  return `<meta itemprop="startDate" content="${iso(row.start, row.time)}">
  ${row.end && (row.end !== row.start || row.endTime) ? `<meta itemprop="endDate" content="${iso(row.end, row.endTime)}">` : ''}
  <link itemprop="url" href="${esc(row.url)}">
  <link itemprop="eventStatus" href="https://schema.org/${row.status === 'rescheduled' ? 'EventRescheduled' : 'EventScheduled'}">
  <span hidden itemprop="location" itemscope itemtype="https://schema.org/Place"><meta itemprop="name" content="${esc(row.venue)}"></span>`
}
function event(row, compact, mode) {
  const structured = mode === 'calendar' && !row.stale && !!row.venue
  const place = byId.get(row.place)
  const actions =
    place && mode !== 'story'
      ? `<button class="inline" data-story="${place.id}">${icon('MapPin', 16)} ${name(place)}</button>
   ${mode === 'plan' ? '' : `<button class="outline" data-add="${place.id}">${icon('Plus', 16)} ${t('Add venue', 'இடம் சேர்')}</button>`}`
      : ''
  const info = [
    row.venue,
    row.location,
    row.organizer,
    row.tickets === 'Free' ? t('Free entry', 'இலவச அனுமதி') : row.tickets,
  ].filter((s, i, all) => s && !all.slice(0, i).some((v) => v?.toLowerCase().includes(s.toLowerCase())))
  const type = t(...(Object.hasOwn(categories, row.category) ? categories[row.category] : categories.city))
  return `<article class="${compact ? 'city-item' : 'event-row'}" data-event="${esc(row.place || 'city')}"${structured ? ' itemscope itemtype="https://schema.org/Event"' : ''}>
   ${structured ? eventMetadata(row) : ''}
   <div><p class="eyebrow">${row.status === 'rescheduled' ? t('Rescheduled', 'நேர மாற்றம்') + ' · ' : ''}${type} · ${t('Feed', 'தானியக்கம்')}</p>
   <div class="event-time">${when(row)}</div></div>
   <div><h3${structured ? ' itemprop="name"' : ''}>${original(row.title)}</h3><p>${info.map(esc).join(' · ')}</p>
   ${attribution(row)}</div>${actions ? `<div class="row">${actions}</div>` : ''}</article>`
}
function notices(items) {
  if (!items.length) return ''
  return `<section class="visit-notices" aria-label="${t('Visitor notices', 'பயண அறிவிப்புகள்')}">${items
    .map(
      (
        row,
      ) => `<article data-notice="${esc(row.place || 'city')}"><small>${t('Access notice', 'அனுமதி அறிவிப்பு')}${row.published ? ' · ' + t('Published', 'வெளியீடு') + ' ' + date(row.published) : ''}</small>
   <h3>${row.kind === 'notice' ? name(byId.get(row.place)) : original(row.title)}</h3>
   <p>${row.detail ? esc(t(row.detail, row.detailTa || row.detail)) : t('Check with the venue for current access.', 'தற்போதைய அனுமதியை நிர்வாகத்திடம் உறுதி செய்யுங்கள்.')}</p>
   ${attribution(row)}${visits[row.place] ? link(visits[row.place], t('Check with venue', 'நிர்வாகத்தை அணுகுக')) : ''}</article>`,
    )
    .join('')}</section>`
}
function visitorInfo(items) {
  return items
    .map(
      (r) =>
        `<section class="visit"><h3>${name(byId.get(r.place))}</h3><p>${esc(t(r.detail, r.detailTa || r.detail))}</p>${attribution(r)}</section>`,
    )
    .join('')
}
function news(rows, limit = 2) {
  if (!rows.length) return ''
  const render = (r) =>
    `<div class="bulletin"><small>${t('Published', 'வெளியீடு')} · ${date(r.published)}</small><p>${original(r.title)}</p>${attribution(r)}</div>`
  return (
    rows.slice(0, limit).map(render).join('') +
    (rows.length > limit
      ? `<details><summary>${t('More announcements', 'மேலும் அறிவிப்புகள்')} (${rows.length - limit})</summary>${rows.slice(limit).map(render).join('')}</details>`
      : '')
  )
}
const notice = (r) => r.kind === 'notice' || (r.kind === 'report' && r.place && r.access)
function results(node, data) {
  const mode = node.dataset.city
  const { items, enabled, loading, offline, today, publishers } = data
  const ids = node.dataset.places.split(',').filter(Boolean)
  const area = node.dataset.area.toLowerCase()
  const related = (r) =>
    ids.includes(r.place) || (area && [r.location, r.venue].some((v) => v?.toLowerCase().includes(area)))
  const relevantSources = publishers.filter((p) =>
    mode === 'metro'
      ? p.id === 'metro'
      : mode === 'reports'
        ? ['local', 'district', 'gcc', 'city-news'].includes(p.id)
        : mode === 'calendar'
          ? ![
              'local',
              'district',
              'gcc',
              'city-news',
              'metro',
              'admission',
              'museum-access',
              'park',
              'croc',
              'zoo',
            ].includes(p.id)
          : true,
  )
  const disabled = !enabled || (publishers.length && publishers.every((p) => p.status === 'disabled'))
  const checking = loading || relevantSources.some((p) => p.status === 'loading')
  const unavailable = offline || !relevantSources.some((p) => p.status === 'ok')
  const empty = disabled
    ? t('Updates disabled', 'புதுப்பிப்புகள் முடக்கப்பட்டுள்ளன')
    : checking
      ? t('Checking publishers…', 'தகவல்களைச் சரிபார்க்கிறோம்…')
      : unavailable
        ? t('Updates unavailable. Retrying automatically.', 'தகவல் கிடைக்கவில்லை. தானாக மீண்டும் முயற்சிக்கிறோம்.')
        : t('No verified updates to show.', 'சரிபார்க்கப்பட்ட புதிய தகவல்கள் இல்லை.')
  const retry =
    !disabled && !checking && unavailable && node.closest('.live')
      ? `<button class="inline retry-updates" data-action="retry-updates" aria-label="${t('Retry updates', 'மீண்டும் முயல்க · புதுப்பிப்புகள்')}">${t('Retry', 'மீண்டும் முயல்க')}</button>`
      : ''
  if (mode === 'sources') {
    const descriptions = {
      'museum-events': t('events', 'நிகழ்வுகள்'),
      'museum-access': t('access', 'அனுமதி'),
      admission: t('fees', 'கட்டணம்'),
      city: t('calendar', 'நிரல்'),
      rss: 'RSS',
      'city-news': t('news', 'செய்திகள்'),
    }
    const states = {
      ok: ['Checked', 'சரிபார்த்தது'],
      stale: ['Stale', 'பழைய தகவல்'],
      unavailable: ['Retrying', 'மீண்டும் முயற்சி'],
      loading: ['Checking', 'சரிபார்ப்பு'],
      disabled: ['Disabled', 'முடக்கப்பட்டது'],
    }
    return (
      publishers
        .map(
          (p) =>
            `<p>${link(publisherLink(p.id), esc(p.name) + (descriptions[p.id] ? ' · ' + descriptions[p.id] : ''))} ${t(...(Object.hasOwn(states, p.status) ? states[p.status] : states.unavailable))} ${p.checked ? stamp(p.checked) : ''}</p>`,
        )
        .join('') || empty
    )
  }
  if (mode === 'notices') return notices(items.filter(notice))
  if (mode === 'visits') return visitorInfo(items.filter((r) => r.kind === 'venue'))
  if (mode === 'metro' || mode === 'reports') {
    const rows = items.filter((r) =>
      mode === 'metro' ? r.kind === 'metro' : r.kind === 'report' && !notice(r),
    )
    const fallback = retry
      ? `<div class="row feed-error"><small>${empty}</small>${retry}</div>`
      : `<small>${empty}</small>`
    return news(rows, mode === 'metro' ? 1 : 2) || fallback
  }
  const all = items.filter((r) => r.kind === 'event')
  if (mode === 'calendar') {
    const query = document.querySelector('#event-search').value.toLowerCase().trim()
    const type = document.querySelector('#event-category').value
    const picker = document.querySelector('#event-date')
    picker.min = today
    if (picker.value && picker.value < today) picker.value = ''
    const rows = all.filter(
      (r) =>
        (!picker.value || (r.start <= picker.value && r.end >= picker.value)) &&
        (type === 'all' || (type === 'season' ? r.season : r.category === type)) &&
        (!query ||
          [r.title, r.venue, r.organizer, r.location, byId.get(r.place)?.en.name, byId.get(r.place)?.ta.name]
            .join(' ')
            .toLowerCase()
            .includes(query)),
    )
    const limit = node.limit || 12
    const changes = data.changes
      .map(
        (r) =>
          `<p><strong>${r.status === 'cancelled' ? t('Cancelled', 'ரத்து') : t('Postponed', 'ஒத்திவைப்பு')}</strong> · ${esc(r.start)} ${esc(r.time)} · ${link(r.url, esc(r.title))} · ${esc(r.venue)} · ${stamp(r.checked)}</p>`,
      )
      .join('')
    const picks = editorial(Date.now(), [...all, ...data.changes])
      .filter(
        (n) =>
          (!picker.value || (n.start <= picker.value && picker.value <= n.end)) &&
          ['all', 'season', n.category].includes(type) &&
          [...n.title, ...n.venue].join(' ').toLowerCase().includes(query),
      )
      .map(
        (n) =>
          `<aside class="field-intro"><small>${t('Editorial calendar', 'ஆசிரியர் தொகுப்பு')} · ${date(n.checked)}</small><h3>${t(...n.title)}</h3><p>${date(n.start)} – ${date(n.end)} · ${t(...n.venue)}</p>${link(n.url, esc(n.organizer))} · ${link(n.programme, t('Programme', 'நிகழ்ச்சி நிரல்'))}</aside>`,
      )
      .join('')
    return `${changes}${picks}<p class="feed-check" role="status">${t('Automatic listings', 'தானியக்கப் பட்டியல்')} · ${all.length ? rows.length + ' ' + t('events', 'நிகழ்வுகள்') : empty}</p>${!all.length ? retry : ''}
      ${rows
        .slice(0, limit)
        .map((r) => event(r, false, mode))
        .join('')}
      ${rows.length > limit ? `<button class="outline" data-more-events>${t('Show more events', 'மேலும் நிகழ்வுகள்')} (${rows.length - limit})</button>` : ''}`
  }
  const relevant = items.filter(related)
  const events =
    mode === 'season'
      ? all.filter((r) => r.season && !data.featured.has(r))
      : relevant.filter((r) => r.kind === 'event')
  if (mode === 'guide') for (const r of events) data.featured.add(r)
  const label =
    mode === 'season'
      ? t('Seasonal programmes', 'பருவ விழாக்கள்')
      : mode === 'guide'
        ? t('In the neighbourhood', 'இந்தப் பகுதியில்')
        : t('Upcoming and ongoing', 'நடைபெறும் மற்றும் வரவிருக்கும் நிகழ்வுகள்')
  const compact = events.length
    ? `<section class="related-events"><h3>${label}</h3>${events
        .slice(0, 3)
        .map((r) => event(r, true, mode))
        .join('')}${
        events.length > 3
          ? `<details><summary>${t('More events', 'மேலும் நிகழ்வுகள்')} (${events.length - 3})</summary>${events
              .slice(3)
              .map((r) => event(r, true, mode))
              .join('')}</details>`
          : ''
      }</section>`
    : ''
  return notices(relevant.filter(notice)) + visitorInfo(relevant.filter((r) => r.kind === 'venue')) + compact
}
const mounted = 'main [data-city],dialog[open] [data-city]'
let expiryTimer
function paint() {
  clearTimeout(expiryTimer)
  const nodes = document.querySelectorAll(mounted)
  if (!nodes.length) return
  const data = cityData()
  data.featured = new Set()
  const earliest = Math.min(...[...data.items, ...data.changes].map((r) => r.validUntil))
  if (Number.isFinite(earliest)) expiryTimer = setTimeout(paint, Math.max(1, earliest - Date.now()))
  for (const node of nodes) {
    const html = results(node, data)
    if (node.rendered === html) continue
    const open = node.querySelector('details[open]')
    node.innerHTML = html
    if (open && node.querySelector('details')) node.querySelector('details').open = true
    node.rendered = html
  }
}
export function refreshCity(reconnected = false) {
  if (!document.querySelector(mounted)) return
  paint()
  readCity(reconnected)?.then(paint)
}
export async function retryUpdates(button) {
  const panel = button.closest('[data-city]')
  if (button.getAttribute('aria-busy') === 'true') return
  button.setAttribute('aria-busy', 'true')
  button.textContent = t('Checking…', 'சரிபார்க்கிறோம்…')
  await readCity(true)
  if (!panel.isConnected) return
  if (button === document.activeElement) {
    panel.tabIndex = -1
    panel.focus({ preventScroll: true })
  }
  paint()
  if (button.isConnected) {
    button.removeAttribute('aria-busy')
    button.textContent = t('Retry', 'மீண்டும் முயல்க')
    if (document.activeElement === panel) button.focus({ preventScroll: true })
  }
}
export function filterEvents(target) {
  const node = document.querySelector('[data-city=calendar]')
  if (!node) return
  if (target.hasAttribute('data-reset-events')) {
    document.querySelector('#event-search').value = ''
    document.querySelector('#event-category').value = 'all'
    document.querySelector('#event-date').value = ''
  }
  const current = node.querySelectorAll('.event-row').length
  const more = target.hasAttribute('data-more-events')
  node.limit = more ? current + 12 : 12
  paint()
  if (more) node.querySelectorAll('.event-row')[current]?.querySelector('a')?.focus()
}
