import { chooseFilter } from './discover-helpers.mjs'
import { mockSeason } from './city-fixtures.mjs'
import '../scripts/results.mjs'
import assert from 'node:assert/strict'
import AxeBuilder from '@axe-core/playwright'
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const base = process.env.BASE || 'http://127.0.0.1:4173/'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const results = [],
  errors = []
const record = (title) => {
  results.push(title)
  console.log(title)
}
try {
  const context = await browser.newContext({
    serviceWorkers: 'block',
    viewport: { width: 1280, height: 850 },
  })
  const p = await context.newPage()
  const audit = async (name) => {
    const out = await new AxeBuilder({ page: p })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    for (const issue of out.violations)
      errors.push([name, issue.id, issue.nodes[0].target, issue.nodes[0].failureSummary])
    record(
      'axe ' +
        name +
        ' · ' +
        out.passes.length +
        ' passed, ' +
        out.violations.length +
        ' violations, ' +
        out.incomplete.length +
        ' incomplete',
    )
  }
  p.setDefaultTimeout(12000)
  p.on('pageerror', (error) => errors.push(error.message))
  const click = (action) => p.click('[data-action="' + action + '"]')
  const capture = async (name, element = p) => {
    await p.evaluate(() => document.fonts.ready)
    await element.screenshot({ path: 'test-results/' + name + '.jpg', quality: 88, animations: 'disabled' })
  }
  const checkWidth = async () =>
    assert.ok(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll('dialog[open]')].every((el) => el.scrollWidth <= el.clientWidth + 1),
      ),
    )
  await p.goto(base)
  await click('cinema')
  await p.waitForSelector('.film-window.rendered canvas')
  await p.waitForFunction(() => document.querySelector('.film-controls input').valueAsNumber > 0.1)
  for (const [i, id] of [
    [1, 'central'],
    [2, 'ripon'],
    [0, 'light'],
  ]) {
    if (!i) await p.setViewportSize({ width: 390, height: 844 })
    await p.click('[data-shot="' + i + '"]')
    await p.waitForSelector('.film-window.rendered[data-scene="' + id + '"]')
    await p.waitForTimeout(250)
    await checkWidth()
    const canvas = p.locator('.film-window canvas')
    const start = await canvas.screenshot()
    await click('turn-right')
    assert.ok(!start.equals(await canvas.screenshot()), 'Film pan should change the frame for ' + id)
    await click('turn-left')
    assert.equal(await p.locator('.film-end .caption a').count(), 2)
    await capture('cinema-' + id)
  }
  await audit('3D tour')
  await click('turn-left')
  await p.locator('.film-controls input').press('End')
  assert.equal(await p.textContent('.timecode'), '0:24')
  await click('cinema-play')
  await p.waitForSelector('.film-window[data-scene=light]')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#modal', { state: 'hidden' })
  record('WebGL city film, all three views, phone resize, keyboard seek, replay and close')
  await p.setViewportSize({ width: 1280, height: 850 })
  await p.goto(base + '?view=atlas')
  await p.waitForSelector('[data-browse=guides]')
  await chooseFilter(p, '#category', 'photography')
  assert.match(await p.textContent('#results small[role=status]'), /8 places/)
  await click('gallery')
  await p.waitForSelector('#lightbox[open]')
  await p.keyboard.press('Escape')
  await chooseFilter(p, '#category', '')
  await p.click('[data-browse=guides]')
  await click('guide-next')
  assert.match(await p.textContent('.guide-copy h2'), /tiffin/)
  await p.locator('.guide').scrollIntoViewIfNeeded()
  await capture('neighbourhood', p.locator('.guide'))
  await p.click('.guide [data-nav=plan]')
  await p.waitForSelector('.road-legs')
  assert.ok((await p.locator('.stop').count()) >= 2)
  record('Neighbourhood carousel to shared day preview')
  await p.goto(base + '?view=plan&days=marina,central')
  await p.waitForSelector('.road-legs')
  const walk = await p.textContent('#road h2')
  assert.equal(await p.textContent('[data-mode=walk] b'), walk)
  await p.waitForSelector('[data-mode=drive] b:has-text("min")')
  const drive = await p.textContent('[data-mode=drive] b')
  await p.click('button[data-mode=drive]')
  await p.waitForSelector('#road[aria-busy=false] .road-legs')
  assert.notEqual(await p.textContent('#road h2'), walk)
  assert.equal(await p.textContent('#road h2'), drive)
  await p.selectOption('#stop-minutes', '30')
  assert.match(await p.textContent('.time-budget output'), /1 h 12 min/)
  await capture('street-plan')
  await audit('route budget')
  await p.click('#road [data-nav=map]')
  await p.waitForSelector('.route-label')
  await p.waitForSelector('.pin')
  await p.waitForTimeout(2400)
  await capture('street-trace')
  record('Offline graph estimates for both modes and MapLibre route')
  await p.goto(base + '?view=plan&days=zoo,central')
  await p.waitForSelector('#road[aria-busy=false]')
  assert.match(await p.textContent('#road'), /straight-line/)
  assert.equal(await p.textContent('[data-mode=drive] b'), 'No estimate')
  await p.route('**/routes/*.bin', (route) => route.abort())
  await p.goto(base + '?view=plan&days=marina,central')
  await p.waitForSelector('#road[aria-busy=false]')
  assert.match(await p.textContent('#road'), /unavailable/)
  await p.unroute('**/routes/*.bin')
  record('Unmapped entrance and failed graph use direct distance')
  await p.goto(base + '?view=map&layer=metro&place=metro-chennai-central')
  await p.waitForSelector('.pin.chosen')
  await p.waitForTimeout(1800)
  assert.equal(await p.locator('.metro-key b').count(), 2)
  await capture('metro-layer')
  await audit('Metro diagram')
  await click('map-list')
  assert.equal(await p.locator('.map-directory [data-select]').count(), 51)
  await p.click('[data-select=metro-wimco-nagar-depot]')
  await p.waitForSelector('.map-card [data-story=metro-wimco-nagar-depot]')
  assert.equal(await p.locator('.metro-key b').count(), 1)
  await p.click('[data-layer=places]')
  await p.waitForSelector('.map-overview')
  assert.equal(await p.locator('.pin.chosen').count(), 0)
  record('Metro diagram, two-line interchange, northern extension and return to all places')
  await mockSeason(p)
  await p.goto(base + '?view=atlas&story=museum')
  await p.waitForSelector('.visit')
  assert.match(await p.textContent('.visit'), /₹50/)
  await p.click('#modal [data-action=save]')
  await p.keyboard.press('Escape')
  await p.goto(base + '?view=atlas&story=central')
  await p.click('#modal [data-action=save]')
  await p.keyboard.press('Escape')
  await p.goto(base + '?view=saved')
  await p.waitForSelector('.saved-page #results .card')
  assert.ok(
    await p.evaluate(() => {
      const top = (selector) => document.querySelector(selector).getBoundingClientRect().top
      return top('#results .card') < top('.suggested') && top('.suggested') < top('.backup')
    }),
  )
  await capture('bookmarks')
  await p.click('[data-action=manage-saved]')
  assert.equal(await p.evaluate(() => document.activeElement.id), 'manage-saved')
  await p.click('.suggested [data-nav=plan]')
  await p.waitForSelector('#stop-minutes')
  assert.equal(await p.inputValue('#stop-minutes'), '30')
  assert.equal(new URL(p.url()).searchParams.get('days'), 'central,museum')
  assert.equal(await p.evaluate(() => localStorage.getItem('scape:plan')), null)
  record('Venue information, time allowance and bookmark suggestions without overwriting saved days')
  await p.clock.setFixedTime(new Date('2026-12-12T04:00:00Z'))
  await p.goto(base + '?view=live')
  await p.waitForSelector('.event-row')
  assert.equal(await p.locator('.event-row').count(), 3)
  const listing = p.locator('.event-row[data-event=dance]')
  assert.equal(
    await listing.locator('[itemprop=location] [itemprop=name]').getAttribute('content'),
    'Kalakshetra',
  )
  const aligned = await listing.evaluate((row) => {
    const date = row.querySelector('.event-time').parentElement
    const details = row.querySelector('h3').parentElement
    const actions = row.querySelector('[data-add]').parentElement
    return (
      date.offsetLeft === row.offsetLeft &&
      date.offsetTop === details.offsetTop &&
      details.offsetTop === actions.offsetTop &&
      date.offsetLeft < details.offsetLeft &&
      details.offsetLeft < actions.offsetLeft
    )
  })
  assert.ok(aligned, 'Desktop events should show date, details and venue actions on one row')
  await capture('season', p.locator('#schedule'))
  await audit('season')
  await p.click('#schedule [data-story=dance]')
  await p.keyboard.press('Escape')
  await p.click('#schedule [data-add=dance]')
  assert.match(await p.textContent('#toast'), /Added/)
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('scape:plan'))), [['dance']])
  await p.clock.setFixedTime(new Date('2027-01-02T00:00:00Z'))
  await p.reload()
  await p.waitForSelector('[data-city=visits] .visit')
  assert.equal(await p.locator('.event-row').count(), 0)
  record('Dated event selection and expiry using a fixed clock')
  await p.evaluate(() => localStorage.setItem('chennai-language', 'ta'))
  await p.setViewportSize({ width: 320, height: 690 })
  await p.goto(base)
  await p.evaluate(() => document.fonts.ready)
  const enoughSpace = async () =>
    assert.ok(
      await p.evaluate(() => {
        const film = document.querySelector('.cinema').getBoundingClientRect()
        const sound = document.querySelector('.sound-tray').getBoundingClientRect()
        const map = document.querySelector('.actions .primary').getBoundingClientRect()
        const moon = document.querySelector('[data-action=moon]').getBoundingClientRect()
        return (
          film.left - map.right >= 9 &&
          sound.top - film.bottom >= 10 &&
          (!moon.width || moon.left - sound.right >= 10) &&
          film.right <= innerWidth
        )
      }),
    )
  await enoughSpace()
  await capture('phone-tamil')
  await click('sound')
  await enoughSpace()
  await click('sound')
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await click('cinema')
  await p.waitForSelector('.film-window.rendered')
  await p.waitForTimeout(300)
  assert.equal(await p.inputValue('.film-controls input'), '0')
  await p.keyboard.press('Escape')
  record('Tamil cover spacing, sound state and reduced-motion film start')
  await p.evaluate(() => localStorage.setItem('scape:lite', 'true'))
  await p.goto(base)
  await click('cinema')
  await p.click('[data-shot="2"]')
  await p.waitForSelector('.still img.loaded')
  await p.locator('.still img').evaluate((img) => img.decode())
  await p.waitForTimeout(200)
  assert.equal(await p.locator('.film-end .caption a').count(), 2)
  assert.equal(await p.locator('.film-controls').isVisible(), false)
  await checkWidth()
  await capture('cinema-lite')
  await audit('Tamil photo tour')
  await p.keyboard.press('Escape')
  await p.goto(base + '?view=map&layer=metro&place=metro-chennai-central')
  await p.waitForSelector('.local .metro-trace')
  const focusPoint = await p.locator('#focus-place').boundingBox()
  const status = await p.locator('.map-status').boundingBox()
  assert.ok(focusPoint.y > status.y + status.height)
  assert.equal(await p.locator('.metro-trace').count(), 3)
  await capture('metro-phone')
  // A cached file can decode even when a mobile breakpoint hides it.
  for (const [width, height] of [
    [320, 690],
    [568, 320],
  ]) {
    await p.setViewportSize({ width, height })
    const preview = p.locator('.map-card .listing img')
    await preview.evaluate((img) => img.decode())
    assert.ok(await preview.isVisible(), 'Metro preview hidden at ' + width)
    await checkWidth()
  }
  await p.goto(base + '?view=plan&days=metro-kumananchavadi,metro-chennai-central')
  await p.setViewportSize({ width: 320, height: 690 })
  await p.waitForSelector('.stop .listing img')
  assert.equal(await p.locator('.stop .listing img:visible').count(), 2)
  await checkWidth()
  for (const dest of ['atlas', 'plan&days=marina,central', 'live']) {
    await p.goto(base + '?view=' + dest)
    await p.waitForSelector('main h1')
    await p.evaluate(() => document.fonts.ready)
    await checkWidth()
  }
  record('Tamil phone layouts and lightweight photographic tour')
  assert.deepEqual(errors, [])
  writeFileSync('test-results/extended.json', JSON.stringify(results, null, 2) + '\n')
} finally {
  await browser.close()
}
