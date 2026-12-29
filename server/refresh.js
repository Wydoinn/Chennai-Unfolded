import { readFileSync } from 'node:fs'
import { mkdir, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { sources } from './sources.js'
import { combine, normalize, identity, eventStatus, sameSite } from './records.js'
import { instant, localDate } from './dates.js'
import { downloader } from './http.js'

const version = 1
function validCachedRow(r, source) {
  if (r?.sourceId !== source.id || typeof r.title !== 'string' || !r.title || !sameSite(r.url, source.url))
    return false
  if (r.kind === 'event')
    return (
      typeof r.venue === 'string' &&
      Number.isFinite(r.expires) &&
      instant(r.start) <= instant(r.end) &&
      ['scheduled', 'rescheduled', 'cancelled', 'postponed', 'withdrawn'].includes(r.status)
    )
  if (r.status !== 'published') return false
  if (r.kind === 'metro' || r.kind === 'report')
    return Number.isFinite(instant(r.published)) && Number.isFinite(r.expires)
  return ['notice', 'venue'].includes(r.kind) && typeof r.detail === 'string' && !!r.place
}

function restore(read, source, now) {
  try {
    const entry = read()
    if (
      entry?.version === version &&
      entry.url === source.url &&
      Array.isArray(entry.items) &&
      entry.items.length <= 500 &&
      Number.isFinite(entry.next) &&
      Number.isFinite(entry.checked) &&
      entry.checked <= now &&
      entry.items.every((r) => validCachedRow(r, source))
    )
      return entry
  } catch {
    /* Missing or damaged cache, retry from the publisher. */
  }
}
export function createRefresh({
  registry = sources,
  now = Date.now,
  download = downloader(),
  directory,
  getCache,
  enabled = true,
} = {}) {
  const state = new Map(),
    pending = new Map()
  let timer,
    writingError = false
  const file = (id) => join(directory, id + '.json')
  const cacheKey = (id) => 'city-v' + version + '-' + id
  for (const s of registry) {
    const cached = directory && restore(() => JSON.parse(readFileSync(file(s.id), 'utf8')), s, now())
    state.set(s.id, cached || { checked: 0, next: 0, items: [] })
  }
  async function save(source, entry) {
    state.set(source.id, entry)
    if (!directory && !getCache) return
    try {
      const data = { ...entry, url: source.url, version }
      if (getCache) {
        await getCache().set(cacheKey(source.id), data, { ttl: source.limit / 1000 })
        return
      }
      await mkdir(directory, { recursive: true })
      const path = file(source.id),
        tmp = path + '.' + process.pid + '.tmp'
      await writeFile(tmp, JSON.stringify(data), { mode: 0o600 })
      await rename(tmp, path)
    } catch {
      if (!writingError) console.warn('Publisher cache write failed. Using process memory.')
      writingError = true
    }
  }
  async function refreshOne(source, prior) {
    // Other instances may have refreshed this source or received a cooldown.
    // Only consult shared storage when the in-memory copy is due.
    if (getCache) {
      try {
        const data = await getCache().get(cacheKey(source.id))
        const cached = restore(() => data, source, now())
        if (cached && (cached.checked > prior.checked || cached.next > prior.next)) {
          prior = cached
          state.set(source.id, cached)
          if (now() < cached.next) return
        }
      } catch {
        console.warn('Publisher cache read failed for ' + source.id)
      }
    }
    let entry
    try {
      const res = await download(source, prior)
      let items = prior.items
      if (!res.unchanged) {
        const raw = source.read(res.body, source)
        if (!Array.isArray(raw) || raw.length > 500) throw Error('Bad collection')
        items = raw
          .map((row) => {
            // A publisher can leave just an event permalink and cancellation
            // status. Use a prior occurrence only to suppress that exact URL.
            if (source.id === 'city' && (!row.start || !row.title || !row.venue)) {
              const status = eventStatus(row, row.title || '')
              if (['cancelled', 'postponed'].includes(status)) {
                const priorEvent = prior.items.find((r) => r.url === row.url && r.status !== 'withdrawn')
                if (priorEvent) return { ...priorEvent, status }
              }
            }
            return normalize(row, source, now())
          })
          .filter(Boolean)
        if (raw.length && (!items.length || items.length < raw.length / 2)) throw Error('Invalid items')
        // Each valid response is a full snapshot. Deletions take effect now.
        // Keep a short negative record for a cancelled or moved occurrence
        // if a publisher subsequently drops it from its own listing.
        const removed = prior.items.filter(
          (r) =>
            r.kind === 'event' &&
            r.expires > now() &&
            !items.some(
              (n) =>
                n.kind === 'event' &&
                n.start === r.start &&
                (!r.time || !n.time || r.time === n.time) &&
                identity(n) === identity(r),
            ),
        )
        items.push(
          ...removed.slice(0, Math.max(0, 500 - items.length)).map((r) => ({
            ...r,
            status: ['cancelled', 'postponed'].includes(r.status) ? r.status : 'withdrawn',
          })),
        )
      }
      const checked = now()
      entry = {
        checked,
        next: checked + source.interval,
        items: items.filter((r) => !r.expires || r.expires > checked),
        etag: res.unchanged ? prior.etag : res.etag,
        modified: res.unchanged ? prior.modified : res.modified,
        failures: 0,
      }
    } catch (e) {
      const failures = (prior.failures || 0) + 1
      const next = Math.max(
        e.retry || 0,
        now() + Math.min(60000 * 2 ** Math.min(10, failures - 1), source.interval),
      )
      entry = { ...prior, failures, next }
      if (e.blocked) entry = { items: [], checked: 0, failures, next }
    }
    await save(source, entry)
  }
  function refresh() {
    if (!enabled) return Promise.resolve()
    return Promise.all(
      registry.map((source) => {
        if (pending.has(source.id)) return pending.get(source.id)
        const entry = state.get(source.id)
        if (now() < entry.next) return
        const task = refreshOne(source, entry).finally(() => pending.delete(source.id))
        pending.set(source.id, task)
        return task
      }),
    )
  }
  function snapshot() {
    const at = now(),
      rows = [],
      publishers = []
    for (const source of registry) {
      const entry = state.get(source.id)
      const valid = enabled && entry.checked && entry.checked + source.limit > at
      const stale = !!entry.failures || at >= entry.checked + source.interval
      publishers.push({
        id: source.id,
        name: source.name,
        checked: entry.checked || null,
        status: !enabled
          ? 'disabled'
          : valid
            ? stale
              ? 'stale'
              : 'ok'
            : pending.has(source.id)
              ? 'loading'
              : 'unavailable',
      })
      if (!valid) continue
      for (const row of entry.items) {
        rows.push({
          ...row,
          checked: entry.checked,
          stale,
          refreshAt: entry.checked + source.interval,
          validUntil: Math.min(row.expires ?? Infinity, entry.checked + source.limit),
        })
      }
    }
    // The same publisher's less precise RSS cannot overwrite JSON-LD,
    // including ended or withdrawn occurrences with an old RSS date.
    const calendar = state.get('city')
    const last = calendar?.items.reduce((v, r) => (r.start > v ? r.start : v), '')
    const primary = publishers.find((p) => p.id === 'city')
    const usePrimary = !!primary?.checked
    // An old or empty index must not permanently freeze discovery. When the
    // primary has aged out, only allow new links for days after its last check.
    const fallback = usePrimary && at >= primary.checked + registry.find((s) => s.id === 'city').limit
    const horizon = fallback ? localDate(primary.checked) : last
    const visible = rows.filter(
      (r) =>
        r.sourceId !== 'rss' ||
        !usePrimary ||
        (horizon && r.start > horizon && !calendar.items.some((e) => e.url === r.url)),
    )
    const changes = [
      ...new Map(
        visible
          .filter(
            (r) => r.kind === 'event' && ['cancelled', 'postponed'].includes(r.status) && r.validUntil > at,
          )
          .map((r) => [[identity(r), r.start, r.time].join('|'), r]),
      ).values(),
    ]
    return { version, at, publishers, changes, items: combine(visible, at) }
  }
  function start() {
    if (timer || !enabled) return
    void refresh()
    timer = setInterval(refresh, 30000)
    timer.unref()
  }
  function stop() {
    clearInterval(timer)
    timer = null
  }
  const warmed = () => Array.from(state.values()).some((s) => s.checked)
  return { start, stop, snapshot, refresh, warmed }
}
