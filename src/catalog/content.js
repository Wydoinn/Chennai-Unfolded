import descriptions from './image-details.json' with { type: 'json' }
import { additions } from './fieldwork.js'
import stationPages from './station-pages.json' with { type: 'json' }
import { linesAt } from './lines.js'
import { landmarks } from './station-landmarks.js'
import { fieldNotes } from './notes.js'
import original from './editorial.js'
import data from './places.json' with { type: 'json' }
import legacy from './photos.json' with { type: 'json' }
import fieldImages from './field-photos.json' with { type: 'json' }
import images from './extra-photos.json' with { type: 'json' }

const areas = {
  Ennore: 'எண்ணூர்',
  Tiruvottiyur: 'திருவொற்றியூர்',
  Royapuram: 'ராயபுரம்',
  'Park Town': 'பார்க் டவுன்',
  Egmore: 'எழும்பூர்',
  Nungambakkam: 'நுங்கம்பாக்கம்',
  Kotturpuram: 'கோட்டூர்புரம்',
  Adyar: 'அடையாறு',
  Kovalam: 'கோவளம்',
  Marina: 'மெரினா',
  Mylapore: 'மயிலாப்பூர்',
  Santhome: 'சாந்தோம்',
  'Besant Nagar': 'பெசன்ட் நகர்',
  Thiruvanmiyur: 'திருவான்மியூர்',
  Triplicane: 'திருவல்லிக்கேணி',
  Vadapalani: 'வடபழனி',
  'Thousand Lights': 'ஆயிரம் விளக்கு',
  'George Town': 'ஜார்ஜ் டவுன்',
  Chepauk: 'சேப்பாக்கம்',
  Perambur: 'பெரம்பூர்',
  Royapettah: 'ராயப்பேட்டை',
  Injambakkam: 'ஈஞ்சம்பாக்கம்',
  Muttukadu: 'முட்டுக்காடு',
  Guindy: 'கிண்டி',
  Teynampet: 'தேனாம்பேட்டை',
  'Anna Nagar': 'அண்ணா நகர்',
  'T. Nagar': 'தி. நகர்',
  Chetpet: 'சேத்துப்பட்டு',
  Pallikaranai: 'பள்ளிக்கரணை',
  Porur: 'போரூர்',
  Puzhal: 'புழல்',
  Vandalur: 'வண்டலூர்',
  'East Coast Road': 'கிழக்குக் கடற்கரைச் சாலை',
  'Anna Salai': 'அண்ணா சாலை',
  Tambaram: 'தாம்பரம்',
  Meenambakkam: 'மீனம்பாக்கம்',
  Koyambedu: 'கோயம்பேடு',
  'St Thomas Mount': 'பரங்கிமலை',
  Mamallapuram: 'மாமல்லபுரம்',
}
export const categories = {
  food: ['Food streets', 'உணவு வீதிகள்'],
  heritage: ['Heritage', 'மரபு'],
  culture: ['Arts & culture', 'கலை மற்றும் பண்பாடு'],
  coast: ['Coast', 'கடற்கரை'],
  nature: ['Nature', 'இயற்கை'],
  markets: ['Shopping', 'கடைவீதிகள்'],
  transit: ['Transport', 'போக்குவரத்து'],
  metro: ['Metro', 'மெட்ரோ'],
}
export const scopes = {
  city: ['Chennai', 'சென்னை'],
  metroArea: ['Greater Chennai area', 'சென்னைப் பெருநகரப் பகுதி'],
  coastal: ['South coast · day trip', 'தெற்குக் கடற்கரை · ஒரு நாள் பயணம்'],
}
const notes = {
  ...fieldNotes,
  marina: [
    'Start with the Bay of Bengal at your back. Across the beach road, look for Senate House and the red walls of Presidency College. Turn left to follow the promenade south to the striped lighthouse.',
    'வங்காள விரிகுடாவை முதுகுக்குப் பின்னால் வைத்துக்கொண்டு கடற்கரைச் சாலைக்கு அப்பால் செனட் மாளிகையையும் மாநிலக் கல்லூரியின் சிவப்புச் சுவர்களையும் பாருங்கள். இடதுபுறம் திரும்பித் தெற்கே சென்றால் கலங்கரை விளக்கத்தை அடையலாம்.',
  ],
  central: [
    'Look above the arriving crowds for the clock tower. From the station, trace the changing colours of Park Town through the red of Victoria Public Hall to the white arcades of Ripon Building.',
    'பயணிகளின் கூட்டத்திற்கு மேலே கடிகாரக் கோபுரம் தெரியும். அங்கிருந்து விக்டோரியா மண்டபத்தின் செங்கல் நிறத்தையும் ரிப்பன் கட்டடத்தின் வெண்ணிற வளைவுகளையும் பாருங்கள்.',
  ],
  kapali: [
    'Start at the edge of the temple tank. The view across the water gives the tiers of the gopuram room to unfold. The surrounding Mada streets form a circuit around the temple.',
    'கோயில் குளத்தின் கரையிலிருந்து பார்த்தால் கோபுரத்தின் அடுக்குகள் தெளிவாகத் தெரியும். கோயிலைச் சுற்றி மாட வீதிகள் அமைந்துள்ளன.',
  ],
  light: [
    'The light that once shone from the fort moved south over the centuries. The striped tower on the Marina is the fourth in that history.',
    'கோட்டையில் தொடங்கிய விளக்கு காலப்போக்கில் தெற்கே நகர்ந்தது. மெரினாவில் இன்று நிற்கும் கோபுரம் இந்த வரிசையில் நான்காவது.',
  ],
  santhome: [
    'Look for the white spire above the houses between Mylapore and the sea. Compare its steep roofline with the stepped towers around the temple tank.',
    'மயிலாப்பூருக்கும் கடலுக்கும் இடையே வீடுகளுக்கு மேல் உயர்ந்த வெண்கோபுரம் தெரியும். அதன் கூரான வடிவத்தைக் கோயில் குளத்தைச் சுற்றியுள்ள கோபுரங்களுடன் ஒப்பிடுங்கள்.',
  ],
  elliot: [
    'Walk towards the pale arch of the Schmidt Memorial. The beach is an easy place to see the meeting of Besant Nagar’s streets and the open sea.',
    'ஷ்மிட் நினைவிடத்தின் வெளிர் வளைவை நோக்கிச் செல்லுங்கள். பெசன்ட் நகரின் வீதிகள் கடலைச் சந்திக்கும் இடம் இந்தக் கடற்கரை.',
  ],
  schmidt: [
    'The arch marks a point on the open sand of Elliot’s Beach. Step back to frame the sea through the opening.',
    'எலியட்ஸ் கடற்கரை மணலில் நிற்கும் இந்த வளைவின் வழியே கடலைப் பார்க்கலாம்.',
  ],
  shore: [
    'At Mamallapuram, the stone towers stand against the sea. Compare their outlines with the carved forms of the Five Rathas farther inland.',
    'மாமல்லபுரத்தில் கடலின் பின்னணியில் கற்கோபுரங்கள் எழுகின்றன. அவற்றை அருகிலுள்ள ஐந்து ரதங்களின் வடிவங்களுடன் ஒப்பிடுங்கள்.',
  ],
  ranganathan: [
    'Between the railway side of T. Nagar and the shopping district, a narrow street brings storefronts and foot traffic close together.',
    'தி. நகரின் ரயில் நிலையப் பக்கத்தையும் கடைவீதிகளையும் இணைக்கும் குறுகிய தெருவில் கடைகளும் நடப்போரும் நெருங்கி நிற்கின்றனர்.',
  ],
  senate: [
    'Pause on the seafront side of the university to pick out the arches and towers of the Senate House.',
    'பல்கலைக்கழகத்தின் கடற்கரைப் பக்கத்திலிருந்து செனட் மாளிகையின் வளைவுகளையும் கோபுரங்களையும் பாருங்கள்.',
  ],
  guindy: [
    'A patch of forest survives between some of the city’s busiest roads and campuses. The map pin marks the park area. Check public access before setting out.',
    'பரபரப்பான சாலைகளுக்கும் கல்வி வளாகங்களுக்கும் இடையே காடு அமைந்துள்ளது. குறியீடு பூங்காவின் பகுதியைக் காட்டுகிறது. செல்லும் முன் அனுமதி விவரங்களை அறியவும்.',
  ],
  semmozhi: [
    'A garden stop near the centre of the city. Pair a walk among its trees with a visit to Valluvar Kottam.',
    'நகரின் மையத்திற்கு அருகில் ஒரு தோட்டம். மரங்களிடையே உலாவிய பிறகு வள்ளுவர் கோட்டத்தையும் பார்க்கலாம்.',
  ],
}
export const sources = {
  mary: 'https://govtmuseumchennai.org/uploads/topics/16567469431929.pdf#page=13',
  connemara: 'https://culture.gov.in/offering/grantee-bodies/connemara-public-library-cpl-chennai',
  music: 'https://musicacademymadras.in/history/',
  artists: 'https://www.incredibleindia.gov.in/en/tamil-nadu/chennai/cholamandal-artists-village',
  snake: 'https://chennaisnakepark.in/about/',
  natesan: 'https://cscl.co.in/retrofitting_green_open_spaces/dr-natesan-park',
  pallikaranai: 'https://tnswa.tn.gov.in/ramsar-site-information.php?token=Pallikaranai-Marsh-Reserve-Forest',
  croc: 'https://madrascrocodilebank.org/about_us',
  pondy: 'https://cscl.co.in/node/217',
  burma: 'https://www.atlasobscura.com/articles/burma-bazaar-diaspora-chennai',
  mount: 'https://stthomasmountbasilica.com/history-of-the-shrine/',
  beach: 'https://vgpuniversalkingdom.in/aboutus',
  monolith: 'https://www.incredibleindia.gov.in/en/tamil-nadu/mamallapuram/krishnas-butter-ball',
  luz: 'https://www.mylaporetimes.com/2021/02/15-years-ago-began-the-mikeless-concert-series-at-nageswara-rao-park/',
  marina: 'https://chennai.nic.in/tourist-place/marina/',
  history: 'https://chennai.nic.in/history/',
  district: 'https://chennai.nic.in/tourism/places-of-interest/',
  light: 'https://www.dgll.nic.in/DGLL-light-house-location/about-chennai/chennai-lighthouse',
  ripon: 'https://chennaicorporation.gov.in/gcc/council/about-council/',
  victoria:
    'https://www.newindianexpress.com/cities/chennai/2025/Dec/24/victoria-hall-gets-back-its-lost-glory-opened-to-public-in-chennai',
  metro: 'https://travelplanner.chennaimetrorail.org/',
  rail: 'https://chennaimetrorail.org/wp-content/uploads/2023/11/CMRL-9th-Annual-Report_2015-2016.pdf#page=13',
}
export const checked = data.checked
const imageDetails = {
  light: [
    'The striped lighthouse beyond the sands of the Marina',
    'மெரினா மணல்வெளிக்கு அப்பால் நிற்கும் கோடிட்ட கலங்கரை விளக்கம்',
  ],
  mary: [
    'White spire of St Mary’s framed by trees',
    'மரங்களிடையே புனித மேரி தேவாலயத்தின் வெண்ணிறக் கோபுரம்',
    '50% 30%',
  ],
  war: ['Stone memorial framed by trees at dusk', 'மாலை நேரத்தில் மரங்களுக்கு நடுவே கல் நினைவிடம்'],
  connemara: ['The patterned ceiling inside the historic library', 'பழைய நூலகத்தின் வேலைப்பாடுகள் நிறைந்த உள்கூரை'],
  music: [
    'Musician Sruthi Ravali with a tanpura at the Music Academy',
    'இசைக் கழகத்தில் தம்புராவுடன் இசைக் கலைஞர் ஸ்ருதி ரவளி',
    '50% 37%',
  ],
  artists: [
    'Sculpted head outside a brick building at Cholamandal',
    'சோழமண்டலத்தில் செங்கல் கட்டடத்திற்கு வெளியே தலைச் சிற்பம்',
  ],
  dakshina: ['Tiled roof and shaded verandah of an Andhra house', 'ஆந்திர வீட்டின் ஓட்டுக் கூரையும் நிழல் திண்ணையும்'],
  adyar: ['The spreading roots of the Adyar banyan tree', 'பரந்து விரிந்த அடையாறு ஆலமரத்தின் விழுதுகள்'],
  snake: ['A slender green vine snake behind glass at Guindy', 'கிண்டியில் கண்ணாடிக்கு அப்பால் மெல்லிய பச்சைப் பாம்பு'],
  natesan: ['Statue of Dr Natesan among the trees', 'மரங்களுக்கு நடுவில் டாக்டர் நடேசன் சிலை'],
  chetpet: ['Entrance plaza of Chetpet Eco Park', 'சேத்துப்பட்டு சுற்றுச்சூழல் பூங்காவின் நுழைவுப் பகுதி'],
  pallikaranai: [
    'A flock of greater flamingos reflected in the marsh',
    'சதுப்பு நீரில் தெரியும் பூநாரைக் கூட்டத்தின் பிம்பம்',
  ],
  croc: ['Crocodiles resting in a sandy enclosure', 'மணல் பகுதியில் ஓய்வெடுக்கும் முதலைகள்'],
  'beach-muttukadu': [
    'Boats moored on the backwaters at Muttukadu',
    'முட்டுக்காடு உப்பங்கழியில் நிறுத்தப்பட்ட படகுகள்',
  ],
  pondy: ['Shop signs behind the branches of roadside trees', 'சாலையோர மரங்களுக்கு இடையே கடைப் பலகைகள்'],
  burma: [
    'Illustration of a radio seller and shoppers under the market awnings',
    'சந்தை நிழற்கூரைகளின் கீழ் வானொலி விற்பவரும் வாடிக்கையாளர்களும் உள்ள ஓவியம்',
  ],
  'chennai-beach': [
    'Tracks beside Chennai Beach station’s red and ochre walls',
    'சென்னை கடற்கரை நிலையத்தின் சிவப்பு மஞ்சள் சுவர்களருகே ரயில் பாதைகள்',
  ],
  mount: ['The green hill of St Thomas Mount seen from above', 'வானிலிருந்து பார்க்கும் பசுமையான பரங்கிமலை'],
  beach: ['A yellow sunshade on the sand at Golden Beach', 'கோல்டன் பீச் மணலில் மஞ்சள் நிழற்குடை'],
  monolith: ['Krishna’s Butterball balanced on a rock slope', 'பாறைச் சரிவில் கிருஷ்ணரின் வெண்ணெய் உருண்டை'],
  mint: ['Ekambareswarar Temple entrance on Mint Street', 'தங்கசாலையில் ஏகாம்பரேஸ்வரர் கோயிலின் நுழைவாயில்'],
  luz: ['Commemorative plaque at Nageswara Rao Park', 'நாகேஸ்வர ராவ் பூங்காவில் உள்ள நினைவுக் கல்வெட்டு'],
}
const diagrams = new Set([
  'metro-karayanchavadi',
  'metro-kumananchavadi',
  'metro-kattupakkam',
  'metro-iyyapanthangal',
])
export const places = [...data.places, ...additions].map((r) => {
  const old = original.find((p) => p.id === r.id)
  const item = {
    ...r,
    ...old,
    coordinates: r.id === 'kovalam' ? old.coordinates : r.coordinates,
    diagram: diagrams.has(r.id) ? 'images/art/stations/' + r.id + '.webp' : undefined,
    photo:
      r.id === 'burma'
        ? { artificial: true, width: 1280, height: 854, author: 'Chennai Unfolded' }
        : legacy[r.id] || images[r.id] || fieldImages[r.id],
  }
  const isMetro = item.category === 'metro'
  item.url = isMetro
    ? 'https://chennaimetrorail.org/station-information/' + stationPages[r.id] + '/'
    : r.reference ||
      sources[r.id] ||
      (['museum', 'fort', 'marina'].includes(r.id)
        ? sources.district
        : 'https://en.wikipedia.org/wiki/' + encodeURIComponent(r.title.replaceAll(' ', '_')))
  if (!old) {
    const areaTA = isMetro ? r.ta.replace(/ மெட்ரோ$/, '') : r.areaTa || areas[r.area]
    let note = r.note || notes[r.id]
    if (isMetro) {
      const routes = linesAt(r.order)
      const label =
        routes.length === 1
          ? routes[0].label
          : [
              routes.map((l) => l.short[0]).join(' & ') + ' interchange',
              routes.map((l) => l.short[1]).join(' மற்றும் ') + ' வழித்தடச் சந்திப்பு',
            ]
      const end = routes.some(({ sequence }) => sequence[0] === r.order || sequence.at(-1) === r.order)
      const landmark = landmarks[r.order]
      item.line = label
      note = landmark
        ? [
            `${label[0]}${end && routes.length === 1 ? ' terminus' : ''} at ${r.area}. CMRL lists entrance ${landmark[0]} for ${landmark[1]}.`,
            `${areaTA} · ${label[1]}${end && routes.length === 1 ? ' முனையம்' : ''}. நுழைவாயில் ${landmark[0]} வழியாகச் செல்லும் இடங்கள் - ${landmark[2]}.`,
          ]
        : [
            'The Green Line ends here, one stop beyond Alandur. The hilltop shrine is west of the railway station. Check the onward route before you leave the platform.',
            'ஆலந்தூரை அடுத்து இங்கே பச்சை வழித்தடம் முடிகிறது. மலை உச்சியிலுள்ள திருத்தலம் ரயில் நிலையத்துக்கு மேற்கே உள்ளது. வெளியேறும் முன் அடுத்த பயணத்துக்கான வழியைப் பாருங்கள்.',
          ]
    }
    item.en = { name: r.en, area: r.area, story: note[0] }
    item.ta = { name: r.ta, area: areaTA, story: note[1] }
    if (isMetro && landmarks[r.order]) {
      const [entrance, en, ta] = landmarks[r.order]
      item.en.short = `Entrance ${entrance} · ${en[0].toUpperCase() + en.slice(1)}`
      item.ta.short = `நுழைவாயில் ${entrance} · ${ta}`
      item.aliases = [item.aliases, en, ta, ...item.line].join(' ')
    }
  }
  if (r.note) item.pin = r.pin || 'https://en.wikipedia.org/wiki/' + r.title.replaceAll(' ', '_')
  if (!r.q && !item.checked) item.checked = '2026-12-28'
  if (r.area === 'George Town') item.aliases += ' Parrys பாரிமுனை'
  if (r.id === 'sowcarpet' || r.id === 'mint') item.aliases += ' Sowkarpet Sowcarpettai Sowcarpet'
  if (r.id === 'rail-washermanpet') item.aliases += ' Vannarapettai'
  if (r.id === 'rail-kodambakkam') item.aliases += ' Kollywood film studios'
  if (r.id === 'rayar') item.aliases += ' Mylai மயிலை'
  if (r.id === 'kasimedu') item.aliases += ' காசிமேடு'
  if (r.id === 'thyagaraja') item.url = 'https://en.wikipedia.org/wiki/Thiruvotriyur_Temple'
  if (['artists', 'beach'].includes(r.id)) item.scope = 'city'
  if (r.id === 'planetarium') item.aliases += ' Periyar Science and Technology Centre அறிவியல் மையம்'
  if (r.id === 'rail-museum') item.aliases += ' ICF Integral Coach Factory'
  if (r.id === 'chetpet') item.aliases += ' EcoPark Chetput'
  const detail = imageDetails[r.id] || fieldImages[r.id]?.alt || descriptions[r.id]
  if (detail) {
    item.en.alt = detail[0]
    item.ta.alt = detail[1]
    if (detail[2]) item.crop = detail[2]
  }
  if (isMetro && !item.photo.context) {
    item.en.alt = item.en.name + ' · ' + detail[0]
    item.ta.alt = item.ta.name + ' · ' + detail[1]
  }
  return item
})
export const byId = new Map(places.map((p) => [p.id, p]))
export const gallery = places.filter((p) => p.photo)
export const tours = [
  {
    title: ['Clock towers of Park Town', 'பார்க் டவுன் கடிகாரக் கோபுரங்கள்'],
    ids: ['central', 'victoria', 'ripon', 'station-egmore'],
  },
  {
    title: ['Along the Marina', 'மெரினா வழியே'],
    ids: ['senate', 'marina', 'vivekananda', 'light', 'santhome'],
  },
  {
    title: ['An afternoon in Egmore', 'எழும்பூரில் ஒரு பிற்பகல்'],
    ids: ['museum', 'gallery', 'connemara', 'station-egmore'],
  },
  { title: ['The southern shore', 'தெற்குக் கரை'], ids: ['elliot', 'schmidt', 'ashta', 'kovalam', 'shore'] },
]
export const chapters = [
  [
    '1639',
    'fort',
    'history',
    ['A port takes shape', 'துறைமுக நகரம் உருவானது'],
    [
      'Settlements on this coast preceded the East India Company. Its land grant in 1639 and the fort that followed shifted trade towards a new centre. The city grew around older villages as well as the fort.',
      'கிழக்கிந்தியக் கம்பெனிக்கு முன்பே இக்கரையில் குடியிருப்புகள் இருந்தன. 1639 ஆம் ஆண்டு கிடைத்த நிலமும் பின்னர் எழுந்த கோட்டையும் வணிகத்திற்கு ஒரு புதிய மையத்தை உருவாக்கின. பழைய ஊர்களையும் கோட்டையையும் சுற்றி நகரம் வளர்ந்தது.',
    ],
  ],
  [
    '1796',
    'fort',
    'light',
    ['A light on the roof', 'கூரையில் ஒரு விளக்கு'],
    [
      'An oil lantern on the Exchange Building guided ships towards Madras. The building now houses the Fort Museum.',
      'பரிவர்த்தனைக் கட்டடத்தின் கூரையில் இருந்த எண்ணெய் விளக்கு மதராசை நோக்கி வந்த கப்பல்களுக்கு வழிகாட்டியது. இன்று இங்கு கோட்டை அருங்காட்சியகம் உள்ளது.',
    ],
  ],
  [
    '1857',
    'senate',
    'history',
    ['A university by the sea', 'கடலோரப் பல்கலைக்கழகம்'],
    [
      'The University of Madras was established in September. The Senate House seen here belongs to a later chapter in the university’s life.',
      'செப்டம்பரில் சென்னைப் பல்கலைக்கழகம் தொடங்கப்பட்டது. இங்கே காணும் செனட் மாளிகை பின்னர் உருவானது.',
    ],
  ],
  [
    '1913',
    'ripon',
    'ripon',
    ['A new civic address', 'மாநகராட்சியின் புதிய முகவரி'],
    [
      'The Corporation moved into Ripon Building. Its white clock tower joined a landscape of red brick in Park Town.',
      'மாநகராட்சி ரிப்பன் கட்டடத்திற்கு இடம் மாறியது. பார்க் டவுனின் செங்கல் கட்டடங்களிடையே வெண்ணிறக் கடிகாரக் கோபுரம் உயர்ந்தது.',
    ],
  ],
  [
    '1977',
    'light',
    'light',
    ['The fourth lighthouse', 'நான்காவது கலங்கரை விளக்கம்'],
    [
      'Chennai’s fourth lighthouse took its place on the Marina, south of the earlier lights at the fort and the High Court.',
      'கோட்டையிலும் உயர் நீதிமன்றத்திலும் இருந்த முந்தைய விளக்குகளுக்குத் தெற்கே மெரினாவில் நான்காவது கலங்கரை விளக்கம் அமைந்தது.',
    ],
  ],
  [
    '2015',
    'central',
    'rail',
    ['A new way across town', 'புதிய ரயில் பாதை'],
    [
      'On 29 June the first public Metro service ran from Koyambedu to Alandur. The guide maps an interchange at Central, near the railway station pictured here.',
      'ஜூன் 29 அன்று கோயம்பேட்டிலிருந்து ஆலந்தூருக்கு முதல் மெட்ரோ சேவை தொடங்கியது. படத்தில் உள்ள ரயில் நிலையத்திற்கு அருகே மெட்ரோ சந்திப்பை வரைபடத்தில் காணலாம்.',
    ],
  ],
  [
    '2025',
    'victoria',
    'victoria',
    ['The hall reopens', 'மண்டபம் மீண்டும் திறந்தது'],
    [
      'Restoration brought Victoria Public Hall back into public life. Its reopening on 23 December linked a nineteenth-century meeting space to the present city.',
      'புதுப்பிக்கப்பட்ட விக்டோரியா பொது மண்டபம் டிசம்பர் 23 அன்று மீண்டும் திறக்கப்பட்டது. பத்தொன்பதாம் நூற்றாண்டின் கூடம் இன்றைய நகருடன் மீண்டும் இணைந்தது.',
    ],
  ],
]

