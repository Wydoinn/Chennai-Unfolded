import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFileSync, mkdtempSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { gunzipSync } from 'node:zlib'
import { test } from 'node:test'
import { execFileSync } from 'node:child_process'
import { reviewInbox } from '../server/inbox.js'
import { busIndex } from '../src/planner/buses.js'
import { network, routeThrough } from '../src/planner/streets.js'
import { byId, places } from '../src/catalog/content.js'
import { availability, trait } from '../src/catalog/visits.js'
import { suggest } from '../src/planner/schedule.js'

test('ordered bus references and a one-kilometre catchment, including offline stops', () => {
  const data = JSON.parse(readFileSync('public/routes/stops.json'))
  const db = busIndex(data)
  const ids = new Set(data.stops.map((s) => s[0]))
  assert.equal(ids.size, data.stops.length)
  for (const [id, en, ta, x, y] of data.stops) {
    assert.ok(en && typeof ta === 'string')
    assert.match(id, /^[nw][0-9]+$/)
    assert.ok(x > 80 && x < 80.36 && y > 12.55 && y < 13.3)
  }
  for (const [id, ref, nodes] of data.routes) {
    assert.ok(id > 0 && ref && nodes.length >= 2 && nodes.every((v) => ids.has(v)))
  }
  assert.ok(places.filter((p) => db.nearby(p.coordinates).length).length > 175)
  const close = byId.get('central').coordinates
  assert.deepEqual(db.connections(close, close), [])
  const results = db.connections(byId.get('kapali').coordinates, byId.get('elliot').coordinates)
  assert.ok(results.length)
  for (const { from, to, route } of results) {
    assert.ok(from.gap <= 0.75 && to.gap <= 0.75)
    assert.ok(route.sequence.indexOf(from.p.id) < route.sequence.lastIndexOf(to.p.id))
  }
  assert.deepEqual(db.nearby([0, 0]), [])
})
test('local cycling uses actual directed geometry, excludes long detours and unsupported suggestions', async () => {
  const g = network(JSON.parse(gunzipSync(readFileSync('public/routes/cycle.bin'))), 'cycle')
  assert.ok(Object.keys(g.anchors).length >= 90)
  for (const [id, [, offset]] of Object.entries(g.anchors)) assert.ok(byId.has(id) && offset <= 225)
  const route = routeThrough(g, ['panagal', 'natesan', 'pondy'])
  assert.equal(route.legs.length, 2)
  assert.ok(route.line.length > 10 && route.metres > 1500 && route.seconds > 300)
  assert.equal(routeThrough(g, ['rail-perambur', 'rail-museum']), null)
  assert.equal(routeThrough(g, ['marina', 'light']), null)
  assert.deepEqual(
    await suggest(
      {
        origin: 'central',
        date: '2027-01-04',
        mode: 'cycle',
        budget: '',
        start: '09:00',
        duration: '120',
        count: '1',
        stay: '40',
        buffer: '15',
        meal: '0',
      },
      async () => null,
    ),
    [],
  )
})
test('venue restrictions and entry cutoffs stay distinct from all-day access', () => {
  assert.equal(availability('zoo', '2027-01-04', 989, 20), 'regular')
  assert.equal(availability('zoo', '2027-01-04', 990, 15), 'outside')
  assert.equal(availability('zoo', '2027-01-05', 540), 'closed')
  assert.equal(availability('ramakrishna', '2027-01-05', 740), 'outside')
  assert.equal(availability('snake', '2027-01-05', 620), 'closed')
  assert.ok(trait(byId.get('museum'), 'ramp'))
  assert.ok(!trait(byId.get('museum'), 'wheelchair'))
  assert.ok(trait(byId.get('zoo'), 'manualOnly') && !trait(byId.get('zoo'), 'wheelchair'))
})
test('private inbox accepts only same-origin valid requests, journals once and limits repeated traffic', async (t) => {
  assert.equal(reviewInbox(), null)
  const dir = mkdtempSync(join(tmpdir(), 'review-'))
  const journal = join(dir, 'review.jsonl')
  const s = createServer()
  s.listen(0, '127.0.0.1')
  await once(s, 'listening')
  t.after(() => {
    s.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const origin = 'http://127.0.0.1:' + s.address().port
  s.on('request', reviewInbox(dir, origin))
  const item = {
    place: 'avm',
    topic: 'hours',
    detail: 'Please confirm the museum holiday hours.',
    evidence: 'https://www.avm.in/avm-heritage-museum',
  }
  const send = (data = item, site = origin) =>
    fetch(origin, {
      method: 'POST',
      headers: { origin: site, 'content-type': 'application/json' },
      body: JSON.stringify(data),
    }).then((r) => r.status)
  assert.equal((await fetch(origin)).status, 405)
  assert.equal(await send(item, 'https://example.org'), 403)
  assert.equal(await send({ ...item, detail: 'x'.repeat(8100) }), 413)
  assert.equal(await send({ ...item, company: 'spam' }), 422)
  assert.deepEqual(await Promise.all([send(), send()]), [202, 202])
  assert.equal(statSync(journal).mode & 0o777, 0o600)
  const rows = readFileSync(journal, 'utf8').trim().split('\n')
  assert.equal(rows.length, 1)
  assert.deepEqual(JSON.parse(rows[0]).value, item)
  execFileSync(process.execPath, ['scripts/review.mjs', journal, 'reject', '1', 'Test decision'])
  assert.equal(JSON.parse(readFileSync(journal, 'utf8').trim().split('\n')[1]).action, 'reject')
  for (let i = 0; i < 5; i++) await send()
  assert.equal(await send(), 429)
})

test('reviewed gallery credits and Tamil image descriptions match the source register', () => {
  const records = JSON.parse(readFileSync('data/field-photos.json'))
  for (const [id, row] of Object.entries(records)) {
    const p = byId.get(id)
    assert.ok(p?.photo && p.en.alt && p.ta.alt && /[அ-௿]/.test(p.ta.alt), id)
    assert.equal(new URL(row.source).hostname, 'commons.wikimedia.org')
    assert.ok(['upload.wikimedia.org', 'thumb.wikimedia.org'].includes(new URL(row.url).hostname))
    assert.match(row.sha256, /^[a-f0-9]{64}$/)
    for (const k of ['author', 'license', 'licenseUrl', 'source', 'width', 'height']) {
      assert.ok(row[k], id + ' ' + k)
      assert.equal(p.photo[k], row[k], id + ' ' + k)
    }
  }
})
test('cycling distance limit includes the departure leg and all subsequent transfers', async () => {
  const days = await suggest(
    {
      origin: 'central',
      date: '2027-01-04',
      mode: 'cycle',
      budget: '',
      start: '09:00',
      duration: '480',
      count: '1',
      stay: '40',
      buffer: '15',
      meal: '0',
    },
    async () => ({ seconds: 2700, metres: 9000 }),
  )
  assert.equal(days[0].departure.metres, 9000)
  assert.equal(days[0].rows.length, 2)
})
