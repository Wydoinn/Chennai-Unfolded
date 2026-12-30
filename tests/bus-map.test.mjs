import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groupStops, busOrder } from '../src/map/bus-markers.js'

test('Bus markers keep individual boarding codes and split when space permits', () => {
  const make = (id, x, lines) => ({ id, x, y: 125, stop: { routes: lines.map((en) => ({ en })) } })
  const a = make('A', 105, ['1C', '1C', '1C'])
  const b = make('B', 110, ['21G', '29C'])
  const c = make('C', 110, ['21G'])
  const order = busOrder([a, b, c])
  const city = groupStops(order, (p) => p, 360, 720, [])
  assert.equal(city.length, 1)
  assert.equal(city[0].p, b)
  assert.deepEqual(new Set(city[0].items), new Set([a, b, c]))
  const zoom = groupStops(order, (p) => ({ x: 80 + (p.x - 100) * 20, y: p.y }), 360, 720, [], c)
  assert.equal(zoom.length, 2)
  assert.equal(zoom[0].p, c)
  assert.deepEqual(zoom[0].items, [c, b])
  assert.equal(zoom[0].spread, 0)
  assert.deepEqual(zoom[1].items, [a])
})

test('Stop markers leave room for controls and keep separate tap targets', () => {
  const blocked = [{ left: 0, top: 0, right: 160, bottom: 80 }]
  const points = Array.from({ length: 5000 }, (_, i) => ({ x: (i % 100) * 4, y: Math.floor(i / 100) * 14 }))
  const groups = groupStops(points, (p) => p, 390, 720, blocked)
  assert.ok(groups.length > 1 && groups.length < 40)
  for (const [i, g] of groups.entries()) {
    assert.ok(g.x >= 183 || g.y >= 103)
    for (const other of groups.slice(i + 1)) assert.ok(Math.hypot(g.x - other.x, g.y - other.y) >= 52)
  }
})
