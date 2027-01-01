import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'

const base = process.env.BASE || 'http://127.0.0.1:4173/'
const browser = await chromium.launch()
const errors = []
try {
  const context = await browser.newContext({
    viewport: { width: 320, height: 720 },
    colorScheme: 'dark',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  page.on('pageerror', (error) => errors.push(error.message))
  const theme = (value) => page.waitForSelector('html[data-theme="' + value + '"]', { state: 'attached' })
  const toggle = (next, container = 'header') =>
    page.locator(container).getByRole('button', { name: 'Switch to ' + next + ' mode', exact: true })
  const checkToggle = async (next, container) => {
    const button = toggle(next, container)
    assert.equal(await button.count(), 1)
    assert.ok(await button.locator('.to-' + next + ' svg').isVisible())
    assert.equal(await button.locator('svg:visible').count(), 1)
  }
  const audit = async () => {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
    const { violations } = await new AxeBuilder({ page }).analyze()
    assert.deepEqual(
      violations.filter((v) => ['serious', 'critical'].includes(v.impact)),
      [],
    )
  }
  await page.goto(base + '?view=atlas')
  await page.waitForSelector('.card')
  await theme('light')
  assert.ok(
    !(await page.evaluate(() =>
      performance.getEntriesByType('resource').some((r) => r.name.endsWith('/marina-phone.webp')),
    )),
  )
  await page.evaluate(() => localStorage.setItem('scape:appearance', JSON.stringify('system')))
  await page.reload()
  await page.waitForSelector('.card')
  await theme('light')
  await page.fill('#filter', 'Marina')
  await checkToggle('dark')
  await toggle('dark').click()
  await theme('dark')
  assert.equal(await page.locator('dialog[open]').count(), 0)
  await checkToggle('light')
  await toggle('light').click()
  await theme('light')
  await page.click('.menu')
  await checkToggle('dark', '.menu-index')
  await audit()
  await toggle('dark', '.menu-index').focus()
  await page.keyboard.press('Space')
  await theme('dark')
  assert.ok(await toggle('light', '.menu-index').evaluate((el) => el === document.activeElement))
  await audit()
  await page.emulateMedia({ colorScheme: 'light' })
  await page.keyboard.press('Escape')
  assert.equal(await page.inputValue('#filter'), 'Marina')
  await page.reload()
  await page.waitForSelector('.card')
  await theme('dark')
  await page.setViewportSize({ width: 921, height: 760 })
  await toggle('light').focus()
  await page.keyboard.press('Enter')
  await theme('light')
  assert.ok(await toggle('dark').evaluate((el) => el === document.activeElement))
  await page.keyboard.press('Space')
  await theme('dark')
  await checkToggle('light')
  assert.equal(await page.locator('dialog[open]').count(), 0)
  await audit()
  await theme('dark')
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('.appearance-toggle:focus').count())
  await page.goto(base + 'place/marina.html')
  await theme('dark')
  await page.goto(base + '?view=tour&trip=0')
  await page.waitForSelector('.map-card')
  await audit()
  await toggle('light').click()
  await theme('light')
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.reload()
  await page.waitForSelector('.map-card')
  await theme('light')
  await page.goto(base + 'place/marina.html')
  await theme('light')
  const other = await context.newPage()
  await other.goto(base + '?view=saved')
  await other.locator('header .appearance-toggle').click()
  await theme('dark')
  await other.close()

  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Storage denied')
      },
    })
  })
  await page.goto(base + '?view=saved')
  await theme('light')
  await toggle('dark').click()
  await theme('dark')
  await toggle('light').click()
  await theme('light')
  assert.deepEqual(errors, [])
  console.log(
    'Light by default, direct moon/sun controls, keyboard access, cross-tab persistence, denied storage and preserved search',
  )
} finally {
  await browser.close()
}
