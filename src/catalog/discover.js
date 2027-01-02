import './index.css'
import { offlineControls } from '../shared/offline.js'
import { contribution } from './contribute.js'
import { personal } from './personal.js'
import { matches, onMap, editions, introduction } from './explore.js'
import { areas as districts } from './neighbourhoods.js'
import { updatesFor } from '../live/events.js'
import { routeGuide } from './network.js'
import { trait } from './visits.js'
import { lines } from './lines.js'
import { cleared, filterLabel, openFilters, updateFilters } from './filters.js'
import { byId } from './content.js'
import { guides, collections } from './guides.js'
import { card, listing, saved, visited, recent } from './cards.js'
import { t, $, button, icon, name, pic, href } from '../shared/ui.js'
import { search, suggestedDay, escapeHTML as esc } from '../shared/core.js'

export const filters = { ...cleared, layout: 'grid', query: '', section: 'saved' }
const sections = {
  places: ['Places', 'இடங்கள்'],
  guides: ['Guides', 'உலா'],
  rail: ['Rail', 'ரயில்'],
  bus: ['Bus', 'பேருந்து'],
  metro: ['Metro', 'மெட்ரோ'],
}
const batch = 24
let limit = batch
let selection = []
let section = 'places'

export function snapshot() {
  return { filters, limit, scroll: window.scrollY }
}

