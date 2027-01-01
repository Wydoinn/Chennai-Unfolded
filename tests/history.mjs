import { mockNotices } from './city-fixtures.mjs'
import '../scripts/results.mjs'
import { chromium, webkit, firefox } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const base = process.env.BASE || 'http://127.0.0.1:4173/'
const historyURL = base + '?view=history&year=4'
const evidence = { checks: [], errors: [], axe: {} }
const pass = (title) => {
  console.log(title)
  evidence.checks.push(title)
}
const snapshot = async (p, name, selector = '.time-map') => {
  await p.evaluate(() => document.fonts.ready)
  await p
    .locator(selector)
    .screenshot({ path: 'test-results/' + name + '.jpg', quality: 90, animations: 'disabled' })
}
const audit = async (page, name) => {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  evidence.axe[name] = [result.passes.length, result.violations.length, result.incomplete.length]
  for (const item of result.violations)
    evidence.errors.push([name, item.id, item.nodes[0].target, item.nodes[0].failureSummary])
}
const checkSheet = async (p) => {
  const samples = []
  for (const width of [320, 360, 390, 430, 600, 768, 900, 901, 920, 1024, 1350, 1440, 1600]) {
    await p.setViewportSize({ width, height: 800 })
    const result = await p.locator('.sheet-layout').evaluate(async (layout) => {
      await document.fonts.ready
      const input = layout.querySelector('input')
      const viewport = layout.querySelector('.sheet-view')
      const frame = viewport.getBoundingClientRect()
      const issues = []
      const lum = (rgb) =>
        rgb.slice(0, 3).reduce((sum, n, i) => {
          const v = n / 255
          return sum + [0.2126, 0.7152, 0.0722][i] * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
        }, 0.05)
      let contrast = Infinity,
        count = 0
      for (const button of layout.querySelectorAll('[data-sheet]')) {
        button.click()
        for (const cut of [0, 15, 48, 85, 100]) {
          input.value = String(cut)
          input.dispatchEvent(new Event('input'))
          const divider = layout.querySelector('.sheet-divider').getBoundingClientRect()
          const handle = layout.querySelector('.sheet-divider b').getBoundingClientRect()
          const nodes = [
            ...layout.querySelectorAll('.sheet-labels span, .sheet-pins span:not([hidden])'),
          ].filter((n) => getComputedStyle(n).visibility === 'visible')
          const boxes = []
          const hits = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
          for (const node of nodes) {
            const box = node.getBoundingClientRect()
            if (
              box.left < frame.left - 1 ||
              box.right > frame.right + 1 ||
              box.top < frame.top - 1 ||
              box.bottom > frame.bottom + 1 ||
              hits(box, divider) ||
              hits(box, handle) ||
              boxes.some((other) => hits(box, other))
            )
              issues.push([button.dataset.sheet, cut, node.textContent, box.left, box.right])
            boxes.push(box)
            if (node.hasAttribute('data-left')) {
              const style = getComputedStyle(node)
              const rgb = (s) => s.match(/[\d.]+/g).map(Number)
              const [r, g, b, a = 1] = rgb(style.backgroundColor)
              // Lowest background luminance with this backing over black.
              const ratio = lum([r * a, g * a, b * a]) / lum(rgb(style.color))
              contrast = Math.min(contrast, ratio)
              count++
            }
          }
        }
      }
      return {
        language: document.documentElement.lang,
        width: innerWidth,
        count,
        contrast: Number(contrast.toFixed(2)),
        issues,
      }
    })
    samples.push(result)
  }
  return samples
}
for (const engine of [chromium, webkit, firefox]) {
  const browser = await engine.launch()
  try {
    const context = await browser.newContext({
      serviceWorkers: 'block',
      reducedMotion: 'reduce',
      hasTouch: true,
      viewport: { width: 1350, height: 920 },
    })
    const p = await context.newPage()
    p.setDefaultTimeout(11000)
    p.on('pageerror', (e) => evidence.errors.push(e.message))
    if (engine === chromium) {
      await p.goto(base + '?view=history')
      await p.waitForSelector('.year-strip button')
      const images = new Set()
      for (const year of await p.locator('.year-strip button').allTextContents()) {
        await p.getByRole('button', { name: year, exact: true }).click()
        await p.waitForFunction((y) => document.querySelector('.chapter small')?.textContent === y, year)
        const src = await p.locator('.chapter img').evaluate(async (img) => {
          await img.decode()
          return img.currentSrc
        })
        assert.ok(!images.has(src), 'Duplicate chapter image for ' + year)
        images.add(src)
      }
      assert.equal(images.size, 11)
      const strip = p.locator('.year-strip')
      const bounds = await strip.boundingBox()
      const y = bounds.y + bounds.height / 2
      await p.mouse.move(bounds.x + bounds.width * 0.95, y)
      await p.mouse.down()
      await p.mouse.move(bounds.x + bounds.width * 0.05, y, { steps: 12 })
      await p.mouse.up()
      assert.equal(await p.textContent('.chapter small'), '1639')
      assert.equal(await strip.locator('[aria-pressed=true]').textContent(), '1639')
      assert.equal(new URL(p.url()).searchParams.get('year'), '0')
    }
    await p.goto(historyURL)
    await p.waitForSelector('.time-map.available')
    const slider = p.getByRole('slider', { name: '1914 map coverage' })
    await slider.focus()
    await p.keyboard.press('ArrowRight')
    assert.equal(await slider.inputValue(), '49')
    await p.keyboard.press('End')
    assert.equal(await slider.inputValue(), '100')
    await p.keyboard.press('Home')
    assert.equal(await slider.inputValue(), '0')
    await slider.scrollIntoViewIfNeeded()
    const box = await slider.boundingBox()
    await p.mouse.move(box.x + 7, box.y + box.height / 2)
    await p.mouse.down()
    await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 })
    await p.mouse.up()
    assert.ok(Math.abs(Number(await slider.inputValue()) - 50) < 3)
    if (engine === chromium) {
      await snapshot(p, 'map-1914')
      await audit(p, 'historical map')
    }
    for (const [i, id] of ['mary', 'museum', 'senate', 'kapali'].entries()) {
      await p.locator('[data-sheet="' + i + '"]').tap()
      assert.equal(await p.getAttribute('.sheet-aside [aria-pressed=true]', 'data-sheet'), String(i))
      assert.ok((await p.getAttribute('#sheet-text a', 'href')).endsWith('place=' + id))
    }
    await p.locator('[data-action=language]').click()
    await p.setViewportSize({ width: 320, height: 700 })
    await p.waitForSelector('.time-map.available')
    await p.locator('[data-sheet="3"]').tap()
    const ta = p.getByRole('slider', { name: /1914 வரைபடத்தின் அளவு/ })
    await ta.press('ArrowLeft')
    assert.equal(await ta.inputValue(), '47')
    assert.match(await ta.getAttribute('aria-valuetext'), /மதராஸ்/)
    assert.match(await p.textContent('#sheet-text'), /சாந்தோம்/)
    assert.ok((await p.locator('.sheet-pins span:not([hidden])').count()) > 0)
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320)
    if (engine === chromium) {
      await snapshot(p, 'map-1914-tamil')
      await audit(p, 'Tamil historical map')
    }
    await p.click('#sheet-text a')
    assert.equal(new URL(p.url()).searchParams.get('place'), 'kapali')
    pass(
      engine.name() +
        ' ' +
        browser.version() +
        ' · keyboard, pointer, touch, four districts, Tamil, place link',
    )
    if (engine !== chromium) continue
    const labels = await context.newPage()
    await labels.goto(historyURL)
    await labels.waitForSelector('.time-map.available')
    evidence.labels = await checkSheet(labels)
    await labels.locator('[data-action=language]').click()
    await labels.waitForSelector('.time-map.available')
    evidence.labels.push(...(await checkSheet(labels)))
    assert.deepEqual(new Set(evidence.labels.map((s) => s.language)), new Set(['en', 'ta']))
    for (const sample of evidence.labels) {
      assert.deepEqual(sample.issues, [], sample.language + ' at ' + sample.width)
      assert.ok(sample.count > 0 && sample.contrast >= 4.5)
    }
    await labels.close()
    pass('Map labels in both languages across 13 widths, four scenes and five divider positions')
    await p.route('**/routes/madras.bin', (route) => route.abort())
    await p.goto(historyURL)
    await p.waitForSelector('.time-map a[href$="madras-1914.webp"]')
    assert.equal(await p.locator('.time-map input').count(), 0)
    assert.equal(await p.locator('.chapter h2').count(), 1)
    pass('Missing layer offers full archival sheet and keeps timeline available')
    await p.unroute('**/routes/madras.bin')
    await p.route('**/images/art/madras-1914.webp', (route) => route.abort())
    await p.goto(historyURL)
    await p.waitForSelector('.time-map a[href="https://commons.wikimedia.org/wiki/File:Madras_1914.jpg"]')
    assert.equal(await p.locator('.time-map input').count(), 0)
    assert.equal(await p.locator('.chapter h2').count(), 1)
    pass('Missing print links to the original source and keeps the timeline available')
    const offline = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'allow' })
    await offline.goto(base)
    await offline.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 25000 })
    await offline.context().setOffline(true)
    await offline.goto(historyURL)
    await offline.waitForSelector('.time-map.available')
    await offline.locator('[data-sheet="2"]').click()
    assert.equal(await offline.locator('.sheet-old img').evaluate((img) => img.naturalWidth), 1432)
    assert.ok(await offline.locator('canvas').evaluate((c) => c.width > 0))
    pass('Offline first opening of historic print, local streets and comparison controls')
    await p.evaluate(() => localStorage.setItem('chennai-language', 'en'))
    await mockNotices(p)
    await p.clock.setFixedTime(new Date('2026-12-12T09:00:00Z'))
    await p.route('https://*.open-meteo.com/**', (r) => r.abort())
    await p.goto(base + '?view=live')
    await p.waitForSelector('[data-notice=zoo]')
    assert.equal(await p.locator('[data-notice]').count(), 2)
    await p.goto(base + '?view=atlas&story=guindy')
    await p.waitForSelector('#modal [data-notice=guindy]')
    assert.equal(await p.locator('#modal [data-notice=zoo]').count(), 0)
    await p.goto(base + '?view=plan&days=zoo,central')
    await p.waitForSelector('[data-notice=zoo]')
    await snapshot(p, 'visit-note', '.visit-notices')
    await audit(p, 'plan with access notice')
    await p.clock.setFixedTime(new Date('2026-12-18T18:30:00Z'))
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    assert.equal(await p.locator('[data-notice]').count(), 0)
    await p.goto(base + '?view=live')
    await p.waitForSelector('#schedule')
    assert.equal(await p.locator('[data-notice]').count(), 0)
    pass('Date-limited access reports in Live, affected story and plan, removed at Chennai midnight')
  } finally {
    await browser.close()
  }
}
console.log(evidence.axe)
assert.deepEqual(evidence.errors, [])
writeFileSync('test-results/history.json', JSON.stringify(evidence, null, 2) + '\n')
