import { chapters } from '../src/catalog/content.js'
import '../scripts/results.mjs'
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import AxeBuilder from '@axe-core/playwright'
const base = process.env.BASE || 'http://127.0.0.1:4173/'
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu'] })
const context = await b.newContext({
  viewport: { width: 390, height: 844 },
  serviceWorkers: 'block',
  reducedMotion: 'reduce',
})
const p = await context.newPage()
p.setDefaultTimeout(10000)
const results = {}
const click = (a) =>
  p
    .locator('[data-action="' + a + '"]')
    .first()
    .click()
const check = async (name) => {
  const report = await new AxeBuilder({ page: p })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  results[name] = {
    passed: report.passes.length,
    issues: report.violations.map((v) => [v.id, v.nodes[0]?.target, v.nodes[0]?.failureSummary]),
    review: report.incomplete.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  }
  console.log(name, results[name])
}
const snap = async (name) => p.screenshot({ path: 'test-results/check-' + name + '.jpg', quality: 91 })
const active = (sel) => p.evaluate((s) => document.activeElement.matches(s), sel)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
try {
  await p.goto(base)
  await p.waitForSelector('.motion')
  assert.equal(await p.locator('.hero canvas').count(), 0)
  await p.keyboard.press('Tab')
  assert.ok(await active('#skip'))
  await p.keyboard.press('Enter')
  assert.ok(await active('main'))
  await p.locator('.menu').focus()
  await p.keyboard.press('Enter')
  assert.ok(await active('.more-links a'))
  await check('more')
  await snap('menu')
  await p.keyboard.press('Escape')
  assert.ok(await active('.menu'))
  await click('dusk')
  await p.waitForSelector('.hero.dusk canvas.visible')
  await p.locator('.hero').evaluate((el) => el.scrollIntoView({ block: 'start' }))
  const canvas = p.locator('.hero canvas')
  // The phone canvas extends left of the viewport. Chromium can capture the
  // title at (0,0) for a negative locator clip. Compare all visible water
  // pixels, including the moving boat, with the same exact-byte assertion.
  const bounds = await canvas.boundingBox()
  const clip = {
    x: Math.max(0, bounds.x),
    y: Math.max(0, bounds.y),
    width: Math.min(390, bounds.x + bounds.width) - Math.max(0, bounds.x),
    height: Math.min(844, bounds.y + bounds.height) - Math.max(0, bounds.y),
  }
  assert.ok(clip.width >= 389 && clip.height > 200)
  const still = await p.screenshot({ clip })
  await p.waitForTimeout(240)
  assert.ok(still.equals(await p.screenshot({ clip })))
  await check('dusk')
  assert.equal(await p.getAttribute('html', 'data-theme'), 'light')
  await snap('dusk')
  await click('moon')
  await p.waitForSelector('.night')
  assert.equal(await p.getAttribute('html', 'data-theme'), 'dark')
  await click('sun')
  await p.waitForSelector('.hero:not(.night)')
  assert.equal(await p.getAttribute('html', 'data-theme'), 'light')
  await p.locator('.print').first().focus()
  await p.keyboard.press('End')
  assert.ok(await active('.print:last-child'))
  await p.keyboard.press('ArrowRight')
  assert.ok(await active('.print:first-child'))
  await p.keyboard.press('ArrowLeft')
  assert.ok(await active('.print:last-child'))
  await p
    .locator('.print')
    .last()
    .locator('img')
    .evaluate((img) => img.decode())
  await p.locator('.cinema').focus()
  await p.keyboard.press('Enter')
  await p.waitForSelector('.film-window.rendered')
  await p.click('[data-shot="1"]')
  assert.equal(await p.inputValue('.film-controls input'), '11.5')
  await check('film')
  await p.keyboard.press('Escape')
  assert.ok(await active('.cinema'))
  await p.emulateMedia({ forcedColors: 'active' })
  await snap('forced')
  await p.emulateMedia({ forcedColors: 'none' })
  const englishSizes = new Map()
  await p.setViewportSize({ width: 320, height: 680 })
  for (const lang of ['en', 'ta']) {
    await p.evaluate((l) => localStorage.setItem('chennai-language', l), lang)
    for (const view of ['home', 'atlas', 'live', 'history', 'saved', 'plan', 'walk']) {
      await p.goto(base + '?view=' + view, { waitUntil: 'domcontentloaded' })
      await p.waitForSelector('main h1')
      await p.evaluate(() => document.fonts.ready)
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320, view + lang)
      const titleSize = await p
        .locator('main h1')
        .first()
        .evaluate((el) => getComputedStyle(el).fontSize)
      if (lang === 'en') englishSizes.set(view, titleSize)
      else assert.equal(titleSize, englishSizes.get(view), view + ' bilingual title size')
      assert.deepEqual(
        await p
          .locator('#routes :is(a,button):visible')
          .evaluateAll((nodes) => nodes.map((el) => el.dataset.nav || el.dataset.action)),
        ['atlas', 'map', 'plan', 'live', 'menu'],
        view + lang,
      )
      const smallTargets = await p.locator('header :is(a,button):visible').evaluateAll((nodes) =>
        nodes
          .filter((el) => {
            const { width, height } = el.getBoundingClientRect()
            return width < 44 || height < 44
          })
          .map((el) => el.outerHTML),
      )
      assert.deepEqual(smallTargets, [], view + lang)
      const smallText = await p.evaluate(() => {
        const issues = []
        for (const el of document.body.querySelectorAll('*')) {
          const hasText = [...el.childNodes].some(
            (n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim(),
          )
          if (!hasText && !el.matches('input, select, textarea')) continue
          if (!el.getClientRects().length) continue
          const style = getComputedStyle(el)
          if (style.visibility === 'visible' && parseFloat(style.fontSize) < 12)
            issues.push([el.localName, el.className, style.fontSize])
        }
        return issues
      })
      assert.deepEqual(smallText, [], view + ' ' + lang + ' text below 12px')
      if (view === 'history') {
        const years = p.locator('.years')
        assert.equal(await years.locator('button').count(), chapters.length)
        const buttons = await years.locator('button').evaluateAll((nodes) =>
          nodes.map((node) => {
            const { top, width, height } = node.getBoundingClientRect()
            return { top, width, height }
          }),
        )
        assert.ok(
          buttons.every(({ top, width, height }) => top === buttons[0].top && width >= 44 && height >= 44),
          'single row of year targets ' + lang,
        )
        assert.ok(await years.evaluate((el) => el.scrollWidth <= el.clientWidth), 'timeline ' + lang)
      }
      if (view === 'home') {
        await p.waitForSelector('.light-dial')
        const gap = await p.evaluate(
          () =>
            document.querySelector('.light-dial').getBoundingClientRect().left -
            document.querySelector('.sound-tray').getBoundingClientRect().right,
        )
        assert.ok(gap >= 8, 'control gap ' + gap)
        await snap(lang + '-320')
      }
    }
  }
  await p.evaluate(() => localStorage.setItem('chennai-language', 'en'))
  await p.setViewportSize({ width: 1440, height: 900 })
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.goto(base)
  await p.waitForSelector('.hero canvas.visible')
  const requests = await p.evaluate(() => performance.getEntriesByType('resource').map((x) => x.name))
  assert.ok(!requests.some((n) => /assets\/(scene|rooftops|map)-|scenes\/cinema|park-town/.test(n)))
  await p.locator('.journeys').scrollIntoViewIfNeeded()
  const finale = p.locator('.park-town canvas')
  await finale.waitFor()
  await p.mouse.move(120, 680)
  await p.waitForTimeout(700)
  const left = await finale.screenshot()
  await p.mouse.move(1250, 650)
  await p.waitForTimeout(700)
  assert.ok(!left.equals(await finale.screenshot()))
  await snap('park-town')
  await p.evaluate(() => localStorage.setItem('scape:lite', 'true'))
  await p.goto(base + '?view=map&place=marina')
  await p.waitForSelector('.local')
  await snap('map')
  await check('local')
  assert.deepEqual(errors, [])
  assert.deepEqual(
    Object.values(results).flatMap((report) => report.issues),
    [],
  )
} finally {
  await writeFile('test-results/craft.json', JSON.stringify({ results, errors }, null, 2))
  await b.close()
}
