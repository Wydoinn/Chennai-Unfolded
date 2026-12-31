import { gunzipSync } from 'node:zlib'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { hash, read, write } from './data/sources.mjs'
import { gallery, checked } from '../src/catalog/content.js'
import frames from '../src/cinema/film-photos.json' with { type: 'json' }
const records = []
record('public/images/art/fort-coromandel.jpg', {
  source: 'https://commons.wikimedia.org/wiki/File:Fort_St_George_on_the_Coromandel_Coast.jpg',
  download: 'https://upload.wikimedia.org/wikipedia/commons/f/fa/Fort_St_George_on_the_Coromandel_Coast.jpg',
  acquired: '2026-12-31',
  author: 'Unsigned engraving printed for J. Hinton',
  subject: 'Fort St George on the Coromandel Coast, mid-18th century',
  license: 'Public domain',
  licenseUrl: 'https://creativecommons.org/publicdomain/mark/1.0/',
  width: 873,
  height: 547,
  changes: 'None',
})
record('public/images/art/old-lighthouse.webp', JSON.parse(read('data/old-lighthouse.json')))
record('public/video/marina.mp4', {
  source: 'Original project work',
  license: 'Project artwork',
  artificial: true,
  changes: 'Rendered shoreline loop',
})
const imports = {
  ...JSON.parse(read('data/photo-import.json')),
  ...JSON.parse(read('data/field-photos.json')),
}
const archive = JSON.parse(read('data/archive.json'))
record('public/images/art/central-1905.webp', { ...archive, originalHash: archive.sha256 })
function record(path, metadata) {
  const bytes = readFileSync(path)
  if (path.endsWith('webp')) assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', path)
  const sha256 = hash(bytes)
  if (metadata.originalHash) assert.equal(sha256, metadata.originalHash, path)
  records.push({
    path,
    sha256,
    size: bytes.length,
    checked: metadata.acquired > checked ? metadata.acquired : checked,
    ...metadata,
  })
}
for (const { id, photo, en, diagram } of gallery) {
  if (diagram)
    record('public/' + diagram, {
      source: 'Original station diagram, scripts/media/stations.mjs',
      author: 'Chennai Unfolded',
      license: 'Project artwork',
      subject: en.name + ' · Yellow Line wayfinding diagram',
      changes: 'Rendered at 1200 × 800, WebP q88.',
      acquired: '2026-12-13',
      artificial: true,
      diagram: true,
      width: 1200,
      height: 800,
    })
  const source = imports[id]
  const license = photo.artificial
    ? {
        ...photo,
        source: 'Built-in imagegen, docs/ARTWORK.md',
        acquired: checked,
        license: 'Project artwork',
      }
    : {
        ...photo,
        acquired: source?.acquired || null,
        download: source?.url || null,
        filename: decodeURIComponent(photo.source.split('File:')[1]),
        artificial: false,
      }
  license.subject = en.alt
  assert.ok(license.subject, id + ' missing image description')
  const path = 'public/images/places/atlas-' + id + '.webp'
  const bytes = readFileSync(path)
  assert.equal(bytes.readUInt16LE(26), photo.width, id)
  assert.equal(bytes.readUInt16LE(28), photo.height, id)
  record(path, {
    ...license,
    originalHash: source?.sha256,
    changes: photo.artificial
      ? 'Resized to 1280 px and converted to WebP q82.'
      : source
        ? 'Commons image converted to WebP q82. Display crop.'
        : 'Supplied WebP. Original acquisition date and encoder unknown. Display crop.',
  })
  const thumb = 'public/images/thumbs/' + id + '.webp'
  const preview = readFileSync(thumb)
  const height = preview.readUInt16LE(28)
  assert.equal(preview.readUInt16LE(26), 480, id)
  assert.ok(Math.abs(height - (480 * photo.height) / photo.width) <= 1, id + ' thumbnail aspect ratio')
  record(thumb, {
    ...license,
    width: 480,
    height,
    changes: 'Resized to 480 px and converted to WebP q78. Display crop.',
  })
}
for (const { id, en, photo, download, originalHash, acquired, changes } of JSON.parse(
  read('data/transit-photos.json'),
)) {
  const license = { ...photo, download, acquired, subject: en, artificial: false }
  const path = 'public/images/places/atlas-' + id + '.webp'
  const thumb = 'public/images/thumbs/' + id + '.webp'
  const bytes = readFileSync(path)
  assert.equal(bytes.readUInt16LE(26), photo.width, id)
  assert.equal(bytes.readUInt16LE(28), photo.height, id)
  record(path, {
    ...license,
    originalHash,
    changes: changes || 'Commons photo resized to at most 900 px wide, WebP q79. Display crop.',
  })
  const preview = readFileSync(thumb)
  const height = preview.readUInt16LE(28)
  assert.equal(preview.readUInt16LE(26), 360, id)
  assert.ok(Math.abs(height - (360 * photo.height) / photo.width) <= 1, id)
  record(thumb, {
    ...license,
    width: 360,
    height,
    changes: (changes ? changes + ' ' : '') + 'Resized to 360 px and converted to WebP q76. Display crop.',
  })
}
for (const path of ['public/images/art/marina.webp', 'public/images/art/marina-small.webp'])
  record(path, {
    artificial: true,
    source: 'Built-in imagegen, docs/ARTWORK.md',
    acquired: checked,
    license: 'Project artwork. No third-party photo license claimed.',
    changes: 'cwebp compressed, small variant resized to 960px',
  })
