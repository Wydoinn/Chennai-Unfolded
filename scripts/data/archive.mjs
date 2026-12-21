import { wiki, headers, hash, write } from './sources.mjs'
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const source = 'https://commons.wikimedia.org/wiki/File:The_Central_Station,_Chennai.jpeg'
const { query } = await wiki('commons.wikimedia.org', {
  action: 'query',
  titles: 'File:The Central Station, Chennai.jpeg',
  prop: 'imageinfo',
  iiprop: 'extmetadata|url|size|mime',
  iiextmetadatafilter: 'LicenseShortName|Artist|DateTimeOriginal|Restrictions',
})
const info = Object.values(query.pages)[0].imageinfo[0]
console.log(info.extmetadata)
assert.equal(info.extmetadata.LicenseShortName.value, 'Public domain')
assert.ok(
  !info.extmetadata.Restrictions?.value &&
    info.url.startsWith('https://upload.wikimedia.org/wikipedia/commons/'),
)
assert.equal(info.width, 597)
assert.equal(info.height, 408)
const res = await fetch(info.url, { headers, redirect: 'error', signal: AbortSignal.timeout(13000) })
assert.ok(res.ok && res.headers.get('content-type').includes('image/jpeg'))
const data = Buffer.from(await res.arrayBuffer())
assert.ok(data.length < 250000 && data.readUInt16BE() === 0xffd8)
writeFileSync('.cache/central-1905.jpg', data)
execFileSync('cwebp', ['-quiet', '-q', '90', '.cache/central-1905.jpg', '-o', '.cache/central-1905.webp'])
const sha256 = hash(readFileSync('.cache/central-1905.webp'))
if (process.argv.includes('--publish-local')) {
  copyFileSync('.cache/central-1905.webp', 'public/images/art/central-1905.webp')
  write('data/archive.json', {
    source,
    download: info.url,
    sha256,
    author: 'India Illustrated',
    year: 1905,
    credit: 'Courtesy of Special Collections, University of Houston Libraries.',
    acquired: new Date().toISOString().slice(0, 10),
    license: 'Public domain',
    changes: 'JPEG converted to WebP at quality 90',
  })
}
