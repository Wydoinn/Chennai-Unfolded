import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { network, journey, services, normalize, nearby } from '../src/transit/data.js'
import { byId } from '../src/catalog/content.js'
import { connections } from '../src/transit/places.js'

function fixture(mode) {
  return network(mode, JSON.parse(gunzipSync(readFileSync('public/routes/' + mode + '.bin'))))
}
const rail = fixture('rail')
const bus = fixture('bus')
test('All rail and bus records resolve to serving routes and all editorial links have photos', () => {
  for (const db of [rail, bus]) {
    assert.equal(db.index.size, db.rail ? 105 : 5438)
    assert.equal(db.index.size, db.stops.length)
    assert.equal(db.lines.size, db.routes.length + db.trains.length)
    for (const s of db.stops) {
      assert.match(s.code, /^[a-zA-Z0-9_-]+$/)
      assert.ok(s.en && s.routes.length)
      if (db.rail) assert.ok(s.ta && db.board[s.code].length)
      for (const route of s.routes) assert.ok(route.stops.includes(s))
    }
    for (const [code, id] of Object.entries(connections[db.mode])) {
      assert.equal(db.index.get(code).place, id)
      assert.ok(byId.get(id).photo)
    }
  }
  assert.equal(normalize('St. Thomas Mount'), normalize('st-thomasmount'))
  assert.ok(rail.index.get('TBM').terms.includes('தாம்பரம்'))
})
test('Rail trip records stay distinct from corridors and missing times are never inferred', () => {
  assert.equal(rail.routes.length, 8)
  assert.equal(rail.trains.length, 756)
  assert.equal(new Set(rail.trains.map((r) => r.en)).size, 753)
  for (const r of rail.trains) {
    assert.equal(r.stops.length, r.times.length)
    assert.equal(r.stops.length, new Set(r.stops).size)
    assert.ok(r.times.every((m) => Number.isInteger(m) && m >= 0))
  }
  const run = rail.lines.get('40001_T1')
  assert.equal(run.head, 'MSB-TBM')
  assert.equal(run.stops.at(-1).code, 'TBMS')
  const [beach, tambaram, egmore, avadi, central] = ['MSB', 'TBM', 'MS', 'AVD', 'MAS'].map((c) =>
    rail.index.get(c),
  )
  const reported = services(rail, beach, tambaram)
  assert.ok(reported.length > 0 && !reported.some((x) => x.run === run))
  assert.deepEqual(rail.fares['MSB-TBM'], { second: 10, first: 80 })
  assert.deepEqual(rail.fares['ABU-AJJ'], { second: 15 })
  assert.equal(journey(rail, tambaram, beach)[0][0].line.id, 'south')
  assert.equal(journey(rail, egmore, avadi)[0].length, 2)
  assert.equal(journey(rail, central, tambaram).length, 0)
  assert.ok(nearby(rail, central.coordinates, 0.5).some((x) => x.stop.code === 'MPK'))
  assert.equal(Object.keys(rail.entrances).length, 104)
})
test('MTC patterns keep exact direction, separate short workings and valid shapes', () => {
  assert.equal(new Set(bus.routes.map((r) => r.en)).size, 1117)
  assert.equal(bus.routes.length, 3922)
  for (const r of bus.routes) {
    assert.ok(r.shape.length >= 2)
    assert.ok(r.daily.length + r.weekdays.length)
    assert.equal(r.stops.length, new Set(r.stops).size)
    for (const times of [r.daily, r.weekdays])
      assert.ok(times.every((m, i) => Number.isInteger(m) && (!i || m > times[i - 1])))
  }
  const [a, b] = ['S00045', 'SM9991'].map((k) => bus.index.get(k))
  const run = (from, to) => journey(bus, from, to).filter(([x]) => x.line.en === '21G')
  assert.equal(run(a, b)[0][0].count, 49)
  assert.equal(run(b, a)[0][0].count, 46)
  assert.notEqual(run(a, b)[0][0].line, run(b, a)[0][0].line)
  assert.deepEqual(journey(bus, a, a), [])
})
test('Bus changes require the same boarding point and each leg must run forward', () => {
  const db = network('bus', {
    stops: ['A', 'B', 'C', 'D'].map((x, i) => [x, x, 80 + i / 100, 13]),
    variants: [
      ['1', '1', [0, 1]],
      ['2', '2', [1, 2]],
      ['3', '3', [3, 2]],
    ],
  })
  const [a, b, c, d] = db.stops
  assert.equal(journey(db, a, c)[0][0].b, b)
  assert.equal(journey(db, a, c)[0][1].a, b)
  assert.deepEqual(journey(db, c, a), [])
  assert.deepEqual(journey(db, a, d), [])
})
