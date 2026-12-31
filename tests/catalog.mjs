import { chooseFilter, loadResults } from './discover-helpers.mjs'
import '../scripts/results.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { network } from '../src/planner/streets.js'
import { places, gallery } from '../src/catalog/content.js'

const base = process.env.BASE || 'http://127.0.0.1:4173/'
const report = { connectivity: {}, stories: {}, errors: [] }
// All anchors must be able to reach a common node and be reachable from it.
// This tests every possible endpoint pair without generating thousands of routes.
for (const mode of ['walk', 'drive', 'cycle']) {
  const source = JSON.parse(gunzipSync(readFileSync('public/routes/' + mode + '.bin')).toString())
  const { graph, anchors } = network(source, mode)
  for (const reverse of [false, true]) {
    const adj = graph.map(() => [])
    for (const [a, b] of source.edges) adj[reverse ? b : a].push(reverse ? a : b)
    const pending = [anchors.central[0]],
      seen = new Set(pending)
    while (pending.length) {
      const i = pending.pop()
      for (const dest of adj[i]) {
        if (!seen.has(dest)) {
          pending.push(dest)
          seen.add(dest)
        }
      }
    }
    for (const [id, [node]] of Object.entries(anchors)) assert.ok(seen.has(node), mode + ' ' + id)
  }
  report.connectivity[mode] = { anchors: Object.keys(anchors).length, bidirectionallyReachable: true }
}
const b = await chromium.launch()
try {
  const context = await b.newContext({ viewport: { width: 320, height: 700 }, reducedMotion: 'reduce' })
  const p = await context.newPage()
  p.on('pageerror', (e) => report.errors.push(e.message))
  await p.addInitScript(() => localStorage.setItem('scape:lite', 'true'))
  await p.goto(base)
  await p.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 30000 })
  await context.setOffline(true)
  await p.goto(base + '?view=atlas')
  await p.waitForSelector('#results .card')
  const destinations = places.filter((p) => !['metro', 'transit'].includes(p.category))
  const transport = places.filter((p) => p.category === 'transit')
  for (const group of [destinations, transport]) {
    if (group === transport) await chooseFilter(p, '#category', 'transit')
    await loadResults(p, group.length)
    assert.equal(await p.locator('#results .card img').count(), group.filter((p) => p.photo).length)
    assert.equal(await p.locator('#results [data-story^=metro-]').count(), 0)
    assert.equal(await p.locator('#results .card .teaser').count(), group.filter((p) => p.photo).length)
    assert.equal(await p.locator('#results [data-story]').count(), group.length)
  }
  await p.click('[data-browse=metro]')
  await loadResults(p, 51)
  assert.equal(await p.locator('#results .tile img').count(), 51)
  await p.click('[data-action=gallery]')
  assert.match(await p.textContent('#caption'), /1 \/ 51/)
  await p.keyboard.press('Escape')
  await p.click('.network > summary')
  const strip = p.locator('.station-strip button')
  const pictured = await strip.evaluateAll((buttons) => [
    ...new Set(buttons.filter((b) => b.querySelector('img')).map((b) => b.dataset.story)),
  ])
  assert.equal(pictured.length, 51)
  await p.locator('.line-guide:not(.future) > summary').last().click()
  const entry = p.locator('.station-strip [data-story=metro-kumananchavadi]')
  await entry.scrollIntoViewIfNeeded()
  await entry.locator('img').evaluate((img) => img.decode())
  await entry.click()
  assert.match(await p.textContent('#modal .illustrated'), /Network photo/)
  await p.click('.station-lines details summary')
  await p.locator('.station-lines details img').evaluate((img) => img.decode())
  await p.keyboard.press('Escape')
  await p.click('.network > summary')
  assert.equal(await p.locator('.line-guide.future').count(), 3)
  await chooseFilter(p, '#category', 'yellow')
  assert.equal(await p.locator('#results .tile').count(), 11)
  assert.equal(await p.locator('#results .tile').last().getAttribute('data-story'), 'metro-vadapalani')
  await p.click('.tile[data-story=metro-vadapalani]')
  assert.equal(await p.locator('.station-lines > div').count(), 2)
  await p.click('.station-lines [data-story=metro-porur-junction]')
  assert.equal(await p.locator('#modal-title').textContent(), 'Porur Junction Metro')
  await p.keyboard.press('Escape')
  await chooseFilter(p, '#category', 'green')
  assert.equal(await p.locator('#results .tile').count(), 17)
  await p.click('.tile[data-story=metro-chennai-central]')
  assert.equal(await p.locator('.station-lines > div').count(), 2)
  await p.click('.station-lines [data-story=metro-egmore]')
  assert.equal(await p.locator('#modal-title').textContent(), 'Egmore Metro')
  await p.keyboard.press('Escape')
  await p.click('[data-browse=places]')
  await chooseFilter(p, '#category', 'markets')
  await p.click('.tile[data-story=burma]')
  assert.match(await p.textContent('#modal .illustrated'), /illustration/)
  await p.keyboard.press('Escape')
  for (const lang of ['en', 'ta']) {
    await p.evaluate((code) => localStorage.setItem('chennai-language', code), lang)
    await p.goto(base + '?view=map&layer=metro&place=metro-chennai-central')
    await p.waitForSelector('.map-card .listing img')
    const stationIds = places.filter((place) => place.line).map((place) => place.id)
    const previews = await p.evaluate(async (count) => {
      const seen = []
      for (let i = 0; i < count; i++) {
        const button = document.querySelector('.map-card .listing')
        const img = button.querySelector('img')
        await img.decode()
        const { x, y, width, height } = img.getBoundingClientRect()
        if (width && height && document.elementFromPoint(x + width / 2, y + height / 2) === img)
          seen.push(button.dataset.story)
        document.querySelector('[data-action=map-next]').click()
      }
      return seen
    }, stationIds.length)
    assert.deepEqual(previews.sort(), stationIds.sort(), lang + ' mobile Metro photos')
    await p.goto(base + '?view=saved')
    await p.waitForSelector('main h1')
    assert.equal(await p.getAttribute('html', 'lang'), lang)
    const results = await p.evaluate(
      async (rows) => {
        const errors = []
        let images = 0
        const check = (node, id) => {
          if (node.scrollWidth > node.clientWidth + 1)
            errors.push([id, 'overflow', node.scrollWidth - node.clientWidth])
        }
        for (const [id, name, photo] of rows) {
          history.replaceState(null, '', '?view=saved&story=' + id)
          dispatchEvent(new PopStateEvent('popstate'))
          const modal = document.querySelector('#modal')
          if (!modal.open || modal.querySelector('#modal-title')?.textContent !== name)
            errors.push([id, 'name'])
          if (modal.querySelector('[data-add]')?.dataset.add !== id) errors.push([id, 'plan'])
          if (!modal.querySelector('a[data-nav=map]')?.href.endsWith('place=' + id)) errors.push([id, 'map'])
          if (
            photo !== !!modal.querySelector('.story-image') ||
            !modal.querySelector('.pad > p')?.textContent.trim()
          )
            errors.push([id, 'no image or narrative'])
          if (id.startsWith('metro-') && !modal.querySelector('.station-lines button[data-story] img'))
            errors.push([id, 'missing connection'])
          if (photo) {
            const img = modal.querySelector('.story-image img')
            try {
              await img.decode()
              if (img.naturalWidth > 0 && img.alt) images++
            } catch {
              errors.push([id, 'photo'])
            }
          }
          await document.fonts.ready
          check(modal, id)
          check(document.documentElement, id)
        }
        document.querySelector('#modal').close()
        document.querySelector('[data-action=credits]').click()
        await document.fonts.ready
        check(document.querySelector('#modal'), 'credits')
        return { checked: rows.length, images, errors }
      },
      places.map((p) => [p.id, p[lang].name, Boolean(p.photo)]),
    )
    report.stories[lang] = results
    report.errors.push(...results.errors)
    assert.equal(results.images, gallery.length)
  }
  // Exercise both fallback directions on first visit, outside the offline cache.
  const fresh = await b.newPage({
    serviceWorkers: 'block',
    viewport: { width: 320, height: 600 },
    reducedMotion: 'reduce',
  })
  fresh.setDefaultTimeout(7000)
  fresh.on('pageerror', (e) => report.errors.push(e.message))
  await fresh.route('**/images/thumbs/rayar.webp', (r) => r.abort())
  await fresh.route('**/images/places/atlas-little-mount.webp', (r) => r.abort())
  await fresh.addInitScript(() => localStorage.setItem('chennai-language', 'ta'))
  await fresh.goto(base + '?view=atlas')
  await loadResults(fresh, destinations.length)
  const thumb = fresh.locator('.tile[data-story=rayar] img')
  await thumb.scrollIntoViewIfNeeded()
  await fresh.waitForSelector('.tile[data-story=rayar] img[data-retried]')
  await thumb.evaluate((img) => img.decode())
  assert.match(await thumb.getAttribute('src'), /atlas-rayar.webp/)
  await fresh.click('.tile[data-story=little-mount]')
  await fresh.click('#modal .story-image')
  const full = fresh.locator('#lightbox .full[data-retried]')
  await full.evaluate((img) => img.decode())
  assert.match(await full.getAttribute('src'), /thumbs\/little-mount.webp/)
  assert.match(await fresh.textContent('#caption'), /பகுதிக் காட்சி/)
  await fresh.evaluate(() => document.fonts.ready)
  assert.ok(
    await fresh
      .locator('#lightbox')
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1),
  )
  console.log(JSON.stringify(report).slice(0, 1300))
  assert.deepEqual(report.errors, [])
  writeFileSync('test-results/catalog.json', JSON.stringify(report, null, 2) + '\n')
} finally {
  await b.close()
}