record('public/images/art/marina-phone.webp', {
  source: 'Project artwork, built-in imagegen. See docs/ARTWORK.md',
  license: 'Project artwork',
  artificial: true,
  changes: 'Recomposed phone poster captured from the WebGL scene',
})
record('public/scenes/park-town.bin', {
  source: 'Built-in imagegen, docs/ARTWORK.md',
  artificial: true,
  license: 'Project artwork',
  changes: 'Depth Anything V2 Small, 192 × 72 inverse depth samples.',
})
record('public/scenes/tide/kites.webp', {
  source: 'Original Blender model, scripts/media/kite.py',
  artificial: true,
  license: 'Project artwork',
  changes: '32 orthographic poses rendered and packed as WebP.',
})
for (const folder of ['public/scenes/tide', 'public/images/art/cards', 'public/images/art/prints']) {
  for (const file of readdirSync(folder)
    .filter((f) => f !== 'kites.webp' && /\.(webp|mp4)$/.test(f))
    .sort())
    record(folder + '/' + file, {
      source: 'Project artwork, built-in imagegen. See docs/ARTWORK.md',
      license: 'Project artwork',
      artificial: true,
      changes: folder.endsWith('cards')
        ? 'Postcard crop'
        : folder.endsWith('prints')
          ? 'Illustration crop and WebP conversion, scripts/media/prints.sh'
          : 'Marina scene layer or rendered loop',
    })
}
for (const file of readdirSync('public/fonts')
  .filter((f) => f.endsWith('.woff2'))
  .sort()) {
  const license = 'public/fonts/' + file.replace(/(-italic)?\.woff2$/, '-license.txt')
  assert.ok(existsSync(license))
  record('public/fonts/' + file, {
    source: file.startsWith('noto-')
      ? 'Supplied with project'
      : 'https://www.npmjs.com/package/@fontsource-variable/' +
        file.replace(/(-italic)?\.woff2$/, '') +
        '/v/5.3.2',
    author: read(license).split('\n')[0],
    license: 'OFL 1.1',
    licensePath: license,
    ...(file.startsWith('source-serif')
      ? { changes: 'Pinned weight at 400, retained variable optical sizing.' }
      : {}),
  })
}
for (const file of [
  'public/mark.svg',
  'public/mark-192.png',
  'public/mark-512.png',
  'src/cinema/scene.js',
  'src/cinema/flight.js',
])
  record(file, {
    source: 'Original project work',
    license: 'Project terms',
    artificial: file.startsWith('src/'),
  })
for (const [id, photo] of Object.entries(frames)) {
  for (const suffix of [
    '.webp',
    '-screen.webp',
    '.bin',
    '.mp4',
    ...(id === 'ripon' ? [] : ['-mask.png', '-screen-mask.png', '-sky.webp']),
  ]) {
    const { width, height, ...rights } = photo
    const image = suffix === '.webp'
    const screen = suffix === '-screen.webp'
    const path = (suffix === '.mp4' ? 'public/video/' : 'public/scenes/cinema/') + id + suffix
    if (image) {
      const buf = readFileSync(path)
      assert.equal(buf.readUInt16LE(26), width, id)
      assert.equal(buf.readUInt16LE(28), height, id)
    }
    record(path, {
      ...rights,
      acquired: checked,
      artificial: !image && !screen,
      ...(screen ? { width: 1440, height: Math.round((height * 1440) / width) } : {}),
      ...(image ? { width, height } : {}),
      changes:
        suffix === '.mp4'
          ? 'Eight-second muted H.264 rendering at 1280 × 720, 24 fps. See scripts/media/city-film.mjs.'
          : screen
            ? 'Resized photographic texture, 1440px WebP q87. See scripts/media/film-plates.sh.'
            : image
              ? 'Photographic texture, WebP q90. Rendered with estimated depth and optional dusk lighting.'
              : 'Derived relief, skyline mask or reconstructed sky. See scripts/media/cinema-depth.py.',
    })
  }
}
record('src/map/city-outline.json', {
  source: 'Supplied GeoJSON, exact extract date unknown',
  author: 'OpenStreetMap contributors',
  license: 'ODbL 1.0',
  url: 'https://www.openstreetmap.org/copyright',
})
const streets = JSON.parse(read('data/streets.json'))
record('public/routes/stops.json', {
  source: streets.source,
  author: streets.credit,
  license: streets.license,
  acquired: streets.processed,
  changes: 'Named bus stops, station midpoints and partial bus route references. See scripts/data/stops.py.',
})
for (const mode of ['rail', 'bus']) {
  const path = 'public/routes/' + mode + '.bin'
  const feed = JSON.parse(gunzipSync(readFileSync(path)))
  record(path, {
    source: feed.source,
    author: feed.credit,
    license: feed.license,
    acquired: '2026-12-29',
    inputHash: feed.sha256,
    changes: 'Dated stop and service index · scripts/data/transit.py',
  })
}
for (const mode of ['walk', 'drive', 'cycle'])
  record('public/routes/' + mode + '.bin', {
    source: streets.source,
    author: streets.credit,
    license: streets.license,
    acquired: streets.processed,
    changes: 'Regional street graph with estimated costs. See scripts/data/mobility.py',
    originalHash: streets.networks[mode].sha256,
  })
const historic = JSON.parse(read('data/historical-map.json'))
record('public/images/art/madras-1914.webp', { ...historic, originalHash: historic.sha256 })
const alignment = JSON.parse(read('data/alignment.json'))
record('public/routes/madras.bin', {
  source: alignment.source,
  author: alignment.credit,
  license: alignment.license,
  acquired: alignment.processed,
  changes:
    'Selected roads and rail, bundled OSM coastline and rivers. See scripts/data/alignment.py and data/alignment.json.',
  originalHash: alignment.sha256,
})
const file = 'data/assets.json'
if (process.argv.includes('--check'))
  assert.deepEqual(JSON.parse(JSON.stringify(records)), JSON.parse(read(file)))
else write(file, records)
console.log(records.length + ' checksummed assets')
