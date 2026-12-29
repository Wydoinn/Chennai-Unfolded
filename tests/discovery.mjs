import '../scripts/results.mjs'
import { chromium, firefox, webkit } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { startServer } from './server.mjs'

const server = process.env.BASE ? null : await startServer()
const base = process.env.BASE || server.base
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    const errors = []
    try {
      const ctx = await browser.newContext({
        viewport: { width: 360, height: 785 },
        reducedMotion: 'reduce',
        serviceWorkers: engine === chromium ? 'allow' : 'block',
      })
      const p = await ctx.newPage()
      p.on('pageerror', (e) => errors.push(e.message))
      p.setDefaultTimeout(9000)
      await p.addInitScript(() => localStorage.setItem('scape:lite', 'true'))
      const fit = async (label) => {
        await p.evaluate(() => document.fonts.ready)
        const extra = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        assert.ok(extra <= 1, label + ' overflow ' + extra)
      }
      async function scan(label) {
        if (engine !== chromium) return
        const report = await new AxeBuilder({ page: p })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze()
        for (const v of report.violations)
          errors.push([label, v.id, v.nodes[0].target, v.nodes[0].failureSummary])
      }
      await p.goto(base + '?view=atlas&district=mylapore')
      await p.waitForSelector('.field-intro')
      await p.click('.field-intro summary')
      await fit('district')
      await p.screenshot({ path: 'test-results/district-' + engine.name() + '.jpg' })
      await scan('district')
      await p.click('.discover > .fold:first-of-type summary')
      await p.click('.discover > .fold [data-action=clear]')
      await p.click('.discover > .fold:first-of-type summary')
      await p.check('[value=wheelchair]')
      assert.equal(await p.locator('#results [data-story=library]').count(), 1)
      await p.click('.result-tools [data-nav=map]')
      await p.waitForSelector('.local')
      assert.equal(await p.locator('.local [data-select]').count(), 2)
      await p.goto(base + '?view=atlas&section=metro')
      for (const [key, count] of [
        ['parking', 38],
        ['toilets', 2],
        ['liftEntrance', 47],
      ]) {
        await p.selectOption('#facility', key)
        assert.equal(await p.locator('#results [data-story]').count(), count)
      }
      await p.click('#results [data-story=metro-chennai-central]')
      assert.match(await p.textContent('#modal'), /B2/)
      await p.goto(base + '?view=atlas&collection=cinema')
      await p.waitForSelector('.field-intro')
      await p.click('#results [data-story=avm]')
      assert.match(await p.textContent('#modal figcaption'), /Studio grounds/)
      await p.locator('#modal details').first().locator('summary').click()
      await p.locator('#modal details').nth(1).locator('summary').click()
      await p.fill('#list-form input', 'Weekend')
      await p.click('#list-form button')
      assert.match(await p.textContent('#feedback'), /Saved/)
      await p.locator('#modal details').nth(2).locator('summary').click()
      await p.fill('#modal [name=evidence]', 'https://www.avm.in/avm-heritage-museum')
      await p.fill('#modal [name=detail]', 'Please check the advertised holiday closure.')
      await p.click('#modal [data-proposal] button')
      await p.waitForSelector('a[download="chennai-suggestion.json"]')
      async function download(selector) {
        const [file] = await Promise.all([p.waitForEvent('download'), p.click(selector)])
        return readFile(await file.path(), 'utf8')
      }
      const suggestion = JSON.parse(await download('a[download="chennai-suggestion.json"]'))
      assert.equal(suggestion.place, 'avm')
      assert.equal(suggestion.evidence, 'https://www.avm.in/avm-heritage-museum')
      await scan('details')
      await fit('story')
      await p.keyboard.press('Escape')
      await p.goto(base + '?view=saved')
      await p.click('#personal summary')
      assert.match(await p.textContent('#personal'), /Weekend/)
      assert.ok((await p.getAttribute('#personal [data-nav=map]', 'href')).endsWith('pins=avm'))
      const backup = await download('[data-action=export-data]')
      assert.deepEqual(JSON.parse(backup).lists, [{ title: 'Weekend', ids: ['avm'] }])
      await p.click('#personal [data-unlist]')
      await p.setInputFiles('#import-data', {
        name: 'backup.json',
        mimeType: 'application/json',
        buffer: Buffer.from(backup),
      })
      await p.waitForSelector('#personal [data-story=avm]', { state: 'attached' })
      if (engine === chromium) {
        await p.waitForFunction(() => navigator.serviceWorker.controller !== null)
        await p.click('#offline-files summary')
        await p.waitForFunction(() =>
          document.querySelector('#offline-files small').textContent.startsWith('Installed'),
        )
        await p.click('[data-offline=clear]')
        await p.waitForFunction(() =>
          document.querySelector('#offline-files small').textContent.endsWith(' 0'),
        )
      }
      await p.goto(base + '?view=plan&days=avm,croc')
      await p.click('#schedule-plan summary')
      await p.fill('[name=date]', '2027-01-04')
      await p.click('button[value=check]')
      await p.waitForSelector('#schedule-plan ol')
      assert.match(await p.textContent('#schedule-plan ol'), /Scheduled closure/)
      await p.screenshot({ path: 'test-results/plan-check-' + engine.name() + '.jpg' })
      await scan('planner')
      await p.click('button[value=new]')
      await p.waitForSelector('#schedule-plan a[data-nav=plan]')
      assert.match(await download('#schedule-plan button:has-text("Tentative calendar")'), /BEGIN:VEVENT/)
      for (const width of [320, 360, 390, 430, 768, 1024, 1440, 1600]) {
        await p.setViewportSize({ width, height: 800 })
        await fit('plan ' + width)
      }
      await p.setViewportSize({ width: 320, height: 740 })
      async function findBus() {
        await p.goto(base + '?view=atlas')
        await p.click('details[data-buses=""] summary')
        await p.fill('[data-bus-output] input', '29C')
        await p.waitForSelector('[data-bus-output] li')
        assert.match(await p.textContent('[data-bus-output] li'), /29C/)
        await fit('bus search')
      }
      await findBus()
      await p.goto(base + '?view=atlas&collection=photography')
      await p.click('.photo-trails [href*="collection=afterdark"]')
      await p.waitForSelector('.field-intro h2:has-text("Anna Salai after dark")')
      await fit('photography')
      await scan('photography')
      await p.goto(base + '?view=plan&days=panagal,natesan,pondy')
      await p.click('button[data-mode=cycle]')
      await p.waitForSelector('#road .route-note:has-text("mixed traffic")')
      assert.equal(await p.locator('#road .road-legs li').count(), 2)
      const total = (await p.locator('#road .road-legs b').allTextContents()).reduce(
        (sum, leg) => sum + Number.parseInt(leg, 10),
        0,
      )
      assert.equal(await p.textContent('#road h2'), total + ' min')
      assert.equal(await p.textContent('#road output'), total + ' min')
      await fit('cycle')
      await p.click('#road a[data-nav=map]')
      await p.waitForSelector('.route-label')
      assert.match(p.url(), /mode=cycle/)
      assert.match(await p.textContent('.route-label'), /Cycle/)
      await p.goto(base + '?view=plan&days=kapali,elliot')
      await p.click('details[data-buses] summary')
      await p.waitForSelector('[data-bus-output] a[href*="/relation/"]')
      await fit('bus connections')
      await scan('bus connections')
      await p.goto(base + '?view=history&year=7')
      await p.waitForSelector('.chapter')
      await p.click('[data-year="10"]')
      assert.match(await p.textContent('.chapter h2'), /Cinema/)
      await p.goto(base + '?view=atlas&collection=north')
      await p.click('.guide-shelf summary')
      await p.click('.discover > .fold:first-of-type summary')
      await p.click('[data-action=language]')
      await p.click('.guide-shelf summary')
      await p.click('.discover > .fold:first-of-type summary')
      for (const width of [320, 360, 390, 430, 768, 1024, 1440, 1600]) {
        await p.setViewportSize({ width, height: 800 })
        await fit('Tamil filters ' + width)
      }
      if (engine === chromium) {
        await p.waitForFunction(() => navigator.serviceWorker.controller !== null)
        const path = base + 'area/royapuram.html'
        await p.goto(path)
        await p.waitForSelector('h1')
        await ctx.setOffline(true)
        await p.goto(path)
        assert.equal(await p.textContent('h1'), 'Royapuram')
        await p.goto(base + '?view=plan')
        await p.click('#schedule-plan summary')
        await p.waitForSelector('[name=duration]')
        await p.waitForSelector('#offline-state')
        await findBus()
      }
      assert.deepEqual(errors, [])
      console.log(engine.name(), 'discovery, schedule, Tamil reflow and corrections passed')
    } finally {
      await browser.close()
    }
  }
} finally {
  await server?.stop()
}
