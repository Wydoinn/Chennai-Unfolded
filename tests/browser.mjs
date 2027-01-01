import { chooseFilter } from './discover-helpers.mjs'
import '../scripts/results.mjs'
import { chromium, firefox, webkit } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const base = process.env.BASE || 'http://127.0.0.1:4173/'
const report = [],
  violations = []
const record = (name, info) => {
  report.push({ name, info })
  console.log(name, info)
}
const errors = []
async function pageFor(browser, width, height, options = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    serviceWorkers: 'block',
    ...options,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(8500)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (/content security policy/i.test(m.text()) && m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  return page
}
async function capture(p, name) {
  await p.evaluate(async () => {
    await document.fonts.ready
    const visible = [...document.images].filter((el) => {
      const r = el.getBoundingClientRect()
      return r.width && r.top < innerHeight && r.bottom > 0 && r.left < innerWidth && r.right > 0
    })
    await Promise.race([
      Promise.all(visible.map((el) => el.decode().catch(() => {}))),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ])
  })
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
    false,
    name + ' overflow',
  )
  await p.screenshot({ path: 'test-results/' + name + '.jpg', quality: 87, animations: 'disabled' })
}
async function audit(page, key) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  for (const v of result.violations)
    violations.push([key, v.id, v.nodes.length, v.nodes[0].target, v.nodes[0].failureSummary])
  record('axe ' + key, [result.passes.length, result.violations.length, result.incomplete.length])
}
const act = (a) => '[data-action="' + a + '"]'
async function run(engine) {
  const b = await engine.launch(engine === chromium ? { args: ['--enable-unsafe-swiftshader'] } : {})
  const full = engine === chromium
  try {
    const p = await pageFor(b, full ? 1440 : 390, full ? 900 : 844, { reducedMotion: 'reduce' })
    const click = (s) => p.locator(s).first().click()
    const text = (s) => p.locator(s).first().innerText()
    const press = (s) => p.keyboard.press(s)
    await p.goto(base)
    await p.waitForSelector('.hero')
    assert.equal(await p.textContent('.brand'), 'Chennai Unfolded')
    assert.equal(await p.textContent('.intro h1'), 'Chennai Unfolded')
    assert.match(await p.title(), /^Chennai Unfolded - /)
    if (full) await audit(p, 'home')
    await press(engine === webkit ? 'Alt+Tab' : 'Tab')
    assert.equal(await p.evaluate(() => document.activeElement.id), 'skip')
    await press('Control+k')
    await p.fill('#query', 'மெரினா')
    await press('Enter')
    assert.match(await text('#modal-title'), /Marina/)
    await click('#modal .save')
    await click(act('visited'))
    await click('[data-add=marina]')
    await press('Escape')
    await click('[data-action=language]')
    assert.equal(await p.getAttribute('html', 'lang'), 'ta')
    assert.equal(await p.textContent('.brand'), 'விரியும் சென்னை')
    assert.equal(await p.textContent('.intro h1'), 'விரியும் சென்னை')
    assert.match(await p.title(), /^விரியும் சென்னை - /)
    await click('header .saved')
    await p.waitForSelector('[data-story=marina]')
    await p.reload()
    assert.equal(await p.getAttribute('html', 'lang'), 'ta')
    await click('[data-section=visited]')
    await p.waitForSelector('[data-story=marina]')
    await click(act('language'))
    await p.goto(base + '?view=plan')
    await p.waitForSelector('[data-story=marina]')
    await click(act('pick'))
    await p.fill('#query', 'ripno')
    await press('Enter')
    await click('[data-action=up][data-index="1"]')
    assert.equal(await p.locator('.stop .listing').first().getAttribute('data-story'), 'ripon')
    await click(act('more'))
    await click(act('pick'))
    await p.fill('#query', 'fort')
    await press('Enter')
    await click('[data-action=day][data-index="0"]')
    if (full) {
      await audit(p, 'plan')
      await capture(p, 'plan')
    }
    await p.goto(base + '?view=plan&days=kapali,central~fort')
    assert.match(await text('h1'), /Shared/)
    if (full) {
      await p
        .locator('details')
        .first()
        .evaluate((d) => (d.open = true))
      await capture(p, 'metro-options')
    }
    await click(act('mine'))
    assert.match(await text('.stop'), /Ripon/)
    await click('.plan aside [data-nav=map]')
    await p.waitForSelector('.map-card')
    await click(act('map-list'))
    await click('[data-select=marina]')
    assert.ok(p.url().includes('place=marina'))
    await p.goto(base + '?view=atlas')
    await p.fill('#filter', 'zzznomatch')
    assert.match(await text('#results'), /No places/)
    await p.fill('#filter', '')
    await chooseFilter(p, '#category', 'coast')
    await click(act('list'))
    await click(act('gallery'))
    const caption = await text('#caption')
    await press('ArrowRight')
    assert.notEqual(await text('#caption'), caption)
    await press('Escape')
    await p.goto(base + '?view=history&year=4')
    assert.match(await text('.chapter h2'), /fourth/)
    if (full) {
      await p.waitForSelector('.time-map.available')
      await audit(p, 'history')
      await p.locator('.comparison').scrollIntoViewIfNeeded()
      await capture(p, 'archive')
    }
    await click('[data-year="3"]')
    await p.goBack()
    assert.match(await text('.chapter h2'), /fourth/)
    await click(act('lite'))
    await p.goto(base + '?view=tour&place=fort')
    await p.waitForSelector('.local')
    assert.match(await text('.map-card'), /Fort/)
    await click(act('map-next'))
    assert.doesNotMatch(await text('.map-card'), /Fort/)
    await capture(p, 'low-power-' + engine.name())
    if (full) await audit(p, 'local')
    record(
      engine.name() + ' ' + b.version(),
      'keyboard, Tamil, recent, gallery, history, plan, saved, low power',
    )
    if (!full) return
    await click(act('lite'))
    await p.goto(base + '?view=map&place=ripon')
    await p.waitForSelector('.pin.chosen')
    const useTool = async (page, key) => {
      await page.click(act('map-tools'))
      const tool = page.locator('#map-options[open] ' + act('map-' + key))
      assert.ok((await tool.innerText()).trim())
      await tool.click()
      assert.equal(await page.locator('#map-options').isVisible(), false)
    }
    await useTool(p, 'pitch')
    await p.waitForSelector('[data-action=map-pitch][aria-pressed=true]', { state: 'attached' })
    await useTool(p, 'theme')
    await useTool(p, 'measure')
    await click(act('map-next'))
    assert.match(await text('.map-status'), /km/)
    await useTool(p, 'measure')
    await useTool(p, 'full')
    await press('Escape')
    assert.equal(await p.locator('.expanded').count(), 0)
    await p.waitForTimeout(1200)
    await capture(p, 'map-detail')
    await audit(p, 'map')
    await p.goto(base + '?view=atlas')
    await audit(p, 'atlas')
    await click(act('ideas'))
    await audit(p, 'weekend')
    await p.locator('#modal a[data-nav=plan]').first().click()
    await audit(p, 'day-preview')
    await p.goBack()
    await p.waitForSelector('[data-story=ripon]')
    await click('[data-story=ripon]')
    await audit(p, 'story')
    await click('[data-gallery=ripon]')
    await audit(p, 'lightbox')
    await p.route('https://tiles.openfreemap.org/**', (r) => r.abort())
    await p.goto(base + '?view=map')
    await p.waitForFunction(
      () => document.querySelector('.map-status')?.textContent.includes('unavailable'),
      null,
      { timeout: 12000 },
    )
    await capture(p, 'tiles-unavailable')
    await p.route('https://*.open-meteo.com/**', (r) => r.abort())
    await p.goto(base + '?view=live')
    await p.waitForFunction(
      () =>
        [...document.querySelectorAll('[data-live]')].filter((n) => n.textContent.includes('unavailable'))
          .length === 2,
    )
    assert.equal(await p.locator('.weather-plate svg').count(), 0)
    await audit(p, 'live-failure')
    record('chromium', 'WebGL, theme, measurement, fullscreen, failed tile and weather requests')
    const offline = await pageFor(b, 390, 844, { serviceWorkers: 'allow' })
    await offline.goto(base)
    await offline.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 20000 })
    await offline.click('.menu')
    await offline.locator('.menu-index').getByRole('button', { name: 'Switch to dark mode' }).click()
    await offline.context().setOffline(true)
    await offline.reload()
    await offline.waitForSelector('.hero')
    assert.equal(await offline.getAttribute('html', 'data-theme'), 'dark')
    await offline.click('.hero [data-nav=map]')
    await offline.waitForSelector('.local')
    await offline.click(act('map-list'))
    await offline.click('.map-results [data-select=marina]')
    await offline.click('.map-card [data-story]')
    await offline.waitForFunction(() => document.querySelector('.story-image img')?.naturalWidth > 0)
    await offline.keyboard.press('Escape')
    await offline.goto(base + '?view=plan&days=marina,kapali')
    assert.match(await offline.locator('.stop').first().innerText(), /Marina/)
    await offline.waitForSelector('.road-legs')
    await offline.click('button[data-mode=drive]')
    await offline.waitForSelector('#road[aria-busy=false] .road-legs')
    await offline.click('#road [data-nav=map]')
    await offline.waitForSelector('.local polyline')
    assert.match(await offline.textContent('.route-label'), /Drive/)
    record('offline', 'shell, map, photo fallback, plan link, both street graphs and trace')
    const phone = await pageFor(b, 390, 844, { hasTouch: true })
    await phone.goto(base)
    await phone.click('.menu')
    await phone.click('.more-links [data-nav=history]')
    await phone.waitForSelector('.years')
    assert.ok(await phone.locator('#routes .menu[aria-current]').isVisible())
    await phone.click('#routes [data-nav=atlas]')
    assert.ok(await phone.locator('#routes [data-nav=atlas][aria-current]').isVisible())
    await phone.click(act('language'))
    await capture(phone, 'tamil-mobile')
    await phone.click('[data-story=ripon]')
    await capture(phone, 'story-mobile')
    await phone.keyboard.press('Escape')
    await phone.click(act('language'))
    await phone.goto(base + '?view=map')
    await phone.waitForSelector('.map-overview')
    await phone.waitForTimeout(3100)
    const bar = await phone.locator('#routes').boundingBox()
    for (const selector of ['.map-tools', '.map-top', '.map-card', '.attributes']) {
      const rect = await phone.locator(selector).boundingBox()
      assert.ok(rect && rect.y + rect.height <= bar.y, selector + ' clears navigation')
    }
    await capture(phone, 'map-mobile')
    await phone.setViewportSize({ width: 568, height: 320 })
    await useTool(phone, 'full')
    assert.equal(await phone.locator('#routes').isVisible(), false)
    await useTool(phone, 'fit')
    await phone.click(act('map-list'))
    await phone.click('.map-directory [data-select=central]')
    assert.equal(await phone.evaluate(() => document.activeElement.dataset.action), 'map-list')
    await phone.waitForTimeout(1500)
    await phone.click(act('map-tools'))
    await phone.locator(act('map-full')).scrollIntoViewIfNeeded()
    for (const selector of ['.attributes', '.map-card', '.map-top', '.map-tools', act('map-full')]) {
      const rect = await phone.locator(selector).boundingBox()
      assert.ok(
        rect && rect.y >= 0 && rect.y + rect.height <= 320 && rect.x >= 0 && rect.x + rect.width <= 568,
        selector,
      )
    }
    await phone.keyboard.press('Escape')
    assert.equal(await phone.locator('#map-options').isVisible(), false)
    assert.equal(await phone.evaluate(() => document.activeElement.dataset.action), 'map-tools')
    await capture(phone, 'map-landscape')
    assert.equal(await phone.locator('header').evaluate((el) => el.inert), true)
    await useTool(phone, 'full')
    assert.equal(await phone.locator('header').evaluate((el) => el.inert), false)
    assert.ok(await phone.locator('#routes').isVisible())
    await phone.setViewportSize({ width: 390, height: 844 })
    await phone.context().setOffline(true)
    await phone.waitForSelector('#offline-state')
    assert.equal(await phone.textContent('#toast'), '')
    const card = await phone.locator('.map-card').boundingBox()
    assert.ok(card && card.y + card.height <= bar.y, 'Offline place card clears navigation')
    await phone.context().setOffline(false)
    record('landscape', '568×320 expanded map, route controls, place picker and restored navigation')
    await phone.goto(base + '?view=home')
    await phone.locator('.field').scrollIntoViewIfNeeded()
    // Scrolling and the observer that assigns the real photo URL run on different frames.
    await phone
      .locator('.light-photo [data-gallery=light] img[src$="atlas-light.webp"]')
      .evaluate((img) => img.decode())
    await capture(phone, 'lighthouse-mobile')
    for (const width of [320, 360, 430, 768, 1024, 1600]) {
      await phone.setViewportSize({ width, height: 850 })
      for (const view of ['home', 'history', 'plan', 'atlas', 'live']) {
        await phone.goto(base + '?view=' + view, { waitUntil: 'domcontentloaded' })
        await phone.waitForSelector('header nav', { state: 'attached' })
        assert.equal(
          await phone.evaluate(() => document.documentElement.scrollWidth > innerWidth),
          false,
          width + ' ' + view,
        )
      }
    }
    record('widths', '320, 360, 390, 430, 768, 1024, 1440, 1600')
  } finally {
    await b.close()
  }
}
for (const engine of [chromium, webkit, firefox]) {
  try {
    await run(engine)
  } catch (e) {
    errors.push(engine.name() + ': ' + e.stack.slice(0, 640))
    console.log(errors.at(-1))
  }
}
writeFileSync('test-results/browser.json', JSON.stringify({ report, errors, violations }, null, 2))
console.log(errors.slice(0, 3), violations.slice(0, 8))
if (violations.length || errors.length) process.exitCode = 1
