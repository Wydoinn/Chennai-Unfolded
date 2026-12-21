import { wiki, headers, hash, write } from './sources.mjs'
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

const { query } = await wiki('commons.wikimedia.org', {
  action: 'query',
  titles: 'File:Madras 1914.jpg',
  prop: 'imageinfo',
  iiprop: 'extmetadata|url|size|mime',
  iiextmetadatafilter: 'LicenseShortName|Artist|DateTimeOriginal|Restrictions',
})
const info = Object.values(query.pages)[0].imageinfo[0]
const meta = info.extmetadata
assert.equal(meta.LicenseShortName.value, 'Public domain')
assert.match(meta.Artist.value, /Wagner &amp; Debes/)
assert.equal(meta.DateTimeOriginal.value, '1914')
assert.ok(!meta.Restrictions?.value)
assert.equal(info.mime, 'image/jpeg')
assert.equal(info.width, 1432)
assert.equal(info.height, 2380)
assert.equal(info.size, 5152140)
const url = new URL(info.url)
assert.equal(url.origin + url.pathname, 'https://upload.wikimedia.org/wikipedia/commons/4/46/Madras_1914.jpg')
const original = '.cache/madras-1914.jpg'
const output = '.cache/madras-1914.webp'
if (!existsSync(original) || process.env.REFRESH) {
  const response = await fetch(url, { headers, redirect: 'error', signal: AbortSignal.timeout(25000) })
  assert.ok(response.ok && response.headers.get('content-type').startsWith('image/jpeg'))
  const bytes = Buffer.from(await response.arrayBuffer())
  assert.equal(bytes.length, info.size)
  assert.equal(bytes.readUInt16BE(), 0xffd8)
  writeFileSync(original, bytes)
}
const raw = readFileSync(original)
assert.equal(raw.length, info.size)
execFileSync('cwebp', ['-quiet', '-q', '88', '-m', '6', original, '-o', output])
const file = readFileSync(output)
const item = {
  source: 'https://commons.wikimedia.org/wiki/File:Madras_1914.jpg',
  download: info.url,
  author: 'Wagner & Debes',
  publication: 'Karl Baedeker, Indien: Handbuch für Reisende, Leipzig',
  year: 1914,
  license: 'Public domain',
  licenseUrl: 'https://creativecommons.org/publicdomain/mark/1.0/',
  width: info.width,
  height: info.height,
  acquired: new Date().toISOString().slice(0, 10),
  downloadHash: hash(raw),
  sha256: hash(file),
  changes: 'Full sheet converted to WebP q88. Approximate alignment in the viewer.',
}
console.log(item)
if (process.argv.includes('--publish-local')) {
  copyFileSync(output, 'public/images/art/madras-1914.webp')
  write('data/historical-map.json', item)
}
