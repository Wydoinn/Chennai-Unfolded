import test from 'node:test'
import assert from 'node:assert/strict'
import { search, zoneOf, distance, readBackup, mergeDays } from '../src/shared/core.js'
import { byId } from '../src/catalog/content.js'
import { collections } from '../src/catalog/guides.js'

test('zone queries stay in the zone', () => {
  for (const zone of ['north', 'south']) {
    const found = search(`places to visit in ${zone} Chennai`)
    assert.ok(found.length && found.every((p) => zoneOf(p) === zone))
  }
})
test('near queries sort by straight-line distance', () => {
  const at = byId.get('central').coordinates
  const km = search('places near Chennai Central').map((p) => distance(at, p.coordinates))
  assert.ok(km.length > 10)
  assert.deepEqual(
    km,
    [...km].sort((a, b) => a - b),
  )
})
test('plural types match', () => {
  assert.ok(search('historic temples').some((p) => p.id === 'kapali'))
})
test('unbacked attributes return nothing', () => {
  for (const q of ['free museums', 'wheelchair accessible museums', 'near Atlantis'])
    assert.equal(search(q).length, 0, q)
})
test('North Chennai collection stays in the north', () => {
  assert.ok(collections.north.ids.every((id) => zoneOf(byId.get(id)) === 'north'))
})
test('backup import rejects foreign files and unknown ids', () => {
  assert.equal(readBackup('{"saved":["marina"]}'), null)
  assert.equal(readBackup('not json'), null)
  assert.deepEqual(readBackup('{"app":"chennai-unfolded","saved":["marina","<img>","marina"]}'), {
    saved: ['marina'],
    visited: [],
    days: [],
  })
})
test('importing itineraries never removes a day', () => {
  assert.deepEqual(mergeDays([['marina'], []], [['kapali'], ['marina']]), {
    days: [['marina'], ['kapali']],
    skipped: 0,
  })
  const full = Array.from({ length: 7 }, () => ['marina'])
  assert.deepEqual(mergeDays(full, [['kapali']]), { days: full, skipped: 1 })
})
