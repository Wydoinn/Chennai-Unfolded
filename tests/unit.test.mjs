import { imageLabel } from '../src/catalog/image-labels.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { byId, places, gallery, categories, chapters, tours } from '../src/catalog/content.js'
import {
  escapeHTML,
  search,
  nearest,
  distance,
  camera,
  directions,
  fromLink,
  serialize,
  normalizeDays,
} from '../src/shared/core.js'
import { mapScope } from '../src/map/map-scope.js'
import { validate } from '../src/live/services.js'

test('catalog, references and bilingual content', () => {
  assert.equal(byId.size, places.length)
  const reviewed = JSON.parse(readFileSync('data/field-photos.json'))
  assert.ok(gallery.every((p) => p.q || reviewed[p.id]))
  for (const [id, src] of Object.entries(reviewed)) {
    const p = byId.get(id)
    assert.equal(p.photo.source, src.source)
    assert.equal(p.photo.author, src.author)
    assert.equal(p.photo.licenseUrl, src.licenseUrl)
    assert.ok(p.en.alt && p.ta.alt)
  }
  assert.equal(gallery.length, places.length)
  for (const p of gallery.filter((p) => p.photo.context)) {
    assert.equal(imageLabel(p.photo).length, 2)
    assert.ok(reviewed[p.id].subject)
  }
  assert.deepEqual(
    gallery.filter((p) => p.photo.artificial).map((p) => p.id),
    ['burma'],
  )
  assert.equal(new Set(gallery.map((p) => p.photo.source || p.id)).size, gallery.length)
  const coords = new Set()
  for (const p of places) {
    assert.match(p.id, /^[a-z-]+$/)
    assert.ok(Object.hasOwn(categories, p.category))
    for (const key of ['name', 'area', 'story']) {
      assert.ok(p.en[key], p.id)
      assert.match(p.ta[key], /[\u0b80-\u0bff]/, p.id)
    }
    assert.match(p.url, /^https:\/\//)
    if (p.q) assert.match(p.q, /^Q\d+$/)
    const [lng, lat] = p.coordinates
    assert.ok(lng >= 80 && lng <= 80.33 && lat >= 12.55 && lat <= 13.25)
    coords.add(p.coordinates.join())
    for (const language of [p.en, p.ta]) {
      assert.ok(language.alt && language.alt !== language.name, p.id)
    }
    if (!p.photo.artificial) {
      assert.match(p.photo.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
      if (p.photo.license === 'Public domain' && p.photo.licenseUrl.endsWith('#Licensing'))
        assert.equal(p.photo.licenseUrl, p.photo.source + '#Licensing')
      else assert.match(p.photo.licenseUrl, /^https:\/\/creativecommons\.org\//)
    }
    assert.ok(p.photo.author && p.photo.width && p.photo.height)
    assert.ok(
      existsSync('public/images/places/atlas-' + p.id + '.webp') &&
        existsSync('public/images/thumbs/' + p.id + '.webp'),
    )
  }
  assert.equal(coords.size, places.length)
  for (const [, id] of chapters) assert.ok(byId.get(id)?.photo || byId.get(id)?.pin)
  for (const tour of tours) assert.ok(tour.ids.every((id) => byId.has(id)))
})
test('cross-language search, spelling, aliases and markup', () => {
  for (const [q, id] of [
    ['சென்ட்ரல்', 'central'],
    ['Covelong', 'kovalam'],
    ['kapali', 'kapali'],
    ['Marnia', 'marina'],
    ['மெரினா', 'marina'],
    ['ripno', 'ripon'],
    ['நூலகம்', 'library'],
  ])
    assert.ok(
      search(q).some((p) => p.id === id),
      q,
    )
  assert.equal(search('qq<svg onclick=>').length, 0)
  assert.equal(escapeHTML('<img onerror="x">'), '&lt;img onerror=&quot;x&quot;&gt;')
})
test('distance and nearest lookup', () => {
  assert.equal(nearest(byId.get('marina').coordinates)[0].km, 0)
  assert.ok(Math.abs(distance([0, 0], [0, 1]) - 111.195) < 0.01)
})
test('route and camera parsing rejects malformed links', () => {
  const days = [['marina', 'ripon'], [], ['fort']]
  assert.deepEqual(fromLink(serialize(days)), days)
  for (const value of ['unknown', 'marina,marina', 'marina,<svg>', '~', '__proto__', 'fort~~~~~~~'])
    assert.equal(fromLink(value), null)
  assert.deepEqual(normalizeDays([5, ['fort', 'bad', 'fort']]), [[], ['fort']])
  assert.equal(camera('80,13,99,0,80'), null)
  assert.equal(camera('NaN,13,12,0,0'), null)
  assert.equal(camera('80.22,13,15,5,50').pitch, 50)
})
test('routes use latitude first and intermediate stops in order', () => {
  const url = new URL(directions(['ripon', 'fort', 'marina'], 'driving'))
  assert.equal(url.searchParams.get('origin'), '13.0817,80.2716')
  assert.equal(url.searchParams.get('waypoints'), '13.080695,80.287544')
  assert.equal(url.searchParams.get('travelmode'), 'driving')
})
test('weather adapters reject incomplete or injected observations', () => {
  assert.throws(() => validate('forecast', { current: {} }))
  const current = { time: '2026-10-01T13:30', us_aqi: 30, pm2_5: 7 }
  assert.equal(validate('air', { current }).aqi, 30)
  assert.throws(() => validate('air', { current: { ...current, pm2_5: '7' } }))
  assert.throws(() => validate('air', { current: { ...current, time: '<script>' } }))
})
import { metroLeg } from '../src/planner/transit.js'
test('metro station sequence, interchange and beyond coverage', () => {
  const route = metroLeg('metro-egmore', 'metro-lic')
  assert.deepEqual(
    route.edges.map((e) => e.line),
    ['green', 'blue', 'blue'],
  )
  assert.equal(route.edges[0].p.id, 'metro-chennai-central')
  assert.equal(metroLeg('shore', 'metro-lic'), null)
  assert.equal(metroLeg('ripon', 'victoria'), null)
  assert.equal(metroLeg('metro-alandur', 'metro-guindy').edges.length, 1)
})

import { stations, metroLines } from '../src/planner/transit.js'
import { visits } from '../src/catalog/visits.js'
import { suggestedDay } from '../src/shared/core.js'
import { guides, collections } from '../src/catalog/guides.js'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { network, routeThrough } from '../src/planner/streets.js'

test('Metro orders, interchange and northern extension are connected', () => {
  assert.equal(stations.length, 51)
  assert.equal(new Set(metroLines.flatMap((line) => line.stops)).size, 51)
  const west = metroLeg('metro-poonamallee-bypass', 'metro-ashok-nagar')
  assert.deepEqual(
    west.edges.map((e) => e.line),
    [...Array(10).fill('yellow'), 'green'],
  )
  assert.deepEqual(
    west.edges.slice(-3).map((e) => e.p.id),
    ['metro-porur-junction', 'metro-vadapalani', 'metro-ashok-nagar'],
  )
  assert.equal(metroLeg('metro-vadapalani', 'metro-porur-junction').edges.length, 1)
  assert.equal(search('Iyappanthangal')[0].id, 'metro-iyyapanthangal')
  assert.equal(search('Mangadu Road')[0].id, 'metro-kumananchavadi')
  assert.match(byId.get('metro-vadapalani').en.story, /Green & Yellow interchange/)
  assert.equal(readFileSync('data/metro.txt', 'utf8').trim().split('\n').length, stations.length)
  const imported = JSON.parse(readFileSync('data/photo-import.json'))
  assert.deepEqual(
    readFileSync('data/photos.txt', 'utf8').trim().split(/\s+/).sort(),
    Object.keys(imported).sort(),
  )
  const path = metroLeg('metro-wimco-nagar-depot', 'metro-st-thomas-mount')
  assert.equal(path.edges[0].p.id, 'metro-wimco-nagar')
  assert.equal(path.edges.at(-1).p.id, 'metro-st-thomas-mount')
  assert.equal(path.edges.at(-1).line, 'green')
  for (const p of stations.slice(1)) assert.ok(metroLeg(p.id, stations[0].id))
})
test('Verified venue links match catalog locations', () => {
  for (const [id, url] of Object.entries(visits)) {
    assert.ok(byId.has(id))
    assert.equal(new URL(url).protocol, 'https:')
  }
})
test('Bookmark day prioritizes unvisited saves, fits one day and preserves input', () => {
  const saved = ['central', 'marina', 'kapali', 'ripon', 'light', 'fort', 'unknown']
  const output = suggestedDay(saved, new Set(['fort']))
  assert.equal(output.length, 5)
  assert.ok(!output.includes('fort'))
  assert.equal(output[0], 'light')
  assert.equal(saved.at(-1), 'unknown')
  assert.deepEqual(suggestedDay(['light', 'invalid'], new Set()), [])
})
test('Curated collections use current places and photo spots have previews', () => {
  for (const { ids, name } of Object.values(collections)) {
    assert.equal(new Set(ids).size, ids.length)
    assert.ok(ids.every((id) => byId.has(id)))
    assert.match(name[1], /[அ-௿]/)
  }
  assert.ok(collections.photography.ids.every((id) => byId.get(id).photo))
})
test('Both road graphs support the published guide sequences and a documented fallback', () => {
  for (const mode of ['walk', 'drive']) {
    const raw = JSON.parse(gunzipSync(readFileSync('public/routes/' + mode + '.bin')).toString())
    const road = network(raw, mode)
    assert.deepEqual(
      places
        .filter((p) => !road.anchors[p.id])
        .map((p) => p.id)
        .sort(),
      [
        'bridge',
        'ennore-creek',
        'guindy',
        'iit',
        'korattur',
        'pallikaranai',
        'porur',
        'puzhal',
        'zoo',
      ].sort(),
    )
    assert.equal(routeThrough(road, ['zoo', 'central']), null)
    assert.equal(routeThrough(road, ['central', 'unknown']), null)
    const route = routeThrough(road, ['marina', 'central'])
    assert.equal(route.metres, mode === 'walk' ? 4341 : 5213)
    assert.ok(route.offset <= 450)
    for (const guide of guides) {
      assert.ok(byId.get(guide.image)?.photo)
      assert.match(guide.story[1], /[அ-௿]/)
      assert.ok(fromLink(guide.ids.join(',')))
      const track = routeThrough(road, guide.ids)
      assert.equal(track.legs.length, guide.ids.length - 1)
      assert.ok(track.seconds > 0 && track.line.length > 2)
      assert.equal(
        track.metres,
        track.legs.reduce((sum, leg) => sum + leg.metres, 0),
      )
    }
  }
})
test('Road validator and least-cost traversal handle alternatives, shared anchors and disconnection', () => {
  const data = {
    mode: 'walk',
    nodes: [
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 3],
    ],
    edges: [
      [0, 1, 12, 12],
      [0, 2, 3, 2],
      [2, 1, 4, 5],
    ],
    anchors: { a: [0, 0], b: [1, 0], c: [3, 2], d: [0, 1] },
  }
  const road = network(data, 'walk')
  assert.equal(routeThrough(road, ['a', 'd', 'b']).metres, 7)
  assert.equal(routeThrough(road, ['a', 'd']), null)
  assert.equal(routeThrough(road, ['a', 'c']), null)
  assert.throws(() => network({ ...data, anchors: { a: [-1, 2] } }, 'walk'))
  assert.throws(() => network({ ...data, edges: [[0, 1, 2, 3, 4, 9999999]] }, 'walk'))
  assert.throws(() => network(data, 'drive'))
})

test('Archival registration uses catalog locations and the archived comparison road release', () => {
  const report = JSON.parse(readFileSync('data/alignment.json'))
  const track = JSON.parse(readFileSync('data/comparison-roads.json'))
  assert.equal(report.release, track.release)
  const layer = JSON.parse(gunzipSync(readFileSync('public/routes/madras.bin')))
  assert.equal(layer.license, 'ODbL-1.0')
  for (const [id, point] of Object.entries(report.controls)) {
    const [lon, lat] = byId.get(id).coordinates
    const vector = [(lon - 80.26) * 108450, (13.08 - lat) * 111195, 1]
    const xy = [0, 1].map((j) => Math.round(vector.reduce((sum, n, i) => sum + n * report.matrix[i][j], 0)))
    assert.deepEqual(layer.labels[id], xy)
    assert.ok(Math.hypot(point[0] - xy[0], point[1] - xy[1]) < 35)
    assert.ok(report.errorMetres[id] < 190)
  }
})

import { fastestOrder } from '../src/planner/streets.js'
test('Driving order preserves the first stop, respects one-way costs and never mutates input', () => {
  const road = network(
    {
      mode: 'drive',
      nodes: [
        [1, 2],
        [2, 3],
        [3, 4],
      ],
      anchors: { a: [0, 0], b: [1, 0], c: [2, 0] },
      edges: [
        [0, 1, 100, 50],
        [0, 2, 120, 5],
        [2, 1, 110, 7],
        [1, 2, 120, 80],
      ],
    },
    'drive',
  )
  const list = ['a', 'b', 'c']
  assert.deepEqual(fastestOrder(road, list), {
    ids: ['a', 'c', 'b'],
    seconds: 12,
  })
  assert.deepEqual(list, ['a', 'b', 'c'])
  assert.equal(fastestOrder(road, ['a', 'unknown', 'b']), null)
  assert.equal(fastestOrder(road, ['b', 'a', 'c']), null)
  assert.equal(fastestOrder(road, ['a', 'a', 'c']), null)
})

test('Metro cards use unique station pages and bilingual access notes', () => {
  for (const key of ['url', 'en', 'ta']) {
    const rows = stations.map((p) => (key === 'url' ? p.url : p[key].story))
    assert.equal(new Set(rows).size, stations.length)
  }
  for (const p of stations) {
    assert.match(p.url, /^https:\/\/chennaimetrorail\.org\/station-information\/[a-z0-9-]+\/$/)
    assert.ok(p.line.length === 2)
  }
  assert.ok(search('Higginbothams').some((p) => p.id === 'metro-lic'))
  assert.ok(search('கோரா உணவு வீதி').some((p) => p.id === 'metro-thirumangalam'))
})

const scope = (query) => mapScope(new URLSearchParams(query))
test('A city flyover includes every place exactly once and preserves the origin when reopened', () => {
  const directory = scope('view=map')
  assert.equal(directory.list.length, places.length)
  for (const suffix of ['', '&trip=', '&trip=all', '&trip=unknown']) {
    const { list, current } = scope('view=tour&place=fort' + suffix)
    assert.equal(current.id, 'fort')
    assert.equal(list[0], current)
    assert.equal(list.length, directory.list.length)
    assert.deepEqual(new Set(list), new Set(directory.list))
    const shared = scope('view=tour&trip=all&start=fort&place=' + list[50].id)
    assert.equal(shared.current, list[50])
    assert.deepEqual(shared.list, list)
  }
  assert.equal(scope('view=tour').list[1].id, 'vivekananda')
})

test('Themed tours require an explicit index and remain separate from routes, Metro and categories', () => {
  for (const [i, tour] of tours.entries()) {
    const result = scope('view=tour&trip=' + i + '&category=food&layer=metro&place=unknown')
    assert.deepEqual(
      result.list.map((p) => p.id),
      tour.ids,
    )
    assert.equal(result.current, result.list[0])
  }
  assert.equal(scope('view=tour&trip=0').list.length, 4)
  assert.equal(scope('view=map&layer=metro').list.length, 51)
  assert.deepEqual(
    scope('view=map&route=fort,central,central,xx&layer=metro').list.map((p) => p.id),
    ['fort', 'central'],
  )
  for (const key of Object.keys(categories)) {
    const filtered = scope('view=map&category=' + key)
    const flight = scope('view=tour&trip=all&start=marina&category=' + key)
    assert.ok(filtered.list.length > 0 && filtered.list.every((p) => p.category === key))
    assert.deepEqual(new Set(flight.list), new Set(filtered.list))
  }
  assert.equal(scope('view=map&category=__proto__').list.length, places.length)
  assert.equal(camera('80.2,12.9,7.4,0,0').zoom, 7.4)
})

test('all Metro stations use real photos and distinguish network views from station photos', () => {
  const stations = places.filter((p) => p.line)
  assert.equal(stations.length, 51)
  for (const p of stations) {
    assert.ok(p.photo.source && !p.photo.artificial, p.id)
    if (p.photo.context) {
      assert.equal(p.photo.context, 'metro')
      assert.ok(existsSync('public/' + p.diagram))
      assert.equal(p.en.alt, p.photo.alt[0])
    }
  }
  assert.deepEqual(
    stations.filter((p) => p.photo.context).map((p) => p.id),
    ['metro-karayanchavadi', 'metro-kumananchavadi', 'metro-kattupakkam', 'metro-iyyapanthangal'],
  )
})
