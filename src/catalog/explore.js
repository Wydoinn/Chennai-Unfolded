import { areaLink } from './geography.js'
import { byId } from './content.js'
import { areas, around } from './neighbourhoods.js'
import { collections, photoTrails } from './guides.js'
import { trait, hours } from './visits.js'
import { saved, visited } from './cards.js'
import { name, t, href, link, icon, km, pic } from '../shared/ui.js'
import { distance, nearMetro, zoneOf, escapeHTML as esc } from '../shared/core.js'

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
export const onMap = (list) =>
  href(
    'map',
    icon('Map', 17) + t('Map results', 'வரைபடம்'),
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
   .join('')}</div><div class="row">${areas
   .filter((a) => !a.transitOnly)
   .map((a) => areaLink(a.name, esc(t(a.name, a.ta))))
   .join('')}</div></details>`
}
export function introduction(f) {
  const a = areas.find((v) => v.name === f.area)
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
