import stationAccess from './station-access.json' with { type: 'json' }
import { instant } from '../../server/dates.js'
// Permanent verification links remain useful when scheduled information
// expires or a venue does not permit automated collection.
export const visits = {
  museum: 'https://govtmuseumchennai.org/online-booking',
  zoo: 'https://aazp.in/zoo-timings/',
  guindy: 'https://www.wlwchennai.tn.gov.in/guindy_children_park.html',
  croc: 'https://madrascrocodilebank.org/visit_us',
  dakshina: 'https://dakshinachitra.net/visit/',
  music: 'https://musicacademymadras.in/conference-concerts/',
  dance: 'https://kalakshetra.in/others/programs-events/',
}

// Hours from venues and public tourism listings. Recheck before changing the date.
export const hours = {
  croc: {
    en: 'Open 9 am – 5 pm. Closed Mondays.',
    ta: 'காலை 9 – மாலை 5. திங்கட்கிழமை விடுமுறை.',
    source: 'https://madrascrocodilebank.org/visit_us',
    checked: '2026-12-29',
  },
  dakshina: {
    en: 'Open 10 am – 6 pm on weekdays and 10 am – 7 pm at weekends. Closed Tuesdays.',
    ta: 'வார நாட்களில் காலை 10 – மாலை 6, வார இறுதியில் காலை 10 – மாலை 7. செவ்வாய்க்கிழமை விடுமுறை.',
    source: visits.dakshina,
    checked: '2026-12-29',
  },
  museum: {
    en: 'Open 10:30 am – 6:30 pm. Closed Fridays, Deepavali, Pongal, 26 January, 15 August and 2 October.',
    ta: 'காலை 10.30 – மாலை 6.30. வெள்ளிக்கிழமை, தீபாவளி, பொங்கல், ஜனவரி 26, ஆகஸ்ட் 15, அக்டோபர் 2 அன்று விடுமுறை.',
    source: 'https://govtmuseumchennai.org/',
    checked: '2026-12-28',
  },
}

