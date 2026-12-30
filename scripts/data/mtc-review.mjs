// Run manually against a saved copy of MTC's route selector. No network access in builds.
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { write, hash } from './sources.mjs'

const [, , input, checked] = process.argv
assert.ok(input && /^\d{4}-\d\d-\d\d$/.test(checked), 'Provide routewiseinfo HTML and YYYY-MM-DD')
const html = readFileSync(input)
const { document } = new JSDOM(html.toString()).window
const selector = document.querySelector('select#selroute')
assert.ok(selector, 'Missing MTC route selector')
const listed = new Set()
for (const option of selector.options) {
  const label = option.textContent.trim()
  // The --Route-- prompt has a numeric value of 1.
  if (!label || label.startsWith('--')) continue
  assert.equal(option.value.trim(), label)
  listed.add(label)
}
const db = JSON.parse(gunzipSync(readFileSync('public/routes/bus.bin')))
const codes = new Set(db.variants.map((r) => r[1]))
const timetableOnly = [...codes].filter((code) => !listed.has(code)).sort()
const missing = [...listed].filter((code) => !codes.has(code)).sort()
const matched = codes.size - timetableOnly.length
assert.ok(matched > codes.size / 2, 'Route list looks incomplete. Review the saved page.')
const report = {
  source: 'https://mtcbus.tn.gov.in/Home/routewiseinfo',
  checked,
  sourceHash: hash(html),
  feedHash: db.sha256,
  listed: listed.size,
  matched,
  missing,
  timetableOnly,
}
console.log({ listed: listed.size, matched, missing, timetableOnly: timetableOnly.length })
write('data/mtc-route-review.json', report)
