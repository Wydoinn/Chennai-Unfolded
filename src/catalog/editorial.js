const original = [
  {
    id: 'ripon',
    category: 'heritage',
    coordinates: [80.27157, 13.08163],
    offset: [-21, 0],
    crop: '45% 50%',
    en: {
      name: 'Ripon Building',
      area: 'Park Town',
      short: 'The white clock tower above Chennai’s civic square.',
      alt: 'The white arches and clock tower of the Ripon Building under a pale blue sky',
      story:
        'The Ripon Building houses the Greater Chennai Corporation. Its white arcades and clock tower give Park Town a distinct skyline. From Central Square, look for the contrast between its pale façade and the red brick of neighbouring Victoria Public Hall.',
    },
    ta: {
      name: 'ரிப்பன் கட்டடம்',
      area: 'பார்க் டவுன்',
      short: 'சென்னையின் மாநகராட்சி வளாகத்தில் உயர்ந்து நிற்கும் வெண்ணிறக் கடிகாரக் கோபுரம்.',
      alt: 'வெளிர் நீல வானத்தின் கீழ் ரிப்பன் கட்டடத்தின் வளைவுகளும் கடிகாரக் கோபுரமும்',
      story:
        'பெருநகர சென்னை மாநகராட்சியின் தலைமையகம் ரிப்பன் கட்டடத்தில் உள்ளது. பார்க் டவுனின் அடையாளமாக அதன் வெண்ணிற வளைவுகளும் கடிகாரக் கோபுரமும் திகழ்கின்றன. சென்ட்ரல் சதுக்கத்திலிருந்து அருகிலுள்ள விக்டோரியா பொது மண்டபத்தின் செங்கல் முகப்பையும் பார்க்கலாம்.',
    },
  },
  {
    id: 'victoria',
    category: 'heritage',
    coordinates: [80.27255, 13.08193],
    offset: [18, 13],
    crop: '64% 32%',
    en: {
      name: 'Victoria Public Hall',
      area: 'Central Square',
      short: 'A red-brick civic hall next to Chennai Central.',
      alt: 'The red-brick Victoria Public Hall and its tower rising behind palms',
      story:
        'The hall opened in the nineteenth century as a public meeting and performance space. After restoration it reopened in late 2025 as a cultural venue. Look up through the palms to see the tower and tiled roofs of the restored hall.',
    },
    ta: {
      name: 'விக்டோரியா பொது மண்டபம்',
      area: 'சென்ட்ரல் சதுக்கம்',
      short: 'சென்னை சென்ட்ரல் அருகிலுள்ள செங்கல் பொது மண்டபம்.',
      alt: 'பனைமரங்களுக்கு மேலே தெரியும் விக்டோரியா பொது மண்டபத்தின் செங்கல் கோபுரம்',
      story:
        'பத்தொன்பதாம் நூற்றாண்டில் பொதுக்கூட்டங்களுக்கும் கலை நிகழ்ச்சிகளுக்கும் இந்த மண்டபம் திறக்கப்பட்டது. புதுப்பிப்புக்குப் பிறகு 2025 இறுதியில் மீண்டும் பண்பாட்டு மையமாகத் திறந்தது. பனைமரங்களுக்கு இடையே புதுப்பிக்கப்பட்ட கோபுரமும் ஓட்டுக் கூரைகளும் தெரிகின்றன.',
    },
  },
  {
    id: 'fort',
    category: 'heritage',
    coordinates: [80.28715, 13.07972],
    crop: '53% 42%',
    en: {
      name: 'Fort St. George Museum',
      area: 'George Town',
      short: 'Inside the former Exchange Building, near the harbour.',
      alt: 'A long gallery with glass cases inside the Fort St. George Museum',
      story:
        'The museum occupies the former Exchange Building inside Fort St. George. Paintings and artefacts in its galleries trace the history of the fort, the East India Company and the city that grew around the harbour.',
    },
    ta: {
      name: 'புனித ஜார்ஜ் கோட்டை அருங்காட்சியகம்',
      area: 'ஜார்ஜ் டவுன்',
      short: 'துறைமுகம் அருகே, பழைய பரிவர்த்தனைக் கட்டடத்தின் உள்ளே.',
      alt: 'புனித ஜார்ஜ் கோட்டை அருங்காட்சியகத்தில் கண்ணாடிப் பேழைகள் நிறைந்த நீண்ட காட்சிக்கூடம்',
      story:
        'புனித ஜார்ஜ் கோட்டையின் பழைய பரிவர்த்தனைக் கட்டடத்தில் இந்த அருங்காட்சியகம் உள்ளது. அதன் ஓவியங்களும் வரலாற்றுப் பொருட்களும் கோட்டை, கிழக்கிந்தியக் கம்பெனி மற்றும் துறைமுகத்தைச் சுற்றி வளர்ந்த நகரத்தின் வரலாற்றைச் சொல்கின்றன.',
    },
  },
  {
    id: 'museum',
    category: 'culture',
    coordinates: [80.25648, 13.07142],
    crop: '50% 31%',
    en: {
      name: 'Government Museum',
      area: 'Egmore',
      short: 'Red-brick galleries and collections on Pantheon Road.',
      alt: 'A curved red-brick gallery façade in the Government Museum complex in Egmore',
      story:
        'The Government Museum occupies a campus of distinctive buildings on Pantheon Road. Its collections range from South Indian bronzes and archaeology to natural history. Give yourself time to look at the architecture between galleries.',
    },
    ta: {
      name: 'அரசு அருங்காட்சியகம்',
      area: 'எழும்பூர்',
      short: 'பாந்தியன் சாலையில் செங்கல் காட்சிக்கூடங்களும் பழம்பொருள் தொகுப்புகளும்.',
      alt: 'எழும்பூர் அரசு அருங்காட்சியக வளாகத்தின் வளைந்த செங்கல் முகப்பு',
      story:
        'பாந்தியன் சாலையில் தனித்துவமான கட்டடங்கள் கொண்ட வளாகத்தில் அரசு அருங்காட்சியகம் அமைந்துள்ளது. தென்னிந்திய வெண்கலச் சிலைகள், தொல்லியல் பொருட்கள், இயற்கை வரலாற்றுத் தொகுப்புகள் எனப் பலவற்றைக் காணலாம். காட்சிக்கூடங்களுக்கு இடையே நடக்கும்போது கட்டடங்களையும் ரசிக்கலாம்.',
    },
  },
  {
    id: 'valluvar',
    category: 'culture',
    coordinates: [80.24175, 13.05441],
    crop: '50% 46%',
    en: {
      name: 'Valluvar Kottam',
      area: 'Nungambakkam',
      short: 'A monumental stone chariot honouring Thiruvalluvar.',
      alt: 'The stone chariot and colonnades beyond the tiled courtyard of Valluvar Kottam',
      story:
        'The monument honours the Tamil poet Thiruvalluvar and the Tirukkural. Its towering stone chariot draws on the form of a temple car. The inscriptions and galleries let visitors encounter the verses as well as the monument itself.',
    },
    ta: {
      name: 'வள்ளுவர் கோட்டம்',
      area: 'நுங்கம்பாக்கம்',
      short: 'திருவள்ளுவரைப் போற்றும் பிரம்மாண்டமான கல் தேர்.',
      alt: 'வள்ளுவர் கோட்டத்தின் கல் தேரும், முற்றத்தின் இருபுறமும் நீளும் தூண் வரிசைகளும்',
      story:
        'தமிழ்ப் புலவர் திருவள்ளுவரையும் திருக்குறளையும் போற்றும் நினைவிடம் இது. கோயில் தேரின் வடிவில் உயர்ந்த கல் தேர் அமைக்கப்பட்டுள்ளது. அங்குள்ள கல்வெட்டுகளிலும் காட்சிக்கூடங்களிலும் திருக்குறளை வாசிக்கலாம்.',
    },
  },
  {
    id: 'library',
    category: 'culture',
    coordinates: [80.23978, 13.01702],
    crop: '50% 51%',
    en: {
      name: 'Anna Centenary Library',
      area: 'Kotturpuram',
      short: 'A public library with reading rooms and a larger-than-life Tirukkural.',
      alt: 'A giant open book displaying the Tirukkural at Anna Centenary Library',
      story:
        'Named for C. N. Annadurai, the library brings together public reading rooms and collections in Tamil and many other languages. The photograph shows a large multilingual Tirukkural display at the entrance.',
    },
    ta: {
      name: 'அண்ணா நூற்றாண்டு நூலகம்',
      area: 'கோட்டூர்புரம்',
      short: 'பொது வாசிப்பு அறைகளும் மாபெரும் திருக்குறள் நூல் காட்சியும்.',
      alt: 'அண்ணா நூற்றாண்டு நூலகத்தில் விரித்துவைக்கப்பட்ட பெரிய திருக்குறள் நூல்',
      story:
        'சி. என். அண்ணாதுரை பெயரிலான இந்த நூலகத்தில் பொது வாசிப்பு அறைகளும் தமிழ் உட்படப் பல மொழி நூல்களும் உள்ளன. நுழைவாயிலில் வைக்கப்பட்டுள்ள பெரிய பன்மொழித் திருக்குறள் நூலைப் படம் காட்டுகிறது.',
    },
  },
  {
    id: 'bridge',
    category: 'coast',
    coordinates: [80.2759, 13.0125],
    crop: '65% 56%',
    en: {
      name: 'Broken Bridge',
      area: 'Adyar Estuary',
      short: 'The remains of a bridge looking out across the Adyar.',
      alt: 'The remains of the Broken Bridge extending from the bank into the Adyar River',
      story:
        'The remains of this crossing extend into the Adyar estuary. From the shore, the interrupted span frames an open view across the river mouth, where fresh water meets the Bay of Bengal.',
    },
    ta: {
      name: 'உடைந்த பாலம்',
      area: 'அடையாறு முகத்துவாரம்',
      short: 'அடையாற்றை நோக்கி நீளும் பழைய பாலத்தின் எச்சங்கள்.',
      alt: 'அடையாற்றின் கரையிலிருந்து ஆற்றுக்குள் நீளும் உடைந்த பாலத்தின் எச்சங்கள்',
      story:
        'இந்தப் பழைய பாலத்தின் எச்சங்கள் அடையாறு முகத்துவாரத்துக்குள் நீள்கின்றன. கரையிலிருந்து நின்று ஆறு வங்காள விரிகுடாவுடன் கலக்கும் பரந்த காட்சியைப் பார்க்கலாம்.',
    },
  },
  {
    id: 'kovalam',
    category: 'coast',
    coordinates: [80.25167, 12.79133],
    crop: '56% 61%',
    en: {
      name: 'Kovalam Beach',
      area: 'East Coast Road',
      short: 'A fishing beach and surf spot south of Chennai.',
      alt: 'Fishing boats along the sand at Kovalam Beach under a blue evening sky',
      story:
        'Kovalam, also called Covelong, lies on the East Coast Road south of Chennai. Small fishing boats still line the beach, and surfers use this stretch of the Coromandel Coast.',
    },
    ta: {
      name: 'கோவளம் கடற்கரை',
      area: 'கிழக்குக் கடற்கரைச் சாலை',
      short: 'சென்னைக்குத் தெற்கே மீன்பிடிப் படகுகளும் அலைச்சறுக்கும் நிறைந்த கடற்கரை.',
      alt: 'மாலை வானத்தின் கீழ் கோவளம் கடற்கரை மணலில் நிற்கும் மீன்பிடிப் படகுகள்',
      story:
        'கோவளம் சென்னைக்குத் தெற்கே கிழக்குக் கடற்கரைச் சாலையில் உள்ளது. மணலில் சிறிய மீன்பிடிப் படகுகள் வரிசையாக நிற்கின்றன. சோழமண்டலக் கடற்கரையின் இப்பகுதிக்கு அலைச்சறுக்கு வீரர்களும் வருகின்றனர்.',
    },
  },
]
export default original
