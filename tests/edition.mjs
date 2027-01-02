import '../scripts/results.mjs'
import { chromium, webkit, firefox } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { guides } from '../src/catalog/guides.js'
const base = process.env.BASE || 'http://127.0.0.1:4173/'
const record = [],
  errors = []
const capture = async (p, name) => p.screenshot({ path: 'test-results/' + name + '.jpg', quality: 91 })
const click = (p, action) => p.click('[data-action="' + action + '"]')
async function checkCoverSwitch(p) {
  // Reproduce Safari retaining the unmasked canvas until the first scroll.
  // Check the painted pixels without changing the text or scrolling it into view.
  await p.addStyleTag({ content: '.hero picture { mask-image: none !important }' })
  await p.evaluate(() => document.fonts.ready)
  const clip = await p.locator('.intro h1').boundingBox()
  for (const theme of ['dark', 'light']) {
    await p.click('header .appearance-toggle')
    const image = await p.screenshot({ clip })
    assert.equal(await p.evaluate(() => scrollY), 0)
    assert.equal(await p.getAttribute('html', 'data-theme'), theme)
    const darkShare = await p.evaluate(async (png) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + png
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0)
      const { data } = ctx.getImageData(0, 0, img.width, img.height)
      let dark = 0
      for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] < 3 * 128) dark++
      return dark / (img.width * img.height)
    }, image.toString('base64'))
    // Both inks must be visible, with the background covering most of the title box.
    const background = theme === 'dark' ? darkShare : 1 - darkShare
    assert.ok(background > 0.65 && background < 0.98, theme + ' title background fraction ' + background)
  }
}
const audit = async (p, key) => {
  const a = await new AxeBuilder({ page: p })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  for (const v of a.violations) errors.push([key, v.id, v.nodes[0].target, v.nodes[0].failureSummary])
  record.push([key, a.passes.length, a.violations.length, a.incomplete.length])
}
for (const engine of [chromium, webkit, firefox]) {
  const b = await engine.launch(engine === chromium ? { args: ['--enable-unsafe-swiftshader'] } : {})
  try {
    const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1366, height: 850 } })
    c.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)))
    const p = await c.newPage()
    p.setDefaultTimeout(8000)
    p.on('console', (m) => {
      if (/webgl|glsl|shader/i.test(m.text()) && m.type() === 'error') errors.push(m.text())
    })
    await p.goto(base)
    await p.waitForSelector('.hero canvas.visible,.hero video.visible')
    await checkCoverSwitch(p)
    await p.reload()
    await p.waitForSelector('.hero canvas,.hero video.visible')
    const render = await p.locator('.hero canvas').count()
    record.push([engine.name(), b.version(), render ? 'shader' : 'fallback'])
    if (engine === chromium) {
      await p.waitForSelector('.hero canvas')
      await p.mouse.move(1100, 295, { steps: 10 })
      const canvas = p.locator('.hero canvas')
      const frame = await canvas.screenshot()
      await p.waitForTimeout(420)
      assert.ok(!frame.equals(await canvas.screenshot()))
      await click(p, 'moon')
      await p.waitForTimeout(1500)
      await capture(p, 'night')
      await audit(p, 'night')
      // The sky dial also travels to the flight list. Return to the painting
      // before testing its pixels, with the original night grade still active.
      await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
      await p.waitForSelector('.hero.night canvas.visible')
      await click(p, 'motion')
      await p.waitForTimeout(200)
      const paused = await canvas.screenshot()
      await p.waitForTimeout(200)
      assert.ok(paused.equals(await canvas.screenshot()))
      await click(p, 'motion')
      await click(p, 'moon')
      await click(p, 'cinema')
      await p.waitForSelector('.film-window.rendered')
      await p.click('[data-shot="1"]')
      await click(p, 'film-light')
      assert.equal(await p.locator('.film-window.dusk').count(), 1)
      await capture(p, 'station-dusk')
      await p.keyboard.press('Escape')
      await p.locator('.field').scrollIntoViewIfNeeded()
      const images = new Set()
      for (const [i, id] of ['fort', 'highcourt', 'highcourt', 'light'].entries()) {
        await p.click('[data-light="' + i + '"]')
        await p.locator('.light-photo img').evaluate((img) => img.decode())
        const src = await p.getAttribute('.light-photo img', 'src')
        images.add(src)
        if (i === 1 || i === 2) {
          await p.click('.passage [data-story]')
          const expected = i === 1 ? 'Stone tower lighthouse' : 'High Court dome light'
          assert.equal(await p.innerText('#modal-title'), expected)
          assert.equal(await p.getAttribute('.story-image img', 'src'), src)
          await p.click('.story-image')
          await p.waitForSelector('#lightbox[open] img')
          assert.equal(await p.getAttribute('#lightbox img', 'src'), src)
          await p.click('#caption button')
          assert.equal(await p.innerText('#modal-title'), expected)
          await p.keyboard.press('Escape')
        }
        if (i === 1) {
          await p.click('.study-photo')
          await p.waitForSelector('#lightbox[open] img')
          assert.equal(await p.getAttribute('#lightbox img', 'src'), src)
          await p.keyboard.press('Escape')
        }
        assert.ok(await p.locator('.light-photo figcaption').isVisible())
        assert.equal(await p.getAttribute('.passage [data-story]', 'data-story'), id)
        assert.equal(await p.getAttribute('.light-photo [data-gallery]', 'data-gallery'), id)
        assert.equal(await p.locator('.field canvas, .field input').count(), 0)
      }
      assert.equal(images.size, 4)
      await capture(p, 'four-lights')
      await p.click('.light-photo [data-gallery]')
      await p.waitForSelector('#lightbox[open] img[src$="atlas-light.webp"]')
      await p.keyboard.press('Escape')
      await audit(p, 'lights')
      const shared = await c.newPage()
      for (const year of [1844, 1894]) {
        await shared.goto(base + '?view=home&lighthouse=' + year)
        assert.equal(
          await shared.innerText('#modal-title'),
          year === 1844 ? 'Stone tower lighthouse' : 'High Court dome light',
        )
        assert.equal(await shared.getAttribute('#modal [data-action=share]', 'data-year-link'), String(year))
        assert.equal(await shared.innerText('[data-light][aria-pressed=true]'), String(year))
      }
      await shared.close()

      await p.locator('.editions').evaluate((el) => el.scrollIntoView())
      await capture(p, 'prints')
      await click(p, 'next')
      await p.waitForFunction(() => document.querySelector('.prints').scrollLeft > 20)
      await p.setViewportSize({ width: 390, height: 844 })
      await p.evaluate(() => scrollTo(0, 0))
      await p.waitForTimeout(1500)
      await capture(p, 'coast-phone')
    }
    for (const id of ['central', 'kapali', 'light']) {
      await p.click('.hotspot[data-story=' + id + ']')
      await p.waitForSelector('#modal[open] [data-add=' + id + ']')
      await p.keyboard.press('Escape')
    }
    await p.locator('.print').first().click()
    await p.waitForSelector('.dispatch')
    if (engine === chromium) {
      const save = p.waitForEvent('download')
      await click(p, 'download')
      await (await save).saveAs('test-results/postcard.jpg')
      await audit(p, 'postcard')
      await p.setViewportSize({ width: 320, height: 700 })
      await click(p, 'language')
      for (const g of guides) {
        await p.waitForSelector('.dispatch [data-guide=' + g.image + ']')
        assert.equal(await p.locator('.dispatch ol li').count(), g.ids.length)
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320)
        await p.click('.dispatch [data-nav=walk]')
      }
      await click(p, 'language')
    }
    await p.click('.dispatch [data-nav=plan]')
    await p.waitForSelector('#road .road-legs')
    assert.equal(await p.locator('.stop').count(), 5)
    assert.equal(await p.evaluate(() => localStorage.getItem('scape:plan')), null)
    await p.goto(base + '?view=plan&days=central,light,ripon,kapali,fort')
    for (const mode of ['walk', 'drive']) {
      await p.click('button[data-mode=' + mode + ']')
      await click(p, 'compare-order')
      const suggestion = p.locator('.order-check [data-nav=plan]')
      await suggestion.waitFor()
      assert.match(await suggestion.getAttribute('href'), /days=central,ripon,fort,light,kapali/)
    }
    if (engine === chromium) await capture(p, 'order')
    await p.click('.order-check [data-nav=plan]')
    assert.equal(await p.locator('.stop .listing').nth(1).getAttribute('data-story'), 'ripon')
    assert.equal(await p.evaluate(() => localStorage.getItem('scape:plan')), null)
    await p.emulateMedia({ reducedMotion: 'reduce' })
    await p.goto(base)
    await p.waitForSelector('.motion')
    assert.equal(await p.locator('.hero canvas,.hero video').count(), 0)
    if (engine === chromium) {
      // Retain a reference to the real transferred surface in the test
      // worker. Both renderers must recover from actual WebGL context loss.
      await p.route('**/tide-worker-*.js', async (route) => {
        const script = await route.fetch()
        const observe =
          "self.addEventListener('message', e => { self.testCanvas = e.data.surface }, {once:true});"
        await route.fulfill({ contentType: 'text/javascript', body: observe + (await script.text()) })
      })
      await p.emulateMedia({ reducedMotion: 'no-preference' })
      await p.waitForSelector('.hero canvas.visible')
      const worker = p.workers().find((w) => w.url().includes('tide-worker-'))
      assert.ok(worker)
      await worker.evaluate(() =>
        self.testCanvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(),
      )
      async function checkFallback() {
        await p.waitForSelector('.hero video.visible')
        await p.waitForFunction(() => document.querySelector('.hero video').currentTime > 0.15)
        await click(p, 'motion')
        assert.ok(await p.locator('.hero video').evaluate((v) => v.paused))
      }
      await checkFallback()
      await p.addInitScript(() => {
        HTMLCanvasElement.prototype.transferControlToOffscreen = undefined
      })
      await p.reload()
      await click(p, 'motion')
      await p.waitForSelector('.hero canvas.visible')
      await p.evaluate(() =>
        document
          .querySelector('.hero canvas')
          .getContext('webgl2')
          .getExtension('WEBGL_lose_context')
          .loseContext(),
      )
      await checkFallback()
      await p.evaluate(() => localStorage.setItem('scape:lite', 'true'))
      await p.reload()
      await p.waitForSelector('.hero')
      assert.equal(await p.locator('.hero canvas,.hero video').count(), 0)
    }
    console.log(engine.name(), 'landmarks, postcards, plan and reduced motion passed')
  } finally {
    await b.close()
  }
}
writeFileSync('test-results/edition.json', JSON.stringify({ record, errors }, null, 2))
console.log(record, errors)
assert.deepEqual(errors, [])
