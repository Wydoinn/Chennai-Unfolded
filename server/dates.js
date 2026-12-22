// Every calendar day in the guide is a Chennai day. No host locale, inferred
// publication year, or JS Date overflow is allowed to create a programme.
export const day = 86400000
const offset = 330 * 60000
export const localDate = (ms) => new Date(ms + offset).toISOString().slice(0, 10)
export const localTime = (ms) => new Date(ms + offset).toISOString().slice(11, 16)
const pad = (n) => String(n).padStart(2, '0')
const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')
function ymd(y, m, d) {
  const s = y + '-' + pad(m) + '-' + pad(d)
  const ms = Date.parse(s + 'T00:00:00+05:30')
  return /^20\d\d-\d\d-\d\d$/.test(s) && Number.isFinite(ms) && localDate(ms) === s ? s : null
}
export function instant(s) {
  if (typeof s !== 'string') return NaN
  const m =
    /^(20\d\d)-(\d\d)-(\d\d)(?:T([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?(Z|[+-](?:0\d|1[0-4]):[0-5]\d)?)?$/.exec(
      s,
    )
  if (!m || !ymd(m[1], m[2], m[3])) return NaN
  return Date.parse(s + (!m[4] ? 'T00:00:00+05:30' : m[5] ? '' : '+05:30'))
}
function parts(value) {
  const n = /^(\d{1,2})[./-](\d{1,2})[./-](20\d\d)$/.exec(value)
  if (n) return [+n[1], +n[2], n[3]]
  const iso = /^(20\d\d)-(\d\d)-(\d\d)$/.exec(value)
  if (iso) return [+iso[3], +iso[2], iso[1]]
  const s = value.replace(/^(\w+) (\d{1,2})( |$)/, '$2 $1$3')
  const m =
    /^(\d{1,2})(?: (jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?))?(?: (20\d\d))?$/.exec(
      s,
    )
  return m && [+m[1], m[2] ? months.indexOf(m[2].slice(0, 3)) + 1 : null, m[3]]
}
export function range(value) {
  if (typeof value !== 'string' || value.length > 100) return null
  const s = value
    .toLowerCase()
    .replace(/(\d)(st|nd|rd|th)\b/g, '$1')
    .replaceAll(',', ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const pieces = s.split(/\s+to\s+|\s+-\s+|\s*[–\u2014]\s*|(?<=^\d{1,2})-(?=\d{1,2} [a-z])/)
  if (pieces.length > 2) return null
  const a = parts(pieces[0]),
    b = parts(pieces.at(-1))
  if (!a || !b || !(a[2] || b[2]) || !(a[1] || b[1])) return null
  // Shared month/year is only accepted within the same explicit range.
  const start = ymd(a[2] || b[2], a[1] || b[1], a[0])
  const end = ymd(b[2] || a[2], b[1] || a[1], b[0])
  if (!start || !end || end < start) return null
  return { start, end }
}
export function clock(value) {
  const m = /^(0?[1-9]|1[012])(?:[.:]([0-5]\d))?\s*([ap])\.?m\.?$/i.exec(value?.trim())
  return m ? pad((+m[1] % 12) + (m[3].toLowerCase() === 'p' ? 12 : 0)) + ':' + (m[2] || '00') : null
}
