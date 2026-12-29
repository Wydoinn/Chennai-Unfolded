import { offlineControls } from '../shared/offline.js'
import { contribution } from './contribute.js'
import { personal } from './personal.js'
import { extra, matches, onMap, editions, introduction } from './explore.js'
import { areas as districts } from './neighbourhoods.js'
import { updatesFor } from '../live/events.js'
import { routeGuide } from './network.js'
import { trait } from './visits.js'
import { lines } from './lines.js'
import { defaults } from './geography.js'
import { byId, places, categories } from './content.js'
import { guides, collections } from './guides.js'
import { card, listing, saved, visited, recent } from './cards.js'
import { t, lang, button, icon, name, pic, href } from '../shared/ui.js'
import { search, suggestedDay, escapeHTML as esc } from '../shared/core.js'

export const filters = { ...defaults, category: '', area: '', layout: 'grid', query: '', section: 'saved' }
const sections = {
  places: ['Places', 'இடங்கள்'],
  guides: ['Guides', 'உலா'],
  rail: ['Rail', 'ரயில்'],
  bus: ['Bus', 'பேருந்து'],
  metro: ['Metro', 'மெட்ரோ'],
}
let section = 'places'
function tabs() {
  const ideas = `<button class="outline" data-action="ideas" title="${t('Weekend ideas', 'வார இறுதிப் பயணங்கள்')}">${icon('Route', 18)} <span>${t('Weekend ideas', 'வார இறுதிப் பயணங்கள்')}</span></button>`
  const galleryButton = button('gallery', t('Image gallery', 'படத் தொகுப்பு'), 'Images', 'round')
  const tools =
    section === 'rail' || section === 'bus'
      ? href(
          'map',
          icon('Map', 18) +
            '<span>' +
            (section === 'bus' ? '21G · ' : '') +
            t('Route map', 'வழித்தட வரைபடம்') +
            '</span>',
          'outline',
          '&amp;layer=' + section,
        )
      : section === 'metro'
        ? href(
            'map',
            icon('TrainFront', 18) + '<span>' + t('Metro map', 'மெட்ரோ வரைபடம்') + '</span>',
            'outline',
            '&amp;layer=metro',
          )
        : ideas
  return `<div class="browse-bar"><div class="browse-tabs" role="group" aria-label="${t('Discover', 'கண்டறிய')}">${Object.entries(
    sections,
  )
    .map(
      ([key, label]) =>
        `<a href="?view=atlas${key === 'places' ? '' : '&amp;section=' + key}" data-nav="atlas" data-browse="${key}" ${key === section ? 'aria-current="page"' : ''}>${t(...label)}</a>`,
    )
    .join('')}</div><div class="row">${tools}${section === 'guides' ? '' : galleryButton}</div></div>`
}
export function atlas(isSaved, selected = 'places', query = new URLSearchParams()) {
  if (!isSaved) {
    const next = Object.hasOwn(sections, selected) ? selected : 'places'
    if (section !== next) Object.assign(filters, { facility: '', category: '', area: '', query: '' })
    const area = districts.find((a) => a.id === query.get('district'))
    const collection = query.get('collection')
    if (area || Object.hasOwn(collections, collection))
      Object.assign(filters, defaults, {
        query: '',
        category: area ? '' : collection,
        area: area ? t(area.name, area.ta) : '',
      })
    else if (section !== next || filters.fromGuide)
      Object.assign(filters, defaults, { query: '', category: '', area: '' })
    filters.fromGuide = !!area || Object.hasOwn(collections, collection)
    section = next
  }
  if (!isSaved && (section === 'rail' || section === 'bus'))
    return `<section class="wrap page discover"><div class="section-line atlas-head mast"><h1>${section === 'rail' ? t('Suburban <em>rail & MRTS</em>', 'புறநகர் & பறக்கும் ரயில்') : t('Chennai <em>buses</em>', 'மாநகரப் பேருந்துகள்')}</h1><img alt="" src="./images/art/prints/${section === 'bus' ? 'park-town' : 'central'}.webp"></div>${tabs()}<div id="transport"><p role="status">${t('Loading routes…', 'தடங்கள் ஏற்றப்படுகின்றன…')}</p></div></section>`
  const metro = section === 'metro'
  const areas = [...new Set(places.filter((p) => p.category !== 'metro').map((p) => p[lang].area))].sort(
    (a, b) => a.localeCompare(b, lang),
  )
  return `<section class="wrap page discover"><div class="section-line atlas-head mast"><h1>${isSaved ? t('Saved <em>places</em>', 'சேமித்த இடங்கள்') : t('Discover <em>Chennai</em>', 'சென்னை இடங்கள்')}</h1>
<img alt="" src="./images/art/prints/${isSaved ? 'shore' : metro ? 'metro' : section === 'guides' ? 'central' : 'market'}.webp"></div>
 ${isSaved ? '<div class="row">' + ['rail', 'bus'].map((mode) => href('atlas', mode === 'rail' ? t('Saved rail', 'சேமித்த ரயில்கள்') : t('Saved buses', 'சேமித்த பேருந்துகள்'), 'outline', '&amp;section=' + mode + '&amp;tab=saved')).join('') + '</div>' : tabs()}
 ${!isSaved && metro ? routeGuide() : ''}
 ${
   isSaved
     ? `${personal()}${offlineControls()}<p style="display:flex;flex-wrap:wrap;gap:1rem;align-items:center"><button class="primary" data-action="export-data">${t('Export backup', 'காப்புப்பிரதி எடு')}</button><label style="display:grid;grid-template-columns:minmax(0,1fr);width:100%;max-width:20rem">${t('Import backup', 'காப்புப்பிரதியைச் சேர்')} <input style="width:100%;min-width:0" type="file" id="import-data" accept=".json,application/json"></label></p>`
     : ''
 }
 ${
   isSaved
     ? `<div class="row tabs">${[
         ['saved', 'Saved', 'சேமித்தவை'],
         ['visited', 'Visited', 'பார்த்தவை'],
         ['recent', 'Recent', 'சமீபத்தில்'],
       ]
         .map(
           ([key, en, ta]) =>
             `<button data-section="${key}" aria-pressed="${filters.section === key}">${t(en, ta)}</button>`,
         )
         .join('')}</div>`
     : section === 'guides'
       ? ''
       : `<div class="filters"><label>${icon('Search', 18)}<input id="filter" type="search" value="${esc(filters.query)}" aria-label="${t('Search', 'தேடுக')}" placeholder="${metro ? t('Station', 'நிலையம்') : t('Place or area', 'இடம் தேடுக')}"></label>
 ${
   metro
     ? `<select id="category" aria-label="${t('Metro line', 'மெட்ரோ வழி')}"><option value="">${t('All lines', 'அனைத்து வழிகளும்')}</option>${lines.map((l) => `<option value="${l.line}" ${filters.category === l.line ? 'selected' : ''}>${t(...l.label)}</option>`).join('')}</select>`
     : `<select id="category"  aria-label="${t('Category', 'வகை')}"><option value="">${t('All types', 'வகைகள்')}</option><optgroup label="${t('Collections', 'தொகுப்புகள்')}">${Object.entries(
         collections,
       )
         .map(
           ([key, entry]) =>
             `<option value="${key}" ${filters.category === key ? 'selected' : ''}>${t(...entry.name)}</option>`,
         )
         .join('')}</optgroup><optgroup label="${t('Category', 'வகை')}">${Object.entries(categories)
         .filter(([key]) => key !== 'metro')
         .map(
           ([key, pair]) =>
             `<option value="${key}" ${filters.category === key ? 'selected' : ''}>${t(...pair)}</option>`,
         )
         .join('')}</optgroup></select>
 <select id="area" aria-label="${t('Neighbourhood', 'பகுதி')}"><option value="">${t('All areas', 'பகுதிகள்')}</option>${areas.map((a) => `<option ${filters.area === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>`
 }<div class="row">${button('grid', t('Grid', 'அட்டைகள்'), 'Grid2X2', 'bare', `aria-pressed="${filters.layout === 'grid'}"`)}${button('list', t('List', 'பட்டியல்'), 'List', 'bare', `aria-pressed="${filters.layout === 'list'}"`)}</div></div>`
 }
 ${
   !isSaved && metro
     ? `<label class="station-facilities">${t('Reported station facilities', 'நிலையத்தில் குறிப்பிட்டுள்ள வசதிகள்')}<select id="facility">
 ${[
   ['', t('All stations', 'அனைத்து நிலையங்கள்')],
   ['liftEntrance', t('Street lift entrance identified', 'மின்தூக்கி வாயில் விவரம்')],
   ['parking', t('Parking entrance identified', 'வாகன நிறுத்த வாயில் விவரம்')],
   ['toilets', t('Restrooms documented', 'கழிப்பறை விவரம்')],
 ]
   .map(
     ([key, label]) =>
       `<option value="${key}" ${filters.facility === key ? 'selected' : ''}>${label}</option>`,
   )
   .join(
     '',
   )}</select><small>${t('Based on published details. Other stations may also have these facilities.', 'வெளியிடப்பட்ட தகவல் மட்டும். மற்ற நிலையங்களிலும் இவ்வசதிகள் இருக்கலாம்.')}</small></label>`
     : ''
 }
 ${!isSaved && section === 'places' ? extra(filters) + editions() + `<details class="fold" data-buses=""><summary>${t('Find a bus stop', 'பேருந்து நிறுத்தம் தேடுக')}</summary><div data-bus-output></div></details>` : ''}
 ${isSaved && filters.section === 'recent' && recent.length ? `<button class="inline" data-action="clear-recent">${t('Clear recent places', 'சமீபத்திய பட்டியலை அழி')}</button>` : ''}<div id="results">${results(isSaved)}</div>${!isSaved ? contribution() : ''}</section>`
}
export function filtered(isSaved) {
  if (!isSaved && section === 'metro') {
    const line = lines.find((l) => l.line === filters.category)
    const list = search(filters.query).filter(
      (p) =>
        p.category === 'metro' &&
        (!filters.facility || trait(p, filters.facility)) &&
        (!line || line.sequence.includes(p.order)),
    )
    return line && !filters.query
      ? list.sort((a, b) => line.sequence.indexOf(a.order) - line.sequence.indexOf(b.order))
      : list
  }
  return isSaved
    ? [...{ saved, visited, recent }[filters.section]].map((id) => byId.get(id))
    : search(filters.query).filter(
        (p) =>
          (p.category !== 'metro' || collections[filters.category]?.ids.includes(p.id)) &&
          matches(p, filters) &&
          (!filters.area || filters.area === p[lang].area) &&
          (!filters.category ||
            filters.category === p.category ||
            collections[filters.category]?.ids.includes(p.id)),
      )
}
export function results(isSaved) {
  if (!isSaved && section === 'guides')
    return `<section class="guide">${guideStrip()}</section>${editions()}
  <div class="guide-index">${guides.map((g) => href('walk', pic(byId.get(g.image)) + `<span>${t(...g.area)}<small>${t(...g.title)}</small></span>` + icon('ArrowUpRight', 18), 'listing', '&amp;guide=' + g.image)).join('')}</div>
 ${updatesFor('season')}`
  const list = filtered(isSaved)
  if (!list.length)
    return `<div class="empty" role="status">${isSaved ? t('Open a place to save it or mark it visited.', 'சேமிக்க அல்லது பார்த்ததாகக் குறிக்க ஓர் இடத்தைத் திறக்கவும்.') : t('No places match the available information. Try fewer filters.', 'இடங்கள் இல்லை. வேறு பகுதியைத் தேடுங்கள்.')}<button class="primary" data-action="clear">${isSaved ? t('Browse all', 'அனைத்தும்') : t('Clear filters', 'வடிகட்டிகளை நீக்கு')}</button></div>`
  const suggestion = isSaved && filters.section === 'saved' ? suggestedDay(saved, visited) : []
  const trail = !isSaved && collections[filters.category]
  if (trail && !/\bnear\b/i.test(filters.query))
    list.sort((a, b) => trail.ids.indexOf(a.id) - trail.ids.indexOf(b.id))
  const cards = filters.layout === 'grid' && !/\bnear\b/i.test(filters.query) ? list : []
  return `${
    suggestion.length
      ? `<div class="suggested"><div><p class="eyebrow">${t('A day from your bookmarks', 'சேமித்த இடங்களுடன் ஒரு நாள்')}</p>
  <p>${suggestion.map((id) => name(byId.get(id))).join(' → ')}</p>
  <small>${t('Up to five stops, prioritizing unvisited places and shorter direct distances.', 'ஐந்து இடங்கள் வரை. பார்க்காத இடங்களுக்கும் குறைந்த நேர்கோட்டுத் தொலைவுக்கும் முன்னுரிமை.')}</small></div>
  ${href('plan', t('Preview day', 'முன்னோட்டம்') + icon('ArrowRight', 16), 'primary', '&amp;days=' + suggestion.join(','))}</div>`
      : ''
  }${!isSaved && section === 'places' ? introduction(filters) : ''}${!isSaved && /\bnear\b/i.test(filters.query) ? '<p>' + t('Ordered by straight-line distance', 'நேர்கோட்டுத் தொலைவு வரிசையில்') + '</p>' : ''}${!isSaved && /by metro|மெட்ரோ அருகில்/i.test(filters.query) ? '<p>' + t('Within 1 km of a mapped Metro station, straight line. Check the street route.', 'மெட்ரோ நிலையத்திலிருந்து 1 கி.மீ. நேர்கோட்டுத் தொலைவுக்குள். பாதையை விசாரிக்கவும்.') + '</p>' : ''}<div class="result-tools"><small role="status">${list.length} ${!isSaved && section === 'metro' ? t('stations', 'நிலையங்கள்') : t('places', 'இடங்கள்')}</small>${!isSaved && section === 'metro' ? '' : onMap(list)}</div>${cards.length ? `<div class="grid">${cards.map((p) => card(p, true)).join('')}</div>` : ''}<div class="directory">${(cards.length
    ? []
    : list
  )
    .map((p) => listing(p))
    .join('')}</div>`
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
