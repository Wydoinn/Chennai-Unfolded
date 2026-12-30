// These images show a related subject. Keep the distinction visible even outside the gallery.
const contexts = {
  area: ['Area view', 'பகுதிக் காட்சி'],
  dish: ['Sample dish', 'உணவு மாதிரி'],
  metro: ['Network photo', 'மெட்ரோ காட்சி'],
  satellite: ['Satellite view', 'செயற்கைக்கோள் காட்சி'],
  nearby: ['Nearby landmark', 'அருகிலுள்ள இடம்'],
  construction: ['During construction', 'கட்டுமானப் படம்'],
  rail: ['Rail network photo', 'ரயில் வலையமைப்புக் காட்சி'],
  service: ['Route photo', 'தடக் காட்சி'],
  fleet: ['Bus network photo', 'பேருந்து வலையமைப்புக் காட்சி'],
  network: ['MTC bus', 'மாநகரப் பேருந்து'],
  tradition: ['Worship tradition', 'வழிபாட்டு மரபு'],
  campus: ['Studio grounds', 'ஸ்டுடியோ வளாகம்'],
  portrait: ['Portrait', 'உருவப்படம்'],
}

export function imageLabel(photo) {
  if (photo?.artificial) return ['AI illustration', 'செயற்கை நுண்ணறிவு ஓவியம்']
  return contexts[photo?.context]
}