function browseTools() {
  if (section === 'bus') return ''
  const ideas = `<button class="outline" data-action="ideas" title="${t('Weekend ideas', 'வார இறுதிப் பயணங்கள்')}">${icon('Route', 18)} <span>${t('Weekend ideas', 'வார இறுதிப் பயணங்கள்')}</span></button>`
  const galleryButton = button('gallery', t('Image gallery', 'படத் தொகுப்பு'), 'Images', 'round')
  if (section === 'rail' || section === 'metro') return `<div class="row">${galleryButton}</div>`
  return `<div class="row">${ideas}${section === 'guides' ? '' : galleryButton}</div>`
}
function tabs() {
  return `<div class="browse-bar"><div class="browse-tabs" role="group" aria-label="${t('Discover', 'கண்டறிய')}">${Object.entries(
    sections,
  )
    .map(
      ([key, label]) =>
        `<a href="?view=atlas${key === 'places' ? '' : '&amp;section=' + key}" data-nav="atlas" data-browse="${key}" ${key === section ? 'aria-current="page"' : ''}>${t(...label)}</a>`,
    )
    .join('')}</div>${browseTools()}</div>`
}
export function atlas(isSaved, selected = 'places', query = new URLSearchParams(), restore) {
  if (!isSaved) {
    const next = Object.hasOwn(sections, selected) ? selected : 'places'
    const area = next === 'places' && districts.find((a) => a.id === query.get('district'))
    const collection = next === 'places' ? query.get('collection') : null
    const guide = area
      ? 'district=' + area.id
      : Object.hasOwn(collections, collection)
        ? 'collection=' + collection
        : ''
    if (restore) {
      Object.assign(filters, restore.filters)
      limit = restore.limit
    } else if (section !== next || filters.fromGuide !== guide) {
      Object.assign(filters, cleared, {
        query: '',
        category: area?.transitOnly ? 'transit' : area || !guide ? '' : collection,
        area: area?.name || '',
        fromGuide: guide,
      })
      limit = batch
    }
    section = next
  }
  if (!isSaved && (section === 'rail' || section === 'bus'))
    return `<section class="wrap page discover transit-atlas"><div class="section-line atlas-head mast"><h1>${section === 'rail' ? t('Suburban rail & MRTS', 'புறநகர் & பறக்கும் ரயில்') : t('Chennai buses', 'மாநகரப் பேருந்துகள்')}</h1></div>${tabs()}<div id="transport"><p role="status">${t('Loading routes…', 'தடங்கள் ஏற்றப்படுகின்றன…')}</p></div></section>`
  if (isSaved) return `<section class="wrap page discover">${savedContent()}</section>`
  const metro = section === 'metro'
  return `<section class="wrap page discover${metro ? ' transit-atlas metro-atlas' : ''}"><div class="section-line atlas-head mast"><h1>${metro ? t('Chennai Metro', 'சென்னை மெட்ரோ') : t('Discover Chennai', 'சென்னை இடங்கள்')}</h1>
</div>
 ${discoverContent(metro)}</section>`
}
function discoverContent(metro) {
  return `${tabs()}
 ${metro ? routeGuide() : ''}
 ${
   section === 'guides'
     ? ''
     : `<div class="filters">
       <label>${icon('Search', 20)}<input id="filter" type="search" value="${esc(filters.query)}" aria-label="${metro ? t('Search Metro stations', 'மெட்ரோ நிலையம் தேடுக') : t('Search places or areas', 'இடம் அல்லது பகுதி தேடுக')}" placeholder="${metro ? t('Search stations', 'தேடுக') : t('Place or area', 'தேடுக')}"></label>
       <button class="outline" data-action="filters" aria-haspopup="dialog">${icon('SlidersHorizontal', 18)}${filterLabel()}<span hidden id="filter-count"></span></button>
       </div><div id="filter-chips"></div>`
 }
 <div id="results">${results(false)}</div>
 ${section === 'places' ? editions() + `<details class="fold" data-buses=""><summary>${t('Find a bus stop', 'பேருந்து நிறுத்தம் தேடுக')}</summary><div data-bus-output></div></details>` : ''}
 ${contribution()}`
}
function savedContent() {
  const tabs = [
    ['saved', 'Saved', 'சேமித்தவை'],
    ['visited', 'Visited', 'பார்த்தவை'],
    ['recent', 'Recent', 'சமீபத்தில்'],
  ]
  return `<div class="saved-page">
  <div class="album">
  <div class="album-cover">
  <div class="atlas-head"><h1>${t('Saved places', 'சேமித்த இடங்கள்')}</h1></div>
  <div class="album-prints" aria-hidden="true"><img src="./images/art/cards/kapali.webp" alt=""><img src="./images/art/cards/elliot.webp" alt=""></div>
  <div class="tabs saved-tabs">${tabs
    .map(
      ([key, en, ta]) =>
        `<button data-section="${key}" aria-pressed="${filters.section === key}">${t(en, ta)}</button>`,
    )
    .join('')}</div>
  </div><div id="results">${results(true)}</div></div>
  <section class="saved-tools">
    <h2 id="manage-saved" tabindex="-1">${t('Manage saved items', 'சேமித்தவற்றை நிர்வகி')}</h2>
    <div class="row">${href('atlas', icon('TrainFront', 18) + t('Saved rail', 'சேமித்த ரயில்கள்'), 'inline', '&amp;section=rail&amp;tab=saved')}
    ${href('atlas', icon('BusFront', 18) + t('Saved buses', 'சேமித்த பேருந்துகள்'), 'inline', '&amp;section=bus&amp;tab=saved')}</div>
    ${personal()}${offlineControls()}
  </section>
  <section class="backup">
    <h2>${t('Backup & restore', 'காப்புப்பிரதியும் மீட்டெடுப்பும்')}</h2>
    <p>${t('Export your saved and visited places, lists and plan as a JSON file. Importing merges the file with what’s on this device.', 'சேமித்த இடங்கள், பார்த்த இடங்கள், பட்டியல்கள், திட்டம் ஆகியவற்றை JSON கோப்பாகப் பதிவிறக்கலாம். இறக்குமதி செய்தால் இச்சாதனத்தில் உள்ள தகவல்களுடன் சேர்க்கப்படும்.')}</p>
    <div class="row">
      <button class="outline" data-action="export-data">${icon('Download', 18)} ${t('Export backup', 'காப்புப்பிரதி எடு')}</button>
      <label class="outline">${t('Import backup', 'காப்புப்பிரதியைச் சேர்')}<input type="file" id="import-data" accept=".json,application/json"></label>
    </div>
  </section></div>`
}
export function filtered(isSaved, f = filters) {
  if (!isSaved && section === 'metro') {
    const line = lines.find((l) => l.line === f.category)
    const list = search(f.query).filter(
      (p) =>
        p.category === 'metro' &&
        (!f.facility || trait(p, f.facility)) &&
        (!line || line.sequence.includes(p.order)),
    )
    return line && !f.query
      ? list.sort((a, b) => line.sequence.indexOf(a.order) - line.sequence.indexOf(b.order))
      : list
  }
  if (isSaved) return [...{ saved, visited, recent }[f.section]].map((id) => byId.get(id))
  const collection = collections[f.category]
  const transport = f.category === 'transit' || f.facets.includes('rail')
  const query = f.query.trim().toLowerCase()
  return search(f.query).filter((p) => {
    // An explicit collection, transport filter or station name can still find a connection.
    if (collection) {
      if (!collection.ids.includes(p.id)) return false
    } else {
      if (p.category === 'metro' || (f.category && f.category !== p.category)) return false
      if (
        p.category === 'transit' &&
        !transport &&
        query !== p.en.name.toLowerCase() &&
        query !== p.ta.name.toLowerCase()
      )
        return false
    }
    return (!f.area || f.area === p.en.area) && matches(p, f)
  })
}
export function results(isSaved) {
  if (!isSaved && section === 'guides')
    return `<section class="guide">${guideStrip()}</section>${editions()}
  <div class="guide-index">${guides.map((g) => href('walk', pic(byId.get(g.image)) + `<span>${t(...g.area)}<small>${t(...g.title)}</small></span>` + icon('ArrowUpRight', 18), 'listing', '&amp;guide=' + g.image)).join('')}</div>
 ${updatesFor('season')}`
  const list = filtered(isSaved)
  if (!isSaved) selection = list
  if (!list.length)
    return `<div class="empty" role="status">${isSaved ? '<img class="empty-postcard" src="./images/art/prints/shore.webp" alt="">' : ''}<span>${isSaved ? t('Open a place to save it or mark it visited.', 'சேமிக்க அல்லது பார்த்ததாகக் குறிக்க ஓர் இடத்தைத் திறக்கவும்.') : t('No places match the available information. Try fewer filters.', 'இடங்கள் இல்லை. வேறு பகுதியைத் தேடுங்கள்.')}</span><button class="primary" data-action="clear">${isSaved ? t('Browse all', 'அனைத்தும்') : t('Clear filters', 'வடிகட்டிகளை நீக்கு')}</button></div>`
  const metro = !isSaved && section === 'metro'
  const mapAction =
    metro && !filters.facility && !filters.query
      ? href(
          'map',
          icon('Map', 17) + (filters.category ? t('Line map', 'வரைபடம்') : t('Metro map', 'வரைபடம்')),
          'outline',
          '&amp;layer=metro' + (filters.category ? '&amp;line=' + filters.category : ''),
        )
      : onMap(list)
  const suggestion = isSaved && filters.section === 'saved' ? suggestedDay(saved, visited) : []
  const trail = !isSaved && collections[filters.category]
  if (trail && !/\bnear\b/i.test(filters.query))
    list.sort((a, b) => trail.ids.indexOf(a.id) - trail.ids.indexOf(b.id))
  const grid = isSaved || (filters.layout === 'grid' && !/\bnear\b/i.test(filters.query))
  const shown = isSaved ? list : list.slice(0, limit)
  const preview = suggestion.length
    ? `<div class="suggested"><div><p class="eyebrow">${t('A day from your bookmarks', 'சேமித்த இடங்களுடன் ஒரு நாள்')}</p>
  <p>${suggestion.map((id) => name(byId.get(id))).join(' → ')}</p>
  <small>${t('Up to five stops, prioritizing unvisited places and shorter direct distances.', 'ஐந்து இடங்கள் வரை. பார்க்காத இடங்களுக்கும் குறைந்த நேர்கோட்டுத் தொலைவுக்கும் முன்னுரிமை.')}</small></div>
  ${href('plan', t('Preview day', 'முன்னோட்டம்') + icon('ArrowRight', 16), 'primary', '&amp;days=' + suggestion.join(','))}</div>`
    : ''

  return `${!isSaved && section === 'places' ? introduction(filters) : ''}${!isSaved && /\bnear\b/i.test(filters.query) ? '<p>' + t('Ordered by straight-line distance', 'நேர்கோட்டுத் தொலைவு வரிசையில்') + '</p>' : ''}${!isSaved && /by metro|மெட்ரோ அருகில்/i.test(filters.query) ? '<p>' + t('Within 1 km of a mapped Metro station, straight line. Check the street route.', 'மெட்ரோ நிலையத்திலிருந்து 1 கி.மீ. நேர்கோட்டுத் தொலைவுக்குள். பாதையை விசாரிக்கவும்.') + '</p>' : ''}<div class="result-tools">
    <small role="status">${resultCount(list.length, metro)}</small>
    ${isSaved ? `<button class="inline" data-action="manage-saved">${t('Manage', 'நிர்வகி')}</button>` : ''}
    ${mapAction}
    ${isSaved || /\bnear\b/i.test(filters.query) ? '' : `<div class="layout-switch">${button('grid', t('Grid', 'அட்டைகள்'), 'Grid2X2', 'bare', `aria-pressed="${grid}"`)}${button('list', t('List', 'பட்டியல்'), 'List', 'bare', `aria-pressed="${!grid}"`)}</div>`}
  </div><div class="${grid ? 'grid' : 'directory'}">${renderItems(shown, grid)}</div>
  ${isSaved && filters.section === 'recent' ? `<button class="inline" data-action="clear-recent">${t('Clear recent places', 'சமீபத்திய பட்டியலை அழி')}</button>` : ''}
  ${preview}
  ${shown.length < list.length ? `<div class="batch"><button class="outline" data-action="show-more">${t('Show more', 'மேலும் காட்டு')}${icon('ArrowDown', 18)}</button><small role="status">${shown.length} / ${list.length}</small></div>` : ''}`
}

