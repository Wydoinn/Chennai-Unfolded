import { places } from '../src/catalog/content.js'
import '../scripts/results.mjs'
import { day, localDate, localTime } from '../server/dates.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const base = process.env.BASE || 'http://127.0.0.1:4173/'
const b = await chromium.launch({
  args: ['--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
})
const checks = []
const pass = (value) => {
  checks.push(value)
  console.log(value)
}
try {
  const context = await b.newContext({
    serviceWorkers: 'block',
    permissions: ['clipboard-read', 'clipboard-write', 'geolocation'],
    geolocation: { longitude: 80.28368, latitude: 13.05418 },
  })
  const p = await context.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(12000)
  const click = (action) =>
    p
      .locator('[data-action="' + action + '"]')
      .first()
      .click()
  const copy = () => p.evaluate(() => navigator.clipboard.readText())
  await p.goto(base)
  await p.waitForSelector('[data-action=sound][aria-pressed=true]')
  await click('sound')
  await p.waitForSelector('[data-action=sound][aria-pressed=false]')
  await p.reload()
  await p.waitForSelector('[data-action=sound][aria-pressed=false]')
  await click('sound')
  await p.waitForSelector('[data-action=sound][aria-pressed=true]')
  pass('Surf defaults on and persists an explicit mute')
  await click('search')
  await click('near')
  await p.waitForFunction(() => document.querySelector('#matches button small')?.innerText.includes('0 km'))
  assert.equal(await p.locator('#matches button').first().getAttribute('data-story'), 'marina')
  await p.locator('#matches button').first().click()
  await click('share')
  await p.waitForFunction(() => document.querySelector('#feedback').textContent.includes('copied'))
  assert.equal(new URL(await copy()).searchParams.get('story'), 'marina')
  pass('Simulated position and place link copy')
  await p.goto(base + '?view=plan&days=metro-egmore,metro-lic~museum')
  await p.locator('.transit > details > summary').first().click()
  assert.match(await p.locator('.transit > details').first().innerText(), /Chennai Central/)
  await click('share-plan')
  await p.waitForTimeout(120)
  assert.equal(new URL(await copy()).searchParams.get('days'), 'metro-egmore,metro-lic~museum')
  await p.screenshot({ path: 'test-results/interchange.jpg', quality: 88 })
  pass('Shared plan and offline Metro interchange')
  await p.goto(base + '?view=tour&trip=1')
  await p.waitForSelector('.pin.chosen')
  await p.waitForSelector('.map-card [data-story=marina]')
  await click('map-play')
  assert.equal(await p.getAttribute('[data-action=map-play]', 'aria-label'), 'Play')
  await click('map-next')
  await p.waitForSelector('.map-card [data-story=vivekananda]')
  await p.waitForTimeout(2600)
  await click('map-tools')
  await click('map-share')
  await p.waitForTimeout(180)
  const url = new URL(await copy())
  assert.equal(url.searchParams.get('place'), 'vivekananda')
  assert.equal(url.searchParams.get('cam').split(',').length, 5)
  await p.goto(url.href)
  await p.waitForSelector('.pin.chosen[data-pin=vivekananda]')
  pass('Automatic flyover, pause, next, camera share and reload')
  // Exercise both weather panels without relying on a public service in CI.
  const instant = Date.now()
  const time = localDate(instant) + 'T' + localTime(instant)
  const dates = [0, 1, 2].map((i) => localDate(instant + i * day))
  await p.route('https://api.open-meteo.com/**', (r) =>
    r.fulfill({
      json: {
        current: { time, temperature_2m: 28, relative_humidity_2m: 75 },
        daily: {
          time: dates,
          sunrise: dates.map((d) => d + 'T06:10'),
          sunset: dates.map((d) => d + 'T18:00'),
          temperature_2m_min: [20, 21, 22],
          temperature_2m_max: [32, 31, 30],
          precipitation_probability_max: [65, 0, null],
        },
      },
    }),
  )
  await p.route('https://air-quality-api.open-meteo.com/**', (r) =>
    r.fulfill({ json: { current: { time, us_aqi: 45, pm2_5: 8 } } }),
  )
  await p.goto(base + '?view=live')
  await p.waitForSelector('.live-panels article > h2')
  assert.deepEqual(
    await p
      .locator('.live-panels article > h2')
      .allTextContents()
      .then((titles) => titles.map((title) => title.trim())),
    ['Weather', 'Air quality', 'Transport'],
  )
  await p.waitForSelector('[data-live=forecast] .live-value')
  await p.waitForSelector('[data-live=air] .live-value')
  assert.equal(await p.locator('.weather-plate svg').count(), 1)
  await p.screenshot({ path: 'test-results/live.jpg', quality: 87 })
  assert.match(await p.innerText('[data-live=forecast]'), /28°C/)
  assert.match(await p.innerText('[data-live=air]'), /45 US AQI/)
  assert.match(await p.innerText('[data-live=forecast]'), /Peak rain chance 65%/)
  assert.equal((await p.innerText('[data-live=forecast]')).match(/Peak rain chance/g).length, 2)
  await p.goto(base + '?view=plan&days=avm,museum')
  await p.click('#schedule-plan summary')
  await p.fill('[name=date]', dates[0])
  await p.click('button[value=check]')
  await p.waitForSelector('.sun-times a[href*="collection=monsoon"]')
  assert.match(await p.innerText('.sun-times'), /Peak rain chance 65%/)
  pass('Weather, indoor alternatives and air panels render timestamped model responses')
  const fallback = await b.newPage({ serviceWorkers: 'block', viewport: { width: 375, height: 812 } })
  // OffscreenCanvas has its own prototype in the worker realm. Apply the
  // same no-WebGL fixture there and exercise the whole fallback chain.
  await fallback.route('**/tide-worker-*.js', async (route) => {
    const script = await route.fetch()
    const noGL = `{
      const get = OffscreenCanvas.prototype.getContext
      OffscreenCanvas.prototype.getContext = function (type, ...opts) {
        return type.startsWith('webgl') ? null : get.call(this, type, ...opts)
      }
    }`
    await route.fulfill({ contentType: 'text/javascript', body: noGL + (await script.text()) })
  })
  await fallback.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...opts) {
      return type.startsWith('webgl') ? null : get.call(this, type, ...opts)
    }
  })
  await fallback.goto(base + '?view=map&place=shore')
  await fallback.waitForSelector('.local', { timeout: 10000 })
  await fallback.waitForSelector('.map-card [data-story=shore]')
  await fallback.goto(base + '?view=tour&trip=0')
  await fallback.waitForSelector('.local')
  await fallback.waitForSelector('.retry-map')
  assert.equal(await fallback.textContent('.counter'), '1 / 4')
  const frames = await fallback.evaluate(async () => {
    const svg = document.querySelector('.local')
    const boxes = new Set([svg.getAttribute('viewBox')])
    document.querySelector('[data-action=map-next]').click()
    for (let frame = 0; frame < 10; frame++) {
      await new Promise(requestAnimationFrame)
      boxes.add(svg.getAttribute('viewBox'))
    }
    return boxes.size
  })
  assert.ok(frames > 2, 'Fallback camera should move continuously between stops')
  await fallback.click('.map-back')
  await fallback.waitForSelector('#map-category')
  await fallback.waitForSelector('.local')
  assert.equal(await fallback.locator('.local [data-select]').count(), places.length)
  const width = await fallback.locator('.local').evaluate((svg) => svg.viewBox.baseVal.width)
  await fallback.mouse.move(152, 347)
  await fallback.mouse.wheel(0, -120)
  await fallback.waitForFunction(
    (before) => document.querySelector('.local').viewBox.baseVal.width < before,
    width,
    { timeout: 4000 },
  )
  assert.equal(await fallback.evaluate(() => scrollY), 0)
  pass(
    'Fallback camera interpolates without WebGL, exits four stops to the whole catalog and zooms with the wheel',
  )
  let movieRequests = 0
  fallback.on('request', (r) => {
    if (r.url().endsWith('/video/marina.mp4')) movieRequests++
  })
  await fallback.goto(base)
  await fallback.waitForSelector('.hero video', { state: 'attached' })
  await fallback.waitForTimeout(300)
  const pan = await fallback.evaluate(async () => {
    const road = document.querySelector('.street')
    const positions = async (y) => {
      scrollBy(0, road.getBoundingClientRect().top - y)
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      return ['.station-print', '.market-goers', '.auto-print'].map(
        (sel) => road.querySelector(sel).getBoundingClientRect().left,
      )
    }
    const first = await positions(430),
      second = await positions(250)
    scrollTo(0, 0)
    return first.map((x, i) => Math.abs(x - second[i]))
  })
  assert.ok(pan[0] > 1 && pan[1] > pan[0] && pan[2] > pan[1], 'three depths still move before video opt-in')
  assert.equal(movieRequests, 0)
  await fallback.click('[data-action=motion]')
  await fallback.waitForSelector('.hero video.visible')
  assert.ok(movieRequests > 0)
  await fallback.click('[data-action=motion]')
  await fallback.click('[data-action=cinema]')
  await fallback.waitForSelector('.film-end .caption a')
  await fallback.waitForSelector('.still img.loaded')
  assert.equal(await fallback.locator('.film-controls').isVisible(), false)
  await fallback.click('.clip-play')
  for (const id of ['light', 'central', 'ripon']) {
    await fallback.waitForFunction(
      (id) => {
        const clip = document.querySelector('.film-window video')
        return clip?.src.endsWith(id + '.mp4') && clip.currentTime > 0 && clip.readyState >= 2
      },
      id,
      { timeout: 8000 },
    )
    const clip = fallback.locator('.film-window video')
    assert.equal(await clip.evaluate((v) => v.videoWidth), 1280)
    assert.equal(await fallback.locator('.film-end .caption a').count(), 2)
    await clip.evaluate((v) => (v.currentTime = v.duration - 0.15))
  }
  await fallback.keyboard.press('Escape')
  await fallback.waitForSelector('.film-window video', { state: 'detached' })
  pass('No-WebGL southern overview, list, still photos and all three on-demand film clips')
  const savedPlan = () => p.evaluate(() => JSON.parse(localStorage.getItem('scape:plan')))
  await p.goto(base + '?view=atlas&story=marina')
  await p.locator('#modal [data-add=marina]').click()
  assert.equal(await p.getAttribute('#feedback [data-nav=plan]', 'href'), '?view=plan')
  await p.keyboard.press('Escape')
  await click('ideas')
  const previews = p.locator('#modal [data-nav=plan]')
  assert.equal(await previews.count(), 4)
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({ path: 'test-results/weekend.jpg', animations: 'disabled', quality: 88 })
  await previews.first().click()
  assert.deepEqual(await savedPlan(), [['marina']])
  await click('copy-day')
  const plan = [['marina'], ['central', 'victoria', 'ripon', 'station-egmore']]
  assert.deepEqual(await savedPlan(), plan)
  assert.equal(new URL(p.url()).searchParams.has('days'), false)
  await p.locator('nav [data-nav=atlas]').click()
  await p.locator('nav [data-nav=plan]').click()
  assert.equal(await p.getAttribute('[data-action=day][aria-pressed=true]', 'data-index'), '1')
  await p.reload()
  assert.deepEqual(await savedPlan(), plan)
  await click('more')
  await p.locator('.ideas a').nth(1).click()
  await click('copy-day')
  plan.push(['senate', 'marina', 'vivekananda', 'light', 'santhome'])
  assert.deepEqual(await savedPlan(), plan)
  pass('Weekend previews, safe copy, active day, persistence and empty day reuse')
  await p.setViewportSize({ width: 320, height: 660 })
  await click('language')
  await click('share-plan')
  const serialized = plan.map((day) => day.join(',')).join('~')
  await p.waitForFunction(
    async (value) => new URL(await navigator.clipboard.readText()).searchParams.get('days') === value,
    serialized,
  )
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320)
  await p.screenshot({ path: 'test-results/copied-mobile.jpg', animations: 'disabled', quality: 90 })
  await p.setViewportSize({ width: 844, height: 390 })
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 844)
  await click('language')
  pass('Shared copied plan at 320px in Tamil and checked landscape reflow')
  const full = Array.from({ length: 7 }, () => ['central'])
  await p.evaluate((days) => localStorage.setItem('scape:plan', JSON.stringify(days)), full)
  await p.goto(base + '?view=plan&days=fort')
  assert.equal(await p.locator('[data-action=copy-day]').count(), 0)
  assert.match(await p.innerText('main'), /All seven days/)
  await click('mine')
  assert.deepEqual(await savedPlan(), full)
  pass('Seven occupied days protected from replacement')
  await p.goto(base + '?view=atlas&story=%3Csvg%20onload%3Dalert(1)%3E')
  assert.equal(await p.locator('dialog[open]').count(), 0)
  await p.fill('#filter', '<b>area</b>')
  assert.equal(await p.locator('#results b').count(), 0)
  assert.deepEqual(errors, [])
  pass('Invalid place and literal search strings')
  writeFileSync('test-results/features.json', JSON.stringify({ engine: b.version(), checks }, null, 2))
} finally {
  await b.close()
}
