// Run from the project root. The staging file must be reviewed before publication.
import { JSDOM } from 'jsdom'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { downloader } from '../../server/http.js'
import stations from '../../src/catalog/station-pages.json' with { type: 'json' }

const get = downloader()
const folder = process.argv[2]
const rows = {}
function extract(html, id) {
  const doc = JSDOM.fragment(html)
  const lifts = [...doc.querySelectorAll('tr')]
    .map((tr) => [...tr.querySelectorAll('td')].map((cell) => cell.textContent.trim().replace(/\s+/g, ' ')))
    .filter(([name]) => /^lift\b/i.test(name))
  const streets = lifts.filter(([, level]) => /street/i.test(level))
  if (!streets.length) throw Error('Check lift listing for ' + id)
  const codes = (value) => {
    if (!value || /^(?:-|no|n\/a)$/i.test(value)) return []
    if (value.startsWith('Main Entrance')) return ['Main']
    const list = value.match(/\b[A-E]\d?\b/g)
    if (!list) throw Error(id + ' unrecognized entrance ' + value)
    return list
  }
  const parking = [...doc.querySelectorAll('p')]
    .find((p) => /CMRL Parking\s*:/i.test(p.textContent))
    ?.textContent.split(':')[1]
    ?.trim()
  return { street: [...new Set(streets.flatMap((r) => codes(r[2])))].sort(), parking: codes(parking) }
}
for (const [id, slug] of Object.entries(stations)) {
  if (!/^[a-z0-9-]+$/.test(slug)) throw Error('Invalid station path')
  const url = 'https://chennaimetrorail.org/station-information/' + slug + '/'
  const html = folder
    ? readFileSync(join(folder, id + '.html'), 'utf8')
    : (await get({ url, format: 'html' }, {})).body
  rows[id] = extract(html, id)
}
mkdirSync('.cache', { recursive: true })
writeFileSync(
  '.cache/station-access.json',
  JSON.stringify({ checked: new Date().toISOString().slice(0, 10), rows }, null, 2) + '\n',
)
console.log('Staged station summaries', Object.keys(rows).length)
