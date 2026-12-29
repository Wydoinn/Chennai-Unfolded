import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { metadata } from '../scripts/metadata.mjs'
import { hours } from '../src/catalog/visits.js'
import { places } from '../src/catalog/content.js'

test('every place has a crawlable page listed in the sitemap', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'city-seo-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  writeFileSync(join(dir, 'index.html'), readFileSync('index.html'))
  metadata(dir, { SITE_URL: 'https://example.org/guide/' })
  const sitemap = readFileSync(join(dir, 'sitemap.xml'), 'utf8')
  for (const p of places) {
    const address = `https://example.org/guide/place/${p.id}.html`
    const html = readFileSync(join(dir, 'place', p.id + '.html'), 'utf8')
    assert.ok(sitemap.includes(address), p.id)
    assert.ok(html.includes(`<link rel="canonical" href="${address}">`), p.id)
    const data = JSON.parse(/ld\+json">(.*?)<\/script>/.exec(html)[1])
    assert.equal(data.name, p.en.name)
    assert.ok(html.includes('"@type":"BreadcrumbList"'), p.id)
  }
})

test('neighbourhood pages link only to existing place pages', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'city-area-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  writeFileSync(join(dir, 'index.html'), readFileSync('index.html'))
  metadata(dir, {})
  for (const id of ['george-town', 'tiruvottiyur']) {
    const html = readFileSync(join(dir, 'area', id + '.html'), 'utf8')
    const links = [...html.matchAll(/href="\.\.\/place\/([^"]+\.html)"/g)]
    assert.ok(links.length > 3, id)
    for (const [, file] of links) assert.ok(readFileSync(join(dir, 'place', file)), file)
  }
})

test('published hours carry an official source and check date', () => {
  for (const [id, entry] of Object.entries(hours)) {
    assert.ok(
      places.some((p) => p.id === id),
      id,
    )
    assert.match(entry.source, /^https:/)
    assert.match(entry.checked, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(entry.en && entry.ta)
  }
})
