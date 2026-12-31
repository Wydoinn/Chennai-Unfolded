import { categories, places, byId } from './content.js'
import { areas } from './neighbourhoods.js'
import { collections } from './guides.js'
import { defaults, zones } from './geography.js'
import { lines } from './lines.js'
import { escapeHTML as esc } from '../shared/core.js'
import { t, lang, name, icon, km, modal, closeButton, $ } from '../shared/ui.js'

const transitAreas = new Set(areas.filter((a) => a.transitOnly).map((a) => a.name))
const traits = {
  indoor: ['Indoor focus', 'உட்புறம்'],
  outdoor: ['Outdoors', 'வெளிப்புறம்'],
  family: ['Family picks', 'குடும்பத்துடன்'],
  birds: ['Birdwatching', 'பறவை நோக்குதல்'],
  rail: ['Suburban rail & MRTS', 'புறநகர் மற்றும் பறக்கும் ரயில்'],
  nearMetro: ['Metro within 1 km¹', '1 கி.மீ.க்குள் மெட்ரோ¹'],
  open: ['Within listed hours now', 'இப்போது வழக்கமான வேலை நேரம்'],
  free: ['Free entry reported', 'இலவச அனுமதி'],
  wheelchair: ['Wheelchair provision', 'சக்கர நாற்காலி வசதி'],
  ramp: ['Ramp reported', 'சாய்தள வசதி'],
  restroom: ['Dedicated restrooms reported', 'மாற்றுத்திறனாளிகளுக்குத் தனிக் கழிப்பறை'],
  seating: ['Seating reported', 'இருக்கை வசதி'],
  water: ['Drinking water reported', 'குடிநீர் வசதி'],
  shade: ['Rest shelters', 'ஓய்வு நிழற்குடைகள்'],
  lift: ['Lift reported', 'மின்தூக்கி வசதி'],
  parking: ['Parking reported', 'வாகன நிறுத்தம்'],
  toilets: ['Restrooms reported', 'கழிப்பறை வசதி'],
  unseen: ['Not visited', 'பார்க்காதவை'],
  saved: ['Bookmarked', 'சேமித்தவை'],
}

const facilities = {
  liftEntrance: ['Street lift entrance identified', 'மின்தூக்கி வாயில் விவரம்'],
  parking: ['Parking entrance identified', 'வாகன நிறுத்த வாயில் விவரம்'],
  toilets: ['Restrooms documented', 'கழிப்பறை விவரம்'],
}

export const cleared = { ...defaults, category: '', area: '' }
export const filterLabel = () => t('Filters', 'வடிகட்டிகள்')

// Keep the underlying neighbourhood key stable when switching languages.
function active(f, metro) {
  const chips = []
  if (f.category) {
    const label = metro
      ? lines.find((l) => l.line === f.category).label
      : collections[f.category]?.name || categories[f.category]
    chips.push(['category', t(...label)])
  }
  if (f.area) chips.push(['area', esc(t(f.area, areas.find((a) => a.name === f.area).ta))])
  if (f.zone) chips.push(['zone', t(...zones[f.zone])])
  if (f.anchor) chips.push(['anchor', name(byId.get(f.anchor)) + ' · ' + km(+f.radius)])
  if (f.facility) chips.push(['facility', t(...facilities[f.facility])])
  for (const key of f.facets) chips.push([key, t(...traits[key]).replace('¹', '')])
  return chips
}

export function updateFilters(f, metro) {
  const chips = active(f, metro)
  const count = $('#filter-count')
  count.hidden = !chips.length
  count.textContent = chips.length
  $('#filter-chips').innerHTML = chips
    .map(
      ([key, text]) =>
        `<button data-remove-filter="${key}" aria-label="${t('Remove', 'நீக்கு')} · ${text}">${text}${icon('X', 16)}</button>`,
    )
    .join('')
}

