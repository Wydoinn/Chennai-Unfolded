import '../scripts/results.mjs'
import { sampleContrast } from './sample-contrast.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu'] })
const p = await b.newPage({ serviceWorkers: 'block', reducedMotion: 'reduce' })
const lab = await b.newPage()
const summary = []
async function verify(region, select, language, width, label) {
  const hero = p.locator(region)
  await hero.scrollIntoViewIfNeeded()
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(210)
  const info = await hero.evaluate((node, sel) => {
    const base = node.getBoundingClientRect()
    return [...node.querySelectorAll(sel)].map((el, i) => {
      const rng = document.createRange()
      rng.selectNodeContents([...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()))
      const r = rng.getBoundingClientRect()
      return {
        s: (el.className || el.tagName) + '-' + i,
        color: getComputedStyle(el).color.match(/\d+/g).map(Number),
        rect: [r.left - base.left, r.top - base.top, r.right - base.left, r.bottom - base.top],
      }
    })
  }, select)
  const actual = await hero.screenshot({ animations: 'disabled' })
  const hide = await p.addStyleTag({
    content: region + ' *{-webkit-text-fill-color:transparent!important;text-shadow:none!important}',
  })
  const back = await hero.screenshot({ animations: 'disabled' })
  await hide.evaluate((el) => el.remove())
  const ratios = await sampleContrast(lab, info, actual, back)
  summary.push({ language, width, label, minimum: Math.min(...Object.values(ratios)), ratios })
}
try {
  for (const width of [320, 390, 736, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: width === 390 ? 844 : 900 })
    for (const language of ['en', 'ta']) {
      await p.goto(process.env.BASE || 'http://127.0.0.1:4173/')
      await p.evaluate((l) => localStorage.setItem('chennai-language', l), language)
      await p.reload()
      await p.click('.cinema')
      await p.waitForSelector('.film-window.rendered')
      for (let shot = 0; shot < 3; shot++) {
        await p.click('[data-shot="' + shot + '"]')
        await verify('.film-window', '.film-line', language, width, 'film-' + shot)
        if (shot === 2 && language === 'ta')
          await p.screenshot({ path: 'test-results/check-film-' + width + '.jpg' })
      }
      await p.keyboard.press('Escape')
      await p.locator('.journeys').scrollIntoViewIfNeeded()
      await p.locator('.park-town img[src]').evaluate((el) => el.decode())
      const frame = await p.locator('.park-town').boundingBox()
      const plan = await p.locator('.plan-finale').boundingBox()
      assert.ok(frame.height > 0 && frame.y + frame.height <= plan.y + 1, 'The plan link covers the station')
      if (width <= 760) {
        const links = await p.locator('.departures').boundingBox()
        assert.ok(frame.y + frame.height <= links.y + 1, 'The narrow layout covers the clock tower')
      }
      await verify('.journeys', '.eyebrow, h2, h2 em, .flight span', language, width, 'flights')
    }
  }
  console.table(summary.map(({ ratios: _ratios, ...a }) => a))
  writeFileSync('test-results/legibility.json', JSON.stringify(summary, null, 2))
  for (const { language, width, label, minimum, ratios } of summary) {
    assert.ok(Object.keys(ratios).length >= (label === 'flights' ? 10 : 1))
    assert.ok(Number.isFinite(minimum) && minimum >= 4.5, [language, width, label, minimum].join(' '))
  }
} finally {
  await b.close()
}
