import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { network, routeThrough, cycleLimit } from '../src/planner/streets.js'

const base = process.env.BASE || 'http://127.0.0.1:4173/'
const browser = await chromium.launch()
after(() => browser.close())

async function planner(t, days, preferences = []) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
    timezoneId: 'America/Los_Angeles',
  })
  t.after(() => page.close())
  page.setDefaultTimeout(8000)
  // Already Jan 4 in Chennai, still Jan 3 in the browser.
  await page.clock.setFixedTime(new Date('2027-01-03T19:00:00Z'))
  await page.route('https://*.open-meteo.com/**', (r) => r.abort())
  await page.route('**/api/updates', (r) => r.fulfill({ status: 503 }))
  await page.addInitScript(
    ({ days, preferences }) => {
      if (localStorage.getItem('scape:plan')) return
      localStorage.setItem('scape:plan', JSON.stringify(days))
      preferences.forEach((value, index) => {
        if (value) localStorage.setItem('scape:schedule-' + index, JSON.stringify(value))
      })
    },
    { days, preferences },
  )
  await page.goto(base + '?view=plan')
  await page.waitForSelector('#schedule-plan')
  return page
}
async function openSchedule(page) {
  if (!(await page.locator('#schedule-plan').evaluate((el) => el.open)))
    await page.click('#schedule-plan summary')
  await page.waitForSelector('#schedule-plan form')
}
async function checkDay(page) {
  await page.click('#schedule-plan button[value=check]')
  await page.waitForSelector('#schedule-plan ol')
  return page.locator('#schedule-plan [role=status]')
}

test('late visits show a next-day clock, never an hour above 23', async (t) => {
  const p = await planner(t, [['central']])
  await openSchedule(p)
  await p.fill('[name=start]', '23:44')
  const result = await checkDay(p)
  const range = await result.locator('li b').innerText()
  assert.match(range, /23:44.*00:29.*next day/i)
  assert.doesNotMatch(range, /\b(?:2[4-9]|[3-9]\d):/)
  assert.match(await result.innerText(), /crosses midnight/)
})

test('a past saved date defaults to the Chennai day plus index without losing other preferences', async (t) => {
  const p = await planner(
    t,
    [['marina'], ['central']],
    [{ date: '2027-01-12' }, { date: '2027-01-03', start: '11:15' }],
  )
  await openSchedule(p)
  assert.equal(await p.inputValue('[name=date]'), '2027-01-12')
  await p.click('[data-action=day][data-index="1"]')
  await openSchedule(p)
  assert.equal(await p.inputValue('[name=date]'), '2027-01-05')
  assert.equal(await p.inputValue('[name=start]'), '11:15')
})

test('a chosen transit stop is checked only against real preferences', async (t) => {
  const p = await planner(t, [['central']])
  await openSchedule(p)
  assert.doesNotMatch(await (await checkDay(p)).innerText(), /Outside preferences/)
  await p.selectOption('[name=interest]', 'nature')
  assert.match(await (await checkDay(p)).innerText(), /Outside preferences/)
})

test('cycle distinguishes a mapped over-limit route from a short unmapped trip', async (t) => {
  const stops = ['central', 'thyagaraja', 'armenian']
  const graph = network(JSON.parse(gunzipSync(readFileSync('public/routes/cycle.bin'))), 'cycle')
  const distance = routeThrough(graph, stops.slice(0, 2)).metres + routeThrough(graph, stops.slice(1)).metres
  assert.ok(distance > cycleLimit)
  const p = await planner(t, [stops, ['marina', 'light']])
  const cycle = p.locator('[data-action=travel][data-mode=cycle]')
  await cycle.click()
  await p.waitForSelector('#road[aria-busy=false]')
  assert.match(await cycle.innerText(), /20 km/)
  assert.match(await p.innerText('#road'), /20 km/)
  assert.equal(await p.locator('#road .road-legs').count(), 0)
  await p.click('[data-action=day][data-index="1"]')
  await p.waitForSelector('#road[aria-busy=false]')
  assert.doesNotMatch(await p.innerText('#road'), /20 km/)
})

test('long straight-line trips explain the cycling limit without claiming a mapped route', async (t) => {
  const p = await planner(t, [['croc', 'marina']])
  const cycle = p.locator('[data-action=travel][data-mode=cycle]')
  await cycle.click()
  await p.waitForSelector('#road[aria-busy=false]')
  assert.ok(Number(await p.getAttribute('#road', 'data-total')) * 1000 > cycleLimit)
  assert.match(await cycle.innerText(), /20 km/)
  assert.match(await p.innerText('#road'), /straight-line.*20 km/s)
  assert.doesNotMatch(await p.innerText('#road'), /mapped cycling route exceeds/)
})

test('an entirely unknown admission total does not imply free entry', async (t) => {
  const p = await planner(t, [['marina']])
  await openSchedule(p)
  const result = await checkDay(p)
  assert.match(await result.locator('p').innerText(), /Fee unknown/)
  assert.doesNotMatch(await result.innerText(), /₹0/)
})

test('partial admission gives the known subtotal, missing count and budget warning', async (t) => {
  const p = await planner(t, [['croc', 'marina', 'central']])
  await openSchedule(p)
  await p.fill('[name=budget]', '100')
  const result = await checkDay(p)
  const total = await result.locator('p').innerText()
  assert.match(total, /₹110.*2 stops/i)
  assert.match(total, /Over budget/)
})

test('a documented zero fee stays distinct from missing fee data', async (t) => {
  const p = await planner(t, [['little-mount']])
  await openSchedule(p)
  assert.match(await (await checkDay(p)).locator('p').innerText(), /₹0/)
})

