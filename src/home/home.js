import { comparisonSheet } from '../history/sheet.js'
import { byId, tours } from '../catalog/content.js'
import { t, icon, button, href, lite, name, reduced } from '../shared/ui.js'
import { card } from '../catalog/cards.js'
import { lightStudy } from './lights.js'
import './journey.css'
import { street } from './street.js'
import { postcards } from './postcards.js'

const flight = (list, index) =>
  href(
    'tour',
    `<span class="flight-number">${list.ids.length} ${t('stops', 'இடங்கள்')}</span><span>${t(...list.title)}</span>${icon('ArrowUpRight', 20)}`,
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
// The two inland stops lead into the map. The coast pair brings it back to the water.
function passage(first, second) {
  return `<div class="wayside">
    <svg viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 106Q225 230 410 98T713 105T1000 124" vector-effect="non-scaling-stroke" />
    </svg>
    ${card(byId.get(first))}${card(byId.get(second))}
  </div>`
}
export function home() {
  const pin = (id, cls) =>
    `<button class="hotspot ${cls}" data-story="${id}"><span>${name(byId.get(id))}${icon('ArrowUpRight', 15)}</span></button>`
  return `<section class="hero">
 <picture><source media="(max-width: 760px)" srcset="./images/art/marina-phone.webp"><img width="1817" height="866" src="./images/art/${reduced() ? 'marina' : 'marina-small'}.webp"  fetchpriority="high" alt="${t('Illustrated Chennai skyline above a fishing boat on the Coromandel Coast', 'சோழமண்டலக் கடற்கரையின் மீன்பிடிப் படகும் சென்னை நகரமும் காட்டும் ஓவியம்')}"></picture>
 <div class="intro">
 <p class="eyebrow"><svg viewBox="0 0 64 16" width="64" height="16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M0 5q4-4 8 0t8 0t8 0t8 0t8 0t8 0t8 0t8 0M0 11q4-4 8 0t8 0t8 0t8 0t8 0t8 0t8 0t8 0"/></svg> ${t('Tamil Nadu, India', 'தமிழ்நாடு, இந்தியா')} <b lang="${t('ta', 'en')}">${t('சென்னை', 'Chennai')}</b></p>
 <h1>${t('Chennai', 'விரியும்')} <em>${t('Unfolded', 'சென்னை')}</em></h1>
 <p class="tagline">${t('A living atlas of the city by the sea.', 'கடலோர நகரத்தின் உயிரோட்டமான வரைபடம்.')}</p>
 <div class="actions">${href('map', `${icon('Map', 19)} ${t('Explore map', 'வரைபடம்')} ${icon('ArrowUpRight', 18)}`, 'primary')}
 <button class="play cinema" data-action="cinema"><span>${icon('Play', 16)}</span> ${lite() || !navigator.onLine ? t('Photo tour', 'பட உலா') : t('Play city film', 'நகரக் காட்சி')}</button></div>
 </div>
 <div class="landmarks">${pin('central', 'station')}${pin('kapali', 'temple')}${pin('light', 'beacon')}</div>
 <div class="coast-strip"><div class="sound-tray"><button class="audio" data-action="sound"></button>
 ${button('motion', t('Pause painting', 'ஓவியத்தை நிறுத்து'), 'Pause', 'motion', 'hidden')}</div>
 <button class="downstage" data-action="morning">${icon('ArrowDown', 18)} ${t('Postcards from Chennai', 'சென்னை அஞ்சலட்டைகள்')}</button>
 <div class="light-dial" role="group" aria-label="${t('Time of day', 'நாளின் நேரம்')}" hidden>
 ${button('sun', t('Day scene and light mode', 'பகல் காட்சி மற்றும் வெளிர் பயன்முறை'), 'Sun', 'sky', 'aria-pressed="true" data-appearance="light"')}
 ${button('dusk', t('Dusk scene', 'மாலைக் காட்சி'), 'Sunset', 'sky', 'aria-pressed="false"')}
 ${button('moon', t('Night scene and dark mode', 'இரவுக் காட்சி மற்றும் இருள் பயன்முறை'), 'Moon', 'sky', 'aria-pressed="false" data-appearance="dark"')}
 </div></div>
 </section>
 <div class="waterline" aria-hidden="true"><svg class="daybreak" viewBox="0 0 1440 50" preserveAspectRatio="none"><path d="M0 0H1440V29Q1350 4 1260 29T1080 29T900 29T720 29T540 29T360 29T180 29T0 29Z"/></svg></div>
 <section class="morning"><div class="wrap features"><div class="sun-track" aria-hidden="true"><i></i></div>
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
 </div>${street()}</section>
 <div class="inland">
 <section class="wrap highlights">
   <div class="section-line"><h2>${t('City highlights', 'நகரின் சிறப்புகள்')}</h2>${href('atlas', t('View all', 'அனைத்தும்') + ' ' + icon('ArrowUpRight', 17), 'inline')}</div>
   ${passage('central', 'kapali')}
 </section>
 <section class="noon"><img alt="" class="chart-paper"><div class="wrap">
 <div class="time-map" inert>${comparisonSheet()}</div>
 ${href('history', t('Time Travel', 'காலப் பயணம்') + icon('ArrowRight', 18), 'inline')}
 </div></section>
 <div class="wrap coast-path">${passage('santhome', 'marina')}</div>
 </div>
 <section class="sunset"><div class="ascent">${lightStudy()}</div></section>
 <section class="journeys">
 <div class="park-town"><img alt="" data-preview="./images/art/prints/park-town.webp" width="2022" height="778"></div>
 <div class="wrap"><div class="departures"><p class="eyebrow">${icon('Route', 18)} ${t('Guided flyovers', 'வான்வழிச் சுற்றுலாக்கள்')}</p><h2>${t('From town <em>to tide</em>', 'நகரிலிருந்து கடல் வரை')}</h2>
 ${tours.map(flight).join('')}</div></div>
 ${href('plan', t('Plan your day', 'உங்கள் நாளைத் திட்டமிடுங்கள்') + icon('ArrowRight', 28), 'plan-finale')}
 </section>`
}