function fields(f, metro) {
  const options = (pairs, value) =>
    pairs
      .map(([key, text]) => `<option value="${esc(key)}" ${value === key ? 'selected' : ''}>${text}</option>`)
      .join('')
  const labels = (obj) => Object.entries(obj).map(([key, pair]) => [key, t(...pair)])
  const sorted = (pairs) => pairs.sort((a, b) => a[1].localeCompare(b[1], lang))
  const select = (key, title, empty, choices) =>
    `<label>${title}<select id="${key}" name="${key}">${empty ? `<option value="">${empty}</option>` : ''}${choices}</select></label>`
  if (metro)
    return `<div class="fields">
    ${select(
      'category',
      t('Metro line', 'மெட்ரோ வழி'),
      t('All lines', 'அனைத்து வழிகளும்'),
      options(
        lines.map((l) => [l.line, t(...l.label)]),
        f.category,
      ),
    )}
    ${select('facility', t('Reported station facilities', 'நிலையத்தில் குறிப்பிட்டுள்ள வசதிகள்'), t('All facilities', 'அனைத்து வசதிகளும்'), options(labels(facilities), f.facility))}
    </div>`
  const types = `<optgroup label="${t('Category', 'வகை')}">${options(
    labels(categories).filter(([key]) => key !== 'metro'),
    f.category,
  )}</optgroup>
    <optgroup label="${t('Collections', 'தொகுப்புகள்')}">${options(
      Object.entries(collections).map(([key, c]) => [key, t(...c.name)]),
      f.category,
    )}</optgroup>`
  const checks = (title, keys) =>
    `<fieldset><legend>${title}</legend><div class="checks">${keys
      .map(
        (key) =>
          `<label><input type="checkbox" name="facets" value="${key}" ${f.facets.includes(key) ? 'checked' : ''}>${t(...traits[key])}</label>`,
      )
      .join('')}</div></fieldset>`
  return `<div class="fields">
    ${select('category', t('Type or collection', 'வகை அல்லது தொகுப்பு'), t('All types', 'அனைத்தும்'), types)}
    ${select('area', t('Neighbourhood', 'பகுதி'), t('All areas', 'அனைத்தும்'), options(sorted(areas.map((a) => [a.name, esc(t(a.name, a.ta))])), f.area))}
    ${select('zone', t('Region', 'மண்டலம்'), t('All regions', 'அனைத்தும்'), options(labels(zones), f.zone))}
    </div>
    <div class="fields proximity">
    ${select('anchor', t('Near a place', 'இடத்திற்கு அருகில்'), t('Anywhere', 'எங்கும்'), options(sorted(places.map((p) => [p.id, name(p)])), f.anchor))}
    ${select(
      'radius',
      t('Radius¹', 'சுற்றளவு¹'),
      '',
      options(
        ['1', '2', '5', '10', '20'].map((n) => [n, km(+n)]),
        f.radius,
      ),
    )}
    </div>
    <p>${t('¹ Straight-line distance. Hours follow Chennai time and may change on holidays.', '¹ நேர்கோட்டுத் தொலைவு. சென்னை நேரம். விடுமுறையில் மாறலாம்.')}</p>
    ${checks(t('Visit', 'வருகை'), ['open', 'free', 'indoor', 'outdoor', 'family', 'birds', 'nearMetro', 'rail'])}
    ${checks(t('Access & facilities', 'அணுகலும் வசதிகளும்'), ['wheelchair', 'ramp', 'restroom', 'seating', 'water', 'shade', 'lift', 'parking', 'toilets'])}
    <p>${t('Unknown features are excluded. Confirm the full access route before travel.', 'தகவல் இல்லாத இடங்கள் வடிகட்டியில் வராது. முழுப் பாதையின் வசதிகளையும் விசாரிக்கவும்.')}</p>
    ${checks(t('My places', 'என் இடங்கள்'), ['saved', 'unseen'])}`
}

// Draft changes only affect the preview count until the visitor applies them.
export function openFilters(filters, metro, matches, apply) {
  modal(`<section class="filter-sheet">
    <div class="section-line"><h2 id="modal-title">${filterLabel()}</h2>${closeButton()}</div>
    <form id="filter-form">${fields(filters, metro)}</form>
    <div class="filter-actions"><button class="inline" data-reset-filters>${t('Reset', 'மீட்டமை')}</button>
    <button class="primary" form="filter-form" aria-live="polite"></button></div>
  </section>`)
  const form = $('#filter-form')
  const submit = $('.filter-actions .primary')
  let draft
  function preview() {
    if (!metro) {
      form.elements.radius.disabled = !form.elements.anchor.value
      if (form.elements.radius.disabled) form.elements.radius.value = defaults.radius
    }
    const data = new FormData(form)
    draft = { ...cleared, ...Object.fromEntries(data), facets: data.getAll('facets') }
    if (!metro) {
      const transport = draft.category === 'transit' || draft.facets.includes('rail')
      for (const option of form.elements.area.options) {
        option.hidden = !transport && !option.selected && transitAreas.has(option.value)
      }
    }
    const total = matches(draft).length
    submit.disabled = !total
    submit.textContent = !total
      ? t('No matches', 'பொருத்தங்கள் இல்லை')
      : metro
        ? t(`Show ${total} ${total === 1 ? 'station' : 'stations'}`, `${total} நிலையங்களைக் காட்டு`)
        : t(`Show ${total} ${total === 1 ? 'place' : 'places'}`, `${total} இடங்களைக் காட்டு`)
  }
  form.oninput = preview
  $('[data-reset-filters]').onclick = () => {
    form.innerHTML = fields(cleared, metro)
    form.scrollTop = 0
    preview()
  }
  form.onsubmit = (event) => {
    event.preventDefault()
    $('#modal').close()
    const changed = Object.keys(draft).some((key) =>
      key === 'facets'
        ? draft.facets.length !== filters.facets.length ||
          draft.facets.some((k) => !filters.facets.includes(k))
        : draft[key] !== filters[key],
    )
    if (changed) apply(draft)
  }
  preview()
}