test('removing an empty day moves later preferences and clears the vacated slot', async (t) => {
  const first = { date: '2027-01-05', start: '09:00' }
  const third = { date: '2027-01-09', start: '14:00', budget: '300', family: 'on' }
  const p = await planner(t, [['central'], [], ['marina']], [first, { start: '11:00' }, third])
  await p.click('[data-action=day][data-index="1"]')
  await p.click('[data-action=less]')
  await p.reload()
  await p.click('[data-action=day][data-index="1"]')
  await openSchedule(p)
  assert.equal(await p.inputValue('[name=start]'), '14:00')
  assert.deepEqual(
    await p.evaluate(() => [0, 1, 2].map((i) => JSON.parse(localStorage.getItem('scape:schedule-' + i)))),
    [first, third, null],
  )
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('scape:plan'))), [
    ['central'],
    ['marina'],
  ])
})

const savedPlan = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('scape:plan')))

test('remove and undo work for the last stop, including after switching days', async (t) => {
  const days = [['central'], ['marina']]
  const p = await planner(t, days)
  await p.click('[data-action=remove]')
  assert.deepEqual(await savedPlan(p), [[], ['marina']])
  assert.equal(await p.locator('[data-action=undo]').count(), 1)
  await p.click('[data-action=day][data-index="1"]')
  assert.equal(await p.locator('[data-action=undo]').count(), 0)
  await p.click('[data-action=day][data-index="0"]')
  await p.click('[data-action=undo]')
  assert.deepEqual(await savedPlan(p), days)
  assert.equal(await p.locator('[data-action=undo]').count(), 0)
})

test('replacement can be undone in place and a later edit cannot be lost', async (t) => {
  const days = [['central', 'marina', 'light']]
  const p = await planner(t, days)
  await p.click('[data-action=replace][data-index="1"]')
  await p.fill('#query', 'Ripon')
  await p.click('#matches [data-add=ripon]')
  assert.deepEqual(await savedPlan(p), [['central', 'ripon', 'light']])
  assert.equal(await p.locator('[data-action=undo]').count(), 1)
  await p.click('[data-action=undo]')
  assert.deepEqual(await savedPlan(p), days)
  await p.click('[data-action=remove][data-index="1"]')
  await p.click('[data-action=down][data-index="0"]')
  assert.equal(await p.locator('[data-action=undo]').count(), 0)
  assert.deepEqual(await savedPlan(p), [['light', 'central']])
})

test('an open schedule preserves drafts and flags stale results after an edit', async (t) => {
  const p = await planner(t, [['central', 'marina'], ['fort']])
  await openSchedule(p)
  await p.fill('[name=start]', '10:05')
  await checkDay(p)
  await p.click('[data-action=down][data-index="0"]')
  assert.equal(await p.locator('#schedule-plan[open]').count(), 1)
  await p.waitForSelector('#schedule-plan form')
  assert.match(await p.innerText('#schedule-plan .schedule-stale:visible'), /out of date/i)
  assert.equal(await p.locator('#schedule-plan ol').count(), 0)
  await p.fill('[name=budget]', '280')
  await p.click('[data-action=language]')
  assert.equal(await p.inputValue('[name=budget]'), '280')
  assert.equal(await p.inputValue('[name=start]'), '10:05')
  await checkDay(p)
  await p.click('[data-action=day][data-index="1"]')
  assert.equal(await p.inputValue('[name=start]'), '09:00')
  await p.click('#schedule-plan summary')
  await p.click('[data-action=day][data-index="0"]')
  assert.equal(await p.locator('#schedule-plan[open]').count(), 0)
})

test('copy all fills gaps in order, appends, reports overflow and preserves existing stops', async (t) => {
  const p = await planner(t, [['fort'], [], ['central'], ['ripon'], ['avm'], ['library']])
  await p.goto(base + '?view=plan&days=marina,light~victoria~museum')
  await p.waitForSelector('[data-action=copy-day]')
  assert.equal(await p.locator('[data-action=copy-all]').count(), 1)
  await p.click('[data-action=copy-all]')
  assert.deepEqual(await savedPlan(p), [
    ['fort'],
    ['marina', 'light'],
    ['central'],
    ['ripon'],
    ['avm'],
    ['library'],
    ['victoria'],
  ])
  assert.equal(new URL(p.url()).searchParams.has('days'), false)
  assert.match(await p.innerText('.planner'), /1 day did not fit/)
  await p.goto(base + '?view=plan&days=light~fort')
  await p.waitForSelector('[data-action=mine]')
  assert.equal(await p.locator('[data-action=copy-all]').count(), 0)
  assert.match(await p.innerText('.planner'), /2 days did not fit/)
})

test('keyboard undo stays visible when the open schedule reloads', async (t) => {
  const p = await planner(t, [['marina', 'central', 'fort', 'ripon']])
  await openSchedule(p)
  await checkDay(p)
  const visibleFocus = async (selector) => {
    await p.waitForSelector('#schedule-plan form')
    const visible = await p.locator(selector).evaluate((el) => {
      const box = el.getBoundingClientRect()
      return (
        document.activeElement === el &&
        box.top >= document.querySelector('header').getBoundingClientRect().bottom &&
        box.bottom <= innerHeight - 64
      )
    })
    assert.ok(visible, selector + ' should be focused and visible')
  }
  await p.click('[data-action=remove][data-index="2"]')
  await visibleFocus('[data-action=undo]')
  await p.keyboard.press('Enter')
  await visibleFocus('.stop [data-story=fort]')
  assert.deepEqual(await savedPlan(p), [['marina', 'central', 'fort', 'ripon']])
})
