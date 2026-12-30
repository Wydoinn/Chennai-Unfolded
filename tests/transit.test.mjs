import {
  orderedCalls,
  routeReview,
  routeNumbers,
  stopNames,
  directions,
  distinctJourneys,
} from '../src/transit/bus-directory.js'
import register from '../data/transit-photos.json' with { type: 'json' }
import { createHash } from 'node:crypto'
import { photoAlbum, hasSitePhoto, stationImage, routeImage } from '../src/transit/images.js'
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

test('Every railway station has a different local image and the photo filter excludes contextual views', () => {
  const shots = rail.stops.map((stop) => stationImage(rail, stop))
  assert.equal(new Set(shots.map((p) => p.id)).size, rail.stops.length)
  assert.deepEqual(new Set(shots), new Set(photoAlbum().filter((i) => !i.route)))
  assert.deepEqual(
    new Set(photoAlbum(true)),
    new Set(rail.stops.filter((s) => hasSitePhoto(rail, s)).map((s) => stationImage(rail, s))),
  )
  const originals = new Set()
  for (const stop of rail.stops) {
    const p = stationImage(rail, stop)
    assert.ok(p.en.alt && p.ta.alt, stop.code)
    assert.ok(p.photo.author && p.photo.source && p.photo.license && p.photo.licenseUrl, p.id)
    assert.match(p.id, /^[a-z-]+$/)
    assert.equal(hasSitePhoto(rail, stop), !p.photo.context)
    if (!stop.place) assert.equal(p.stop, stop.code)
    if (p.photo.context === 'satellite') {
      const { geo } = register.find((r) => r.id === p.id)
      assert.deepEqual(geo.center, stop.coordinates)
      assert.ok(p.photo.source.endsWith(geo.scene))
      assert.match(p.photo.author, /Contains modified Copernicus Sentinel data/)
    } else if (p.photo.context) assert.equal(p.photo.context, 'construction')
    else originals.add(p.photo.source)
  }
  assert.equal(originals.size, photoAlbum(true).length)
  assert.equal(stationImage(rail, rail.index.get('PTMS')).id, 'transit-ptms')
})
test('All eight corridor covers are distinct from each other and the station images', () => {
  const album = photoAlbum()
  assert.equal(album.length, rail.stops.length + rail.routes.length)
  for (const line of rail.routes) assert.equal(routeImage(rail, line).route, line.id)
  for (const path of ['thumbs/', 'places/atlas-']) {
    const hashes = album.map((p) => {
      const bytes = readFileSync('public/images/' + path + p.id + '.webp')
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
      return createHash('sha256').update(bytes).digest('hex')
    })
    assert.equal(new Set(hashes).size, album.length)
  }
})
test('Bus journeys and individual train numbers do not borrow stock photos', () => {
  for (const s of bus.stops) assert.equal(stationImage(bus, s), undefined)
  for (const r of bus.routes) assert.equal(routeImage(bus, r), undefined)
  for (const r of rail.trains) assert.equal(routeImage(rail, r), undefined)
  assert.ok(
    register.every(
      (item) => item.mode === 'rail' && (item.stops?.length === 1 || rail.lines.has(item.route)),
    ),
  )
})

test('MTC public numbers, timetable-only codes and all directions reconcile to the input', () => {
  const all = routeNumbers(bus.routes)
  const main = routeNumbers(bus.routes, false)
  assert.equal(routeReview.feedHash, JSON.parse(gunzipSync(readFileSync('public/routes/bus.bin'))).sha256)
  assert.equal(main.length, 696)
  assert.equal(main.length + routeReview.missing.length, routeReview.listed)
  assert.equal(main.length + routeReview.timetableOnly.length, 1117)
  assert.equal(new Set(all.map((g) => g.number)).size, 1117)
  assert.deepEqual(new Set(all.flatMap((g) => g.lines)), new Set(bus.routes))
  assert.equal(directions(bus.routes).length, 3881)
  const groups = directions(bus.routes.filter((r) => r.en === '188A'))
  const pair = groups.find((g) => g.variants.length === 2)
  assert.ok(pair)
  assert.notDeepEqual(
    pair.variants[0].stops.map((s) => s.code),
    pair.variants[1].stops.map((s) => s.code),
  )
  assert.equal(directions(bus.routes.filter((r) => r.en === '21G')).length, 6)
})
test('Stop name headings keep every code, including same coordinates and distant namesakes', () => {
  const groups = stopNames(bus.stops)
  assert.equal(groups.length, 3146)
  assert.equal(new Set(groups.map((g) => g.stop.en)).size, groups.length)
  assert.deepEqual(new Set(groups.flatMap((g) => g.points.map((p) => p.code))), new Set(bus.index.keys()))
  for (const name of ['Seemapuram', 'Perambur Don Bosco School']) {
    const [a, b] = groups.find((g) => g.stop.en === name).points
    assert.deepEqual(a.coordinates, b.coordinates)
    assert.notEqual(a.code, b.code)
    assert.notDeepEqual(
      a.routes.map((l) => l.id),
      b.routes.map((l) => l.id),
    )
  }
  assert.equal(groups.find((g) => g.stop.en === 'Kattur').points.length, 8)
})
test('Identical bus legs display once while different intermediate stops remain separate', () => {
  const db = network('bus', {
    stops: ['A', 'B', 'C', 'D', 'E'].map((code, i) => [code, code, 80 + i / 100, 13]),
    variants: [
      ['1', '42', [0, 1, 2, 3]],
      ['2', '42', [1, 2, 3]],
      ['3', '42', [1, 4, 3]],
      ['4', '43', [1, 2, 3]],
    ],
  })
  const all = journey(db, db.index.get('B'), db.index.get('D'))
  assert.equal(all.length, 4)
  assert.equal(distinctJourneys(all).length, 3)
})

test('Grouping neighbouring calls keeps the exact stop order of every MTC trip', () => {
  let repeated = 0
  for (const line of bus.routes) {
    const runs = orderedCalls(line.stops)
    assert.deepEqual(
      runs.flatMap((x) => x.points),
      line.stops,
    )
    for (const r of runs) assert.equal(r.points[0], line.stops[r.index])
    repeated += line.stops.length - runs.length
  }
  assert.equal(repeated, 1410)
})