function resultCount(total, metro) {
  const unit = metro
    ? t(total === 1 ? 'station' : 'stations', 'நிலையங்கள்')
    : t(total === 1 ? 'place' : 'places', 'இடங்கள்')
  return total + ' ' + unit
}

function renderItems(items, grid) {
  return items.map((p) => (grid ? card(p, true) : listing(p))).join('')
}

export function showMore() {
  const items = $('#results > .grid, #results > .directory')
  const offset = items.childElementCount
  limit += batch
  items.insertAdjacentHTML('beforeend', renderItems(selection.slice(offset, limit), items.matches('.grid')))
  const shown = items.childElementCount
  const total = selection.length

  if (shown === total) $('.batch').remove()
  else $('.batch small').textContent = shown + ' / ' + total
  // Keep the old cards and the scroll anchor intact, even for the last batch.
  const first = items.children[offset]
  const target = first.querySelector('.tile') || first
  target.focus({ preventScroll: true })
}

export function syncFilters() {
  updateFilters(filters, section === 'metro')
}

export function editFilters(apply) {
  openFilters(filters, section === 'metro', (draft) => filtered(false, { ...filters, ...draft }), apply)
}

export function changeFilters(changes = { ...cleared, query: '' }) {
  if (
    (filters.fromGuide?.startsWith('district=') && 'area' in changes && filters.area !== changes.area) ||
    (filters.fromGuide?.startsWith('collection=') &&
      'category' in changes &&
      filters.category !== changes.category)
  ) {
    const url = new URL(location.href)
    url.searchParams.delete('district')
    url.searchParams.delete('collection')
    history.replaceState(null, '', url)
    filters.fromGuide = ''
  }
  Object.assign(filters, changes)
  limit = batch
  if ($('#filter')) syncFilters()
}

