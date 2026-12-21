import { read, batches, wiki, write, headers, hash } from './sources.mjs'
import { existsSync, writeFileSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
const base = JSON.parse(read('src/catalog/photos.json'))
const rows = JSON.parse(read('.cache/discovered.json'))
// Preserve the reviewed Commons files, even if the article's lead image changes.
const selected = new Set(read('data/photos.txt').split(/\s+/))
const previous = JSON.parse(read('src/catalog/extra-photos.json'))
const queue = rows
  .filter((e) => base[e.id] || selected.has(e.id))
  .map((e) => {
    const current = base[e.id] || previous[e.id]
    return [e.id, current ? decodeURIComponent(current.source.split('File:')[1]) : e.image]
  })
  .filter(([, name]) => name && /\.jpe?g$/i.test(name))
const found = {}
const clean = (s) =>
  s
    ?.replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
const simple = (s) => decodeURIComponent(s).replace(/_/g, ' ').toLowerCase()
await batches(
  queue,
  async (group) => {
    const { query } = await wiki('commons.wikimedia.org', {
      action: 'query',
      titles: group.map(([, name]) => 'File:' + name).join('|'),
      prop: 'imageinfo',
      iiprop: 'extmetadata|url|size|mime',
      iiurlwidth: '1280',
      iiextmetadatafilter:
        'LicenseShortName|Artist|DateTimeOriginal|LicenseUrl|AttributionRequired|Restrictions|Attribution',
    })
    for (const [id, name] of group) {
      const info = Object.values(query.pages).find((p) => simple(p.title) === simple('File:' + name))
        ?.imageinfo?.[0]
      if (!info) {
        console.log(id, 'missing')
        continue
      }
      const value = (key) => clean(info.extmetadata[key]?.value)
      const author = value('Attribution') || value('Artist'),
        license = value('LicenseShortName'),
        date = value('DateTimeOriginal')?.match(/\d{4}-\d{2}-\d{2}/)?.[0] || null
      const licenseUrl = value('LicenseUrl')?.replace('http:', 'https:')
      console.log(id, author, license, licenseUrl, date, value('Restrictions') || '')
      if (
        !author ||
        author.length > 95 ||
        value('Restrictions') ||
        !/^CC (BY(-SA)? [234]\.0|BY(-SA)? 2\.5)$|^CC0$/.test(license) ||
        !/^https:\/\/creativecommons\.org\//.test(licenseUrl) ||
        info.mime !== 'image/jpeg'
      )
        continue
      const url = info.thumburl || info.url
      if (
        !/^https:\/\/(thumb|upload)\.wikimedia\.org\//.test(url) ||
        !info.descriptionurl.startsWith('https://commons.wikimedia.org/')
      )
        continue
      found[id] = {
        source: info.descriptionurl.split('?')[0],
        author,
        license,
        licenseUrl,
        date: date && Number(date.slice(0, 4)) >= 1800 ? date : null,
        url,
        width: info.thumbwidth || info.width,
        height: info.thumbheight || info.height,
      }
    }
  },
  8,
)
write('.cache/photos.json', found)
if (!process.argv.includes('--download')) process.exit()
const output = {}
for (const id of selected) {
  const item = found[id]
  if (!item || base[id]) throw Error('Review metadata for ' + id)
  const raw = '.cache/' + hash(item.url) + '.jpg',
    path = '.cache/atlas-' + id + '.webp'
  if (!existsSync(raw)) {
    await delay(1500)
    const response = await fetch(item.url, { headers, redirect: 'error', signal: AbortSignal.timeout(30000) })
    if (!response.ok || response.headers.get('content-type')?.split(';')[0] !== 'image/jpeg')
      throw Error(id + ': HTTP ' + response.status)
    const bytes = Buffer.from(await response.arrayBuffer())
    if (bytes.length > 12000000 || bytes.readUInt16BE() !== 0xffd8) throw Error(id)
    writeFileSync(raw, bytes)
  }
  execFileSync('cwebp', ['-quiet', '-q', '82', raw, '-o', path])
  const buf = readFileSync(path)
  if (buf.toString('ascii', 8, 16) !== 'WEBPVP8 ') throw Error('Invalid ' + id)
  item.width = buf.readUInt16LE(26)
  item.height = buf.readUInt16LE(28)
  if (item.width < 300 || item.width > 2000 || !item.height || item.height > 3500)
    throw Error('Dimensions ' + id)
  output[id] = { ...item, sha256: hash(buf), acquired: new Date().toISOString().slice(0, 10) }
  write('.cache/imported.json', output)
}
