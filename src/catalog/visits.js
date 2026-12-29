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
    source: 'https://pages.razorpay.com/dakshinachitraEntryTicket',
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
  return rule.slots.some(([a, b]) => minute >= a && minute < b && minute + stay <= b) ? 'regular' : 'outside'
}
export const practical = {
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
    'victoria museum library connemara gallery planetarium roja aquarium avm theatre express spencer vivekananda',
  outdoor:
    'shenoy marina elliot kovalam beach luz tower natesan semmozhi madhavaram panagal chetpet shore rathas rock monolith war-cemetery labour schmidt pondy',
  family: 'library museum rail-museum aquarium planetarium zoo snake croc luz madhavaram tower avm dakshina',
  birds: 'korattur pallikaranai ennore-creek',
  breakfast: 'rayar ratna',
  rail: 'central station-egmore port chennai-beach tambaram ennore-station',
  context:
    'dare amir bridge ennore-creek korattur pallikaranai puzhal porur guindy iit anna-uni university presidency senate palace highcourt kasimedu adyar tol',
  worship:
    'ashta santhome armenian co-cathedral anderson jain partha kapali thousand mary ganga thyagaraja kalikambal vadapalani marundeeswarar little-mount mount',
}
for (const key in groups) groups[key] = new Set(groups[key].split(' '))
export function trait(p, key, now = Date.now()) {
  const f = practical[p.id]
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
