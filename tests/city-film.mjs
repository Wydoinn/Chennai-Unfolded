import { chooseFilter, loadResults } from './discover-helpers.mjs'
import { gallery } from '../src/catalog/content.js'
import '../scripts/results.mjs'
import { chromium, webkit, firefox } from 'playwright'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const log = []
const base = process.env.BASE || 'http://127.0.0.1:4173/'
for (const engine of [chromium, webkit, firefox]) {
  const browser = await engine.launch(engine === chromium ? { args: ['--enable-unsafe-swiftshader'] } : {})
  try {
    const p = await browser.newPage({
      serviceWorkers: 'block',
      viewport: { width: 1320, height: 860 },
      reducedMotion: 'reduce',
    })
    p.setDefaultTimeout(15000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (e) => {
      if (e.type() === 'error' && /shader/i.test(e.text())) errors.push(e.text())
    })
    await p.goto(base + '?view=atlas')
    await p.waitForSelector('#results .card')
    if (engine === chromium) {
      const decode = () =>
        p.evaluate(async () => {
          const cards = [...document.querySelectorAll('#results .tile')]
          for (const card of cards) {
            const img = card.querySelector('img')
            img.loading = 'eager'
            await img.decode()
            const large = new Image()
            large.src = img.src.replace('/thumbs/', '/places/atlas-')
            await large.decode()
            if (
              large.naturalWidth !== Number(img.getAttribute('width')) ||
              large.naturalHeight !== Number(img.getAttribute('height'))
            )
              throw Error(card.dataset.story)
          }
          return cards.length
        })
      await loadResults(p, gallery.filter((p) => !p.line && p.category !== 'transit').length)
      const sights = await decode()
      await chooseFilter(p, '#category', 'transit')
      await loadResults(p, gallery.filter((p) => p.category === 'transit').length)
      const destinations = sights + (await decode())
      assert.equal(destinations, gallery.filter((p) => !p.line).length)
      await p.click('[data-browse=metro]')
      await loadResults(p, gallery.length - destinations)
      const full = destinations + (await decode())
      await p.click('[data-browse=places]')
      console.log(full, 'gallery pairs decoded')
      assert.equal(full, gallery.length)
      await chooseFilter(p, '#category', 'culture')
      await p.locator('[data-story=connemara].tile').evaluate((el) => el.scrollIntoView({ block: 'center' }))
      await p.mouse.move(1, 1)
      await p.waitForTimeout(500)
      await p.screenshot({ path: 'test-results/discover.jpg', quality: 90 })
      await p.click('[data-browse=metro]')
      await p.locator('.tile[data-story=metro-chennai-central]').click()
      await p.locator('.station-lines').evaluate((el) => el.scrollIntoView({ block: 'center' }))
      await p.screenshot({ path: 'test-results/station-links.jpg', quality: 90 })
      await p.keyboard.press('Escape')
    }
    await p.goto(base)
    await p.click('[data-action=cinema]')
    await p.waitForSelector('.film-window.rendered')
    const timeline = p.locator('.film-controls input')
    assert.equal(await timeline.inputValue(), '0')
    await p.click('[data-action=cinema-play]')
    await p.waitForFunction(() => document.querySelector('.film-controls input').valueAsNumber > 0.15)
    await p.click('[data-action=cinema-play]')
    const position = await timeline.inputValue()
    await p.waitForTimeout(160)
    assert.equal(await timeline.inputValue(), position)
    for (const [i, id] of ['light', 'central', 'ripon'].entries()) {
      await p.click('[data-shot="' + i + '"]')
      await p.waitForSelector('.film-window.rendered[data-scene=' + id + ']')
      const before = await p.locator('.film-window canvas').screenshot()
      await p.click('[data-action=turn-right]')
      assert.ok(!before.equals(await p.locator('.film-window canvas').screenshot()))
    }
    await p.keyboard.press('Escape')
    await p.waitForSelector('.film-window canvas', { state: 'detached' })
    assert.deepEqual(errors, [])
    log.push({
      engine: engine.name(),
      version: browser.version(),
      playAndPause: true,
      pan: ['light', 'central', 'ripon'],
      errors,
    })
    console.log(log.at(-1))
  } finally {
    await browser.close()
  }
}
await writeFile('test-results/city-film.json', JSON.stringify(log, null, 2) + '\n')
