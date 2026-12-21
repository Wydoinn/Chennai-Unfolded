import '../scripts/results.mjs'
// Change the deployed files under an installed guide without changing origin,
// closing the tab, or clearing browser storage.
import { build, preview } from 'vite'
import { chromium, webkit } from 'playwright'
import { mkdtemp, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { places } from '../src/catalog/content.js'

process.env.CITY_UPDATES = 'off'
const report = []
for (const engine of [chromium, webkit]) {
  const dir = await mkdtemp(join(tmpdir(), 'chennai-map-update-'))
  const site = join(dir, 'site')
  const next = join(dir, 'next')
  const config = { base: '/guide/', logLevel: 'error' }
  let server, browser
  try {
    // Two real builds with different entry and map chunk URLs.
    for (const [outDir, flag] of [
      [site, 'off'],
      [next, 'on'],
    ]) {
      process.env.VITE_WEATHER = flag
      await build({ ...config, build: { outDir } })
    }
    server = await preview({ ...config, build: { outDir: site }, preview: { host: '127.0.0.1', port: 0 } })
    const base = 'http://127.0.0.1:' + server.httpServer.address().port + '/guide/'
    browser = await engine.launch(engine === chromium ? { args: ['--enable-unsafe-swiftshader'] } : {})
    const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1420, height: 844 } })
    page.setDefaultTimeout(20000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400 && r.url().startsWith(base + 'assets/')) errors.push(r.url())
    })
    const entry = () => page.getAttribute('script[type=module][src]', 'src')
    await page.goto(base)
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    const first = await entry()
    await page.evaluate(() => localStorage.setItem('scape:saved', '["marina"]'))
    await rename(site, join(dir, 'previous'))
    await rename(next, site)
    // Opening the map for the first time must still work from the previous
    // installation, even though the server has removed its hashed scripts.
    await page.click('[data-nav=tour][href*="trip=0"]')
    await page.waitForSelector('.pin.chosen')
    assert.equal(await page.textContent('.counter'), '1 / 4')
    assert.equal(await entry(), first)
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready
      void reg.update()
    })
    await page.waitForFunction((old) => {
      const script = document.querySelector('script[type=module][src]')
      return script && script.getAttribute('src') !== old && document.querySelector('.end-flight')
    }, first)
    await page.waitForSelector('.pin.chosen')
    assert.equal(await page.textContent('.counter'), '1 / 4')
    await page.click('.map-back')
    await page.waitForSelector('.map-fly')
    assert.equal(await page.textContent('.open-directory b'), String(places.length))
    assert.equal(await page.evaluate(() => localStorage.getItem('scape:saved')), '["marina"]')
    await page.context().setOffline(true)
    await page.goto(base + '?view=tour&trip=0')
    await page.waitForSelector('.local')
    await page.click('.end-flight')
    await page.waitForSelector('#map-category')
    await page.waitForSelector('.local')
    assert.equal(await page.locator('.local [data-select]').count(), places.length)
    assert.deepEqual(errors, [])
    const result =
      engine.name() +
      ' · map opened across a deployment, updated in place, preserved saves and exited to ' +
      places.length +
      ' places online and offline'
    report.push(result)
    console.log(result)
  } finally {
    await browser?.close()
    await server?.close()
    await rm(dir, { recursive: true, force: true })
  }
}
await writeFile('test-results/map-update.json', JSON.stringify(report, null, 2) + '\n')
