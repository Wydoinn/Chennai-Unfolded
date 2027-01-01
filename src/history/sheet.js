import alignment from '../../data/alignment.json' with { type: 'json' }
import { byId } from '../catalog/content.js'
import { t, name, icon, link, href } from '../shared/ui.js'

// The inset in the SW corner has a different scale. These four windows exclude it.
export const scenes = [
  {
    id: 'mary',
    center: [1050, 838],
    width: 600,
    title: ['The fort and George Town', 'கோட்டையும் ஜார்ஜ் டவுனும்'],
    note: [
      'Find the fort between the river and the sea. North of it, the High Court and the streets of George Town appear on both maps.',
      'ஆற்றுக்கும் கடலுக்கும் இடையில் கோட்டையைப் பாருங்கள். அதற்கு வடக்கே உயர் நீதிமன்றமும் ஜார்ஜ் டவுன் தெருக்களும் இரு வரைபடங்களிலும் தெரிகின்றன.',
    ],
  },
  {
    id: 'museum',
    center: [735, 941],
    width: 720,
    title: ['Egmore and Park Town', 'எழும்பூரும் பார்க் டவுனும்'],
    note: [
      'Follow the railway east from Egmore. The bending track, the river and the station at Central give you three points of reference.',
      'எழும்பூரிலிருந்து கிழக்கே ரயில் பாதையைப் பின்தொடருங்கள். பாதையின் வளைவு, ஆறு, சென்ட்ரல் நிலையம் ஆகியவற்றை ஒப்பிடுங்கள்.',
    ],
  },
  {
    id: 'senate',
    center: [1030, 1195],
    width: 610,
    title: ['Along the Marina', 'மெரினா நெடுக'],
    note: [
      'The old sheet prints “The Marina” along the shore. Look for Senate House and Presidency College beside the long coastal road.',
      'பழைய வரைபடத்தில் கடற்கரையோரம் “The Marina” எனக் குறிக்கப்பட்டுள்ளது. கடற்கரைச் சாலையோரம் செனட் மாளிகையையும் மாநிலக் கல்லூரியையும் பாருங்கள்.',
    ],
  },
  {
    id: 'kapali',
    center: [898, 1768],
    width: 610,
    title: ['Mylapore to San Thome', 'மயிலாப்பூரிலிருந்து சாந்தோம் வரை'],
    note: [
      'The temple and the cathedral sit west and east of each other. Trace the streets between the two landmarks in each period.',
      'மேற்கில் கோயில், கிழக்கில் பேராலயம். இரண்டையும் இணைக்கும் தெருக்களை இரு காலங்களின் வரைபடங்களிலும் பாருங்கள்.',
    ],
  },
]

export function description(current) {
  return `<h3>${t(...current.title)}</h3><p>${t(...current.note)}</p>
    ${href('map', icon('MapPin', 16) + name(byId.get(current.id)), 'inline', '&amp;place=' + current.id)}`
}

export function comparisonSheet() {
  const copy = t(
    'Drag the divider or use the arrow keys to compare the maps.',
    'இரு வரைபடங்களையும் ஒப்பிட நடுக்கோட்டை இழுக்கவும் அல்லது அம்புக்குறி விசைகளைப் பயன்படுத்தவும்.',
  )
  return `<div class="sheet-heading"><div><p class="eyebrow">1914 - ${alignment.release.slice(0, 4)}</p>
  <h2>${t('The streets of Madras', 'மதராசின் தெருக்கள்')}</h2></div><p id="sheet-help">${copy}</p></div>
  <div class="sheet-layout"><div class="sheet-view">
  <canvas aria-hidden="true"></canvas><div aria-hidden="true" class="sheet-pins"></div><div class="sheet-old"></div>
  <div class="sheet-labels" aria-hidden="true"><span>${t('Madras', 'மதராஸ்')} · 1914</span><span>${t('Chennai', 'சென்னை')} · ${alignment.release.slice(0, 4)}</span></div>
  <div class="sheet-divider" aria-hidden="true"><b>${icon('ChevronLeft', 18)}${icon('ChevronRight', 18)}</b></div>
  <input type="range" min="0" max="100" value="48" aria-label="${t('1914 map coverage', '1914 வரைபடத்தின் அளவு')}" aria-describedby="sheet-help sheet-text">
  </div><div class="sheet-aside">
  <div class="row">${scenes.map((scene, i) => `<button class="round" aria-label="${i + 1} · ${t(...scene.title)}" data-sheet="${i}">${i + 1}</button>`).join('')}</div>
  <div aria-live="polite" id="sheet-text">${description(scenes[0])}</div></div></div>
  <figcaption>${t('Approximate alignment for historical comparison only.', 'வரலாற்று ஒப்பீட்டுக்கான தோராயமான பொருத்தம்.')}
  ${link('https://commons.wikimedia.org/wiki/File:Madras_1914.jpg', '1914 · Wagner &amp; Debes')} · ${t('Public domain', 'பொதுக் களம்')} · ${link('./images/art/madras-1914.webp', t('View full sheet', 'முழு வரைபடம்'))}
  <br>${link('https://docs.overturemaps.org/attribution/', 'Overture Maps · TomTom')} · ${link('https://www.openstreetmap.org/copyright', '© OpenStreetMap')} · ${link('./routes/README.txt', 'ODbL 1.0')}</figcaption>`
}
