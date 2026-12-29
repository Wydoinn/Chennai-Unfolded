import { byId } from '../catalog/content.js'
import { publishers } from '../../server/publishers.js'
import { instant, day, localDate } from '../../server/dates.js'

const directory = new Map(publishers.map((s) => [s.id, s]))
export function publisherLink(id) {
  if (id === 'local') return 'https://www.mylaporetimes.com/category/civic/'
  if (id === 'metro') return 'https://chennaimetrorail.org/press-release/'
  return directory.get(id).url
}
const enabled = (import.meta.env?.VITE_UPDATES ?? import.meta.env?.VITE_WEATHER) !== 'off'
let data,
  pending,
  next = 0,
  failed = false
function validLink(link, base) {
  try {
    const url = new URL(link)
    return !url.username && !url.password && url.origin === new URL(base).origin
  } catch {
    return false
  }
}
export function validItem(r, now) {
  const source = directory.get(r?.sourceId)
  if (r?.place && !byId.has(r.place)) return false
  if (
    !source ||
    !validLink(r.url, source.url) ||
    !r.publisher ||
    !r.title ||
    typeof r.title !== 'string' ||
    r.title.length > 360
  )
    return false
  if (r.officialUrl && !validLink(r.officialUrl, 'https://musicacademymadras.in/')) return false
  if (
    !Number.isFinite(r.checked) ||
    r.checked > now + 60000 ||
    !Number.isFinite(r.validUntil) ||
    r.validUntil <= now ||
    r.validUntil > r.checked + source.limit
  )
    return false
  if (
    [r.publisher, r.location, r.organizer, r.tickets, r.endTime, r.detail, r.detailTa, r.place].some(
      (v) => v != null && typeof v !== 'string',
    )
  )
    return false
  if (r.published && !(instant(r.published) <= now)) return false
  if (!Number.isFinite(r.refreshAt) || r.refreshAt > r.checked + source.interval) return false
  if (
    ['event', 'metro', 'report'].includes(r.kind) &&
    (!Number.isFinite(r.expires) || r.validUntil > r.expires)
  )
    return false
  if (r.kind === 'event') {
    const from = instant(r.start),
      to = instant(r.end)
    return (
      /^20\d\d-\d\d-\d\d$/.test(r.start) &&
      /^20\d\d-\d\d-\d\d$/.test(r.end) &&
      ['scheduled', 'rescheduled'].includes(r.status) &&
      r.venue &&
      typeof r.venue === 'string' &&
      from <= to &&
      to + day > now &&
      r.expires > now &&
      r.expires <= to + day &&
      [r.time, r.endTime].every((time) => time == null || /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time))
    )
  }
  if (r.status !== 'published') return false
  if (['report', 'metro'].includes(r.kind)) return r.published && r.expires > now
  return ['notice', 'venue'].includes(r.kind) && !!r.place && !!r.detail
}
export function cityData(now = Date.now()) {
  const offline = failed || !navigator.onLine
  const items =
    data?.items
      .filter((r) => validItem(r, now))
      .map((r) => ({ ...r, stale: offline || r.stale || now >= r.refreshAt })) || []
  const publishers = (data?.publishers || []).map((p) => {
    const source = directory.get(p.id)
    if (p.status !== 'ok' || !p.checked) return p
    return {
      ...p,
      status:
        now >= p.checked + source.limit
          ? 'unavailable'
          : offline || now >= p.checked + source.interval
            ? 'stale'
            : 'ok',
    }
  })
  const changes = (Array.isArray(data?.changes) ? data.changes : []).filter(
    (r) =>
      r?.kind === 'event' &&
      ['cancelled', 'postponed'].includes(r.status) &&
      validItem({ ...r, status: 'scheduled' }, now),
  )
  return {
    items,
    changes,
    offline,
    enabled,
    loading: enabled && !offline && !data,
    publishers,
    today: localDate(now),
  }
}
export function readCity(reconnected = false) {
  if (!enabled || !navigator.onLine || (!reconnected && Date.now() < next)) return
  pending ??= fetch('./api/updates', {
    signal: AbortSignal.timeout(9000),
    cache: 'no-store',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  })
    .then(async (res) => {
      if (!res.ok || !res.headers.get('content-type')?.includes('application/json'))
        throw Error('Unavailable')
      const result = await res.json()
      if (
        result?.version !== 1 ||
        !Array.isArray(result.items) ||
        !Array.isArray(result.publishers) ||
        result.publishers.some(
          (p) =>
            !directory.has(p?.id) ||
            (p.checked != null && (!Number.isFinite(p.checked) || Math.abs(p.checked) > 8e15)),
        )
      )
        throw Error('Invalid updates')
      const valid = result.items.filter((r) => validItem(r, Date.now()))
      if (result.items.length && !valid.length && result.items.some((r) => r?.validUntil > Date.now()))
        throw Error('Invalid rows')
      data = { ...result, items: valid }
      failed = false
      next = Date.now() + (result.publishers.some((p) => p.status === 'loading') ? 10000 : 5 * 60000)
    })
    .catch(() => {
      failed = true
      next = Date.now() + 60000
    })
    .finally(() => {
      pending = null
    })
  return pending
}
