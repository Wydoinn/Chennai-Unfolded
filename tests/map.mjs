import '../scripts/results.mjs'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { chromium, firefox, webkit } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
import { places } from '../src/catalog/content.js'

const base = process.env.BASE || 'http://127.0.0.1:4173/'
const checks = []
const errors = []
const record = (name) => {
  console.log(name)
  checks.push(name)
}
const controls = (key) => '[data-action="map-' + key + '"]'
const expected = places.length
const categoryCount = places.filter((p) => p.category === 'coast').length
async function check(engine) {
  const gpu = engine === chromium
  const browser = await engine.launch(gpu ? { args: ['--enable-unsafe-swiftshader'] } : {})
  try {
    const context = await browser.newContext({
      viewport: { width: gpu ? 1280 : 390, height: gpu ? 810 : 844 },
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    })
    const page = await context.newPage()
    page.setDefaultTimeout(12000)
    page.on('pageerror', (err) => errors.push(engine.name() + ' ' + err.message))
    if (!gpu) await page.addInitScript(() => localStorage.setItem('scape:lite', 'true'))
    const click = (key) => page.click(controls(key))
    const useTool = async (key) => {
      await click('tools')
      await page.waitForSelector('#map-options[open]')
      assert.ok(await page.locator(controls(key)).isVisible())
      await click(key)
    }
    const shot = async (name) => {
      if (!gpu) return
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: 'test-results/' + name + '.jpg', quality: 88 })
    }
    const audit = async (name) => {
      const result = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
      for (const issue of result.violations)
        errors.push([name, issue.id, issue.nodes[0].target, issue.nodes[0].failureSummary])
      record(
        name +
          ' · ' +
          result.passes.length +
          ' passed, ' +
          result.violations.length +
          ' violations, ' +
          result.incomplete.length +
          ' incomplete',
      )
    }
    const card = async (id, total) => {
      await page.waitForSelector('.map-card [data-story="' + id + '"]')
      assert.equal(await page.textContent('.open-directory b'), String(total))
      assert.equal(await page.locator('.map-directory [data-select]').count(), total)
      assert.equal((await page.textContent('.map-card .counter')).split(' / ')[1], String(total))
    }
    const verifyExit = async (id) => {
      await page.waitForSelector('#map-category')
      await card(id, expected)
      const q = new URL(page.url()).searchParams
      assert.equal(q.get('view'), 'map')
      assert.equal(q.get('overview'), '1')
      for (const key of ['trip', 'start', 'category', 'layer', 'route']) assert.equal(q.has(key), false)
      assert.equal(await page.locator(controls('play')).count(), 0)
      if (gpu) {
        await page.waitForFunction(
          (n) =>
            Array.from(document.querySelectorAll('.pin')).reduce(
              (sum, p) => sum + Number(p.dataset.count),
              0,
            ) === n,
          expected,
        )
      } else await page.waitForSelector('.local')
    }
    if (gpu) {
      await page.goto(base + '?view=map&layer=bus')
      await page.waitForFunction(
        () =>
          Array.from(document.querySelectorAll('.bus-marker')).reduce(
            (n, el) => n + Number(el.dataset.count),
            0,
          ) === 5438,
      )
      const markers = page.locator('.bus-marker')
      assert.ok((await markers.count()) <= 24)
      await audit('Bus overview')
      const hub = page.locator('.bus-marker[data-pin="S00473"]')
      const points = Number(await hub.getAttribute('data-count'))
      await hub.click()
      await page.waitForFunction(
        (n) => Number(document.querySelector('.bus-marker[data-pin="S00473"]')?.dataset.count) < n,
        points,
      )
      assert.equal(new URL(page.url()).searchParams.has('place'), false)
      record('Chromium · bus clusters zoom without selecting an arbitrary boarding point')
    }
    await page.goto(base + '?view=map')
    await page.waitForSelector('.map-overview')
    assert.equal(await page.locator('.map-directory [aria-current], .map-card [data-story]').count(), 0)
    assert.equal(await page.locator('.map-directory [data-select]').count(), expected)
    if (!gpu) await page.setViewportSize({ width: 1200, height: 800 })
    assert.ok(
      await page.locator('.category-pick').evaluate((label) => {
        const pin = label.querySelector('svg').getBoundingClientRect()
        const select = label.querySelector('select').getBoundingClientRect()
        return pin.width > 0 && pin.right <= select.left
      }),
      'Category icon needs its own space beside the select',
    )
    if (!gpu) await page.setViewportSize({ width: 390, height: 844 })
    const targets = ['#map-category', '.open-directory', controls('in')]
    if (!gpu) targets.push('#map-layer')
    for (const selector of targets) {
      const rect = await page.locator(selector).boundingBox()
      assert.ok(rect && rect.width >= 44 && rect.height >= 44, engine.name() + ' ' + selector)
    }
    await page.waitForSelector(gpu ? '.pin' : '.local')
    assert.equal(await page.locator('.pin.chosen, #focus-place:visible').count(), 0)
    const toolButton = page.locator(controls('tools'))
    await toolButton.focus()
    await page.keyboard.press('Enter')
    assert.equal(await page.locator('.tool-list button:visible').count(), gpu ? 7 : 4)
    assert.equal(await page.locator(controls('measure')).isEnabled(), false)
    if (gpu) await audit('Map tools')
    await page.keyboard.press('Escape')
    assert.ok(await toolButton.evaluate((el) => el === document.activeElement))
    await page.click('.map-fly')
    await page.waitForSelector('.end-flight')
    await card('marina', expected)
    assert.equal(await page.textContent('.counter'), '1 / ' + expected)
    assert.equal(await page.getAttribute(controls('play'), 'aria-label'), 'Play')
    await click('next')
    await card('vivekananda', expected)
    assert.equal(new URL(page.url()).searchParams.get('start'), 'marina')
    await page.reload()
    await card('vivekananda', expected)
    assert.equal(await page.textContent('.counter'), '2 / ' + expected)
    if (gpu) {
      await page.waitForSelector('.pin.chosen[data-pin=vivekananda]')
      await audit('Flyover')
      await shot('city-flyover')
    }
    await page.click('.end-flight')
    await verifyExit('vivekananda')
    if (gpu) {
      await page.waitForTimeout(1200)
      await shot('all-places')
      await page.setViewportSize({ width: 390, height: 844 })
    }
    await click('list')
    assert.equal(await page.evaluate(() => document.activeElement.id), 'map-query')
    await page.fill('#map-query', 'கபாலீ')
    assert.equal(await page.locator('.map-results button').count(), 1)
    await page.press('#map-query', 'Enter')
    await page.waitForSelector('.map-directory', { state: 'hidden' })
    assert.equal(await page.evaluate(() => document.activeElement.dataset.action), 'map-list')
    await page.waitForSelector('.map-card [data-story=kapali]')
    const selection = page.url()
    await click('sheet')
    assert.equal(await page.locator('#place-actions').isVisible(), false)
    assert.equal(page.url(), selection)
    await click('sheet')
    assert.ok(await page.locator('.place-sheet [data-add=kapali]').isVisible())
    await page.click('.place-sheet .save')
    assert.equal(await page.getAttribute('.place-sheet .save', 'aria-pressed'), 'true')
    if (gpu) await audit('Selected place')
    await page.click('.map-fly')
    await page.waitForSelector('.end-flight')
    await card('kapali', expected)
    assert.equal(await page.textContent('.counter'), '1 / ' + expected)
    await click('list')
    if (gpu) {
      await audit('Mobile place directory')
      await shot('map-directory')
    }
    await page.keyboard.press('Escape')
    assert.equal(await page.isVisible('.end-flight'), true)
    await page.keyboard.press('Escape')
    await verifyExit('kapali')
    record(engine.name() + ' · city flight, reload, exit, Tamil search, keyboard and selected origin')
    await page.selectOption('#map-category', 'coast')
    await page.waitForSelector('.open-directory b:text-is("' + categoryCount + '")')
    await page.waitForSelector('.map-overview')
    assert.equal(await page.locator('.map-directory [data-select]').count(), categoryCount)
    await useTool('full')
    await page.click('.map-fly')
    await page.waitForSelector('.expanded .end-flight')
    await card('marina', categoryCount)
    await page.click('.map-back')
    await verifyExit('marina')
    assert.equal(await page.isVisible('.explorer.expanded'), true)
    await page.keyboard.press('Escape')
    assert.equal(await page.isVisible('.explorer.expanded'), false)
    assert.ok(!new URL(page.url()).searchParams.has('full'))
    await page.goto(base + '?view=tour&trip=0')
    await card('central', 4)
    await click('prev')
    await card('station-egmore', 4)
    assert.equal(await page.getAttribute(controls('play'), 'aria-label'), 'Replay')
    await click('play')
    await card('central', 4)
    await page.click('.map-back')
    await verifyExit('central')
    record(
      engine.name() + ' · category, expanded view, explicit four-stop tour, replay and return to all places',
    )
    if (!gpu) {
      const viewBox = () => page.getAttribute('.local', 'viewBox')
      const before = await viewBox()
      await click('in')
      assert.notEqual(await viewBox(), before)
      const zoomed = await viewBox()
      await page.mouse.move(135, 345)
      await page.mouse.down()
      await page.mouse.move(187, 365, { steps: 5 })
      await page.mouse.up()
      assert.notEqual(await viewBox(), zoomed)
      await useTool('fit')
      assert.equal(await viewBox(), before)
      record(engine.name() + ' · low-power zoom, drag and refit')
    } else {
      await page.setViewportSize({ width: 768, height: 1024 })
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.click('.map-fly')
      await page.waitForSelector('.end-flight')
      await page.waitForSelector('.pin.chosen')
      await page.waitForSelector('.map-card [data-story=central]', { state: 'detached' })
      assert.equal(await page.textContent('.counter'), '2 / ' + expected)
      await click('play')
      await page.waitForTimeout(2900)
      await shot('map-tablet')
      await click('play')
      await page.mouse.move(300, 675)
      await page.mouse.down()
      await page.mouse.move(240, 625, { steps: 5 })
      await page.mouse.up()
      assert.equal(await page.getAttribute(controls('play'), 'aria-label'), 'Play')
      await page.click('.end-flight')
      await page.waitForSelector('.map-fly')
      record('Chromium · automatic city playback on tablet, drag to pause and exit')
      await page.setViewportSize({ width: 568, height: 320 })
      await page.evaluate(() => {
        localStorage.setItem('chennai-language', 'ta')
        localStorage.setItem('scape:lite', 'true')
      })
      await page.goto(base + '?view=tour&trip=all&place=university')
      await page.waitForSelector('.local')
      await page.evaluate(() => document.fonts.ready)
      const overlaps = await page.evaluate(() => {
        const invalid = []
        const status = document.querySelector('.map-status')
        const total = Number(document.querySelector('.open-directory b').textContent)
        for (let i = 0; i < total; i++) {
          const card = document.querySelector('.map-card')
          const bounds = card.getBoundingClientRect()
          if (
            bounds.top < status.getBoundingClientRect().bottom ||
            card.scrollHeight > card.clientHeight + 1 ||
            card.scrollWidth > card.clientWidth + 1
          )
            invalid.push(card.querySelector('[data-story]').dataset.story)
          card.querySelector('[data-action=map-next]').click()
        }
        return invalid
      })
      assert.deepEqual(overlaps, [])
      await shot('map-local-tamil')
      record('Chromium · all catalog Tamil flyover cards clear the local map notice at 568 × 320')
    }
    await page.setViewportSize({ width: 320, height: 568 })
    await page.evaluate(() => localStorage.setItem('chennai-language', 'ta'))
    await page.goto(base + '?view=map&place=fort')
    await page.waitForSelector('.local-markers .pin.chosen')
    await page.evaluate(() => document.fonts.ready)
    const pin = await page.locator('.pin.chosen').boundingBox()
    const sheet = await page.locator('.place-sheet').boundingBox()
    const notice = await page.locator('.map-status').boundingBox()
    assert.ok(
      pin.y >= notice.y + notice.height && pin.y + pin.height <= sheet.y,
      'Tamil local pin clears the notice and sheet',
    )
    assert.ok(
      await page.locator('.map-tools').evaluate((el) => el.scrollHeight <= el.clientHeight + 1),
      'All map tools fit',
    )
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(base + '?view=map')
    await page.waitForSelector('.local')
    const cluster = page.locator('.pin.cluster:not(.zoom-in)').first()
    await cluster.waitFor()
    const count = Number(await cluster.getAttribute('data-count'))
    assert.ok(count > 1)
    await cluster.focus()
    const spoken = await cluster.getAttribute('aria-label')
    const visible = (await cluster.innerText()).replace(/\s+/g, ' ').trim()
    assert.ok(spoken.includes(visible), 'Cluster name includes the visible count and action')
    await page.keyboard.press('Enter')
    const matches = page.locator('.map-results [data-select]')
    assert.equal(await matches.count(), count)
    assert.equal(
      await page.evaluate(() => document.activeElement.matches('.map-results [data-select]')),
      true,
    )
    assert.equal(new URL(page.url()).searchParams.has('place'), false)
    const picked = await matches.last().getAttribute('data-select')
    await matches.last().click()
    assert.equal(new URL(page.url()).searchParams.get('place'), picked)
    assert.ok(await page.locator('.place-sheet [data-story="' + picked + '"]').isVisible())
    record(engine.name() + ' · low-power clusters open only matching places and preserve explicit selection')
  } finally {
    await browser.close()
  }
}
for (const engine of [chromium, webkit, firefox]) await check(engine)
writeFileSync('test-results/map.json', JSON.stringify({ checks, errors }, null, 2))
assert.deepEqual(errors, [])