// Append to preserve existing ?year=N links. Render the buttons in date order.
sources.royapuram =
  'https://swr.indianrailways.gov.in/uploads/files/1600160163987-Formal%20opening%20of%20Madras%20Railway.pdf'
sources.icf = 'https://icf.indianrailways.gov.in/ministry/about-us'
sources.avm = 'https://www.avm.in/avm-heritage-museum'
chapters.push(
  [
    '1856',
    'port',
    'royapuram',
    ['A railway from Royapuram', 'ராயபுரத்திலிருந்து ரயில்'],
    [
      'Madras Railway celebrated its inauguration in June. Regular traffic was scheduled for 1 July. Look for the long station frontage in Royapuram, then compare it with the later skyline at Central.',
      'ஜூன் மாதத்தில் மதராஸ் ரயில்வே தொடக்க விழா நடந்தது. வழக்கமான போக்குவரத்துக்கு ஜூலை 1 குறிக்கப்பட்டது. ராயபுரத்தின் நீண்ட நிலைய முகப்பையும் பிற்கால சென்ட்ரல் நிலையத்தையும் ஒப்பிடுங்கள்.',
    ],
  ],
  [
    '1955',
    'rail-museum',
    'icf',
    ['Building coaches in Perambur', 'பெரம்பூரில் ரயில் பெட்டிகள்'],
    [
      'The Integral Coach Factory opened on 2 October. Its first steel shells marked a shift from running trains to building them in the city. The museum offers a public window on this industrial history.',
      'அக்டோபர் 2 அன்று இணைப்புப் பெட்டித் தொழிற்சாலை திறக்கப்பட்டது. ரயில் போக்குவரத்துடன் எஃகுப் பெட்டித் தயாரிப்பும் நகரின் அடையாளமானது. அருங்காட்சியகத்தில் இந்தத் தொழில் வரலாற்றை அறியலாம்.',
    ],
  ],
  [
    '2010',
    'library',
    'acl',
    ['A library for the city', 'நகருக்கு ஒரு நூலகம்'],
    [
      'Anna Centenary Library welcomed the public in September. Compare its Tamil collections with the research materials at Roja Muthiah Research Library in Taramani.',
      'செப்டம்பரில் அண்ணா நூற்றாண்டு நூலகம் பொதுமக்களுக்குத் திறக்கப்பட்டது. இங்குள்ள தமிழ் நூல்களையும் தரமணி ரோஜா முத்தையா ஆராய்ச்சி நூலகத்தின் ஆவணங்களையும் ஒப்பிடுங்கள்.',
    ],
  ],
  [
    '2023',
    'avm',
    'avm',
    ['Cinema enters the archive', 'திரை வரலாறும் ஆவணங்களும்'],
    [
      'On 7 May, AVM opened a museum in its studio compound. Film archives and vintage vehicles now share a visitor space. The studio floors remain separate.',
      'மே 7 அன்று ஏவிஎம் படப்பிடிப்பு வளாகத்தில் அருங்காட்சியகம் திறக்கப்பட்டது. திரைப்பட ஆவணங்களையும் பழைய வாகனங்களையும் இங்கு காணலாம். படப்பிடிப்புத் தளங்கள் தனியாக உள்ளன.',
    ],
  ],
)
sources.acl = 'https://www.annacentenarylibrary.org/'