const reviewed = '2026-12-29'
Object.assign(hours, {
  zoo: {
    en: '9 am – 5 pm except Tuesdays. Booking closes at 4:30 pm. The zoo permits manual wheelchairs and excludes powered chairs. Confirm arrangements before travel.',
    ta: 'செவ்வாய் தவிர காலை 9 – மாலை 5. சீட்டு விற்பனை மாலை 4.30 வரை. கையால் இயக்கும் சக்கர நாற்காலிக்கு அனுமதி உண்டு. மின்சாரச் சக்கர நாற்காலிக்கு அனுமதியில்லை. முன்பே உறுதிப்படுத்துங்கள்.',
    source: visits.zoo,
    checked: reviewed,
  },
  snake: {
    en: '9 am – 5:30 pm except Tuesdays. Camera charges apply, including ₹20 for a phone camera.',
    ta: 'செவ்வாய் தவிர காலை 9 – மாலை 5.30. கைப்பேசியில் படம் எடுக்க ₹20. பிற கேமராக்களுக்கும் கட்டணம் உண்டு.',
    source: 'https://chennaisnakepark.in/',
    checked: reviewed,
  },
  ramakrishna: {
    en: 'Shrine open 5 – 11:45 am and 3 – 9 pm. Check special programmes.',
    ta: 'காலை 5 – 11.45, பிற்பகல் 3 – இரவு 9. சிறப்பு நிகழ்ச்சிகளை முன்பே விசாரிக்கவும்.',
    source: 'https://chennaimath.org/spiritual',
    checked: reviewed,
  },

  victoria: {
    en: '8 am – 6 pm except Tuesdays. Online tickets only. Bring Aadhaar and the booking receipt. Check alternatives with the hall before booking. No photography or video inside.',
    ta: 'செவ்வாய் தவிர காலை 8 – மாலை 6. இணையத்தில் மட்டும் முன்பதிவு. ஆதார் அட்டையும் ரசீதும் தேவை. மாற்று ஆவணம் குறித்து முன்பே விசாரிக்கவும். உள்ளே புகைப்படம், காணொளி எடுக்க அனுமதியில்லை.',
    source: 'https://gccservices.in/victoriapublichall/visit',
    checked: reviewed,
  },
  library: {
    en: 'Library hours 8 am – 8 pm. Check the holiday list.',
    ta: 'நூலக நேரம் காலை 8 – இரவு 8. விடுமுறைப் பட்டியலைப் பார்க்கவும்.',
    source: 'https://www.annacentenarylibrary.org/',
    checked: reviewed,
  },
  avm: {
    en: 'Friday to Sunday 10 am – 5 pm, except public holidays. Paid entry. Contact AVM about group bookings.',
    ta: 'வெள்ளி முதல் ஞாயிறு காலை 10 – மாலை 5. அரசு விடுமுறைகளில் இயங்காது. கட்டணம் உண்டு. குழு முன்பதிவுக்கு நிர்வாகத்தை அணுகவும்.',
    source: 'https://www.avm.in/avm-heritage-museum',
    checked: reviewed,
  },
  ganga: {
    en: '6 – 11:30 am and 4:30 – 9:30 pm. Check festival changes.',
    ta: 'காலை 6 – 11.30, மாலை 4.30 – இரவு 9.30. விழா நேர மாற்றங்களை விசாரிக்கவும்.',
    source: 'https://hrce.tn.gov.in/hrcehome/index_temple.php?action=pooja_info&tid=232',
    checked: reviewed,
  },
  'war-cemetery': {
    en: 'Tourism listing 8 am – 6 pm. Confirm before travel.',
    ta: 'சுற்றுலாத் தளத்தின்படி காலை 8 – மாலை 6. முன்பே உறுதிப்படுத்தவும்.',
    source: 'https://www.incredibleindia.gov.in/en/tamil-nadu/chennai/madras-war-cemetery',
    checked: reviewed,
  },
})
// IST minutes. A missing timetable is not evidence of all-day opening.
export const schedules = {
  zoo: { closed: [2], slots: [[540, 1020]], lastTicket: 990 },
  snake: { closed: [2], slots: [[540, 1050]] },
  ramakrishna: {
    slots: [
      [300, 705],
      [900, 1260],
    ],
  },
  victoria: { closed: [2], slots: [[480, 1080]] },
  croc: { closed: [1], slots: [[540, 1020]] },
  avm: { closed: [1, 2, 3, 4], slots: [[600, 1020]] },
  library: { slots: [[480, 1200]] },
  ganga: {
    slots: [
      [360, 690],
      [990, 1290],
    ],
  },
  'war-cemetery': { slots: [[480, 1080]] },
  museum: { closed: [5], holidays: ['01-26', '08-15', '10-02'], slots: [[630, 1110]], disputed: true },
  dakshina: { closed: [2], slots: [[600, 1080]], disputed: true },
}
export function availability(id, date, minute, stay = 0) {
  const rule = schedules[id]
  if (
    !rule ||
    !Number.isFinite(minute) ||
    minute < 0 ||
    minute >= 1440 ||
    !Number.isFinite(stay) ||
    stay < 0 ||
    !Number.isFinite(instant(date))
  )
    return 'unknown'
  const weekday = new Date(date + 'T00:00Z').getUTCDay()
  if (!Number.isFinite(weekday)) return 'unknown'
  if (rule.closed?.includes(weekday) || rule.holidays?.includes(date.slice(5))) return 'closed'
  if (rule.disputed) return 'confirm'
  if (minute >= rule.lastTicket) return 'outside'
  return rule.slots.some(([a, b]) => minute >= a && minute < b && minute + stay <= b) ? 'regular' : 'outside'
}
export const metroAccess = 'https://chennaimetrorail.org/facilities-for-differently-abled-people/'
export const metroToilets =
  'https://chennaimetrorail.org/wp-content/uploads/2026/09/Press-Release-04.07.2026-English.pdf#page=1'
