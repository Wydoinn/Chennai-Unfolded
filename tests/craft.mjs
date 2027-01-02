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
// Check the moving frames, including the ends of the scroll range where a
// translated print can expose its background even if the page never overflows.
async function checkParallax() {
  const { art, pins, movement, gaps } = await p.evaluate(async () => {
    await document.fonts.ready
    const box = (selector) => document.querySelector(selector).getBoundingClientRect()
    const at = async (y) => {
      scrollTo(0, y)
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    }
    await at(0)
    const origin = box('.hero picture').top
    await at(160)
    const art = box('.hero picture').top
    const pins = box('.landmarks').top
    const movement = art + scrollY - origin
    const rail = box('.prints').top + scrollY
    const gaps = []
    for (const y of [
      rail - innerHeight + 30,
      rail - innerHeight / 2,
      rail + box('.prints').height - 30,
      rail - 100,
    ]) {
      await at(y)
      for (const frame of document.querySelectorAll('.print-image')) {
        const { top, bottom } = frame.getBoundingClientRect()
        const image = frame.querySelector('img').getBoundingClientRect()
        if (image.top > top + 1 || image.bottom < bottom - 1)
          gaps.push([y, image.top - top, bottom - image.bottom])
      }
    }
    return { art, pins, movement, gaps }
  })
  assert.ok(movement > 4 && movement < 160, 'skyline moves more slowly than the control strip')
  assert.ok(Math.abs(art - pins) < 1, 'landmark targets follow the illustration')
  assert.deepEqual(gaps, [], 'postcards cover the complete crop in both scroll directions')
}
async function checkHighlights() {
  const cards = await p.locator('.wayside .card').all()
  assert.equal(cards.length, 4)
  for (const card of cards) {
    await card.scrollIntoViewIfNeeded()
    await card.locator('.frame img[src]').evaluate((img) => img.decode())
    const { id, fits, attached } = await card.evaluate((el) => {
      const img = el.querySelector('.frame img')
      const frame = img.parentElement.getBoundingClientRect()
      const save = el.querySelector('.save')
      const mark = save.getBoundingClientRect()
      return {
        id: save.dataset.id,
        fits:
          Math.abs(frame.height - (frame.width * img.naturalHeight) / img.naturalWidth) < 2 &&
          Math.abs(img.getBoundingClientRect().height - frame.height) < 1,
        attached:
          mark.left >= frame.left &&
          mark.right <= frame.right &&
          mark.top >= frame.top &&
          mark.bottom <= frame.bottom,
      }
    })
    assert.ok(fits, id + ' preserves the full photograph')
    assert.ok(attached, id + ' bookmark stays inside the photograph')
  }
}
async function checkLightTravel(width, height, lang) {
  await p.setViewportSize({ width, height })
  await p.evaluate((l) => localStorage.setItem('chennai-language', l), lang)
  await p.goto(base)
  await p.waitForSelector('.hero canvas.visible')
  await p.evaluate(() => document.fonts.ready)
  const rows = await p.evaluate(async () => {
    const box = (s) => document.querySelector(s).getBoundingClientRect()
    const start = box('.sunset').top + scrollY - box('header').height
    const travel = box('.sunset').height - box('.ascent').height
    const result = []
    for (const t of [0, 0.33, 0.67, 1, 0.67, 0.33, 0]) {
      scrollTo(0, start + t * travel)
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      result.push({
        year: document.querySelector('[data-light][aria-pressed=true]').textContent,
        height: box('.sunset').height,
        top: box('.ascent').top,
        linkBottom: box('.field-copy > .inline').bottom,
      })
    }
    return result
  })
  assert.deepEqual(
    rows.map((r) => r.year),
    ['1796', '1844', '1894', '1977', '1894', '1844', '1796'],
  )
  assert.ok(
    rows.every((r) => Math.abs(r.height - rows[0].height) < 1 && Math.abs(r.top - rows[0].top) < 1),
    'lighthouse track and pinned panel stay stable while the reading changes',
  )
  assert.ok(
    rows.every((r) => r.linkBottom <= height),
    'the map link stays in view while pinned',
  )
}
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
      if (view === 'atlas') {
        const [lead, left, right] = await p
          .locator('#results .grid .card')
          .evaluateAll((cards) => cards.slice(0, 3).map((el) => el.getBoundingClientRect()))
        assert.ok(
          lead.width >= left.width + right.width && left.right <= right.left && left.top === right.top,
          'one feature above paired results ' + lang,
        )
      }
      if (view === 'history') {
        const credit = await p
          .locator('.chapter figcaption a')
          .first()
          .evaluate((a) => {
            const r = a.getClientRects()[0]
            return a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          })
        assert.ok(credit, 'photo does not cover the engraving credit ' + lang)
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
  await checkParallax()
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
  await checkHighlights()
  await checkLightTravel(1024, 820, 'ta')
  await checkLightTravel(960, 660, 'ta')
  await checkLightTravel(1366, 768, 'en')
  // Stop just before the mobile seam. The backing print should already be
  // decoded when the first part of the scene enters, even on a fresh visit.
  await p.setViewportSize({ width: 390, height: 844 })
  await p.goto(base)
  await p.waitForSelector('.hero canvas.visible')
  await checkParallax()
  const night = p.locator('.park-town')
  await night.evaluate((el) => scrollBy(0, el.getBoundingClientRect().top - innerHeight - 160))
  await night.locator('img[src]').evaluate((img) => img.decode())
  assert.ok((await night.boundingBox()).y > 844, 'preload the backing print off screen')
  await night.evaluate((el) => scrollBy(0, el.getBoundingClientRect().top - 510))
  await finale.waitFor()
  await snap('night-entry')
  // Check rendered pixels across the whole join, including the WebGL layer.
  const strip = await p.screenshot({ clip: { x: 0, y: 480, width: 390, height: 185 } })
  const blackRows = await p.evaluate(
    async (bytes) => {
      const image = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: 'image/png' }))
      const ctx = document.createElement('canvas').getContext('2d')
      ctx.canvas.width = 1
      ctx.canvas.height = image.height
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(image, 0, 0, 1, image.height)
      const data = ctx.getImageData(0, 0, 1, image.height).data
      image.close()
      return data.filter((v, i) => i % 4 === 0 && v + data[i + 1] + data[i + 2] < 24).length
    },
    [...strip],
  )
  assert.equal(blackRows, 0, 'no black rows across the night entrance')
  await checkHighlights()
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
