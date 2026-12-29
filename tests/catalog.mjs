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
for (const mode of ['walk', 'drive']) {
  const source = JSON.parse(gunzipSync(readFileSync('public/routes/' + mode + '.bin')).toString())
  const { graph, anchors } = network(source, mode)
  for (const reverse of [false, true]) {
    const adj = graph.map(() => [])
    for (const [a, b] of source.edges) adj[reverse ? b : a].push(reverse ? a : b)
    const pending = [anchors.marina[0]],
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
  const destinations = places.filter((p) => p.category !== 'metro')
  assert.equal(await p.locator('#results .card img').count(), destinations.filter((p) => p.photo).length)
  assert.equal(await p.locator('#results [data-story^=metro-]').count(), 0)
  assert.equal(await p.locator('#results .card .teaser').count(), destinations.filter((p) => p.photo).length)
  assert.equal(await p.locator('#results [data-story]').count(), destinations.length)
  await p.click('[data-browse=metro]')
  assert.equal(await p.locator('#results .tile img').count(), 51)
  await p.click('.network > summary')
  assert.equal(await p.locator('.line-guide.future').count(), 3)
  await p.selectOption('#category', 'yellow')
  assert.equal(await p.locator('#results .tile').count(), 11)
  assert.equal(await p.locator('#results .tile').last().getAttribute('data-story'), 'metro-vadapalani')
  await p.click('.tile[data-story=metro-vadapalani]')
  assert.equal(await p.locator('.station-lines > div').count(), 2)
  await p.click('.station-lines [data-story=metro-porur-junction]')
  assert.equal(await p.locator('#modal-title').textContent(), 'Porur Junction Metro')
  await p.keyboard.press('Escape')
  await p.selectOption('#category', 'green')
  assert.equal(await p.locator('#results .tile').count(), 17)
  await p.click('.tile[data-story=metro-chennai-central]')
  assert.equal(await p.locator('.station-lines > div').count(), 2)
  await p.click('.station-lines [data-story=metro-egmore]')
  assert.equal(await p.locator('#modal-title').textContent(), 'Egmore Metro')
  await p.keyboard.press('Escape')
  await p.click('[data-browse=places]')
  await p.selectOption('#category', 'markets')
  await p.click('.tile[data-story=burma]')
  assert.match(await p.textContent('#modal .illustrated'), /illustration/)
  await p.keyboard.press('Escape')
  for (const lang of ['en', 'ta']) {
    await p.evaluate((code) => localStorage.setItem('chennai-language', code), lang)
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
          if (id.startsWith('metro-') && !modal.querySelector('.station-lines button[data-story]'))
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
  console.log(JSON.stringify(report).slice(0, 1300))
  assert.deepEqual(report.errors, [])
  writeFileSync('test-results/catalog.json', JSON.stringify(report, null, 2) + '\n')
} finally {
  await b.close()
}
