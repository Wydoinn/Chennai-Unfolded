import { snapshot, admission } from './city-fixtures.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const base = process.env.BASE || 'http://127.0.0.1:4173/'
const browser = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] })
try {
  const p = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 1200, height: 810 } })
  p.setDefaultTimeout(10000)
  const errors = []
  p.on('pageerror', (e) => errors.push(String(e)))
  await p.addInitScript(() => {
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args)
        window.surfContext = this
      }
    }
    localStorage.setItem('scape:saved', '["marina"]')
  })
  await p.goto(base)
  await p.click('.intro h1')
  await p.waitForFunction(() => window.surfContext?.state === 'running')
  await p.click('nav [data-nav=plan]')
  await p.waitForFunction(() => window.surfContext.state === 'suspended')
  await p.click('.next-stops [data-add=marina]')
  assert.equal(await p.locator('.stop').count(), 1)
  await p.locator('.nearby-stop [data-add]').first().click()
  await p.waitForSelector('.road-legs')
  assert.equal(await p.locator('.stop').count(), 2)
  assert.equal(await p.locator('.day-tabs span').first().textContent(), '2/5')
  await p.click('header .brand[data-nav=home]')
  await p.waitForFunction(() => window.surfContext.state === 'running')
  await p.click('[data-action=sound]')
  await p.waitForFunction(() => window.surfContext.state === 'suspended')
  console.log('Audio gesture, navigation, mute, bookmarks and nearby route passed')

  // A static-only deployment must not promote an article to a current event.
  let updates = 0
  await p.route('**/api/updates', async (r) => {
    if (++updates === 1) return r.fulfill({ status: 404 })
    return r.fulfill({ json: snapshot(Date.now(), [admission]) })
  })
  await p.route('https://*.open-meteo.com/**', (r) => r.abort())
  await p.goto(base + '?view=live')
  await p
    .locator('[data-city=calendar]')
    .getByText(/unavailable/)
    .waitFor()
  assert.equal(await p.locator('.event-row').count(), 0)
  assert.ok(await p.locator('a[href="https://chennaimetrorail.org/time-table/"]').isVisible())
  assert.ok(await p.locator('a[href="https://musicacademymadras.in/conference-concerts/"]').count())

  await p.fill('#event-search', 'museum')
  await p.click('[data-city=calendar] [data-action=retry-updates]')
  await p.waitForSelector('[data-city=visits] .visit')
  assert.equal(await p.inputValue('#event-search'), 'museum')
  assert.equal(updates, 2)

  const page = await browser.newPage({
    serviceWorkers: 'block',
    viewport: { width: 360, height: 760 },
    timezoneId: 'America/New_York',
  })
  page.setDefaultTimeout(9000)
  page.on('pageerror', (e) => errors.push(e.message))
  const at = Date.parse('2028-05-01T18:28:30Z')
  await page.clock.install({ time: new Date(at) })
  let reads = 0,
    airReads = 0
  await page.route('**/api/updates', async (route) => {
    reads++
    if (reads === 2) return route.fulfill({ status: 503, json: [] })
    const data = snapshot(await page.evaluate(() => Date.now()), [
      {
        title: reads === 1 ? 'Gallery opening' : 'Evening concert',
        venue: 'Kalakshetra',
        start: '2028-05-02',
      },
      { title: 'Closing today', venue: 'Kalakshetra', start: '2028-05-01' },
      { source: 'metro', kind: 'metro', published: '2028-05-01', title: 'Train service update' },
      { source: 'local', kind: 'report', published: '2028-05-01', title: '<img src=x> Concert & lecture' },
    ])
    data.items.push({ ...data.items[0], url: 'javascript:alert(1)', title: 'Unsafe' })
    return route.fulfill({ json: data })
  })
  let forecastReads = 0
  await page.route('https://api.open-meteo.com/**', (r) => {
    forecastReads++
    return r.abort()
  })
  await page.route('https://air-quality-api.open-meteo.com/**', (route) => {
    if (++airReads === 1) return route.abort()
    return route.fulfill({ json: { current: { time: '2028-05-01T23:45', us_aqi: 45, pm2_5: 8 } } })
  })
  await page.goto(base + '?view=live')
  const feed = page.locator('[data-city=calendar]')
  await feed.getByText('Closing today').waitFor()
  await page.locator('[data-city=metro] .bulletin').waitFor()
  await page.locator('[data-city=reports] .bulletin').waitFor()
  assert.match(await page.innerText('[data-city=reports]'), /Concert & lecture/)
  assert.equal(await page.locator('[data-city] img').count(), 0)
  assert.doesNotMatch(await feed.innerText(), /Unsafe/)
  const air = page.locator('[data-live=air]')
  await air.getByText(/unavailable/).waitFor()
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await air.locator('.live-value').waitFor()
  assert.equal(
    (await page.locator('.live-panels article:has([data-live=air]) > h2').innerText()).trim(),
    'Air quality',
  )
  assert.match(await air.innerText(), /45 US AQI/)
  assert.equal(airReads, 2)
  const weatherRetries = forecastReads
  const retry = page.locator('[data-live=forecast] [data-action=retry-live]')
  await retry.click()
  await page.waitForSelector('[data-live=forecast][aria-busy=false] button')
  assert.equal(forecastReads, weatherRetries + 1)
  assert.equal(airReads, 2)
  assert.match(await air.innerText(), /45 US AQI/)
  await feed.getByText(/Stale/).first().waitFor()
  assert.match(await feed.innerText(), /Gallery opening/)
  await page.clock.fastForward(2 * 60000)
  await feed.getByText('Closing today').waitFor({ state: 'detached' })
  await feed.getByText('Evening concert').waitFor()
  assert.equal(reads, 3)
  assert.doesNotMatch(await feed.innerText(), /Gallery opening|Stale|Closing today/)
  console.log('Calendar and weather recovery, safe display and Chennai midnight expiry passed')

  // Every view is opened before publication, then kept open across insertion,
  // a schedule change, a cancellation and the final explicit end time.
  for (const [path, selector] of [
    ['live', '[data-city=calendar]'],
    ['atlas&story=dance', '#modal [data-city=story]'],
    ['walk&guide=elliot', '[data-city=guide]'],
    ['atlas&section=guides', '[data-city=season]'],
    ['plan&days=dance,museum', '[data-city=plan]'],
    ['plan', '[data-city=season]'],
  ]) {
    const q = await browser.newPage({
      serviceWorkers: 'block',
      viewport: { width: 360, height: 760 },
      timezoneId: 'Europe/London',
    })
    q.on('pageerror', (e) => errors.push(e.message))
    q.setDefaultTimeout(7000)
    await q.clock.install({ time: new Date('2029-12-31T18:15:00Z') })
    await q.route('https://*.open-meteo.com/**', (r) => r.abort())
    let revision = 0
    await q.route('**/api/updates', async (r) => {
      const festival = {
        title: 'Year-end dance festival',
        venue: 'Kalakshetra',
        start: revision >= 2 ? '2029-12-31T23:56' : '2029-12-31T23:55',
        end: '2030-01-01T00:01',
        status: revision === 3 ? 'EventCancelled' : revision === 2 ? 'EventRescheduled' : 'EventScheduled',
      }
      const when = await q.evaluate(() => Date.now())
      return r.fulfill({ json: snapshot(when, revision ? [festival, admission] : [admission]) })
    })
    await q.goto(base + '?view=' + path)
    const panel = q.locator(selector)
    await panel.waitFor({ state: 'attached' })
    const title = panel.getByText('Year-end dance festival')
    assert.equal(await title.count(), 0)
    for (revision = 1; revision <= 4; revision++) {
      await q.evaluate(() => window.dispatchEvent(new Event('online')))
      if (revision === 3) await title.waitFor({ state: 'detached' })
      else if (revision === 2)
        await panel
          .getByText(/Rescheduled/)
          .first()
          .waitFor()
      else await title.waitFor()
    }
    assert.equal(await q.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, path)
    if (path === 'live') {
      assert.equal(
        await panel
          .locator('[itemtype="https://schema.org/Event"] [itemprop=startDate]')
          .getAttribute('content'),
        '2029-12-31T23:56:00+05:30',
      )
      await q.fill('#event-search', 'Tamil')
      assert.equal(await title.count(), 0)
      await q.click('[data-reset-events]')
      await q.selectOption('#event-category', 'season')
      await title.waitFor()
      await q.fill('#event-date', '2030-01-01')
      await q.fill('#event-search', 'Kalakshetra')
      await title.waitFor()
      await q.click('.language')
      await title.waitFor()
      assert.match(await panel.innerText(), /சரிபார்ப்பு/)
      assert.equal(await q.inputValue('#event-search'), 'Kalakshetra')
      assert.equal(await q.inputValue('#event-category'), 'season')
      assert.equal(await q.inputValue('#event-date'), '2030-01-01')
      await q.fill('#event-search', 'கலாக்ஷேத்ரா')
      await title.waitFor()
    }
    await q.clock.fastForward(17 * 60000)
    await title.waitFor({ state: 'detached' })
    assert.equal(await q.locator('[data-event=dance]').count(), 0)
    await q.close()
    console.log('Published, moved, cancelled, restored and expired · ' + path)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
