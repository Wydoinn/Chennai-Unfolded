import { day, range, instant, localDate, localTime } from './dates.js'

export const clean = (s) =>
  typeof s === 'string'
    ? s
        .replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    : ''
const label = (s, max = 250) => (clean(s).length <= max ? clean(s) : '')
export function sameSite(link, base) {
  if (!link || typeof link !== 'string' || link.length > 1024) return null
  try {
    const url = new URL(link, base)
    if (url.origin !== new URL(base).origin || url.protocol !== 'https:' || url.username || url.password)
      return null
    return url.href
  } catch {
    return null
  }
}
const venues = [
  ['music', /\bmusic academy\b|kasturi srinivasan hall/i],
  ['dance', /\bkalakshetra (?:foundation|auditorium)|^kalakshetra$|bharata kalakshetra/i],
  [
    'museum',
    /\b(?:government museum|egmore museum|museum theatre,? (?:pantheon road|egmore))|அரசு அருங்காட்சியகம்/i,
  ],
  ['dakshina', /dakshina\s*chitra/i],
  ['zoo', /vandalur (?:zoo|zoological park)|arignar anna zoological|வண்டலூர் உயிரியல்/i],
  ['guindy', /guindy (?:children|national park)|கிண்டி சிறுவர்/i],
  ['croc', /madras crocodile bank/i],
  ['victoria', /victoria public hall/i],
  ['luz', /nages[wh]*ara rao park/i],
  ['kapali', /kapalees[wh]*arar|kapali temple/i],
  ['marina', /marina beach|மெரினா கடற்கரை/i],
  ['elliot', /elliot.s beach|besant nagar beach/i],
  ['connemara', /connemara public library/i],
  ['gallery', /national art gallery,? egmore/i],
  ['light', /chennai lighthouse/i],
  ['artists', /cholamandal artists/i],
  ['rail-museum', /chennai rail museum/i],
]
const placeFor = (venue) => venues.find(([, pattern]) => pattern.test(venue))?.[0]
function category(s) {
  return (
    [
      ['walk', /\b(?:walks?|trail|heritage tour)\b/i],
      ['workshop', /workshop|masterclass|camp\b/i],
      ['exhibition', /exhibition|art show|visualartsevent/i],
      ['theatre', /theat[er]|drama|\bplay\b/i],
      ['dance', /dance|bharata\s*natyam|natya|natyam/i],
      ['festival', /festival|mela\b|utsavam|mahotsav|annual concert|vizha|pongal/i],
      [
        'music',
        /music|sabha|carnatic|kutchery|concert|vocal|violin|veena|flute|sangeetha|margazhi|kutcheri/i,
      ],
      ['museum', /museum/i],
    ].find(([, regex]) => regex.test(s))?.[0] || 'city'
  )
}
export function eventStatus(row, title) {
  if (row.status != null && typeof row.status !== 'string') return null
  const status = clean(row.status).split('/').pop().toLowerCase()
  if (/\bcancell?ed\b|ரத்து/i.test(title) || /^(event)?cancell?ed$/.test(status)) return 'cancelled'
  if (/\bpostponed\b|ஒத்திவைப்பு/i.test(title) || /^(event)?postponed$/.test(status)) return 'postponed'
  if (/^(event)?rescheduled$/.test(status)) return 'rescheduled'
  if (status && !/^(event)?scheduled$/.test(status)) return null
  if (/\b(tentative|unconfirmed|dates? tbc|to be confirmed|rescheduled)\b/i.test(title)) return null
  return 'scheduled'
}
export function normalize(row, source, now) {
  const title = label(row?.title, 360),
    url = sameSite(row?.url || source.url, source.url)
  if (!title || !url || title.includes('�')) return null
  const published = row.published ? instant(row.published) : null
  if (row.published && (!Number.isFinite(published) || published > now)) return null
  const base = {
    kind: row.kind || 'event',
    title,
    url,
    publisher: source.name,
    sourceId: source.id,
    place: row.place || placeFor(row.venue),
    published: published === null ? null : new Date(published).toISOString(),
  }
  if (row.kind === 'venue' || row.kind === 'notice') {
    if (!base.place || !label(row.detail, 400)) return null
    return {
      ...base,
      detail: label(row.detail, 400),
      detailTa: label(row.detailTa, 450),
      status: 'published',
    }
  }
  if (row.kind === 'report' || row.kind === 'metro') {
    if (published === null) return null
    let expires = published + (row.kind === 'metro' ? 14 : 7) * day
    const access =
      /closed|closure|shut\b|diversion|reopen|is open again|access|restriction|advisory|suspended|மூட|தடை|போக்குவரத்து மாற்றம்/i.test(
        title,
      )
    // Relative headlines stop making sense on the next Chennai day.
    // A publication timestamp never becomes a scheduled start.
    if (/\b(?:today|tonight|tomorrow|this morning|this evening)\b|இன்று|நாளை/i.test(title))
      expires = Math.min(expires, instant(localDate(published)) + day)
    if (access) {
      const until = title.match(
        /\b(?:on|until|through|till|to)\s+(20\d\d-\d\d-\d\d|\d{1,2}(?:[./-]\d{1,2}[./-]|(?:st|nd|rd|th)? [a-z]+,? )20\d\d|[a-z]+ \d{1,2}(?:st|nd|rd|th)?,? 20\d\d)\b/i,
      )
      const last = range(until?.[1])?.end
      if (last) expires = Math.min(expires, instant(last) + day)
      else expires = Math.min(expires, published + 3 * day)
    }
    return { ...base, expires, access, place: access ? placeFor(title) : undefined, status: 'published' }
  }
  const from = instant(row.start),
    to = row.end == null ? from : instant(row.end)
  if (!Number.isFinite(from) || !Number.isFinite(to)) return null
  const start = localDate(from),
    end = localDate(to)
  const timed = row.start.includes('T'),
    endTimed = row.end?.includes('T')
  const expires = endTimed ? to : instant(end) + day
  if (expires <= from || expires - from > 366 * day || from > now + 730 * day) return null
  const status = eventStatus(row, title)
  const venue = label(row.venue)
  if (!status || !venue || venue.includes('�') || /^(?:tba|tbc|unknown|online|to be announced)$/i.test(venue))
    return null
  const previous = instant(row.previous)
  return {
    ...base,
    start,
    end,
    expires,
    status,
    venue,
    organizer: label(row.organizer),
    location: label(row.location),
    time: timed ? localTime(from) : null,
    endTime: endTimed ? localTime(to) : null,
    tickets: label(row.tickets, 120),
    officialUrl: sameSite(row.officialUrl, 'https://musicacademymadras.in/'),
    category: row.category || category(title + ' ' + (row.type || '') + ' ' + venue),
    previous: Number.isFinite(previous) ? localDate(previous) : null,
    previousTime: Number.isFinite(previous) && row.previous.includes('T') ? localTime(previous) : null,
    season:
      !!row.season || /festival|margazhi|mahotsav|utsav|vizha|music season|pongal|madras day/i.test(title),
  }
}
function key(s) {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\p{P}\p{S}\s]+/gu, '')
}
export function identity(r) {
  const name = r.title
    .replace(/\b(?:cancelled|canceled|postponed|rescheduled)\b/gi, '')
    .replace(/\s*\(\d{1,2} [a-z]+ 20\d\d\)$/i, '')
  // Ignore address suffixes where the venue itself is distinctive.
  const main = r.venue.split(',')[0]
  return (r.place || key(main.length > 10 ? main : r.venue)) + '|' + key(name)
}
// A date-only cancellation covers the entire day. A timed withdrawal also
// hides less precise copies, but leaves other confirmed sessions intact.
function occurrences() {
  const days = new Set(),
    sessions = new Set()
  return {
    add(key, time) {
      days.add(key)
      sessions.add(key + '|' + (time || '*'))
    },
    has(key, time) {
      return !time ? days.has(key) : sessions.has(key + '|*') || sessions.has(key + '|' + time)
    },
  }
}
export function combine(rows, now) {
  const blocked = occurrences(),
    sessions = occurrences(),
    headlines = new Set(),
    items = [],
    withdrawn = occurrences(),
    moved = occurrences(),
    reopened = new Map()
  for (const r of rows) {
    // Supersede earlier closure headlines only on a definite reopening
    // for the same venue from the same outlet. Never assume opening hours.
    if (
      r.kind === 'report' &&
      r.access &&
      r.place &&
      /\b(?:has reopened|is open again|reopens today)\b/i.test(r.title)
    ) {
      const key = r.sourceId + '|' + r.place
      reopened.set(key, Math.max(reopened.get(key) || 0, instant(r.published)))
    }
    if (r.kind !== 'event') continue
    const k = identity(r) + '|'
    if (['cancelled', 'postponed'].includes(r.status)) blocked.add(k + r.start, r.time)
    if (r.status === 'rescheduled') moved.add(k + r.start, r.previous === r.start ? r.previousTime : r.time)
    if (r.previous && r.previous !== r.start) blocked.add(k + r.previous, r.previousTime)
  }
  for (const r of rows) {
    if (r.expires <= now) continue
    if (r.kind === 'event') {
      const k = identity(r) + '|' + r.start
      if (r.status === 'withdrawn') {
        withdrawn.add(k, r.time)
        continue
      }
      if (
        withdrawn.has(k, r.time) ||
        (r.status !== 'rescheduled' && moved.has(k, r.time)) ||
        blocked.has(k, r.time) ||
        sessions.has(k, r.time)
      )
        continue
      sessions.add(k, r.time)
    } else {
      if (
        r.kind === 'report' &&
        r.access &&
        r.place &&
        /\b(?:closed|closure|shut)\b/i.test(r.title) &&
        reopened.get(r.sourceId + '|' + r.place) > instant(r.published)
      )
        continue
      const k = r.kind + '|' + key(r.title) + '|' + (r.place || '')
      if (headlines.has(k)) continue
      headlines.add(k)
    }
    items.push(r)
  }
  return items.sort((a, b) =>
    a.start && b.start
      ? (a.start + (a.time || '')).localeCompare(b.start + (b.time || ''))
      : a.start
        ? -1
        : b.start
          ? 1
          : (Date.parse(b.published) || 0) - (Date.parse(a.published) || 0),
  )
}