// Specific street lift entrances and parking entrances are different facts.
export const stationChecked = stationAccess.checked
export function stationDetails(id) {
  const row = stationAccess.rows[id]
  if (!row) return null
  const labels = (list, ta = false) =>
    list.map((v) => (v === 'Main' ? (ta ? 'முதன்மை' : 'Main') : v)).join(', ')
  const { street, parking } = row
  return [
    (street.length
      ? 'Street lift entrances listed by CMRL · ' + labels(street)
      : 'CMRL lists a street lift without an entrance code') +
      (parking.length ? ' · Parking entrance · ' + labels(parking) : '') +
      '. Confirm working lifts and the route to your platform with station staff.',
    (street.length
      ? 'தெருவிலிருந்து மின்தூக்கி உள்ளதாக மெட்ரோ குறிப்பிடும் நுழைவாயில்கள் · ' + labels(street, true)
      : 'தெருவிலிருந்து மின்தூக்கி இருப்பதாகக் குறிப்பு உண்டு. நுழைவாயில் எண் இல்லை.') +
      (parking.length ? ' · வாகன நிறுத்த நுழைவாயில் · ' + labels(parking, true) : '') +
      '. மின்தூக்கி இயங்குகிறதா, நடைமேடைக்குச் செல்லும் வழி எது என ஊழியரிடம் விசாரியுங்கள்.',
  ]
}
export const practical = {
  marina: {
    source: 'https://accessiblechennai.wordpress.com/beach-access/',
    facilities:
      'https://www.newindianexpress.com/cities/chennai/2026/Oct/21/gcc-floats-rs-44-cr-tender-to-rebuild-marina-beach-ramp',
    checked: reviewed,
    note: [
      'December 2026 access update · Accessible Chennai reports the boardwalk opposite Vivekananda House unavailable for reconstruction. The separate Blue Flag section lists mats and beach wheelchairs. Confirm the entrance and equipment before travel.',
      'டிசம்பர் 2026 · விவேகானந்தர் இல்லம் எதிரில் உள்ள மரப்பாதையை மறுகட்டுமானத்தால் பயன்படுத்த முடியாது என ஆக்செசிபிள் சென்னை தெரிவிக்கிறது. தனியான நீலக்கொடி பகுதியில் விரிப்புகளும் கடற்கரைச் சக்கர நாற்காலிகளும் இருப்பதாகக் குறிப்பு உள்ளது. செல்லும் முன் உறுதிப்படுத்துங்கள்.',
    ],
  },
  elliot: {
    source: 'https://accessiblechennai.wordpress.com/beach-access/',
    checked: reviewed,
    note: [
      'Accessible Chennai reported a maintenance closure of the beach boardwalk in the second half of December 2026. Confirm reopening before relying on it.',
      'டிசம்பர் 2026 இரண்டாம் பாதியில் கடற்கரை மரப்பாதை பராமரிப்புக்காக மூடப்பட்டதாக ஆக்செசிபிள் சென்னை தெரிவித்தது. மீண்டும் திறந்துள்ளதா என விசாரியுங்கள்.',
    ],
  },
  express: {
    wheelchair: true,
    source: 'https://expressavenue.in/ea-services.html',
    checked: reviewed,
    note: [
      'Free wheelchairs can be reserved through Guest Services inside the main entrance. Confirm availability before travelling.',
      'முதன்மை வாயிலுக்குள் உள்ள விருந்தினர் சேவை மையத்தில் இலவசச் சக்கர நாற்காலியை முன்பதிவு செய்யலாம். கிடைப்பதை முன்பே உறுதிசெய்யுங்கள்.',
    ],
  },
  zoo: {
    adult: 200,
    parking: true,
    seating: true,
    shade: true,
    water: true,
    toilets: true,
    manualOnly: true,
    phone: '+91 44 29542301',
    source: 'https://aazp.in/tariff-of-zoo/',
    facilities: 'https://aazp.in/visitor-amenities/',
    checked: reviewed,
    note: [
      'Rest shelters, a feeding room, rental cycles and battery vehicles are listed. Additional fares and camera charges apply. The zoo lists free admission for disabled visitors.',
      'ஓய்வு நிழற்குடைகள், பாலூட்டும் அறை, வாடகை மிதிவண்டி, மின்வாகனம் உள்ளன. வாகனத்துக்கும் கேமராவுக்கும் தனிக் கட்டணம். மாற்றுத்திறனாளிகளுக்கு நுழைவு இலவசம்.',
    ],
  },
  museum: {
    ramp: true,
    lift: true,
    source: 'https://govtmuseumchennai.org/museum-section/childrens-museum',
    checked: reviewed,
    note: [
      'Ramp and lift reported for the Children’s Museum building only. Check which galleries are open.',
      'குழந்தைகள் அருங்காட்சியகக் கட்டடத்தில் மட்டும் சாய்தளம், மின்தூக்கி உறுதிப்படுத்தப்பட்டுள்ளது. திறந்திருக்கும் கூடங்களை விசாரியுங்கள்.',
    ],
  },
  snake: { adult: 30, photo: true, source: hours.snake.source, checked: reviewed },
  'metro-chennai-central': {
    restroom: true,
    ramp: true,
    source: metroToilets,
    checked: reviewed,
    note: [
      'Accessible toilets and baby changing stations on the unpaid concourse. Check the route from your entrance.',
      'கட்டணப் பகுதிக்கு வெளியே மாற்றுத்திறனாளிகளுக்கான கழிப்பறையும் குழந்தைக்கு உடை மாற்றும் வசதியும் உள்ளன. உங்கள் நுழைவாயிலிலிருந்து செல்லும் வழியை விசாரியுங்கள்.',
    ],
  },
  'metro-meenambakkam': {
    toilets: true,
    source: metroToilets,
    checked: reviewed,
    note: [
      'Upgraded passenger toilets are inside the paid area at platform 2.',
      'மேம்படுத்தப்பட்ட பயணிகள் கழிப்பறை இரண்டாம் நடைமேடையின் கட்டணப் பகுதிக்குள் உள்ளது.',
    ],
  },

  victoria: {
    booking: true,
    photo: false,
    toilets: true,
    lift: true,
    address: 'EVR Periyar Salai, Chennai 600003',
    source: hours.victoria.source,
    checked: reviewed,
  },
  library: {
    wheelchair: true,
    ramp: true,
    restroom: true,
    seating: true,
    parking: true,
    source: 'https://www.annacentenarylibrary.org/pages/view/for-differently-abled-persons',
    facilities: 'https://www.annacentenarylibrary.org/pages/view/facilities',
    checked: reviewed,
  },
  roja: {
    seating: true,
    address: '4th floor, Integrated Workshop Building, 3rd Cross Road, CPT Campus, Taramani',
    phone: '+91 44 22542551',
    source: 'https://rmrl.in/en/visit',
    checked: reviewed,
  },
  avm: {
    address: 'AVM Studios Compound, 38 Arcot Road, Chennai 600026',
    phone: '+91 89398 90506',
    source: hours.avm.source,
    checked: reviewed,
  },
  aquarium: {
    parking: true,
    address: 'East Coast Road, Injambakkam, Chennai 600115',
    source: 'https://vgpmarinekingdom.in/',
    checked: reviewed,
  },
  croc: { adult: 110, source: hours.croc.source, checked: reviewed },
  'little-mount': {
    adult: 0,
    source:
      'https://www.newindianexpress.com/amp/story/cities/chennai/2026/Jun/02/slices-of-nature-in-chennai',
    checked: reviewed,
  },
}
const groups = {
  indoor:
    'ashok-library higginbothams police-museum ega victoria museum library connemara gallery planetarium roja aquarium avm theatre express spencer vivekananda',
  outdoor:
    'langs cave shenoy marina elliot kovalam beach luz tower natesan semmozhi madhavaram panagal chetpet shore rathas rock monolith war-cemetery labour schmidt pondy',
  family: 'library museum rail-museum aquarium planetarium zoo snake croc luz madhavaram tower avm dakshina',
  birds: 'korattur pallikaranai ennore-creek',
  breakfast: 'rayar ratna',
  rail: 'central station-egmore port chennai-beach tambaram ennore-station',
  context:
    'sai-park wallajah dare amir bridge ennore-creek korattur pallikaranai puzhal porur guindy iit anna-uni university presidency senate palace highcourt kasimedu adyar tol',
  worship:
    'church basilica wallajah ramakrishna velveeswarar ashta santhome armenian co-cathedral anderson jain partha kapali thousand mary ganga thyagaraja kalikambal vadapalani marundeeswarar little-mount mount',
}
for (const key in groups) groups[key] = new Set(groups[key].split(' '))
export function trait(p, key, now = Date.now()) {
  const station = stationAccess.rows[p.id]
  if (station) {
    if (key === 'lift') return true
    if (key === 'liftEntrance') return station.street.length > 0
    if (key === 'parking') return station.parking.length > 0
  }
  const f = practical[p.id]
  if (key === 'toilets') return !!(f?.toilets || f?.restroom)
  if (key === 'free') return f?.adult === 0
  if (key === 'rail') return !!p.corridor || groups.rail.has(p.id)
  if (key === 'open') {
    const time = new Date(now + 19800000)
    return (
      availability(p.id, time.toISOString().slice(0, 10), time.getUTCHours() * 60 + time.getUTCMinutes()) ===
      'regular'
    )
  }
  return Object.hasOwn(groups, key) ? groups[key].has(p.id) : f?.[key] === true
}
