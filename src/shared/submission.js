export const topics = {
  new: ['New place', 'புதிய இடம்'],
  coordinates: ['Map pin', 'இடக் குறியீடு'],
  hours: ['Opening hours', 'நேரம்'],
  fees: ['Admission fee', 'கட்டணம்'],
  closure: ['Closure', 'மூடல்'],
  history: ['History', 'வரலாறு'],
  access: ['Accessibility', 'அணுகல் வசதி'],
  source: ['Source link', 'ஆதார இணைப்பு'],
  tamil: ['Tamil text', 'தமிழ் உரை'],
  image: ['Image credit or subject', 'படம் அல்லது உரிமம்'],
  event: ['Programme', 'நிகழ்ச்சி'],
}
// Evidence is never fetched. The same allowlist is enforced again at review.
export function proposal(input, places) {
  if (!input || input.company || !Object.hasOwn(topics, input.topic) || typeof input.topic !== 'string')
    return null
  if (!places.has(input.place) && !(input.place === '' && ['new', 'event'].includes(input.topic))) return null
  const { detail, evidence } = input
  if (
    typeof detail !== 'string' ||
    typeof evidence !== 'string' ||
    detail.trim().length < 20 ||
    detail.length > 800 ||
    /[<>\p{Cc}\u202a-\u202e\u2066-\u2069]|https?:\/\//iu.test(detail.replace(/[\n\r]/g, ' ')) ||
    /(.)\1{12}/u.test(detail) ||
    evidence.length > 400
  )
    return null
  try {
    const url = new URL(evidence)
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port ||
      !/^([a-z\d-]+\.)+[a-z]{2,}$/i.test(url.hostname) ||
      /\.(local|internal|localhost|invalid)$/.test(url.hostname)
    )
      return null
    return {
      topic: input.topic,
      place: input.place,
      detail: detail.trim().replace(/\s+/g, ' '),
      evidence: url.href,
    }
  } catch {
    return null
  }
}
export const sameProposal = (a, b) =>
  a.place === b.place &&
  a.topic === b.topic &&
  a.detail.normalize().toLowerCase() === b.detail.normalize().toLowerCase()
