import { additions } from '../../src/catalog/fieldwork.js'
import { read, write, hash } from './sources.mjs'
import { copyFileSync, readFileSync, renameSync } from 'node:fs'
import assert from 'node:assert/strict'
const legacy = JSON.parse(read('src/catalog/photos.json'))
const previous = JSON.parse(read('src/catalog/places.json')).places
// Koyambedu market is maintained separately as 'wholesale' in fieldwork.js.
const omit = ['church', 'wallajah', 'phoenix', 'koyambedu', ...additions.map((p) => p.id)]
const rows = JSON.parse(read('.cache/discovered.json')).filter((r) => r.coordinates && !omit.includes(r.id))
const places = rows.map(
  ({ id, category, coordinates, q, title, en, ta, area, aliases, order, ref, scope: specifiedScope }) => {
    assert.match(q, /^Q\d+$/)
    assert.ok(
      coordinates[0] > 80 && coordinates[0] < 80.34 && coordinates[1] > 12.55 && coordinates[1] < 13.25,
    )
    assert.ok(legacy[id] || (en && ta))
    if (ref) assert.ok(Math.hypot(coordinates[0] - ref.lon, coordinates[1] - ref.lat) < 0.004, id)
    const scope = ['Kovalam', 'East Coast Road', 'Muttukadu', 'Mamallapuram', 'Injambakkam'].includes(area)
      ? 'coastal'
      : [
            'Vandalur',
            'Tambaram',
            'St Thomas Mount',
            'Meenambakkam',
            'Chennai International Airport',
            'Nanganallur Road',
            'Puzhal',
            'Porur',
          ].includes(area)
        ? 'metroArea'
        : 'city'
    return {
      id,
      category,
      coordinates,
      q,
      title,
      en,
      ta,
      area,
      aliases,
      order,
      scope: specifiedScope || scope,
    }
  },
)
for (const record of previous) {
  if (!record.q) continue
  const next = places.find((p) => p.id === record.id)
  assert.equal(next?.q, record.q, 'Check missing or changed source identity for ' + record.id)
}
assert.equal(new Set(places.map((r) => r.q)).size, places.length)
assert.equal(new Set(places.map((r) => r.id)).size, places.length)
places.push(...previous.filter((record) => !record.q))
assert.equal(new Set(places.map((r) => r.id)).size, places.length)
write('.cache/places.json', { version: 1, checked: new Date().toISOString().slice(0, 10), places })
console.log(places.length, 'records staged, including retained manual entries')
const photos = JSON.parse(read('.cache/imported.json'))
const verified = JSON.parse(read('.cache/photos.json'))
for (const [id, meta] of Object.entries(legacy))
  for (const key of ['author', 'license', 'date']) assert.equal(meta[key], verified[id]?.[key])
for (const id of read('data/photos.txt').split(/\s+/)) {
  const file = 'atlas-' + id + '.webp'
  assert.ok(places.some((p) => p.id === id))
  assert.equal(hash(readFileSync('.cache/' + file)), photos[id].sha256)
}
if (process.argv.includes('--publish-local')) {
  for (const id in photos) {
    assert.match(id, /^[a-z-]+$/)
    copyFileSync('.cache/atlas-' + id + '.webp', 'public/images/places/atlas-' + id + '.webp')
  }
  write('data/photo-import.json', photos)
  write(
    'src/catalog/extra-photos.json',
    Object.fromEntries(
      Object.entries(photos).map(([id, { url: _url, sha256: _sha256, acquired: _acquired, ...meta }]) => [
        id,
        meta,
      ]),
    ),
  )
  renameSync('.cache/places.json', 'src/catalog/places.json')
  console.log(Object.keys(photos).length, 'photos imported into local catalog')
}
