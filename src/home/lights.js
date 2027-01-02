import archive from '../../data/old-lighthouse.json' with { type: 'json' }
import { escapeHTML as esc } from '../shared/core.js'
import { byId, sources } from '../catalog/content.js'
import { t, link, icon, name, pic, href, reduced } from '../shared/ui.js'

const lights = [
  [
    1796,
    'fort',
    'At Fort St. George the sea came close to the walls. An oil lantern on the roof of the Exchange Building guided boats through the surf. The building now houses the Fort Museum.',
    'கடல் அப்போது செயின்ட் ஜார்ஜ் கோட்டைச் சுவருக்கு அருகில் இருந்தது. எக்ஸ்சேஞ்ச் கட்டடத்தின் கூரையில் எரிந்த எண்ணெய் விளக்கு படகுகளுக்கு வழிகாட்டியது. இன்று அங்கே கோட்டை அருங்காட்சியகம் உள்ளது.',
  ],
  [
    1844,
    'highcourt',
    'Look for the tall stone column on the left. Its light first shone on 1 January 1844, decades before the High Court was built beside it. This later postcard shows both structures.',
    'இடப்புறம் உள்ள உயரமான கற்கோபுரத்தைப் பாருங்கள். அதில் 1844 ஜனவரி 1 அன்று விளக்கு ஒளிரத் தொடங்கியது. பல ஆண்டுகளுக்குப் பிறகே அருகில் உயர் நீதிமன்றம் கட்டப்பட்டது. பின்னர் வெளியான இந்த அஞ்சலட்டையில் இரண்டையும் காணலாம்.',
  ],
  [
    1894,
    'highcourt',
    'The light moved from the stone column to a new home on the same grounds. From June 1894 the central dome of the Madras High Court held the lamps, 175 feet above sea level.',
    'அதே வளாகத்தில் கற்கோபுரத்திலிருந்து விளக்கு இடம் மாறியது. 1894 ஜூன் முதல் சென்னை உயர் நீதிமன்றத்தின் மையக் குவிமாடத்தில் விளக்குகள் எரிந்தன. கடல் மட்டத்திலிருந்து அவற்றின் உயரம் 175 அடி.',
  ],
  [
    1977,
    'light',
    'Look up from the Marina. Five broad bands of red and white rise above the palms. This triangular lighthouse, 46 metres tall, first shone on 10 January 1977.',
    'மெரினாவிலிருந்து மேலே பாருங்கள். தென்னைகளுக்கு மேலே சிவப்பும் வெள்ளையும் மாறி மாறித் தெரிகின்றன. 46 மீட்டர் உயரமுள்ள இந்த முக்கோணக் கலங்கரை விளக்கம் 1977 ஜனவரி 10 அன்று ஒளிரத் தொடங்கியது.',
  ],
]
function copy(i) {
  const [, id, en, ta] = lights[i]
  return `<div class="light-copy${i === 3 ? ' passage' : ''}" ${i === 3 ? '' : 'inert aria-hidden="true"'}><p>${t(en, ta)}</p><div class="row"><button class="primary" data-story="${id}" data-light-story="${i}">${name(lightPhotos[i])}${icon('ArrowUpRight', 18)}</button>
  ${link(sources.light, 'DGLL')}</div></div>`
}
export const lightPhotos = lights.map(([year, id, en, ta], lightIndex) => {
  const place = byId.get(id)
  if (id !== 'highcourt') return place
  const shared = { ...place, lightIndex, lightYear: year, url: sources.light }
  if (year === 1894)
    return {
      ...shared,
      en: {
        ...place.en,
        name: 'High Court dome light',
        story: en,
        alt: 'Madras High Court and its domes, site of the third lighthouse',
      },
      ta: {
        ...place.ta,
        name: 'உயர் நீதிமன்றக் குவிமாட விளக்கு',
        story: ta,
        alt: 'மூன்றாவது கலங்கரை விளக்கம் இருந்த சென்னை உயர் நீதிமன்றக் குவிமாடங்கள்',
      },
    }
  return {
    ...shared,
    crop: 'left center',
    photo: { ...archive, file: './images/art/old-lighthouse.webp', width: 1680, height: 1123 },
    en: {
      ...place.en,
      name: 'Stone tower lighthouse',
      story: en,
      alt: 'Stone lighthouse at left beside the Madras High Court in an archival postcard',
    },
    ta: {
      ...place.ta,
      name: 'கற்கோபுரக் கலங்கரை விளக்கம்',
      story: ta,
      alt: 'பழைய அஞ்சலட்டையில் சென்னை உயர் நீதிமன்றத்திற்கு இடப்புறம் உள்ள கல் கலங்கரை விளக்கம்',
    },
  }
})
function photo(index, deferred = false) {
  const p = lightPhotos[index]
  return `<button class="study-photo" data-light-photo="${index}" data-gallery="${p.id}">${pic(p, true, false, deferred)}</button>
  <figcaption>${name(p)} · ${link(p.photo.source, esc(p.photo.author))} · ${link(p.photo.licenseUrl, esc(p.photo.license))}</figcaption>`
}
export function lightStudy() {
  return `<article class="field">
    <div class="beach-print" aria-hidden="true">
      <i class="setting-sun"></i>
      <img class="tower" alt="" data-preview="./images/art/cards/labour.webp">
      <img class="fishing-boats" alt="" data-preview="./images/art/prints/shore.webp">
    </div>
    <div class="field-copy"><p class="eyebrow">${icon('Waves')} ${t('Maritime history', 'கடல்சார் வரலாறு')}</p>
      <h2>${t('Four lights of Madras', 'மதராசின் நான்கு கலங்கரை விளக்கங்கள்')}</h2>
      <div class="tabs">${lights.map(([y], i) => `<button aria-pressed="${i === 3}" data-light="${i}">${y}</button>`).join('')}</div>
      <div class="passages" aria-live="polite">${lights.map((_, i) => copy(i)).join('')}</div>
      ${href('map', icon('Map', 16) + t('Follow the lights on the map', 'வரைபடத்தில் காண்க'), 'inline', '&amp;mode=walk&amp;route=fort,highcourt,light')}
    </div>
    <figure class="light-photo">${photo(3, true)}</figure>
  </article>`
}
export function selectLight(host, index) {
  if (!lights[index]) return
  host
    .querySelectorAll('[data-light]')
    .forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.light) === index)))
  // Overlap the four readings in one grid cell so switching to a longer
  // Tamil passage cannot change the scroll track or push the next scene.
  host.querySelectorAll('.light-copy').forEach((reading, i) => {
    const current = i === index
    reading.classList.toggle('passage', current)
    reading.inert = !current
    if (current) reading.removeAttribute('aria-hidden')
    else reading.setAttribute('aria-hidden', 'true')
  })
  const panel = host.querySelector('.light-photo')
  const previous = panel.querySelector('img')
  const oldIndex = previous.closest('button').dataset.lightPhoto
  panel.innerHTML = photo(index)
  // Preserve a decoded print under the viewer's eye until the next one is ready.
  if (reduced() || oldIndex === String(index) || !previous.naturalWidth) return
  const current = panel.querySelector('img')
  const overlay = document.createElement('span')
  overlay.dataset.print = oldIndex
  overlay.className = 'last-print'
  overlay.style.backgroundImage = 'url("' + previous.src + '")'
  overlay.style.backgroundPosition = previous.style.objectPosition
  current.after(overlay)
  current
    .decode()
    .then(() => {
      if (!current.isConnected || reduced()) return overlay.remove()
      overlay.addEventListener('animationend', () => overlay.remove(), { once: true })
      overlay.addEventListener('animationcancel', () => overlay.remove(), { once: true })
      overlay.classList.add('lifting')
    })
    .catch(() => overlay.remove())
}
