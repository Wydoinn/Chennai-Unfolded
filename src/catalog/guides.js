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
