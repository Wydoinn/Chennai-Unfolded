import { places, byId } from './content.js'
import { guides, collections } from './guides.js'
import { nearest, slug } from '../shared/core.js'
import { trait } from './visits.js'

export { slug }
const sources = {
  Washermanpet: 'https://www.dtnext.in/news/chennai/washermanpet-chennais-lanes-of-labour-and-legacy-844406',
  Kodambakkam:
    'https://www.sahapedia.org/conversation-prof-venkatesh-chakravarthy-film-studios-chennai-history-and-challenges',
}
const notes = {
  'Anna Salai': [
    'Follow the old Mount Road name from the bookshop shelves at Higginbothams to the signs around Spencer Plaza. Leave time to cross at a designated crossing before a meal at Buhari.',
    'ஹிக்கின்பாதம்ஸ் புத்தகக் கடையிலிருந்து ஸ்பென்சர் பிளாசா வரை பழைய மவுண்ட் ரோடு பெயரைத் தேடுங்கள். புகாரிக்குச் செல்லும்போது பாதசாரிகளுக்கான இடத்தில் சாலையைக் கடக்க நேரம் ஒதுக்குங்கள்.',
  ],
  Royapettah: [
    'Choose a film or a concert first, then fit a meal at Express Avenue around the programme. Keep Amir Mahal as a landmark on the map.',
    'திரைப்படம் அல்லது கச்சேரி நேரத்தை முதலில் தேர்வு செய்யுங்கள். அதற்கேற்ப எக்ஸ்பிரஸ் அவென்யூவில் உணவுக்கு நேரம் ஒதுக்குங்கள். அமீர் மஹாலை வரைபடத்தில் மட்டும் பாருங்கள்.',
  ],
  Taramani: [
    'Plan a reading day around a request at Roja Muthiah Research Library. Compare the two MRTS stops on the map and ask the library about the current campus entrance.',
    'ரோஜா முத்தையா ஆராய்ச்சி நூலகத்தில் தேவையான நூலைக் கோரி ஒரு நாளை வாசிப்புக்கு ஒதுக்குங்கள். வரைபடத்தில் இரண்டு பறக்கும் ரயில் நிலையங்களையும் ஒப்பிட்டு நுழைவாயில் பற்றி விசாரியுங்கள்.',
  ],
  Manali: [
    'Use the bus terminus as a meeting point in North Chennai. Confirm the return service with the crew before leaving the passenger area. Industrial gates require separate permission.',
    'வடசென்னையில் சந்திக்க மணலி பேருந்து நிலையத்தைத் தேர்ந்தெடுக்கலாம். அங்கிருந்து செல்லும் முன் திரும்பும் பேருந்து பற்றி நடத்துநரிடம் கேளுங்கள். தொழிற்சாலை நுழைவுக்குத் தனி அனுமதி தேவை.',
  ],
  Ennore: [
    'On the northern rail corridor, trace the change from city streets to water on the map. View the creek from the map or train and stay clear of tracks and industrial sites.',
    'வடக்கு ரயில் பாதையில் நகர வீதிகளிலிருந்து நீர்ப்பரப்புக்கு மாறும் காட்சியை வரைபடத்தில் பாருங்கள். கழிமுகத்தை ரயிலிலிருந்தே காணுங்கள். தண்டவாளம், தொழிற்பகுதிகளைத் தவிருங்கள்.',
  ],
  Koyambedu: [
    'The wholesale market and the bus terminus have separate entrances. Ask which market gate serves the produce you want and leave the loading bays to workers.',
    'மொத்த விற்பனைச் சந்தைக்கும் பேருந்து நிலையத்துக்கும் தனித்தனி நுழைவாயில்கள் உள்ளன. நீங்கள் தேடும் பொருளுக்கு அருகிலுள்ள வாயிலை விசாரியுங்கள். சரக்கு இறக்கும் இடத்தைத் தவிருங்கள்.',
  ],
  Nungambakkam: [
    'Look for the chariot form at Valluvar Kottam. On tournament days, check the tennis schedule before arranging a meeting near the stadium.',
    'வள்ளுவர் கோட்டத்தில் தேர் வடிவத்தைக் கவனியுங்கள். டென்னிஸ் போட்டி நாட்களில் அரங்கத்திற்கு அருகே சந்திக்க நேரம் குறிக்கும் முன் போட்டி அட்டவணையைப் பாருங்கள்.',
  ],
  Guindy: [
    'Start with the Snake Park’s published timings. The national park and university campuses have their own entry rules. A neighbouring pin gives no right of passage.',
    'பாம்புப் பண்ணையின் நேரத்தைக் கொண்டு திட்டமிடுங்கள். தேசியப் பூங்காவுக்கும் பல்கலைக்கழக வளாகங்களுக்கும் தனித்தனி அனுமதி விதிகள் உண்டு. அருகிலுள்ள இடங்களுக்குச் செல்ல அவற்றை வழியாகப் பயன்படுத்த வேண்டாம்.',
  ],
  Saluvankuppam: [
    'Pause here on the south coast before Mamallapuram. Compare the carved faces at Tiger Cave with the reliefs farther south. Allow a separate transfer between the sites.',
    'மாமல்லபுரம் செல்லும் வழியில் இங்கே நேரம் ஒதுக்குங்கள். புலிக்குகை முகங்களையும் தெற்கே உள்ள புடைப்புச் சிற்பங்களையும் ஒப்பிடுங்கள். இரு இடங்களுக்கிடையே பயண நேரம் தேவை.',
  ],
  'Anna Nagar': [
    'Begin at Tower Park and compare its paths with the park in Shenoy Nagar. Decide on a second stop after checking the gates and the Metro connection.',
    'கோபுரப் பூங்காவில் தொடங்கி அதன் பாதைகளை ஷெனாய் நகர் பூங்காவுடன் ஒப்பிடுங்கள். நுழைவாயில்களையும் மெட்ரோ இணைப்பையும் பார்த்து அடுத்த இடத்தை முடிவு செய்யுங்கள்.',
  ],
  Vandalur: [
    'Give the zoo a day of its own. Check the last ticket time, then plan rest breaks and your return journey before choosing a route through the enclosures.',
    'உயிரியல் பூங்காவுக்கென ஒரு நாள் ஒதுக்குங்கள். கடைசி நுழைவுச்சீட்டு நேரத்தைப் பார்த்து ஓய்வு நேரத்தையும் திரும்பும் பயணத்தையும் திட்டமிடுங்கள்.',
  ],
  Pudupet: [
    'Find Langs Garden Road on the Cooum side of Pudupet. If continuing towards Pantheon Road, locate a public river crossing before you plan the walk.',
    'புதுப்பேட்டையில் கூவம் அருகே லாங்ஸ் கார்டன் சாலையை வரைபடத்தில் தேடுங்கள். பாந்தியன் சாலைக்குச் செல்லும் முன் ஆற்றைக் கடக்கப் பொதுப்பாதை உள்ளதா பாருங்கள்.',
  ],
  Washermanpet: [
    'The name Vannarapettai recalls the families who washed cloth alongside the canals. The railway added another rhythm to a neighbourhood of tradespeople. Respect the privacy of working households.',
    'கால்வாயோரம் துணி வெளுத்த குடும்பங்களை வண்ணாரப்பேட்டை என்ற பெயர் நினைவூட்டுகிறது. பல தொழில்கள் நடந்த இப்பகுதியின் வளர்ச்சியில் ரயில்வேயும் பங்கு கொண்டது. குடியிருப்போரின் தனியுரிமையை மதியுங்கள்.',
  ],
  Kodambakkam: [
    'In film scholar Venkatesh Chakravarthy’s account, affordable land and related trades drew studios together in Kodambakkam. Continue towards Vadapalani for AVM’s public museum.',
    'திரைப்பட ஆய்வாளர் வெங்கடேஷ் சக்கரவர்த்தியின் பார்வையில் குறைந்த நில விலையும் தொடர்புடைய தொழில்களும் கோடம்பாக்கத்தில் படப்பிடிப்புக் கூடங்கள் உருவாக உதவின. வடபழனியில் ஏவிஎம் அருங்காட்சியகத்தைப் பார்க்கலாம்.',
  ],
  'Park Town': [
    'Read the street in three colours, Central’s red, Victoria Hall’s brick and Ripon’s white. Look for the clock faces in side light from public paths.',
    'சென்ட்ரலின் சிவப்பு, விக்டோரியா மண்டபத்தின் செங்கல், ரிப்பன் மாளிகையின் வெண்மை என மூன்று வண்ணங்களைக் கவனியுங்கள். பொதுப்பாதையிலிருந்து மணிக்கூண்டுகளைப் பாருங்கள்.',
  ],
  Royapuram: [
    'Compare the long railway frontage with the working waterfront. Keep the fishing harbour as a map reference. Ask before photographing anyone at work.',
    'ரயில் நிலையத்தின் நீண்ட முகப்பையும் கடலோரத்தையும் ஒப்பிடுங்கள். மீன்பிடித் துறைமுகத்தை வரைபடத்தில் பாருங்கள். பணிபுரிவோரைப் படமெடுக்க அனுமதி கேளுங்கள்.',
  ],
  Triplicane: [
    'Start with the temple tank and the streets of Thiruvallikeni. Plan a pause for sambar idli. The neighbouring cricket ground changes the pace on match days.',
    'திருவல்லிக்கேணி கோயில் குளத்தில் தொடங்கி வீதிகளைச் சுற்றுங்கள். சாம்பார் இட்லிக்கு நேரம் ஒதுக்குங்கள். போட்டி நாட்களில் அருகிலுள்ள கிரிக்கெட் மைதானத்தில் கூட்டம் கூடும்.',
  ],
  Vadapalani: [
    'Temple towers and film studios give this stretch of Arcot Road two very different rhythms. Reserve a museum morning and leave the studio gates to staff.',
    'ஆற்காடு சாலைப் பகுதியில் கோயில் கோபுரங்களும் படப்பிடிப்புக் கூடங்களும் உள்ளன. ஒரு காலை நேரத்தை அருங்காட்சியகத்துக்கு ஒதுக்குங்கள். படப்பிடிப்புத் தளங்களுக்குள் செல்ல வேண்டாம்.',
  ],
  'T. Nagar': collections.evening.story,
  Chepauk: [
    'Frame the university skyline from the beach road. Trace the curve of an arch at Senate House and look for it again at the palace. Respect campus gates.',
    'கடற்கரைச் சாலையிலிருந்து பல்கலைக்கழகத்தின் தோற்றத்தைக் காணலாம். செனட் மாளிகையிலும் அரண்மனையிலும் உள்ள வளைவுகளை ஒப்பிடுங்கள். நுழைவு விதிகளை மதியுங்கள்.',
  ],
  Adyar: [
    'Read the river mouth through the ecology park and the trees of the Theosophical Society. Check permission for each visit. Avoid the broken crossing.',
    'சுற்றுச்சூழல் பூங்காவும் பிரம்மஞான சபையின் மரங்களும் அடையாறு முகத்துவாரத்தின் கதையைச் சொல்கின்றன. முன் அனுமதி பெறுங்கள். உடைந்த பாலத்தைத் தவிருங்கள்.',
  ],
  Tiruvottiyur: [
    'Look for the temple’s other name, Vadivudai Amman, through local signboards. Check festival crowds before combining worship with a northbound Metro journey.',
    'உள்ளூர் பலகைகளில் வடிவுடையம்மன் என்ற பெயரைப் பாருங்கள். வடக்கு நோக்கி மெட்ரோவில் பயணிக்கும் முன் கோயில் விழாக்களைப் பற்றி விசாரியுங்கள்.',
  ],
  Perambur: collections.railway.story,
  Kotturpuram: collections.family.story,
}
const overrides = {
  'Anna Salai': ['higginbothams', 'spencer', 'buhari'],
  'Anna Nagar': ['tower', 'shenoy'],
  Royapettah: ['theatre', 'express', 'music'],
  Egmore: ['station-egmore', 'connemara', 'museum', 'police-museum'],
  Taramani: ['rail-tiruvanmiyur', 'roja'],
  Saluvankuppam: ['cave', 'monolith', 'shore'],
  'Park Town': ['central', 'victoria', 'ripon'],
  'T. Nagar': collections.evening.ids,
  Triplicane: ['ratna', 'partha', 'rail-light-house'],
  Mylapore: ['rail-thirumayilai', 'rayar', 'kapali', 'luz'],
  Vadapalani: ['avm', 'vadapalani'],
  Perambur: ['rail-perambur', 'rail-museum'],
}
export const areas = [...new Set(places.filter((p) => !p.line).map((p) => p.en.area))].sort().map((name) => {
  const here = places.filter((p) => !p.line && p.en.area === name)
  const guide = guides.find((g) => g.area[0].split(' · ')[0] === name)
  const route = (overrides[name] || guide?.ids || here.map((p) => p.id))
    .filter((id) => !trait(byId.get(id), 'context'))
    .slice(0, 5)
  return {
    id: slug(name),
    name,
    source: sources[name],
    ta: here[0].ta.area,
    here,
    transitOnly: here.every((p) => p.category === 'transit'),
    route,
    story: notes[name] || guide?.story || [here[0].en.story, here[0].ta.story],
    featured: !!(notes[name] || guide),
  }
})
export function around(area) {
  const origin = area.here[0].coordinates
  const close = nearest(origin)
  const nearby = close.filter(({ p, km }) => !p.line && km <= 4)
  const transit = close.filter(({ p }) => p.line || trait(p, 'rail') || p.category === 'transit').slice(0, 4)
  const neighbours = [...new Set(nearby.map(({ p }) => p.en.area).filter((n) => n !== area.name))].slice(0, 4)
  return {
    transit,
    neighbours: neighbours.map((n) => areas.find((a) => a.name === n)),
    local: nearby
      .filter(({ p }) => ['food', 'markets', 'nature'].includes(p.category) && !trait(p, 'context'))
      .slice(0, 5),
  }
}
