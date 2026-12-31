import { test } from 'node:test'
import assert from 'node:assert/strict'
import { places, byId, scopes } from '../src/catalog/content.js'
import { additions } from '../src/catalog/fieldwork.js'
import { areas, around } from '../src/catalog/neighbourhoods.js'
import { collections } from '../src/catalog/guides.js'
import { hours, practical, availability, schedules, trait, stationDetails } from '../src/catalog/visits.js'
import { mapScope } from '../src/map/map-scope.js'
import { schedule, calendarFile, suggest, allows } from '../src/planner/schedule.js'
import { instant } from '../server/dates.js'
import { cleanLists, readBackup, search, zoneOf } from '../src/shared/core.js'
import { proposal, sameProposal } from '../src/shared/submission.js'
import { editorial, calendarNotes } from '../src/live/editorial.js'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { metadata } from '../scripts/metadata.mjs'

test('review records, area membership, geographic scope and editorial references', () => {
  assert.equal(new Set(areas.map((a) => a.id)).size, areas.length)
  assert.equal(new Set(places.map((p) => p.en.name.toLowerCase())).size, places.length)
  for (const p of places) {
    assert.ok(Object.hasOwn(scopes, p.scope))
    if (!p.line) assert.equal(areas.filter((a) => a.here.includes(p)).length, 1)
    if (p.scope === 'city') assert.ok(zoneOf(p))
  }
  for (const r of additions) {
    const p = byId.get(r.id)
    assert.ok(Number.isFinite(instant(p.checked)))
    for (const value of [p.url, p.pin]) assert.equal(new URL(value).protocol, 'https:')
    if (p.corridor) assert.equal(p.category, 'transit')
  }
  for (const a of areas) {
    assert.match(a.ta, /[அ-௿]/)
    assert.ok(
      a.here.every((p) => p.ta.area === a.ta),
      a.name,
    )
    assert.ok(a.route.every((id) => byId.has(id) && !trait(byId.get(id), 'context')))
    assert.ok(around(a).transit.length)
  }
  for (const c of Object.values(collections)) {
    assert.ok(c.story[0].length > 50)
    assert.match(c.story[1], /[அ-௿]/)
    assert.ok(c.ids.length >= 3)
  }
  for (const [id, record] of Object.entries({ ...hours, ...practical })) {
    assert.ok(byId.has(id))
    assert.ok(Number.isFinite(instant(record.checked)))
    assert.equal(new URL(record.source).protocol, 'https:')
  }
  for (const [id, s] of Object.entries(schedules)) {
    assert.ok(hours[id])
    let last = 0
    for (const [start, end] of s.slots) {
      assert.ok(
        Number.isInteger(start) && Number.isInteger(end) && start >= last && start < end && end <= 1440,
      )
      last = end
    }
    assert.ok(!s.closed || s.closed.every((d) => Number.isInteger(d) && d >= 0 && d < 7))
  }
})
test('bilingual attributes, locality, proximity and scoped maps', () => {
  for (const [q, id] of [
    ['breakfast spots in Mylapore', 'rayar'],
    ['மயிலாப்பூரில் காலை உணவு', 'rayar'],
    ['wheelchair-accessible libraries', 'library'],
    ['Mylaproe', 'kapali'],
    ['places to visit during rain', 'avm'],
    ['indoor places for children', 'library'],
    ['free places to visit in Chennai', 'little-mount'],
    ['lakes suitable for birdwatching', 'korattur'],
    ['மழை', 'library'],
    ['வட சென்னை கோயில்கள்', 'thyagaraja'],
    ['சக்கர நாற்காலி', 'library'],
    ['places accessible by Metro', 'ripon'],
  ])
    assert.ok(
      search(q).some((p) => p.id === id),
      q,
    )
  const ids = collections.north.ids
  const scope = mapScope(
    new URLSearchParams({ view: 'map', place: 'marina', pins: ids.join(',') + ',bogus,' + ids[0] }),
  )
  assert.deepEqual(
    scope.list.map((p) => p.id),
    ids,
  )
  assert.equal(scope.route.length, 0)
  assert.ok(scope.list.includes(scope.current))
})
test('split hours, closing boundary, conflicting reports and weekday closures', () => {
  assert.equal(availability('ganga', '2027-01-04', 660, 30), 'regular')
  assert.equal(availability('ganga', '2027-01-04', 660, 31), 'outside')
  assert.equal(availability('ganga', '2027-01-04', 690), 'outside')
  assert.equal(availability('ganga', '2027-01-04', 990), 'regular')
  assert.equal(availability('avm', '2027-01-04', 600), 'closed')
  assert.equal(availability('museum', '2027-01-26', 660), 'closed')
  assert.equal(availability('museum', '2027-01-09', 660), 'confirm')
  assert.equal(availability('rayar', '2027-01-04', 600), 'unknown')
})
const o = {
  date: '2027-01-04',
  start: '09:00',
  buffer: 30,
  meal: 60,
  mode: 'walk',
  duration: 120,
  stay: 30,
  budget: '50',
  walk: '800',
  count: 2,
  origin: 'central',
}
test('time budget includes meal, known costs and street time, calendar preserves IST', async () => {
  const plan = await schedule(['library', 'croc', 'museum'], o, async () => ({ seconds: 305, metres: 420 }))
  assert.equal(plan.rows[2].minute, 672)
  assert.equal(plan.rows[1].state, 'closed')
  assert.ok(plan.overBudget && plan.overWalk && plan.over)
  const ics = calendarFile(plan.rows, o.date, 'ta')
  assert.match(ics, /DTSTART:20270104T033000Z/)
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 3)
  assert.ok(ics.split('\r\n').every((line) => Buffer.byteLength(line) <= 75))
  const noRoute = await schedule(['croc', 'avm'], o, async () => null)
  assert.ok(noRoute.rows[1].transfer.unknown)
  assert.equal(noRoute.rows[1].minute, 600)
})
test('calendar export preserves the actual instant across Chennai midnight', async () => {
  const plan = await schedule(['central'], { ...o, start: '23:44', stay: 45 })
  const ics = calendarFile(plan.rows, o.date, 'en')
  assert.match(ics, /DTSTART:20270104T181400Z/)
  assert.match(ics, /DTEND:20270104T185900Z/)
  assert.equal(plan.rows[0].end, 1440 + 29)
})
test('after-midnight arrivals use the next Chennai date for opening hours', async () => {
  // Sunday evening departure, arriving on the Crocodile Bank's Monday closure.
  const plan = await schedule(
    ['central', 'croc'],
    { ...o, date: '2027-01-03', start: '23:44' },
    async () => null,
  )
  assert.equal(plan.rows[1].state, 'closed')
})
test('suggestions apply evidence, time and walking limits, disjoint days', async () => {
  assert.equal(allows(byId.get('central'), {}), false)
  const opts = { ...o, access: true, budget: '', walk: '', duration: 240 }
  const accessible = await suggest(opts, async () => null)
  assert.deepEqual(accessible.flatMap((p) => p.rows.map((r) => r.id)).sort(), ['express', 'library'])
  assert.deepEqual(await suggest({ ...opts, walk: 500 }, async () => null), [])
  const plans = await suggest(
    { ...opts, duration: 120, access: false, setting: 'indoor', family: true },
    async () => ({ metres: 10, seconds: 300 }),
  )
  assert.equal(plans.length, 2)
  const ids = plans.flatMap((p) => p.rows.map((r) => r.id))
  assert.equal(ids.length, new Set(ids).size)
  assert.ok(plans.every((p) => !p.over))
  assert.ok(ids.every((id) => trait(byId.get(id), 'indoor') && trait(byId.get(id), 'family')))
})
test('untrusted lists and community review files are constrained', () => {
  const full = Array.from({ length: 20 }, (_, i) => ({ title: String(i), ids: ['library'] }))
  const merged = cleanLists([...full, { title: '0', ids: ['avm'] }, { title: 'another', ids: ['avm'] }])
  assert.equal(merged.length, 20)
  assert.deepEqual(merged[0].ids, ['library', 'avm'])
  const row = { title: 'Saturday', ids: ['avm', 'avm', 'constructor', '<img>'] }
  assert.deepEqual(
    readBackup(JSON.stringify({ app: 'chennai-unfolded', lists: [row, row, null, { title: '<a>' }] })).lists,
    [{ title: 'Saturday', ids: ['avm'] }],
  )
  const data = {
    topic: 'fees',
    place: 'croc',
    detail: 'Please verify the current fee for children.',
    evidence: 'https://madrascrocodilebank.org/visit_us',
  }
  assert.ok(
    sameProposal(proposal(data, byId), proposal({ ...data, detail: data.detail.toUpperCase() }, byId)),
  )
  for (const invalid of [
    { detail: '<script>alert(123)</script>' },
    { company: 'spam' },
    { topic: 'constructor' },
    { evidence: 'javascript:evil' },
    { evidence: 'https://127.0.0.1/' },
    { place: 'bad' },
  ])
    assert.equal(proposal({ ...data, ...invalid }, byId), null)
})
test('editorial event expires at IST midnight and yields to matching programme updates', () => {
  for (const n of calendarNotes) {
    assert.ok(instant(n.start) <= instant(n.end))
    assert.ok(instant(n.checked) <= instant(n.start))
  }
  const now = instant('2027-01-19T23:59')
  assert.equal(editorial(now, []).length, 1)
  assert.equal(editorial(now + 60000, []).length, 0)
  assert.equal(
    editorial(now, [{ kind: 'event', title: 'Chennai Book Fair', start: '2027-01-07', end: '2027-01-19' }])
      .length,
    0,
  )
})
test('all generated guides have matching canonical links, content and crawlable internal references', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'guide-check-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  writeFileSync(join(dir, 'index.html'), readFileSync('index.html'))
  metadata(dir, { SITE_URL: 'https://example.org/' })
  const sitemap = readFileSync(join(dir, 'sitemap.xml'), 'utf8')
  const titles = new Set()
  for (const file of [
    'places.html',
    ...places.map((p) => 'place/' + p.id + '.html'),
    ...areas.map((a) => 'area/' + a.id + '.html'),
    ...Object.keys(collections).map((id) => 'collection/' + id + '.html'),
  ]) {
    const html = readFileSync(join(dir, file), 'utf8')
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1]
    assert.ok(title && !titles.has(title), file)
    titles.add(title)
    assert.ok(sitemap.includes('https://example.org/' + file))
    assert.ok(html.includes('rel="canonical" href="https://example.org/' + file + '"'))
    assert.ok(html.includes('property="og:image"'))
    assert.match(html, /lang="ta"/)
    if (file !== 'places.html') assert.match(html, /BreadcrumbList/)
    for (const [, id] of html.matchAll(/href="\.\.\/place\/([a-z-]+)\.html"/g)) assert.ok(byId.has(id), id)
  }
})

test('station lift and parking codes are independent of venue wheelchair evidence', () => {
  const stations = places.filter((p) => p.line)
  assert.ok(
    stations.every((p) => trait(p, 'lift') && !trait(p, 'wheelchair') && stationDetails(p.id).every(Boolean)),
  )
  assert.equal(stations.filter((p) => trait(p, 'liftEntrance')).length, 47)
  assert.equal(stations.filter((p) => trait(p, 'parking')).length, 38)
  const [en, ta] = stationDetails('metro-chennai-central')
  assert.match(en, /A1, A2, A3, B2, B3, B4/)
  assert.match(ta, /B2/)
  assert.ok(
    stations.some(
      (p) => !trait(p, 'liftEntrance') && stationDetails(p.id)[0].includes('without an entrance code'),
    ),
  )
  for (const id of ['marina', 'elliot'])
    assert.ok(!trait(byId.get(id), 'wheelchair') && !trait(byId.get(id), 'ramp'))
})
