import { places, byId } from './content.js'
import { guides, collections } from './guides.js'
import { nearest } from '../shared/core.js'
import { trait } from './visits.js'

export const slug = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-$/, '')
const sources = {
  Washermanpet: 'https://www.dtnext.in/news/chennai/washermanpet-chennais-lanes-of-labour-and-legacy-844406',
  Kodambakkam:
    'https://www.sahapedia.org/conversation-prof-venkatesh-chakravarthy-film-studios-chennai-history-and-challenges',
}
const notes = {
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
    route,
    story: notes[name] || guide?.story || [here[0].en.story, here[0].ta.story],
    featured: !!(notes[name] || guide),
  }
})
export function around(area) {
  const origin = area.here[0].coordinates
  const close = nearest(origin)
  const nearby = close.filter(({ p, km }) => !p.line && km <= 4)
  const transit = close.filter(({ p }) => p.line || trait(p, 'rail') || p.id === 'bus').slice(0, 4)
  const neighbours = [...new Set(nearby.map(({ p }) => p.en.area).filter((n) => n !== area.name))].slice(0, 4)
  return {
    transit,
    neighbours: neighbours.map((n) => areas.find((a) => a.name === n)),
    local: nearby
      .filter(({ p }) => ['food', 'markets', 'nature'].includes(p.category) && !trait(p, 'context'))
      .slice(0, 5),
  }
}
