// The routes are editorial sequences, with the same stable IDs as the day planner.
export const guides = [
  {
    title: ['Between clocks and chai', 'மணிக்கூண்டும் தேநீரும்'],
    area: ['George Town', 'ஜார்ஜ் டவுன்'],
    image: 'port',
    ids: ['port', 'sowcarpet', 'mint', 'armenian', 'highcourt'],
    story: [
      'Start at Royapuram’s red station. Follow the rhythm of Sowcarpet from the trading lanes to the snack counters of Mint Street. Look up for balconies before the quieter circuit around Armenian Street.',
      'ராயபுரத்தின் சிவப்பு ரயில் நிலையத்தில் தொடங்குங்கள். சௌகார்பேட்டையின் கடைவீதிகளிலிருந்து தங்கசாலை தெருவின் சிற்றுண்டிக் கடைகளுக்குச் செல்லுங்கள். மாடங்களைக் கவனித்தபடி ஆர்மீனியன் தெருவை நோக்கி நடக்கலாம்.',
    ],
  },
  {
    title: ['A tank, a tower and tiffin', 'குளம், கோபுரம், சிற்றுண்டி'],
    area: ['Mylapore', 'மயிலாப்பூர்'],
    image: 'kapali',
    ids: ['luz', 'kapali', 'santhome', 'light'],
    story: [
      'Leave the shade of Nageshwara Rao Park for the streets around the temple tank. Take a tiffin break, then compare the silhouette of the gopuram with San Thome’s spire and the lighthouse.',
      'நாகேஸ்வர ராவ் பூங்கா நிழலிலிருந்து கோயில் குளத்தைச் சுற்றிய தெருக்களுக்குச் செல்லுங்கள். சிற்றுண்டிக்குப் பின் கோபுரத்தையும் சாந்தோம் தேவாலய உச்சியையும் கலங்கரை விளக்கத்தையும் ஒப்பிடுங்கள்.',
    ],
  },
  {
    title: ['Behind the museum doors', 'அருங்காட்சியகத்திற்குள்'],
    area: ['Egmore', 'எழும்பூர்'],
    image: 'gallery',
    ids: ['station-egmore', 'connemara', 'museum', 'gallery'],
    story: [
      'Give the ochre station façade a second look. At the museum campus, pick one gallery and leave time to study the brick arches, window screens and library exterior.',
      'எழும்பூர் நிலைய முகப்பை நிதானமாகப் பாருங்கள். அருங்காட்சியக வளாகத்தில் ஒரு காட்சிக்கூடத்தைத் தேர்ந்தெடுத்து செங்கல் வளைவுகளையும் நூலகத்தின் வெளித்தோற்றத்தையும் ரசிக்க நேரம் ஒதுக்குங்கள்.',
    ],
  },
  {
    title: ['Frames along the shore', 'கரையோரக் காட்சிகள்'],
    area: ['Marina · Photography', 'மெரினா · புகைப்படம்'],
    image: 'labour',
    ids: ['labour', 'senate', 'marina', 'vivekananda', 'light'],
    story: [
      'Frame the Labour sculpture against the sky. Turn inland for the red walls of Senate House, then follow the promenade to the changing geometry of the lighthouse.',
      'வானத்தின் பின்னணியில் உழைப்பாளர் சிலையைப் படமாக்குங்கள். செனட் மாளிகையின் சிவப்புச் சுவர்களைப் பார்த்துவிட்டு நடைபாதை வழியே கலங்கரை விளக்கத்திற்குச் செல்லுங்கள்.',
    ],
  },
  {
    title: ['Past the last café', 'கடைசி கஃபேயைத் தாண்டி'],
    area: ['Besant Nagar', 'பெசன்ட் நகர்'],
    image: 'elliot',
    ids: ['dance', 'ashta', 'elliot', 'schmidt'],
    story: [
      'Trace a line from the Kalakshetra neighbourhood to the sea. Pause at a café along the beach road. From the sand, pick out the white arch of the Schmidt memorial.',
      'கலாக்ஷேத்ரா பகுதியிலிருந்து கடலை நோக்கிச் செல்லுங்கள். கடற்கரைச் சாலையில் காபிக்கு ஓய்வெடுங்கள். மணற்பரப்பிலிருந்து ஷ்மிட் நினைவுச் சின்னத்தின் வெள்ளை வளைவைப் பாருங்கள்.',
    ],
  },
  {
    title: ['Granite in the salt air', 'கடற்காற்றில் கற்சிற்பங்கள்'],
    area: ['Mamallapuram', 'மாமல்லபுரம்'],
    image: 'rock',
    ids: ['rathas', 'rock', 'monolith', 'shore'],
    story: [
      'South of Chennai, follow the carving from a row of monoliths to the great relief. Look for the elephants and smaller figures. Finish with the stepped profile of the Shore Temple.',
      'சென்னைக்குத் தெற்கே ஒற்றைக்கல் ரதங்களிலிருந்து பெரிய புடைப்புச் சிற்பத்திற்குச் செல்லுங்கள். யானைகளையும் சிறிய உருவங்களையும் தேடுங்கள். கடற்கரைக் கோயிலின் அடுக்குகளுடன் பயணத்தை முடிக்கலாம்.',
    ],
  },
]