export function removeFilter(key) {
  if (key === 'anchor') return { anchor: '', radius: cleared.radius }
  return Object.hasOwn(cleared, key) ? { [key]: '' } : { facets: filters.facets.filter((k) => k !== key) }
}

let guideIndex = 0
export function guideStrip(step = 0) {
  guideIndex = (guideIndex + step + guides.length) % guides.length
  const entry = guides[guideIndex]
  return `<figure class="guide-photo">${pic(byId.get(entry.image), true, true)}</figure>
 <div class="guide-copy">
 <div class="row"><small>${t('Neighbourhood guides', 'பகுதி வழிகாட்டிகள்')} · ${guideIndex + 1} / ${guides.length}</small>
 ${button('guide-prev', t('Previous guide', 'முந்தைய வழிகாட்டி'), 'ArrowLeft', 'round')}${button('guide-next', t('Next guide', 'அடுத்த வழிகாட்டி'), 'ArrowRight', 'round')}</div>
 <div aria-live="polite"><p class="eyebrow">${t(...entry.area)}</p><h2>${t(...entry.title)}</h2>
 <p class="text">${t(...entry.story)}</p></div>
 <div class="row">${href('walk', t('Open postcard', 'அஞ்சலட்டை'), 'inline', '&amp;guide=' + entry.image)}${href('plan', t('Preview this day', 'பயண முன்னோட்டம்') + icon('ArrowRight', 16), 'primary', '&amp;days=' + entry.ids.join(','))}
 ${href('map', icon('Map', 17) + t('Map', 'வரைபடம்'), 'outline', '&amp;mode=walk&amp;route=' + entry.ids.join(','))}</div></div>
 ${updatesFor('guide', entry.ids, entry.area[0])}`
}
