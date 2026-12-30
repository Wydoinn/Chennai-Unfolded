import { artwork } from './cards.js'
import { updatesFor } from '../live/events.js'
import { checked } from './content.js'
import { metroLines } from '../planner/transit.js'
import { area, date, t, link, pic } from '../shared/ui.js'

// Project names from CMRL's Phase II plan. Keep these separate from the routing graph.
const projectMap =
  'https://chennaimetrorail.org/wp-content/uploads/2025/03/Phase-II-Map-Updated-Map-PHASE-2.pdf'
const planned = [
  {
    color: '#9256ae',
    label: ['Purple Line', 'ஊதா வழித்தடம்'],
    section: ['Madhavaram Milk Colony – Siruseri SIPCOT', 'மாதவரம் பால் பண்ணை – சிறுசேரி சிப்காட்'],
    stops:
      'Madhavaram Milk Colony|Madhavaram High Road|Moolakadai|Sembiyam|Perambur Market|Perambur|Ayanavaram|Otteri|Pattalam|Perambur Barracks Road|Purasaiwakkam|Kellys|Kilpauk|Chetpet|Sterling Road|Nungambakkam|Anna Flyover|Thousand Lights|Royapettah|Dr. Radhakrishnan Salai|Thirumayilai|Mandaiveli|Greenways Road|Adyar Junction|Adyar Depot|Indira Nagar|Thiruvanmiyur|Tharamani|Nehru Nagar|Kandanchavadi|Perungudi|Thoraipakkam|Mettukuppam|PTC Colony|Okkiyampet|Karapakkam|Okkiyam Thoraipakkam|Sholinganallur|Sholinganallur Lake I|Sholinganallur Lake II|Semmancheri I|Semmancheri II|Gandhi Nagar|Navallur|Siruseri|Siruseri SIPCOT I|Siruseri SIPCOT II',
  },
  {
    color: '#e7ad10',
    label: ['Yellow Line', 'மஞ்சள் வழித்தடம்'],
    section: ['Remaining stops to Lighthouse', 'கலங்கரை விளக்கம் வரை மீதமுள்ள நிலையங்கள்'],
    stops:
      'Alapakkam Junction|Karambakkam|Valasaravakkam|Alwarthirunagar|Saligramam Warehouse|Saligramam|Kodambakkam Power House|Kodambakkam|Panagal Park|Nandanam|Bharathidasan Road|Boat Club|Alwarpet|Thirumayilai|Kutchery Road|Lighthouse',
  },
  {
    color: '#bd403d',
    label: ['Red Line', 'சிவப்பு வழித்தடம்'],
    section: ['Madhavaram – Sholinganallur', 'மாதவரம் – சோழிங்கநல்லூர்'],
    stops:
      'Madhavaram Milk Colony|Madhavaram Depot|Assissi Nagar|Manjambakkam|Velumurugan Nagar|Madhavaram Bus Terminal|Shastri Nagar|Retteri Junction|Kolathur Junction|Srinivasa Nagar|Villivakkam|Villivakkam Bus Terminus|Villivakkam MTH Road|Anna Nagar West|Thirumangalam Junction|Anna Nagar KV|Koyambedu|Koyambedu Market|Natesan Nagar|Virugambakkam|Alwarthirunagar|Valasaravakkam|Karambakkam|Alapakkam Junction|Porur Junction|Mugalivakkam|Ramapuram|Manapakkam|Chennai Trade Centre|Butt Road|Alandur|St. Thomas Mount|Adambakkam|Vanuvampet|Ullagaram|Madipakkam|Kilkattalai|Echangadu|Kovilambakkam|Velakkal|Medavakkam I|Medavakkam II|Perumbakkam|Classical Tamil Institute|ELCOT Park|Sholinganallur',
  },
]

export function routeGuide() {
  return `<details class="network"><summary>${t('Metro lines & interchanges', 'மெட்ரோ வழித்தடங்களும் சந்திப்புகளும்')}</summary>
 ${updatesFor('metro')}
 <p class="eyebrow">${t('Mapped network', 'வரைபட வழித்தடங்கள்')} · ${date(checked)}</p>
 ${metroLines
   .map(
     ({
       label,
       stops,
       color,
     }) => `<details class="line-guide" style="--rail:${color}"><summary><b>${t(...label)}</b><span>${area(stops[0])} – ${area(stops.at(-1))} · ${stops.length}</span></summary>
 <div class="station-strip">${stops.map((p) => `<button class="outline" data-story="${p.id}">${pic(p)}<span>${area(p)}${p.photo.context ? `<small>${artwork(p)}</small>` : ''}${metroLines.filter((l) => l.stops.includes(p)).length > 1 ? `<small>${t(...p.line)}</small>` : ''}</span></button>`).join('')}</div></details>`,
   )
   .join('')}
 <p class="eyebrow">${t('Phase II · project map', 'இரண்டாம் கட்டம் · திட்ட வரைபடம்')}</p>
 <p>${t('Trips use the mapped network. Check CMRL for new stops and changes before travelling.', 'பயணங்கள் வரைபடத்தின் அடிப்படையிலானவை. புதிய நிலையங்களையும் மாற்றங்களையும் மெட்ரோ தளத்தில் உறுதிப்படுத்துங்கள்.')}</p>
 ${planned.map(({ label, section, stops, color }) => `<details class="line-guide future" style="--rail:${color}"><summary><b>${t(...label)}</b><span>${t(...section)}</span></summary><p lang="en">${stops.split('|').join(' · ')}</p></details>`).join('')}
 <p class="eyebrow">${t('Phase III · proposed extensions', 'மூன்றாம் கட்டம் · முன்மொழியப்பட்ட நீட்டிப்புகள்')}</p>
 <ul><li>${t('Poonamallee – Sunguvarchatram', 'பூந்தமல்லி – சுங்குவார்சத்திரம்')}</li>
 <li>${t('Koyambedu – Pattabiram', 'கோயம்பேடு – பட்டாபிராம்')}</li>
 <li>${t('Airport – Kilambakkam', 'விமான நிலையம் – கிளாம்பாக்கம்')}</li></ul>
 <div class="row">${link('https://www.newindianexpress.com/cities/chennai/2026/Dec/10/chennai-metro-phase-iii-cost-pared-by-rs-1150-crore', t('Phase III report', 'மூன்றாம் கட்டச் செய்தி'))}${link(projectMap, t('Phase II plan (PDF)', 'இரண்டாம் கட்ட வரைபடம் (PDF)'))}${link('https://chennaimetrorail.org/project-status-2/', t('CMRL project status', 'திட்ட நிலை'))}</div></details>`
}
