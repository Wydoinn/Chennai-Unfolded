import { t, lang, link, date, km, name, href } from '../shared/ui.js'
import { trait, practical, hours, schedules } from './visits.js'
import { places } from './content.js'
import { nearest, escapeHTML as esc, zoneOf } from '../shared/core.js'
import { mtc, southern } from './fieldwork.js'
import { zones, areaLink } from './explore.js'

const rail = places.filter((p) => trait(p, 'rail'))
export function information(p) {
  const f = practical[p.id] || {}
  const source = f.source || p.reference
  const closest = nearest(
    p.coordinates,
    rail.filter((q) => p !== q),
  )[0]
  const known = [
    [f.address || p.address, esc(f.address || p.address)],
    [f.phone, esc(f.phone)],
    [
      f.toilets,
      t(
        'Toilets and lifts listed. Step-free route unverified.',
        'கழிப்பறை, மின்தூக்கி உள்ளன. படியில்லாப் பாதை உறுதியாகவில்லை.',
      ),
    ],
    [
      f.wheelchair,
      t(
        'Ramp, wheelchairs and separate restrooms reported. Verify step-free routes and toilet layout.',
        'சாய்தளம், சக்கர நாற்காலி, தனிக் கழிப்பறைகள் உள்ளதாகத் தகவல். படியில்லாப் பாதையையும் கழிப்பறை அமைப்பையும் விசாரிக்கவும்.',
      ),
    ],
    [f.seating, t('Reading seats', 'வாசிப்பு இருக்கைகள்')],
    [f.parking, t('Parking listed', 'வாகன நிறுத்தம்')],
    [f.adult != null, t('Adult entry', 'பெரியவர் கட்டணம்') + ' ₹' + f.adult],
    [trait(p, 'family'), t('Family pick · editorial', 'குடும்பத்துக்கான தேர்வு')],
    [trait(p, 'indoor'), t('Indoor focus', 'உட்புறம்')],
    [trait(p, 'outdoor'), t('Outdoor focus', 'வெளிப்புறம்')],
  ]
    .filter(([v]) => v)
    .map(([, v]) => v)
  const unknown = [
    !hours[p.id] && t('hours', 'நேரம்'),
    f.adult == null && t('exact fees', 'கட்டணம்'),
    !f.wheelchair && t('wheelchair provision', 'சக்கர நாற்காலி'),
    !f.toilets && !f.restroom && t('toilets', 'கழிப்பறை'),
    !f.parking && t('parking', 'வாகன நிறுத்தம்'),
    !f.seating && t('seating', 'இருக்கை'),
    f.photo == null && t('photography rules', 'புகைப்பட விதிகள்'),
    t(
      'drinking water, step-free access, stroller access and sensory conditions',
      'குடிநீர், படியில்லாப் பாதை, குழந்தை வண்டி, ஒலி, ஒளி',
    ),
  ].filter(Boolean)
  const region = zones[zoneOf(p) || p.scope]
  return `${trait(p, 'context') ? `<p><strong>${t('Map reference only. No public entry confirmed. Stay outside restricted areas.', 'வரைபடத் தகவல் மட்டும். பொது அனுமதி உறுதியாகவில்லை. தடை செய்யப்பட்ட பகுதிகளில் நுழைய வேண்டாம்.')}</strong></p>` : ''}
 ${schedules[p.id]?.disputed ? `<p>${t('Published hours differ. Confirm with the venue before leaving.', 'வெளியிடப்பட்ட நேரங்கள் மாறுபடுகின்றன. முன்பே உறுதிப்படுத்துங்கள்.')}</p>` : ''}
 ${trait(p, 'worship') ? `<p>${t('Observe local dress and footwear rules. Ask before entering or taking photographs.', 'உடை, காலணி விதிகளைப் பின்பற்றுங்கள். உள்ளே செல்லவும் படம் எடுக்கவும் அனுமதி கேளுங்கள்.')}</p>` : ''}
 ${p.category === 'coast' ? `<p>${t('Check posted restrictions and ', 'உள்ளூர் கட்டுப்பாடுகளையும் ')}${link('https://incois.gov.in/site/services/hwa.jsp', t('INCOIS wave advisories', 'கடல் எச்சரிக்கைகளையும் பாருங்கள்'))}. ${t('No swimming access assumed.', 'நீச்சலுக்கு அனுமதி இருப்பதாகக் கருத வேண்டாம்.')}</p>` : ''}
 ${!p.line ? areaLink(p.en.area, esc(p[lang].area) + ' · ' + t(...region)) : ''}
 <details class="fold"><summary>${t('Visitor details & connections', 'பயணத் தகவலும் போக்குவரத்தும்')}</summary>
 <p>${esc(p[t('ta', 'en')].name)}</p>
 ${known.length ? '<p>' + known.join(' · ') + '</p>' : ''}
 ${source && source !== p.url ? link(source, t('Visitor source', 'பயணத் தகவல் ஆதாரம்')) : ''}
 ${f.facilities ? link(f.facilities, t('Facilities', 'வசதிகள்')) : ''}
 ${p.pin && p.pin !== p.url ? link(p.pin, t('Pin source', 'வரைபட ஆதாரம்')) : ''}
 ${p.checked || f.checked ? '<small>' + t('Reference reviewed', 'ஆதாரச் சரிபார்ப்பு') + ' · ' + date(f.checked || p.checked) + '</small>' : ''}
 <small>${t('Unverified', 'உறுதிப்படுத்தப்படாதவை')} · ${unknown.join(', ')}</small>
 <p>${t('Closest other mapped rail stop · straight line', 'அருகிலுள்ள வேறு ரயில் நிலையம் · நேர்கோடு')}</p>
 <button class="inline" data-story="${closest.p.id}">${name(closest.p)} · ${km(closest.km)}</button>
 <div class="row">${link(southern, t('Southern Railway schedules', 'தெற்கு ரயில்வே நேரம்'))}${link(mtc, t('MTC bus timetable', 'மாநகரப் பேருந்து நேரம்'))}${href('map', t('Rail stops', 'ரயில் நிலையங்கள்'), 'inline', '&amp;overview=1&amp;pins=' + rail.map((p) => p.id).join(','))}</div></details>`
}