// Editorial selections share the ordinary search, area filter and gallery.
// Inclusion does not imply permission to enter or photograph a site.
export const collections = {
  north: {
    name: ['North Chennai', 'வட சென்னை'],
    ids: [
      'thyagaraja',
      'ennore-creek',
      'ennore-station',
      'kasimedu',
      'port',
      'kalikambal',
      'armenian',
      'co-cathedral',
      'highcourt',
      'sowcarpet',
      'burma',
      'chennai-beach',
      'rail-museum',
    ],
  },
  photography: {
    name: ['Photo spots', 'படம் எடுக்க'],
    ids: ['marina', 'light', 'ripon', 'central', 'kapali', 'elliot', 'shore', 'santhome'],
  },
  detours: {
    name: ['Side trips', 'மாற்றுப் பயணங்கள்'],
    ids: ['port', 'luz', 'connemara', 'artists', 'armenian', 'schmidt', 'rail-museum', 'tol'],
  },
  street: {
    name: ['Street food & markets', 'உணவும் சந்தையும்'],
    ids: ['sowcarpet', 'mint', 'burma', 'pondy', 'ranganathan'],
  },
}

// The order of each short trail is also its planner preview.
const trails = [
  [
    'cinema',
    'Tamil cinema heritage',
    'தமிழ்த் திரைப்பட மரபு',
    'rail-kodambakkam avm theatre napier mgr',
    'From the studios of the Kodambakkam–Vadapalani film district to a Royapettah screen and MGR’s memorial. Book a show separately. Only the AVM museum is a visitor stop inside the compound.',
    'கோடம்பாக்கம், வடபழனி படப்பிடிப்புப் பகுதியிலிருந்து ராயப்பேட்டைத் திரையரங்கு வழியே எம்ஜிஆர் நினைவிடம் வரை. காட்சிக்குத் தனியாக முன்பதிவு செய்யுங்கள். ஏவிஎம் வளாகத்தில் அருங்காட்சியகத்துக்கு மட்டும் செல்லுங்கள்.',
  ],
  [
    'books',
    'Tamil print & reading rooms',
    'தமிழ் அச்சும் வாசிப்பும்',
    'connemara library roja',
    'Compare a museum-campus library, a public reading room and a research collection. Bring a reading list to Taramani and allow time for registration.',
    'அருங்காட்சியக வளாக நூலகம், பொது வாசிப்பகம், ஆராய்ச்சி நூலகம் ஆகியவற்றை ஒப்பிடுங்கள். தரமணிக்கு நூல் பட்டியலுடன் செல்லுங்கள். பதிவுக்கு நேரம் ஒதுக்குங்கள்.',
  ],
  [
    'railway',
    'From platform to factory',
    'ரயில் நிலையமும் தொழிற்சாலையும்',
    'port central rail-perambur rail-museum',
    'Compare Royapuram’s long frontage with Central’s tower. End at the museum for the story of coach building. Factory access is separate.',
    'ராயபுரத்தின் நீண்ட முகப்பையும் சென்ட்ரலின் கோபுரத்தையும் ஒப்பிடுங்கள். ரயில் பெட்டித் தயாரிப்பை அருங்காட்சியகத்தில் அறியலாம். தொழிற்சாலைக்குத் தனி அனுமதி தேவை.',
  ],
  [
    'monsoon',
    'Rainy-day Chennai',
    'மழை நாளில் சென்னை',
    'museum connemara gallery',
    'Keep transfers short on the Egmore campus. Check gallery notices and Friday closures. Postpone travel during severe weather.',
    'எழும்பூர் வளாகத்துக்குள் பயணத்தைச் சுருக்கிக் கொள்ளுங்கள். காட்சிக்கூட அறிவிப்புகளையும் வெள்ளி விடுமுறையையும் கவனியுங்கள். கடும் மழையில் பயணத்தை ஒத்திவையுங்கள்.',
  ],
  [
    'family',
    'Science with children',
    'குழந்தைகளுடன் அறிவியல்',
    'library planetarium snake',
    'Start with a book, then a sky show. Check the show language and leave the outdoor stop for cooler weather.',
    'நூலுடன் தொடங்கி விண்வெளிக் காட்சியைப் பாருங்கள். காட்சியின் மொழியை விசாரிக்கவும். வெயில் குறைந்தபோது பூங்காவுக்குச் செல்லுங்கள்.',
  ],
  [
    'architecture',
    'Arches of Madras',
    'மதராசின் வளைவுகள்',
    'ripon victoria central senate palace',
    'Follow red brick and white plaster from Park Town to Chepauk. Photograph façades in side light from public paths and check security restrictions.',
    'பார்க் டவுனிலிருந்து சேப்பாக்கம் வரை செங்கல்லையும் வெண்சுதையையும் கவனியுங்கள். அனுமதி உள்ள பொதுப் பாதைகளில் பக்கவாட்டு ஒளியில் முகப்புகளைப் படமெடுங்கள்.',
  ],
  [
    'sacred',
    'Sacred streets',
    'வழிபாட்டுத் தெருக்கள்',
    'kalikambal co-cathedral armenian anderson',
    'Between Thambu Chetty Street and Armenian Street, listen for bells at different hours. Avoid interrupting services and ask before using a camera.',
    'தம்பு செட்டித் தெருவுக்கும் ஆர்மேனியன் தெருவுக்கும் இடையில் பல நேரங்களில் ஒலிக்கும் மணிகளைக் கேளுங்கள். வழிபாட்டுக்கு இடையூறு செய்யாமல் படம் எடுக்க அனுமதி கேளுங்கள்.',
  ],
  [
    'temples',
    'Tanks and towers',
    'குளங்களும் கோபுரங்களும்',
    'partha kapali marundeeswarar',
    'Start in Triplicane and work south. Check midday breaks and local dress and footwear rules at every entrance.',
    'திருவல்லிக்கேணியில் தொடங்கித் தெற்கே செல்லுங்கள். மதிய இடைவேளை, உடை, காலணி விதிகளை ஒவ்வொரு கோயிலிலும் விசாரியுங்கள்.',
  ],
  [
    'waters',
    'Water and the growing city',
    'நீர்நிலைகளும் நகர வளர்ச்சியும்',
    'ennore-creek korattur chetpet pallikaranai',
    'Read these as landscapes on a map. For a visit choose a designated public park. Never approach nests, enter marshes or cross industrial gates.',
    'இந்த நீர்நிலைகளை வரைபடத்தில் ஒப்பிடுங்கள். பயணத்திற்குப் பொதுப் பூங்காவைத் தேர்ந்தெடுங்கள். கூடுகளை நெருங்கவோ சதுப்புநிலம், தொழிற்சாலைப் பகுதிகளில் நுழையவோ வேண்டாம்.',
  ],
  [
    'gardens',
    'Green Chennai',
    'பசுமைச் சென்னை',
    'madhavaram tower semmozhi luz',
    'Choose one garden per outing. Look for the shift from ornamental planting to neighbourhood play space. Check the gate before planning an early start.',
    'ஒவ்வொரு பயணத்திற்கும் ஒரு பூங்காவைத் தேர்ந்தெடுங்கள். அலங்காரச் செடிகளையும் விளையாட்டு இடங்களையும் கவனியுங்கள். காலை நேரத்தை முன்பே உறுதிப்படுத்துங்கள்.',
  ],
  [
    'sunrise',
    'First light on the Marina',
    'மெரினாவில் விடியல்',
    'labour marina vivekananda light',
    'At sunrise, shoot silhouettes towards the sea. Turn inland for warm light on buildings. Stay on public paths and check coastal warnings first.',
    'விடியலில் கடலை நோக்கி நிழலுருவங்களையும் திரும்பிக் கட்டடங்களில் விழும் ஒளியையும் படமெடுங்கள். கடல் எச்சரிக்கைகளைப் பார்த்து பொதுப்பாதையில் இருங்கள்.',
  ],
  [
    'evening',
    'Street photography at dusk',
    'அந்தியில் தெருப் புகைப்படம்',
    'panagal ranganathan pondy',
    'Try shop signs against the blue hour after sunset. Avoid blocking shopfronts or photographing shoppers without consent.',
    'சூரிய மறைவுக்குப் பின் நீல வானத்தின் பின்னணியில் கடைப் பலகைகளைப் படமாக்குங்கள். வழியை மறிக்காதீர்கள். மக்களைப் படம் எடுக்க அனுமதி கேளுங்கள்.',
  ],
  [
    'season',
    'Margazhi stages',
    'மார்கழி மேடைகள்',
    'music dance partha',
    'Pair a sabha programme with a dance performance on another day. Check Live and the venue before booking. A campus pin is no guarantee of admission.',
    'ஒரு நாள் சபை நிகழ்ச்சிக்கும் மற்றொரு நாள் நடன நிகழ்ச்சிக்கும் செல்லலாம். முன்பதிவுக்கு முன் நிகழ்ச்சி நிரலையும் அனுமதியையும் உறுதிப்படுத்துங்கள்.',
  ],
  [
    'coastal',
    'Weekend on the south coast',
    'தென்கடற்கரையில் வார இறுதி',
    'artists dakshina croc shore',
    'Allow two days for art, craft and stone carving along East Coast Road. Check Tuesday and Monday closures separately.',
    'கிழக்குக் கடற்கரைச் சாலையில் ஓவியம், கைவினை, கற்சிற்பம் காண இரு நாட்கள் ஒதுக்குங்கள். செவ்வாய், திங்கள் விடுமுறைகளைத் தனித்தனியாகப் பார்க்கவும்.',
  ],
  [
    'maritime',
    'Signals from the harbour',
    'துறைமுகமும் விளக்குகளும்',
    'fort highcourt labour light',
    'Trace the changing lighthouse sites from the fort to the Marina. Use the archival views for restricted grounds. Check admission at the current tower.',
    'கோட்டை முதல் மெரினா வரை கலங்கரை விளக்கம் இடம் மாறிய வரலாற்றை அறியுங்கள். தடைப்பட்ட இடங்களுக்கு ஆவணப் படங்களைப் பாருங்கள். இன்றைய கோபுர அனுமதியை விசாரியுங்கள்.',
  ],
  [
    'suburban',
    'Chennai by suburban rail',
    'புறநகர் ரயிலில் சென்னை',
    'chennai-beach rail-thirumayilai kapali rail-light-house light',
    'Use the MRTS for two short local explorations. Check stopping patterns and street crossings between stations and landmarks.',
    'பறக்கும் ரயிலில் இரு பகுதிகளைச் சுற்றலாம். ரயில் நிற்கும் நிலையங்களையும் சாலையைக் கடக்கும் வழிகளையும் உறுதிப்படுத்துங்கள்.',
  ],
  [
    'essential',
    'A first day in Chennai',
    'சென்னையில் முதல் நாள்',
    'central museum kapali marina',
    'Choose a gallery in Egmore and explore the Mada streets before a promenade walk. Allow for traffic and museum holidays.',
    'எழும்பூரில் ஒரு காட்சிக்கூடத்தையும் மாட வீதிகளையும் பார்த்த பின் கடற்கரையில் நடக்கலாம். போக்குவரத்து நெரிசலையும் விடுமுறையையும் கவனியுங்கள்.',
  ],
]
for (const [key, en, ta, ids, description, tamil] of trails)
  collections[key] = { name: [en, ta], ids: ids.split(' '), story: [description, tamil] }
