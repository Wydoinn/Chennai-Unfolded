import { listing } from './cards.js'
import { t, lang, link, date, km, href } from '../shared/ui.js'
import { trait, practical, hours, schedules, metroAccess, stationDetails, stationChecked } from './visits.js'
import { places } from './content.js'
import { nearest, escapeHTML as esc, zoneOf } from '../shared/core.js'
import { mtc, southern } from './fieldwork.js'
import { zones, areaLink } from './geography.js'

const rail = places.filter((p) => trait(p, 'rail'))
export function visitFacts(p) {
  const open = hours[p.id]
  const fee = practical[p.id]?.adult
  return `<div class="visit-facts">
 ${open ? `<div>${esc(open[lang])}</div>` : ''}
 ${fee != null ? `<strong>${t('Adult entry', 'பெரியவர் கட்டணம்')} ₹${fee}</strong>` : ''}
 ${trait(p, 'context') ? `<p><strong>${t('Map reference only. No public entry confirmed. Stay outside restricted areas.', 'வரைபடத் தகவல் மட்டும். பொது அனுமதி உறுதியாகவில்லை. தடை செய்யப்பட்ட பகுதிகளில் நுழைய வேண்டாம்.')}</strong></p>` : ''}
 ${schedules[p.id]?.disputed ? `<p>${t('Published hours differ. Confirm with the venue before leaving.', 'வெளியிடப்பட்ட நேரங்கள் மாறுபடுகின்றன. முன்பே உறுதிப்படுத்துங்கள்.')}</p>` : ''}
 ${p.category === 'food' ? `<small>${t('Directory entry · confirm menu and service directly', 'பட்டியல் பதிவு · உணவு வகைகள், நேரத்தை விசாரியுங்கள்')}</small>` : ''}
 <small>${t('Approximate pin. Confirm access and hours locally.', 'தோராயமான இடம். அனுமதி மற்றும் நேரத்தை உறுதி செய்யவும்.')}</small>
 </div>`
}
export function information(p) {
  const f = practical[p.id] || {}
  const station = stationDetails(p.id)
  const source = f.source || p.reference
  const closest = nearest(
    p.coordinates,
    rail.filter((q) => p !== q),
  )[0]
  const known = [
    [f.address || p.address, esc(f.address || p.address)],
    [f.phone, esc(f.phone)],
    [f.toilets, t('Restrooms listed', 'கழிப்பறைகள் உள்ளன')],
    [f.lift, t('Lift reported', 'மின்தூக்கி வசதி')],
    [
      f.manualOnly,
      t(
        'Manual wheelchairs only. Confirm availability and powered chair restrictions before travel.',
        'கையால் இயக்கும் சக்கர நாற்காலி மட்டும். கிடைக்கும் வசதியையும் மின்சக்கர நாற்காலிக்கான கட்டுப்பாடுகளையும் விசாரியுங்கள்.',
      ),
    ],
    [f.water, t('Drinking water', 'குடிநீர்')],
    [f.shade, t('Rest shelters', 'ஓய்வு நிழற்குடைகள்')],
    [f.note, f.note && esc(t(...f.note))],
    [
      p.id === 'library' && f.wheelchair,
      t(
        'Ramp, wheelchairs and separate restrooms reported. Verify step-free routes and toilet layout.',
        'சாய்தளம், சக்கர நாற்காலி, தனிக் கழிப்பறைகள் உள்ளதாகத் தகவல். படியில்லாப் பாதையையும் கழிப்பறை அமைப்பையும் விசாரிக்கவும்.',
      ),
    ],
    [f.seating, t('Seating listed', 'இருக்கைகள் உள்ளன')],
    [f.parking, t('Parking listed', 'வாகன நிறுத்தம்')],
    [trait(p, 'family'), t('Family pick · editorial', 'குடும்பத்துக்கான தேர்வு')],
    [trait(p, 'indoor'), t('Indoor focus', 'உட்புறம்')],
    [trait(p, 'outdoor'), t('Outdoor focus', 'வெளிப்புறம்')],
  ]
    .filter(([v]) => v)
    .map(([, v]) => v)
  const unknown = [
    !hours[p.id] && t('hours', 'நேரம்'),
    f.adult == null && t('exact fees', 'கட்டணம்'),
    !f.wheelchair && !f.manualOnly && t('wheelchair provision', 'சக்கர நாற்காலி'),
    !f.toilets && !f.restroom && t('toilets', 'கழிப்பறை'),
    !trait(p, 'parking') && t('parking', 'வாகன நிறுத்தம்'),
    !f.seating && t('seating', 'இருக்கை'),
    f.photo == null && t('photography rules', 'புகைப்பட விதிகள்'),
    !f.water && t('drinking water', 'குடிநீர்'),
    t('step-free access, stroller access and sensory conditions', 'படியில்லாப் பாதை, குழந்தை வண்டி, ஒலி, ஒளி'),
  ].filter(Boolean)
  const region = zones[zoneOf(p) || p.scope]
  return ` ${trait(p, 'worship') ? `<p>${t('Observe local dress and footwear rules. Ask before entering or taking photographs.', 'உடை, காலணி விதிகளைப் பின்பற்றுங்கள். உள்ளே செல்லவும் படம் எடுக்கவும் அனுமதி கேளுங்கள்.')}</p>` : ''}
 ${p.category === 'coast' ? `<p>${t('Check posted restrictions and ', 'உள்ளூர் கட்டுப்பாடுகளையும் ')}${link('https://incois.gov.in/site/services/hwa.jsp', t('INCOIS wave advisories', 'கடல் எச்சரிக்கைகளையும் பாருங்கள்'))}. ${t('No swimming access assumed.', 'நீச்சலுக்கு அனுமதி இருப்பதாகக் கருத வேண்டாம்.')}</p>` : ''}
 ${!p.line ? areaLink(p.en.area, esc(p[lang].area) + ' · ' + t(...region)) : ''}
 <details class="fold" data-buses="${p.id}"><summary>${t('Visitor details & connections', 'பயணத் தகவலும் போக்குவரத்தும்')}</summary>
 <p>${esc(p[t('ta', 'en')].name)}</p>
 ${p.line ? `<p>${link(metroAccess, t('CMRL access guide', 'மெட்ரோ அணுகல் வழிகாட்டி'))} · ${t('The network design includes tactile paths, low drinking points and lifts. Ask station control about wheelchairs and working lifts at your entrance.', 'மெட்ரோ திட்டத்தில் தொடு வழித்தடம், தாழ்வான குடிநீர் வசதி, மின்தூக்கிகள் உள்ளன. உங்கள் வாயிலில் இயங்கும் மின்தூக்கி, சக்கர நாற்காலி குறித்து நிலையக் கட்டுப்பாட்டு அறையில் விசாரியுங்கள்.')}</p>` : ''}
 ${station ? `<p>${esc(t(...station))} ${link(p.url, 'CMRL')} · ${date(stationChecked)}</p>` : ''}
 ${known.length ? '<p>' + known.join(' · ') + '</p>' : ''}
 ${source && source !== p.url ? link(source, t('Visitor source', 'பயணத் தகவல் ஆதாரம்')) : ''}
 ${f.facilities ? link(f.facilities, t('Facilities', 'வசதிகள்')) : ''}
 ${p.pin && p.pin !== p.url ? link(p.pin, t('Pin source', 'வரைபட ஆதாரம்')) : ''}
 ${p.checked || f.checked ? '<small>' + t('Reference reviewed', 'ஆதாரச் சரிபார்ப்பு') + ' · ' + date(f.checked || p.checked) + '</small>' : ''}
 <small>${t('Unverified', 'உறுதிப்படுத்தப்படாதவை')} · ${unknown.join(', ')}</small>
 <p>${t('Closest other mapped rail stop · straight line', 'அருகிலுள்ள வேறு ரயில் நிலையம் · நேர்கோடு')}</p>
 ${listing(closest.p, km(closest.km))}
 <div class="row">${link(southern, t('Southern Railway schedules', 'தெற்கு ரயில்வே நேரம்'))}${link(mtc, t('MTC bus timetable', 'மாநகரப் பேருந்து நேரம்'))}${href('map', t('Rail stops', 'ரயில் நிலையங்கள்'), 'inline', '&amp;overview=1&amp;pins=' + rail.map((p) => p.id).join(','))}</div><div data-bus-output></div></details>`
}
