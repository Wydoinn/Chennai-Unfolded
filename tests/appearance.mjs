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
  await page.click('.menu')
  assert.deepEqual(await page.locator('.appearance label').allTextContents(), ['Light', 'Dark'])
  assert.equal(await page.locator('.appearance input:checked').inputValue(), 'light')
  await audit()
  await page.focus('.appearance input:checked')
  await page.keyboard.press('ArrowRight')
  await theme('dark')
  await audit()
  await page.emulateMedia({ colorScheme: 'light' })
  await page.keyboard.press('Escape')
  assert.equal(await page.inputValue('#filter'), 'Marina')
  await page.reload()
  await page.waitForSelector('.card')
  await theme('dark')
  await page.setViewportSize({ width: 921, height: 760 })
  await page.click('.appearance-toggle')
  assert.deepEqual(await page.locator('.appearance label').allTextContents(), ['Light', 'Dark'])
  assert.ok(await page.locator('.appearance input[value=dark]:focus').count())
  await page.keyboard.press('ArrowLeft')
  await theme('light')
  assert.ok(await page.locator('.appearance input[value=light]:focus').count())
  await page.keyboard.press('ArrowRight')
  await theme('dark')
  await audit()
  await theme('dark')
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('.appearance-toggle:focus').count())
  await page.goto(base + 'place/marina.html')
  await theme('dark')
  await page.goto(base + '?view=tour&trip=0')
  await page.waitForSelector('.map-card')
  await audit()
  await page.click('.appearance-toggle')
  await page.keyboard.press('ArrowRight')
  await theme('light')
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.reload()
  await page.waitForSelector('.map-card')
  await theme('light')
  await page.goto(base + 'place/marina.html')
  await theme('light')

  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Storage denied')
      },
    })
  })
  await page.goto(base + '?view=saved')
  await theme('light')
  await page.click('.appearance-toggle')
  await page.keyboard.press('ArrowRight')
  await theme('dark')
  await page.keyboard.press('ArrowLeft')
  await theme('light')
  assert.deepEqual(errors, [])
  console.log(
    'Light by default, two persistent theme choices, keyboard access, denied storage and preserved search',
  )
} finally {
  await browser.close()
}