collections.north.story = [
  'Follow the northern railway and the working coast, then turn inland to the market streets. Use public viewpoints only. The harbour and creek are context pins.',
  'வடக்கே ரயில் பாதையையும் கடலோரத்தையும் பார்த்த பின் கடைவீதிகளுக்குச் செல்லுங்கள். துறைமுகமும் கழிமுகமும் தகவலுக்கான குறியீடுகள். பொது இடங்களில் மட்டும் இருங்கள்.',
]
collections.north.ids.push('madhavaram', 'anderson', 'rail-vyasarpadi', 'rail-tondiarpet')
collections.photography.story = [
  'Try the shore at dawn, architecture in side light and market signs at dusk. Ask before portraits. Check venue and railway photography rules.',
  'விடியலில் கடற்கரை, பக்கவாட்டு ஒளியில் கட்டடங்கள், அந்தியில் கடைப் பலகைகளைப் பாருங்கள். ஆட்களைப் படமெடுக்க அனுமதி கேளுங்கள். ரயில் நிலைய விதிகளைச் சரிபாருங்கள்.',
]
collections.detours.story = [
  'Pair a familiar stop with a less familiar neighbour. Start with the clock at Central and compare it with Royapuram. Check access before visiting reserves.',
  'பழக்கமான இடத்துடன் புதிய இடம் ஒன்றையும் சேருங்கள். சென்ட்ரல் மணிக்கூண்டையும் ராயபுரத்தையும் ஒப்பிடுங்கள். காப்புப் பகுதிகளுக்கான அனுமதியை விசாரியுங்கள்.',
]
collections.street.story = [
  'Try chaat on Mint Street, then compare small trading lanes with T. Nagar’s retail streets. Ask prices first and leave space for deliveries.',
  'தங்கசாலை தெருவில் சாட் சுவைத்த பின் தி. நகர் கடைவீதிகளுடன் ஒப்பிடுங்கள். விலையை முன்பே கேளுங்கள். சரக்குப் போக்குவரத்துக்கு வழி விடுங்கள்.',
]
collections.sacred.ids.unshift('jain')
collections.breakfastWalk = {
  name: ['Tiffin and temple streets', 'சிற்றுண்டியும் கோயில் வீதிகளும்'],
  ids: ['rayar', 'kapali', 'partha', 'ratna'],
  story: [
    'Pair one breakfast with a temple street. Compare vadai at Rayar’s with sambar idli in Triplicane on another morning. Check kitchen hours before leaving.',
    'ஒரு நாள் ராயர் மெஸ்ஸில் வடையும் இன்னொரு நாள் திருவல்லிக்கேணியில் சாம்பார் இட்லியும் சுவைத்துக் கோயில் வீதிகளில் நடக்கலாம். உணவு கிடைக்கும் நேரத்தைக் கேட்டுச் செல்லுங்கள்.',
  ],
}
collections.north.ids.push('pandia', 'kakada')
collections.street.ids.splice(2, 0, 'kakada')
collections.northFood = {
  name: ['North Chennai at the table', 'வடசென்னையின் சுவைகள்'],
  ids: ['pandia', 'sowcarpet', 'kakada', 'mint'],
  story: [
    'Start with a meal on Cemetery Road and save room for savouries and sweets on Mint Street. Ask vendors about ingredients and prices.',
    'சிமெட்ரி சாலையில் உணவருந்திய பின் தங்கசாலை தெருவில் இனிப்பும் காரமும் சுவைக்கலாம். பொருட்களையும் விலையையும் விசாரியுங்கள்.',
  ],
}
collections.sport = {
  name: ['Match day in Chennai', 'சென்னையின் விளையாட்டு அரங்குகள்'],
  ids: ['nehru', 'stadium', 'tennis'],
  story: [
    'Choose football near Central, cricket at Chepauk or tennis in Nungambakkam. These are event venues. Verify fixtures and spectator entry separately.',
    'சென்ட்ரல் அருகே கால்பந்து, சேப்பாக்கத்தில் கிரிக்கெட், நுங்கம்பாக்கத்தில் டென்னிஸ் எனத் தேர்வு செய்யலாம். போட்டி நாட்களையும் பார்வையாளர் அனுமதியையும் தனியே உறுதி செய்யுங்கள்.',
  ],
}
collections.screen = {
  name: ['On screen in Chennai', 'திரையில் சென்னை'],
  ids: ['ranganathan', 'express', 'elliot'],
  story: [
    'Deccan Chronicle identifies these three places in the filming of 7aam Arivu. Compare the shopping street, mall and seafront. Ask before taking pictures on private premises.',
    'ஏழாம் அறிவு படத்தின் படப்பிடிப்பு இந்த மூன்று இடங்களிலும் நடந்ததாக டெக்கான் கிரானிக்கல் குறிப்பிடுகிறது. கடைவீதி, வணிக வளாகம், கடற்கரை ஆகியவற்றை ஒப்பிடுங்கள். தனியார் இடத்தில் படம் எடுக்க அனுமதி கேளுங்கள்.',
  ],
  source:
    'https://www.deccanchronicle.com/lifestyle/viral-and-trending/270816/madras-day-madras-through-films.html',
}
collections.metroDay = {
  name: ['Gardens by Metro', 'மெட்ரோவில் பூங்காக்களுக்கு'],
  ids: ['metro-shenoy-nagar', 'shenoy', 'metro-anna-nagar-tower', 'tower'],
  story: [
    'Use the Green Line to compare two neighbourhood parks. Check gates and crossings separately. A station pin cannot establish step-free access to a park.',
    'பச்சை வழித்தடத்தில் இரு பூங்காக்களுக்குச் செல்லலாம். நுழைவாயிலையும் சாலை கடக்கும் வழியையும் விசாரியுங்கள். பூங்காவுக்குப் படியில்லாப் பாதை உள்ளதா என்பதைத் தனியே உறுதிப்படுத்துங்கள்.',
  ],
}
