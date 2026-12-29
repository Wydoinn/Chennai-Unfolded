import { areaLink, zones } from './geography.js'
import { places, byId } from './content.js'
import { areas, around } from './neighbourhoods.js'
import { collections, photoTrails } from './guides.js'
import { trait, hours } from './visits.js'
import { saved, visited } from './cards.js'
import { name, t, href, link, icon, km, pic, lang } from '../shared/ui.js'
import { distance, nearMetro, zoneOf, escapeHTML as esc } from '../shared/core.js'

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
export function matches(p, f) {
  if (f.zone && (zoneOf(p) || p.scope) !== f.zone) return false
  const origin = byId.get(f.anchor)
  if (origin && distance(p.coordinates, origin.coordinates) > Number(f.radius)) return false
  return f.facets.every((k) =>
    k === 'nearMetro'
      ? nearMetro(p)
      : k === 'unseen'
        ? !visited.has(p.id)
        : k === 'saved'
          ? saved.has(p.id)
          : trait(p, k),
  )
}
export function extra(f) {
  const options = (pairs, value) =>
    pairs
      .map(([key, text]) => `<option value="${key}" ${value === key ? 'selected' : ''}>${text}</option>`)
      .join('')
  return `<details class="fold" ${f.facets.length || f.zone || f.anchor ? 'open' : ''}><summary>${t('More filters', 'மேலும் வடிகட்டிகள்')} · ${t('Area, access & hours', 'பகுதி, வசதி, நேரம்')}</summary>
 <div class="fields"><label>${t('Region', 'பகுதி')}<select id="zone"><option value="">${t('All regions', 'அனைத்தும்')}</option>${options(
   Object.entries(zones).map(([k, v]) => [k, t(...v)]),
   f.zone,
 )}</select></label>
 <label>${t('Near a place', 'இடத்திற்கு அருகில்')}<select id="anchor"><option value="">${t('Anywhere', 'எங்கும்')}</option>${options(
   places.map((p) => [p.id, name(p)]).sort((a, b) => a[1].localeCompare(b[1], lang)),
   f.anchor,
 )}</select></label>
 <label>${t('Radius¹', 'சுற்றளவு¹')}<select id="radius">${options(
   ['1', '2', '5', '10', '20'].map((n) => [n, km(+n)]),
   f.radius,
 )}</select></label></div>
 <div class="checks">${Object.entries(traits)
   .map(
     ([k, v]) =>
       `<label><input type="checkbox" name="facet" value="${k}" ${f.facets.includes(k) ? 'checked' : ''}>${t(...v)}</label>`,
   )
   .join('')}</div>
 <small>${t('¹ Straight line. Hours follow Chennai time and may change on holidays. Unknown features are excluded. Confirm the full access route before travel.', '¹ நேர்கோட்டுத் தொலைவு. சென்னை நேரம். விடுமுறையில் மாறலாம். தகவல் இல்லாத இடங்கள் வடிகட்டியில் வராது. முழுப் பாதையின் வசதிகளையும் விசாரிக்கவும்.')}</small>
 <button class="inline" data-action="clear">${t('Reset filters', 'வடிகட்டிகளை நீக்கு')}</button></details>`
}
export const onMap = (list) =>
  href(
    'map',
    icon('Map', 17) + t('Map results', 'வரைபடத்தில் காண்க'),
    'outline',
    '&amp;overview=1&amp;pins=' + list.map((p) => p.id).join(','),
  )
export function editions() {
  return `<details class="fold guide-shelf"><summary>${t('Neighbourhoods & collections', 'பகுதிகளும் தொகுப்புகளும்')}</summary>
 <div class="shelf">${Object.entries(collections)
   .map(([key, c]) => {
     const cover = c.ids
       .map((id) => byId.get(id))
       .find((p) => p?.photo && !p.photo.artificial && !p.photo.context)
     return href(
       'atlas',
       (cover ? pic(cover) : icon('Map')) +
         '<span>' +
         t(...c.name) +
         '<small>' +
         c.ids.length +
         ' ' +
         t('places', 'இடங்கள்') +
         '</small></span>',
       'listing',
       '&amp;collection=' + key,
     )
   })
   .join(
     '',
   )}</div><div class="row">${areas.map((a) => areaLink(a.name, esc(t(a.name, a.ta)))).join('')}</div></details>`
}
export function introduction(f) {
  const a = areas.find((v) => t(v.name, v.ta) === f.area)
  const c = Object.hasOwn(collections, f.category) && collections[f.category]
  if (!a && !c) return ''
  const group = a || c
  const route = a ? a.route : c.ids.filter((id) => !trait(byId.get(id), 'context')).slice(0, 5)
  const cover = (a ? a.here : c.ids.map((id) => byId.get(id))).find(
    (p) => p.photo && !p.photo.artificial && !p.photo.context,
  )
  const { transit, local, neighbours } = a ? around(a) : {}
  const links = (rows) =>
    rows
      .map(({ p, km: d }) => `<button class="inline" data-story="${p.id}">${name(p)} · ${km(d)}</button>`)
      .join('')
  const photos = !a && photoTrails.includes(f.category)
  return `<article class="field-intro">${cover ? `<button class="mini-cover" data-story="${cover.id}" aria-label="${name(cover)}">${pic(cover)}</button>` : ''}<p class="eyebrow">${a ? t('Neighbourhood notes', 'பகுதிக் குறிப்புகள்') : t('Editor’s trail', 'தேர்ந்தெடுத்த வழித்தடம்')}</p>
 <h2>${a ? esc(t(a.name, a.ta)) : t(...c.name)}</h2><p class="text">${t(...group.story)} ${group.source ? link(group.source, t('Source', 'ஆதாரம்')) : ''}</p>
 ${a ? `<details><summary>${t('Transport and nearby streets', 'போக்குவரத்தும் அருகிலுள்ள வீதிகளும்')}</summary><p>${t('Straight line from ', 'நேர்கோட்டுத் தொலைவு · ')}${name(a.here[0])}</p><div class="row">${links(transit)}${links(local)}</div><div class="row">${neighbours.map((b) => areaLink(b.name, esc(t(b.name, b.ta)))).join('')}</div></details>` : ''}
 ${
   photos
     ? `<div role="navigation" aria-label="${t('Photography trails', 'புகைப்பட வழித்தடங்கள்')}" class="photo-trails">
 <strong>${t('Photography trails', 'புகைப்பட வழித்தடங்கள்')}</strong>
 <div class="row">${photoTrails
   .filter((k) => k !== f.category)
   .map((k) => href('atlas', t(...collections[k].name), 'inline', '&amp;collection=' + k))
   .join('')}</div>
 <p>${t('Ask before photographing people or worship. No photography inside Victoria Public Hall.', 'மக்களையும் வழிபாட்டையும் படமாக்க முன் அனுமதி கேளுங்கள். விக்டோரியா மண்டபத்திற்குள் புகைப்படம் எடுக்க அனுமதியில்லை.')} ${link(hours.victoria.source, t('Hall rules', 'மண்டப விதிகள்'))}</p></div>`
     : ''
 }
 <div class="row">${route.length > 1 ? href('plan', t('Preview', 'முன்னோட்டம்') + ' · ' + route.length + ' ' + t('stops', 'இடங்கள்'), 'primary', '&amp;days=' + route.join(',')) : ''}
 <a href="./${a ? 'area/' + a.id : 'collection/' + f.category}.html" class="inline">${t('Bilingual guide', 'இருமொழி வழிகாட்டி')} ${icon('ArrowUpRight', 16)}</a></div></article>`
}
