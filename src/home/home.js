import { byId, tours } from '../catalog/content.js'
import { t, icon, button, href, lite, name } from '../shared/ui.js'
import { card } from '../catalog/cards.js'
import { lightStudy } from './lights.js'
import { postcards } from './postcards.js'

const flight = (list, index) =>
  href(
    'tour',
    `<span class="flight-number">0${index + 1}</span><span>${t(...list.title)}</span>${icon('ArrowUpRight', 20)}`,
    'flight',
    '&amp;trip=' + index,
  )
export function updateSoundControl(enabled, playing) {
  const control = document.querySelector('[data-action=sound]')
  if (!control) return
  const label = !enabled
    ? t('Sound off', 'ஒலி இல்லை')
    : playing
      ? t('Sound on', 'ஒலி உண்டு')
      : t('Play sound', 'ஒலி இயக்கு')
  const symbol = !enabled ? 'VolumeX' : playing ? 'Volume2' : 'Play'
  const wave = '<span class="levels" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>'
  control.innerHTML = `${enabled && playing ? wave : icon(symbol, 17)} ${label}`
  control.setAttribute('aria-label', label)
  control.setAttribute('aria-pressed', String(enabled && playing))
}
export function home() {
  const pin = (id, cls) =>
    `<button class="hotspot ${cls}" data-story="${id}"><span>${name(byId.get(id))}${icon('ArrowUpRight', 15)}</span></button>`
  return `<section class="hero">
 <picture><source media="(max-width: 760px)" srcset="./images/art/marina-phone.webp"><img width="1817" height="866" src="./images/art/marina.webp" fetchpriority="high" alt="${t('Illustrated Chennai skyline above a fishing boat on the Coromandel Coast', 'சோழமண்டலக் கடற்கரையின் மீன்பிடிப் படகும் சென்னை நகரமும் காட்டும் ஓவியம்')}"></picture>
 <div class="intro">
 <p class="eyebrow">${icon('MapPin', 16)} ${t('Tamil Nadu, India', 'தமிழ்நாடு, இந்தியா')} <b lang="${t('ta', 'en')}">${t('சென்னை', 'Chennai')}</b></p>
 <h1>${t('Chennai', 'விரியும்')} <em>${t('Unfolded', 'சென்னை')}</em></h1>
 <p class="tagline">${t('A living atlas of the city by the sea.', 'கடலோர நகரத்தின் உயிரோட்டமான வரைபடம்.')}</p>
 <div class="actions">${href('map', `${icon('Map', 19)} ${t('Explore map', 'வரைபடம்')} ${icon('ArrowUpRight', 18)}`, 'primary')}
 <button class="play cinema" data-action="cinema"><span>${icon('Play', 16)}</span> ${lite() || !navigator.onLine ? t('Photo tour', 'பட உலா') : t('Play city film', 'நகரக் காட்சி')}</button></div>
 </div>
 <div class="landmarks">${pin('central', 'station')}${pin('kapali', 'temple')}${pin('light', 'beacon')}</div>
 <div class="sound-tray"><button class="audio" data-action="sound"></button>
 ${button('motion', t('Pause painting', 'ஓவியத்தை நிறுத்து'), 'Pause', 'motion', 'hidden')}</div>
 <div class="light-dial" role="group" aria-label="${t('Time of day', 'நாளின் நேரம்')}" hidden>
 ${button('sun', t('Day scene', 'பகல் காட்சி'), 'Sun', 'sky', 'aria-pressed="true"')}
 ${button('dusk', t('Dusk scene', 'மாலைக் காட்சி'), 'Sunset', 'sky', 'aria-pressed="false"')}
 ${button('moon', t('Night scene', 'இரவுக் காட்சி'), 'Moon', 'sky', 'aria-pressed="false"')}
 </div>
 </section>
 <section class="wrap features">
 ${postcards()}
 <div class="row home-trails">${[
   ['north', 'North Chennai', 'வட சென்னை'],
   ['cinema', 'Tamil cinema', 'தமிழ் சினிமா'],
   ['monsoon', 'Rainy days', 'மழை நாட்கள்'],
   ['sunrise', 'Sunrise walks', 'விடியல் நடை'],
 ]
   .map(([key, en, ta]) =>
     href('atlas', t(en, ta) + icon('ArrowUpRight', 16), 'inline', '&amp;collection=' + key),
   )
   .join('')}</div>
 ${lightStudy()}
<div class="section-line"><h2>${t('City <em>highlights</em>', 'நகரின் சிறப்புகள்')}</h2>${href('atlas', t('View all', 'அனைத்தும்') + ' ' + icon('ArrowUpRight', 17), 'inline')}</div>
 <div class="grid">${['kapali', 'central', 'marina', 'santhome'].map((id) => card(byId.get(id))).join('')}</div>
 </section>
 <section class="journeys">
 <div class="park-town"><img alt="" data-preview="./images/art/prints/park-town.webp" width="2022" height="778"></div>
 <div class="wrap"><div class="departures"><p class="eyebrow">${icon('Route', 18)} ${t('Guided flyovers', 'வான்வழிச் சுற்றுலாக்கள்')}</p><h2>${t('From town <em>to tide</em>', 'நகரிலிருந்து கடல் வரை')}</h2>
 ${tours.map(flight).join('')}</div></div>
 </section>`
}
