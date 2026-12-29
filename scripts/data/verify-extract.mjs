// Compare the reviewed publication to staged offline data, without contacting
// OSM feature pages or silently moving a pin when a source feature changes.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createReadStream, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { additions } from '../../src/catalog/fieldwork.js'
import { distance } from '../../src/shared/core.js'

const [input, stage] = process.argv.slice(2)
if (!input || !stage) throw Error('Usage: node scripts/data/verify-extract.mjs <region.osm.pbf> <workdir>')
const source = JSON.parse(readFileSync('data/streets.json'))
async function digest(path) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) hash.update(chunk)
  return hash.digest('hex')
}
assert.equal(await digest(input), source.inputHash, 'Regional input differs from the reviewed snapshot')
const staged = (file) => readFileSync(join(stage, file), 'utf8')
const stops = JSON.parse(staged('stops-index.json'))
assert.equal(stops.release, source.release)
assert.deepEqual(stops, JSON.parse(readFileSync('public/routes/stops.json')))
for (const [mode, network] of Object.entries(source.networks)) {
  const file = mode + '.bin'
  assert.equal(await digest(join(stage, file)), network.sha256, file + ' stage mismatch')
  assert.equal(await digest(join('public/routes', file)), network.sha256, file + ' release mismatch')
}
const points = new Map(stops.stops.map(([key, name, , x, y]) => [key, { name, xy: [x, y] }]))
for (const line of staged('points.jsonl').trim().split('\n')) {
  const [key, name, xy] = JSON.parse(line)
  points.set(key, { name, xy })
}
let checked = 0
for (const p of additions) {
  if (!p.pin?.startsWith('https://www.openstreetmap.org/')) continue
  const [, kind, id] = new URL(p.pin).pathname.split('/')
  assert.ok(['node', 'way'].includes(kind), p.id)
  const record = points.get(kind[0] + id)
  assert.ok(record, p.id + ' missing from extract')
  const metres = distance(p.coordinates, record.xy) * 1000
  assert.ok(metres < 1, p.id + ' moved by ' + metres.toFixed(1) + ' m. Check identity and location.')
  console.log(p.en, '·', record.name)
  checked++
}
assert.ok(checked > 0, 'No OSM references matched')
console.log(checked, 'pins agree within one metre. Confirm names and entrance access separately.')
