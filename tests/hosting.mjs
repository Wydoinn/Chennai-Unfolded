import { areas } from '../src/catalog/neighbourhoods.js'
import { collections } from '../src/catalog/guides.js'
import { guides } from '../src/catalog/guides.js'
import { build, preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { places } from '../src/catalog/content.js'

// Exercise a second configuration without touching the ordinary production preview.
process.env.SITE_URL = 'https://example.org/guide/'
process.env.VITE_WEATHER = 'off'
process.env.VITE_UPDATES = 'off'
process.env.CITY_UPDATES = 'off'
const outDir = await mkdtemp(join(tmpdir(), 'chennai-unfolded-hosting-'))
const config = { build: { outDir }, logLevel: 'error' }
let server, browser
try {
  await build(config)
  const sitemap = await readFile(outDir + '/sitemap.xml', 'utf8')
  assert.equal(
    sitemap.match(/<loc>/g)?.length,
    places.length + guides.length + 5 + areas.length + Object.keys(collections).length,
  )
  for (const g of guides) assert.ok(sitemap.includes('?view=walk&amp;guide=' + g.image))
  assert.ok(sitemap.includes('https://example.org/guide/place/marina.html'))
  server = await preview({
    ...config,
    base: '/guide/',
    preview: { host: '127.0.0.1', port: 0 },
  })
  const base = 'http://127.0.0.1:' + server.httpServer.address().port + '/guide/'
  browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const errors = []
  const external = new Set()
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (request) => {
    if (request.url().startsWith('http') && !request.url().startsWith(base)) external.add(request.url())
  })
  await page.goto(base + 'places.html')
  assert.equal(await page.title(), 'Place index - Chennai Unfolded')
  await page.evaluate(async () => {
    await caches.open('chennai-scape:/guide/:previous')
    await caches.open('chennai-ula:/guide/:previous')
    await caches.open('chennai-scape:/other/:previous')
    localStorage.setItem('scape:saved', JSON.stringify(['marina']))
  })
  const response = await page.goto(base + '?view=live')
  assert.equal(response.status(), 200)
  assert.match(response.headers()['content-security-policy'], /frame-ancestors 'none'/)
  assert.equal(
    await page.locator('[property="og:image"]').getAttribute('content'),
    'https://example.org/guide/images/art/marina.webp',
  )
  await page.waitForSelector('[data-live]')
  assert.equal(await page.title(), 'Chennai Unfolded - Live')
  assert.equal(
    await page.getAttribute('[property="og:title"]', 'content'),
    'Chennai Unfolded - A City Beyond the Map',
  )
  assert.equal(
    JSON.parse(await page.textContent('script[type="application/ld+json"]')).name,
    'Chennai Unfolded',
  )
  const manifest = await page.evaluate(async () => (await fetch('./manifest.webmanifest')).json())
  assert.equal(manifest.name, 'Chennai Unfolded')
  assert.equal(manifest.short_name, 'Chennai Unfolded')
  assert.ok(await page.locator('header .saved.marked').count())
  assert.deepEqual(await page.locator('[data-live]').allTextContents(), ['Disabled', 'Disabled'])
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 20000 })
  assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.ready).scope), base)
  const cachesAfterUpgrade = await page.evaluate(() => caches.keys())
  assert.ok(cachesAfterUpgrade.some((key) => key.startsWith('chennai-unfolded:/guide/:')))
  assert.ok(cachesAfterUpgrade.includes('chennai-scape:/other/:previous'))
  assert.ok(!cachesAfterUpgrade.includes('chennai-scape:/guide/:previous'))
  assert.ok(!cachesAfterUpgrade.includes('chennai-ula:/guide/:previous'))
  await page.context().setOffline(true)
  await page.goto(base + 'places.html')
  assert.equal(await page.locator('main li').count(), places.length)
  assert.equal(await page.locator('main').evaluate((el) => getComputedStyle(el).maxWidth), '672px')
  await page.locator('[href$="story=marina"]').click()
  await page.waitForSelector('#modal[open] [data-add=marina]')
  assert.deepEqual([...external], [])
  assert.deepEqual(errors, [])
  console.log(
    'Subdirectory preview passed. Checked disabled services, CSP, sitemap, social image, worker scope, offline index and story link.',
  )
} finally {
  try {
    await Promise.all([browser?.close(), server?.close()])
  } finally {
    await rm(outDir, { recursive: true, force: true })
  }
}
