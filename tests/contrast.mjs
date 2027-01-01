import { sampleContrast } from './sample-contrast.mjs'
import '../scripts/results.mjs'
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
// Compare nominal text colors to the image behind actual glyphs, sampled in a second render.
// This supplements axe's image-background checks. It does not measure a user's device.
const base = process.env.BASE || 'http://127.0.0.1:4173/'
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const colorScheme = process.argv[3] || 'light'
const p = await b.newPage({ serviceWorkers: 'block', reducedMotion: 'reduce' })
await p.addInitScript((theme) => localStorage.setItem('scape:appearance', JSON.stringify(theme)), colorScheme)
const scene = process.argv[2] || 'poster'
if (scene === 'poster') await p.addInitScript(() => localStorage.setItem('scape:lite', 'true'))
const lab = await b.newPage()
const summary = []
try {
  for (const width of [320, 360, 390, 760, 768, 920, 1024, 1131, 1440]) {
    await p.setViewportSize({ width, height: 930 })
    await p.goto(base)
    for (const language of ['en', 'ta']) {
      await p.evaluate((l) => {
        localStorage.setItem('chennai-language', l)
      }, language)
      await p.reload()
      await p.waitForSelector('.intro')
      if ((await p.getAttribute('html', 'data-theme')) !== colorScheme)
        throw Error('Incorrect contrast test theme')
      await p.evaluate(async () => {
        await document.fonts.ready
        await document.querySelector('picture img').decode()
      })
      if (scene !== 'poster') {
        await p.click('[data-action="' + scene + '"]')
        await p.waitForSelector(scene === 'moon' ? '.hero.night' : '.hero.dusk')
        // The night shortcut also sets dark mode. Sample that same painting in both themes.
        if (scene === 'moon' && colorScheme === 'light') await p.click('header .appearance-toggle')
        if ((await p.getAttribute('html', 'data-theme')) !== colorScheme)
          throw Error('Incorrect theme after selecting scene')
      }
      const hero = p.locator('.hero')
      const info = await hero.evaluate((node) => {
        const base = node.getBoundingClientRect()
        return [
          '.eyebrow',
          'h1',
          'em',
          '.tagline',
          '.primary',
          '.play',
          '.cinema',
          '[data-action=sound]',
        ].map((s) => {
          const item = node.querySelector(s),
            t = [...item.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim())
          const rng = document.createRange()
          rng.selectNodeContents(t)
          const rect = rng.getBoundingClientRect(),
            c = getComputedStyle(item)
          return {
            s,
            color: c.color.match(/\d+/g).map(Number),
            rect: [
              rect.left - base.left,
              rect.top - base.top,
              rect.right - base.left,
              rect.bottom - base.top,
            ],
          }
        })
      })
      const actual = await hero.screenshot({ animations: 'disabled' })
      await p.addStyleTag({ content: '.hero * { -webkit-text-fill-color: transparent !important; }' })
      const back = await hero.screenshot({ animations: 'disabled' })
      const ratios = await sampleContrast(lab, info, actual, back)
      summary.push({ width, language, ...ratios })
    }
  }
  console.table(summary)
  writeFileSync(
    'test-results/contrast' +
      (colorScheme === 'dark' ? '-dark' : '') +
      (scene === 'poster' ? '' : '-' + scene) +
      '.json',
    JSON.stringify(summary, null, 2),
  )

  for (const row of summary) {
    for (const [key, value] of Object.entries(row)) {
      if (key === 'width' || key === 'language') continue
      if (!Number.isFinite(value) || value < (['h1', 'em'].includes(key) ? 3 : 4.5))
        throw Error('Contrast below target on ' + row.width + ' ' + row.language + ' ' + key)
    }
  }
} finally {
  await b.close()
}
