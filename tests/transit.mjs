import { chromium, webkit, firefox } from 'playwright'
import assert from 'node:assert/strict'
import AxeBuilder from '@axe-core/playwright'
import { startServer } from './server.mjs'
const server = process.env.BASE ? null : await startServer()
const base = process.env.BASE || server.base
try {
  for (const engine of [chromium, webkit, firefox]) {
    const browser = await engine.launch()
    try {
      const ctx = await browser.newContext({
        viewport: { width: 320, height: 720 },
        reducedMotion: 'reduce',
        serviceWorkers: engine === chromium ? 'allow' : 'block',
      })
      const p = await ctx.newPage()
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      p.setDefaultTimeout(8000)
      await p.addInitScript(() => localStorage.setItem('scape:lite', 'true'))
      const fit = async () => {
        await p.evaluate(() => document.fonts.ready)
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), p.url())
      }
      const scan = async () => {
        await fit()
        if (engine !== chromium) return
        const report = await new AxeBuilder({ page: p })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()
        assert.deepEqual(
          report.violations.map((v) => [v.id, v.nodes[0].target]),
          [],
        )
      }
      await p.goto(base + '?view=atlas')
      await p.click('[data-browse=rail]')
      await p.waitForSelector('#tr-search')
      await scan()
      await p.click('.browse-bar [data-nav=map]')
      await p.waitForSelector('.local')
      assert.equal(await p.locator('.local [data-select]').count(), 105)
      assert.equal(await p.locator('.local .metro-trace').count(), 8)
      await p.click('[data-action=map-list]')
      await p.fill('#map-query', 'தாம்பரம்')
      await p.click('.map-results [data-select=TBM]')
      await p.click('.map-card [data-nav=atlas]')
      await p.waitForSelector('#transport h2:has-text("Tambaram")')
      await p.click('[data-body] details:has(.tr-board) summary')
      await p.locator('.tr-board a[href*="line="]').first().click()

      await p.waitForSelector('.tr-order')
      assert.match(await p.textContent('.tr-order'), /\d\d:\d\d/)
      await p.click('[data-browse=rail]')
      await p.fill('#tr-search', '40001')
      await p.click('[data-index] a[href*="40001_T1"]')
      await p.waitForSelector('.tr-order')
      await p.click('[data-find] summary')
      await p.fill('[name=from]', 'MSB')
      await p.fill('[name=to]', 'TBM')
      await p.click('.tr-form .primary')
      await p.waitForSelector('.tr-path')
      assert.match(await p.textContent('[data-find]'), /₹10 · First ₹80/)
      await scan()
      await p.click('[data-browse=bus]')
      await p.fill('#tr-search', '21G')
      await p.click('[data-index] a[href*="21G-335d6901d"]')
      await p.waitForSelector('.tr-order')
      assert.equal(await p.locator('.tr-order li').count(), 50)
      await p.click('[data-keep]')
      await p.click('[data-body] a[href*="21G-f4a782873"] >> nth=0')
      await p.waitForFunction(() => document.querySelectorAll('.tr-order li').length === 47)
      await p.click('[data-browse=bus]')
      await p.click('[data-kind=saved]')
      await p.click('[data-index] a[href*="21G-335d6901d"]')
      await p.waitForSelector('[data-keep][aria-pressed=true]')
      await p.click('[data-body] [data-nav=map]')
      await p.waitForSelector('.local')
      assert.equal(await p.locator('.local [data-select]').count(), 50)
      await p.click('[data-action=map-next]')
      await p.click('.map-card [data-nav=atlas]')
      await p.waitForSelector('[data-origin]')
      await p.click('[data-origin] summary')
      await p.waitForSelector('[data-origin] .tr-note')
      await fit()
      await p.click('[data-action=language]')
      await p.waitForSelector('html[lang=ta] #transport h2')
      await scan()
      await p.goto(base + '?view=plan&days=central,marina')
      await p.click('details[data-transit=bus] summary')
      await p.waitForSelector('[data-transit=bus] .tr-item')
      await fit()
      if (engine === chromium) {
        await p.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 25000 })
        await ctx.setOffline(true)
        await p.goto(base + '?view=atlas&section=bus&from=S00045&to=SM9991')
        await p.waitForSelector('.tr-path')
        await p.goto(base + '?view=map&layer=rail&line=mrts')
        await p.waitForSelector('.local')
        assert.equal(await p.locator('.local [data-select]').count(), 20)
      }
      assert.deepEqual(errors, [])
      console.log(engine.name(), 'rail, bus, Tamil, maps, saved patterns and itinerary passed')
    } finally {
      await browser.close()
    }
  }
} finally {
  await server?.stop()
}
