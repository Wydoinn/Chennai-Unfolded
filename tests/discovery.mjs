import { chooseFilter, loadResults, openFilters, applyFilters } from './discover-helpers.mjs'
import '../scripts/results.mjs'
import { chromium, firefox, webkit } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { places } from '../src/catalog/content.js'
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
      await p.goto(base + '?view=atlas')
      await p.waitForSelector('[data-action=show-more]')
      await p.evaluate(() => document.fonts.ready)
      const cards = p.locator('#results .tile')
      assert.equal(await cards.count(), 24)
      const map = await p.getAttribute('.result-tools [data-nav=map]', 'href')
      const destinations = places.filter((p) => !['metro', 'transit'].includes(p.category))
      const pins = new URL(map, base).searchParams.get('pins').split(',')
      assert.deepEqual(
        pins,
        destinations.map((p) => p.id),
      )
      assert.equal(pins.length, 112)
      await p.click('[data-action=gallery]')
      assert.match(await p.textContent('#caption'), /1 \/ 112/)
      await p.keyboard.press('Escape')
      const more = p.locator('[data-action=show-more]')
      await more.evaluate((el) => el.scrollIntoView({ block: 'center' }))
      await more.focus()
      const scroll = await p.evaluate(() => scrollY)
      await p.keyboard.press('Enter')
      assert.equal(await cards.count(), 48)
      assert.ok(Math.abs(scroll - (await p.evaluate(() => scrollY))) <= 1)
      assert.ok(await cards.nth(24).evaluate((el) => el === document.activeElement))
      assert.ok(
        await p.evaluate(
          () =>
            document.querySelector('.filters').getBoundingClientRect().top >=
            document.querySelector('header').getBoundingClientRect().bottom - 1,
        ),
      )
      // Activate the focused tile directly. A pointer click can first auto-scroll it into view.
      await p.keyboard.press('Enter')
      await p.waitForSelector('#modal[open]')
      await p.keyboard.press('Escape')
      assert.ok(await cards.nth(24).evaluate((el) => el === document.activeElement))
      assert.ok(Math.abs(scroll - (await p.evaluate(() => scrollY))) <= 1)
      await p.keyboard.press('Enter')
      await p.click('#modal .primary[data-nav=map]')
      await p.waitForSelector('.local')
      await p.goBack()
      assert.equal(await cards.count(), 48)
      assert.ok(Math.abs(scroll - (await p.evaluate(() => scrollY))) <= 1)
      await openFilters(p)
      await applyFilters(p)
      assert.equal(await cards.count(), 48)
      assert.ok(Math.abs(scroll - (await p.evaluate(() => scrollY))) <= 1)
      await p.fill('#filter', 'marina')
      assert.ok(await p.locator('#results [data-story=marina]').isVisible())
      await p.fill('#filter', '')
      assert.equal(await cards.count(), 24)
      await p.click('[data-action=list]')
      await loadResults(p, destinations.length)
      await p.fill('#filter', 'Sholinganallur')
      assert.equal(await p.locator('#results [data-story=sholinganallur-bus]').count(), 0)
      await p.fill('#filter', 'CMBT')
      assert.equal(await p.locator('#results [data-story=bus]').count(), 1)
      await p.fill('#filter', '')
      await chooseFilter(p, '#category', 'transit')
      await loadResults(p, 31)
      const stations = await p
        .locator('#results .directory .listing')
        .evaluateAll((nodes) => nodes.map((n) => n.dataset.story))
      assert.deepEqual(
        stations,
        places.filter((p) => p.category === 'transit').map((p) => p.id),
      )
      assert.equal(new Set([...pins, ...stations]).size, 143)
      await p.click('[data-remove-filter=category]')
      await chooseFilter(p, '#category', 'coast')
      await p.click('[data-remove-filter=category]')
      assert.equal(await p.locator('#results .directory .listing').count(), 24)
      await chooseFilter(p, '#area', 'Mylapore')
      const localCount = await p.locator('#results .directory .listing').count()
      assert.ok(localCount > 0)
      await p.click('[data-action=language]')
      assert.equal(await p.locator('#results .directory .listing').count(), localCount)
      assert.equal(await p.locator('[data-remove-filter=area]').count(), 1)
      await p.click('[data-action=language]')
      await p.goto(base + '?view=atlas&district=mylapore')
      await p.waitForSelector('.field-intro')
      await p.click('.field-intro summary')
      await fit('district')
      await p.screenshot({ path: 'test-results/district-' + engine.name() + '.jpg' })
      await scan('district')
      await openFilters(p)
      await p.click('[data-reset-filters]')
      await applyFilters(p)
      assert.equal(new URL(p.url()).searchParams.has('district'), false)
      assert.equal(await p.locator('#results .tile').count(), 24)
      await openFilters(p)
      await p.check('[value=wheelchair]')
      assert.equal(await p.textContent('.filter-actions .primary'), 'Show 2 places')
      await scan('filters')
      await applyFilters(p)
      assert.equal(await p.textContent('#filter-count'), '1')
      await openFilters(p)
      await p.uncheck('[value=wheelchair]')
      await p.keyboard.press('Escape')
      assert.equal(await p.evaluate(() => document.activeElement.dataset.action), 'filters')
      assert.equal(await p.locator('#results .tile').count(), 2)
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
        await chooseFilter(p, '#facility', key)
        await loadResults(p, count)
        assert.equal(await p.locator('#results [data-story]').count(), count)
      }
      await p.click('#results [data-story=metro-chennai-central]')
      assert.match(await p.textContent('#modal'), /B2/)
      await p.goto(base + '?view=atlas&collection=cinema')
      await p.waitForSelector('.field-intro')
      await p.click('#results [data-story=avm]')
      assert.match(await p.textContent('#modal figcaption'), /Studio grounds/)
      assert.match(await p.getAttribute('.story-image', 'aria-label'), /Studio grounds/)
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
      await p.waitForSelector('[data-mode=cycle] b:has-text("min")')
      const cycleTime = await p.textContent('[data-mode=cycle] b')
      await p.click('button[data-mode=cycle]')
      await p.waitForSelector('#road .route-note:has-text("mixed traffic")')
      assert.equal(await p.locator('#road .road-legs li').count(), 2)
      const total = (await p.locator('#road .road-legs b').allTextContents()).reduce(
        (sum, leg) => sum + Number.parseInt(leg, 10),
        0,
      )
      assert.equal(await p.textContent('#road h2'), total + ' min')
      assert.equal(await p.textContent('#road output'), total + ' min')
      assert.equal(cycleTime, total + ' min')
      assert.ok((await p.locator('#stop-minutes').boundingBox()).height >= 44)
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
      const activeYear = p.locator('.years [aria-pressed=true]')
      assert.equal(await activeYear.innerText(), '1856')
      await activeYear.press('End')
      assert.equal(await p.locator('.years :focus').innerText(), '2025')
      await p.keyboard.press('ArrowLeft')
      assert.equal(await p.locator('.years :focus').innerText(), '2023')
      await p.click('[data-year="10"]')
      assert.match(await p.textContent('.chapter h2'), /Cinema/)
      await p.goto(base + '?view=atlas&collection=north')
      await p.click('.guide-shelf summary')
      await openFilters(p)
      await p.keyboard.press('Escape')
      await p.click('[data-action=language]')
      await p.click('.guide-shelf summary')
      await openFilters(p)
      for (const width of [320, 360, 390, 430, 768, 1024, 1440, 1600]) {
        await p.setViewportSize({ width, height: 800 })
        await fit('Tamil filters ' + width)
        assert.ok(await p.locator('#filter-form').evaluate((el) => el.scrollWidth <= el.clientWidth))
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
