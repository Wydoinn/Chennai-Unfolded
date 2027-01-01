import './story.css'
import { connectionsPanel, transportLink } from '../transit/places.js'
import { contribution } from './contribute.js'
import { information, visitFacts } from './practical.js'
import { listPicker } from './personal.js'
import frames from '../cinema/film-photos.json' with { type: 'json' }
import archive from '../../data/old-lighthouse.json' with { type: 'json' }
import { metroLines, stations } from '../planner/transit.js'
import { updatesFor } from '../live/events.js'
import { visits, hours, trait } from './visits.js'
import { byId, places, sources, gallery, scopes, checked } from './content.js'
import { bookmark, listing, credit, visited, artwork, imageNote } from './cards.js'
import { directions, nearest, escapeHTML as esc } from '../shared/core.js'
import {
  t,
  lang,
  area,
  name,
  category,
  km,
  button,
  icon,
  link,
  href,
  pic,
  date,
  closeButton,
} from '../shared/ui.js'

export function credits() {
  return `${closeButton()}<div class="pad"><h2 id="modal-title">${t('Sources & credits', 'ஆதாரங்கள்')}</h2>
 <p>${t('The cover, postcards, page illustrations, Park Town panorama and Burma Bazaar use AI artwork. The surf is synthesized. Photos from Wikimedia Commons are resized, converted to WebP and cropped for display. Derivatives retain the listed licenses.', 'முகப்பு, அஞ்சலட்டைகள், பக்க ஓவியங்கள், பார்க் டவுன் காட்சி, பர்மா பஜார் ஆகியவை செயற்கை நுண்ணறிவு ஓவியங்கள். அலை ஒலி செயற்கையானது. விக்கிமீடியா காமன்ஸ் படங்கள் அளவு மாற்றப்பட்டு வெப்பி வடிவில் வழங்கப்படுகின்றன. மூல உரிமங்கள் பொருந்தும்.')}</p>
 <p>${t('Building shapes and heights are illustrative. Place coordinates are approximate. Confirm hours, fees and access with each venue. Data checked', 'கட்டடங்களின் வடிவம், உயரம் மற்றும் இடங்களின் அமைவு தோராயமானவை. நேரம், கட்டணம், அனுமதியை உறுதிப்படுத்தவும். தகவல் சரிபார்ப்பு')} ${date(checked)} · Wikidata CC0 · ${link('https://www.openstreetmap.org/copyright', '© OpenStreetMap ODbL')}</p>
 <p>${t('Search and planning run on this device.', 'தேடலும் திட்டமிடலும் இச்சாதனத்தில் இயங்கும்.')}</p>
 <p>${t('Street estimates', 'சாலைப் பயண மதிப்பீடுகள்')} · Geofabrik · 2026-12-28 · © OpenStreetMap · ${link('./routes/README.txt', 'ODbL 1.0')} · ${link('./routes/walk.bin', t('Walking data', 'நடைத் தரவு'))} · ${link('./routes/drive.bin', t('Driving data', 'வாகனத் தரவு'))} · ${link('./routes/cycle.bin', t('Cycling data', 'மிதிவண்டித் தரவு'))} · ${link('./routes/stops.json', t('Bus data', 'பேருந்துத் தரவு'))}</p>
 <h3>${t('City film', 'நகரக் காட்சிகள்')}</h3>
 <p>${t('Photographs with estimated depth, reconstructed skies and optional dusk grading. Each adaptation retains the source license.', 'ஆழம் கணிக்கப்பட்ட படங்கள், மீளமைக்கப்பட்ட வானம், விருப்பப்படி மாலை ஒளி. ஒவ்வொரு படத்தின் மூல உரிமமும் தொடர்கிறது.')}</p>
 ${Object.entries(frames)
   .map(([id, photo]) => `<p>${name(byId.get(id))} · ${credit({ photo })}</p>`)
   .join('')}
 <h3>${t('Archive & gallery', 'ஆவணங்களும் படங்களும்')}</h3>
 <p>${t('Old lighthouse', 'பழைய கலங்கரை விளக்கம்')} · ${credit({ photo: archive })}</p><p>1914 · ${link('https://commons.wikimedia.org/wiki/File:Madras_1914.jpg', 'Wagner &amp; Debes')} · ${t('Public domain', 'பொதுக் களம்')} · Overture Maps · © OpenStreetMap · TomTom · ODbL · ${link('./routes/madras.bin', t('Comparison data', 'ஒப்பீட்டுத் தரவு'))}</p>
 <p>1905 · ${link('https://commons.wikimedia.org/wiki/File:The_Central_Station,_Chennai.jpeg', 'India Illustrated')} · ${t('Public domain', 'பொதுக் களம்')} · <span lang="en">Courtesy of Special Collections, University of Houston Libraries.</span></p>${gallery.map((p) => `<p>${name(p)} · ${p.photo.date ? date(p.photo.date) + ' · ' : ''}${credit(p)}</p>`).join('')}</div>`
}
function connections(p) {
  if (!p.line) {
    const closest = nearest(p.coordinates, stations)[0]
    if (closest.km > 2) return ''
    return `<h3>${t('Nearest mapped Metro · straight line', 'அருகிலுள்ள மெட்ரோ · நேர்கோட்டுத் தொலைவு')}</h3>
      ${listing(closest.p, t(...closest.p.line) + ' · ' + km(closest.km))}`
  }
  return `<section class="station-lines"><h3>${t('Next stations', 'அடுத்த நிலையங்கள்')}</h3>
    ${metroLines
      .filter(({ stops }) => stops.includes(p))
      .map(({ stops, color, label }) => {
        const index = stops.indexOf(p)
        return `<div style="--route-color:${color}"><strong>${t(...label)}</strong>
        ${[-1, 1]
          .map((direction) => {
            const next = stops[index + direction]
            if (!next) return ''
            const end = area(direction === 1 ? stops.at(-1) : stops[0])
            return `<button data-story="${next.id}">${pic(next)}<span>${area(next)}
          <small>${t('Towards ' + end, end + ' நோக்கி')}${imageNote(next)}</small></span>${icon('ArrowRight', 17)}</button>`
          })
          .join('')}</div>`
      })
      .join('')}
    ${p.diagram ? `<details class="fold"><summary>${t('Station diagram', 'நிலைய வரைவு')}</summary><img loading="lazy" width="1200" height="800" src="./${p.diagram}" alt="${name(p)} · ${t('Yellow Line station sign and train illustration', 'மஞ்சள் வழித்தட நிலையப் பலகையும் ரயிலும் கொண்ட வரைவு')}"></details>` : ''}
    ${link(sources.metro, t('CMRL journey planner', 'மெட்ரோ பயணத் திட்டம்'))}
  </section>`
}
export function story(p, day) {
  const info = p[lang],
    visit = visits[p.id],
    open = hours[p.id]
  const near = nearest(
    p.coordinates,
    places.filter((other) => other.id !== p.id && !other.line),
  ).slice(0, 3)
  return `${closeButton()}${p.photo ? `<button class="story-image" ${p.lightIndex !== undefined ? `data-light-photo="${p.lightIndex}"` : ''} data-gallery="${p.id}" aria-label="${t('Enlarge image', 'படத்தைப் பெரிதாக்கு')} · ${esc(p[lang].alt || p[lang].name)}${imageNote(p)}">${pic(p, true, true)}${p.photo.artificial || p.photo.context ? `<span class="illustrated">${artwork(p)}</span>` : ''}${icon('Maximize')}</button>` : ''}
 <div class="story-layout"><div class="story-deck"><small>${category(p)} · ${area(p)} · ${t(...scopes[p.scope])}</small><h2 id="modal-title">${name(p)}</h2></div>
 <aside class="story-aside">
 <div class="place-actions">
 <button class="outline" data-add="${p.id}">${icon('Plus', 18)} ${t('Add to day ' + (day + 1), 'நாள் ' + (day + 1) + '-ல் சேர்')}</button>
 ${href('map', icon('Map', 18) + t('Map', 'வரைபடம்'), 'primary', (p.category === 'metro' ? '&amp;layer=metro' : '') + '&amp;place=' + p.id)}
 </div>
 <div class="place-tools">
 ${bookmark(p, true)}
 <button data-action="visited" aria-pressed="${visited.has(p.id)}" data-id="${p.id}">${icon('Check', 18)}${t('Visited', 'பார்த்தேன்')}</button>
 <button data-action="share" data-id="${p.id}" ${p.lightYear ? `data-year-link="${p.lightYear}"` : ''} aria-label="${t('Share place', 'பகிர்')}">${icon('Share2', 18)}${t('Share', 'பகிர்')}</button>
 </div><div role="status" id="feedback"></div>
 <button class="fact-jump" data-action="facts">${t('Visitor details', 'பயண விவரங்கள்')}${icon('ArrowDown', 16)}</button>
 </aside>
 <div class="pad place-detail">
 <div id="visit-note" tabindex="-1">${visitFacts(p)}</div>
 <div class="row place-links">
 ${trait(p, 'context') ? '' : link(directions([p.id]), t('Directions', 'வழித்தடம்'))}
 ${transportLink[p.id] ? href('atlas', t('Stops & routes', 'நிறுத்தங்களும் தடங்களும்'), 'inline', transportLink[p.id]) : ''}
 ${visit ? link(visit, t('Check with the venue', 'நிர்வாகத்தை அணுகுக')) : ''}</div>
 <h3>${t('About this place', 'இடத்தைப் பற்றி')}</h3>
 <p class="narrative">${esc(info.story)}</p>
 ${p.line ? updatesFor('metro') : updatesFor('story', [p.id])}
 ${information(p)}
 <section class="place-sources"><h3>${t('Sources & credits', 'ஆதாரங்கள்')}</h3>
 <div class="row place-links">
 ${link(p.url, p.line ? t('Station & entrances', 'நிலையமும் நுழைவாயில்களும்') : t('Reference', 'ஆதாரம்'))}
 ${p.q ? link('https://www.wikidata.org/wiki/' + p.q, 'Wikidata') : ''}
 ${open ? link(open.source, t('Hours', 'நேரம்') + ' · ' + t('Checked', 'சரிபார்த்தது') + ' ' + date(open.checked)) : ''}
 </div>
 ${p.line ? `<small>${t('Network and entrances mapped', 'வழித்தடம் மற்றும் நுழைவாயில் பதிவு')} · ${date(checked)}</small>` : ''}
 ${p.photo ? `<figcaption class="place-credit">${t('Image', 'படம்')} · ${p.photo.date ? date(p.photo.date) + ' · ' : ''}${credit(p)}</figcaption>` : ''}
 </section>
 ${listPicker(p.id)}${contribution(p.id)}${connectionsPanel(p.id)}
 ${connections(p)}
 <h3>${t('Closest places · straight line', 'அருகிலுள்ள இடங்கள் · நேர்கோட்டுத் தொலைவு')}</h3>
 ${near.map(({ p, km: d }) => listing(p, km(d))).join('')}</div></div>`
}
export function photoView(p, index, total) {
  const caption = `${index + 1} / ${total} · ${name(p)}`
  const target = p.transport
    ? href(
        'atlas',
        caption + ' ' + icon('ArrowUpRight', 16),
        'inline',
        '&amp;section=' +
          p.transport +
          (p.stop ? '&amp;stop=' + p.stop : p.route ? '&amp;line=' + p.route : ''),
      )
    : `<button class="inline" ${p.lightIndex !== undefined ? `data-light-story="${p.lightIndex}"` : ''} data-story="${p.id}">${caption} ${icon('ArrowUpRight', 16)}</button>`
  return `${closeButton()}<img class="full" alt="${esc(p[lang].alt || p[lang].name)}" src="${p.photo.file || './images/places/atlas-' + p.id + '.webp'}" ><div class="photo-bar">${button('back-photo', t('Previous image', 'முந்தைய படம்'), 'ArrowLeft')}<div id="caption">${target}<figcaption>${credit(p)}</figcaption></div>${button('next-photo', t('Next image', 'அடுத்த படம்'), 'ArrowRight')}</div>`
}
