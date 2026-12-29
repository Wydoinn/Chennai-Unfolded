import { byId, chapters, sources } from '../catalog/content.js'
import { credit } from '../catalog/cards.js'
import { t, icon, link, pic, name, href } from '../shared/ui.js'

function comparison() {
  const p = byId.get('central')
  return `<section class="comparison">
 <div><p class="eyebrow">1905 - 2006</p><h2>${t('Central, a century apart', 'ஒரு நூற்றாண்டு இடைவெளியில் சென்ட்ரல்')}</h2>
 <p class="text">${t('Find the clock tower in each frame. From street level in 1905, it rises above carts and pedestrians. The later view looks down on the station from a different angle.', 'இரு படங்களிலும் கடிகாரக் கோபுரத்தைக் கண்டுபிடியுங்கள். 1905 இல் தெருவிலிருந்து எடுத்த படத்தில் வண்டிகளுக்கும் பாதசாரிகளுக்கும் மேலே கோபுரம் தெரிகிறது. பிந்தைய படம் உயரத்திலிருந்து வேறு கோணத்தில் எடுக்கப்பட்டது.')}</p></div>
 <div class="then-now"><figure><img loading="lazy" width="597" height="408" src="./images/art/central-1905.webp" alt="${t('Carts and people outside Madras Central in 1905', '1905 இல் மதராஸ் சென்ட்ரலுக்கு முன் வண்டிகளும் மக்களும்')}"><figcaption>1905 · ${link('https://commons.wikimedia.org/wiki/File:The_Central_Station,_Chennai.jpeg', 'India Illustrated')} · ${t('Public domain', 'பொதுக் களம்')}<br><span lang="en">Courtesy of Special Collections, University of Houston Libraries.</span></figcaption></figure>
 <figure>${pic(p, true)}<figcaption>2006 · ${credit(p)}</figcaption></figure></div>
 </section>`
}

export function historyView(index) {
  const [year, id, source, title, story] = chapters[index],
    p = byId.get(id)
  return `<section class="wrap page"><div class="section-line mast"><h1>${t('Madras <em>to Chennai</em>', 'மதராசிலிருந்து சென்னை வரை')}</h1><img alt="" src="./images/art/prints/central.webp"></div>
 <div class="years">${chapters
   .map(([y], i) => ({ y, i }))
   .sort((a, b) => a.y - b.y)
   .map(({ y, i }) => `<button data-year="${i}" aria-pressed="${index === i}">${y}</button>`)
   .join('')}</div>
 <article class="chapter">${p.photo ? `<figure>${pic(p, true, true)}<figcaption>${name(p)} · ${p.photo.date?.slice(0, 4) || t('Undated', 'தேதி இல்லை')} · ${credit(p)}</figcaption></figure>` : `<div class="archive-caption"><strong>${year}</strong>${name(p)}</div>`}
 <div><small>${year}</small><h2>${t(...title)}</h2><p>${t(...story)}</p><div class="row"><button data-story="${id}" class="primary">${name(p)} ${icon('ArrowUpRight')}</button>${href('atlas', t('Related trail', 'தொடர்புடைய பயணம்'), 'inline', '&amp;collection=' + (['icf', 'royapuram', 'rail'].includes(source) ? 'railway' : source === 'avm' ? 'cinema' : source === 'acl' ? 'books' : source === 'light' ? 'maritime' : 'architecture'))}${link(sources[source], t('Source', 'ஆதாரம்'))}</div></div></article><section class="time-map"><p role="status">${t('Preparing the 1914 map…', '1914 வரைபடம் தயாராகிறது…')}</p></section>${comparison()}</section>`
}
