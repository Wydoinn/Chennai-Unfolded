import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const base = process.env.BASE || 'http://127.0.0.1:4173/'
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] })
try {
  const page = await browser.newPage({ serviceWorkers: 'block', hasTouch: true, reducedMotion: 'reduce' })
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const control = page.locator('[data-action=sound]')
  await page.addInitScript(() => {
    const gated = sessionStorage.getItem('gate') === 'yes'
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (...args) {
      if (args[0] === this.context.destination && this instanceof GainNode) {
        window.master = this.gain
        window.analyser = this.context.createAnalyser()
        connect.call(this, window.analyser)
      }
      return connect.apply(this, args)
    }
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args)
        window.surf = this
        if (gated) void this.suspend()
      }
      resume() {
        if (gated && !navigator.userActivation.isActive)
          return Promise.reject(new DOMException('Gesture required', 'NotAllowedError'))
        return super.resume()
      }
    }
  })
  async function verifyPlayback() {
    await page.waitForFunction(() => window.surf?.state === 'running' && window.surf.currentTime >= 0.12)
    const result = await page.evaluate(() => {
      const samples = new Float32Array(window.analyser.fftSize)
      window.analyser.getFloatTimeDomainData(samples)
      return { level: window.master.value, signal: samples.some((v) => Math.abs(v) > 0.001) }
    })
    assert.ok(result.level > 0.59 && result.signal, JSON.stringify(result))
    assert.equal(await control.getAttribute('aria-pressed'), 'true')
  }
  await page.goto(base)
  await verifyPlayback()
  await page.reload()
  await verifyPlayback()
  // Playwright disables the HTTP cache when routing. Workers are blocked above.
  // Hold the cover and animation until we observe output, even with a slow connection.
  let release
  const held = new Set()
  const ready = new Promise((resolve) => {
    release = resolve
  })
  await page.route('**/*', async (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname.endsWith('/images/art/marina.webp') || /\/tide(?:-[\w-]+)?\.js$/.test(pathname)) {
      held.add(pathname)
      await ready
    }
    await route.continue()
  })
  try {
    await page.reload({ waitUntil: 'domcontentloaded' })
    await verifyPlayback()
    assert.ok(held.size >= 2, 'Both the cover and animation should still be loading')
    assert.equal(await page.evaluate(() => document.readyState), 'interactive')
  } finally {
    release()
  }
  await page.waitForLoadState('load')
  console.log('Surf signal on first load, normal reload and uncached reload with artwork held back')
  await page.setViewportSize({ width: 360, height: 780 })
  await page.evaluate(() => sessionStorage.setItem('gate', 'yes'))
  for (const action of ['mouse', 'touch', 'key', 'sound']) {
    await page.reload()
    await page.waitForSelector('[data-action=sound][aria-label="Play sound"]')
    await page.waitForFunction(() => window.surf.state === 'suspended')
    assert.ok(await control.evaluate((el) => parseFloat(getComputedStyle(el).fontSize) >= 12))
    if (action === 'mouse') {
      await page.mouse.move(140, 240)
      await page.mouse.down()
    }
    if (action === 'touch') await page.locator('.intro h1').tap()
    if (action === 'key') await page.keyboard.press('a')
    if (action === 'sound') await control.click()
    await verifyPlayback()
    if (action === 'mouse') await page.mouse.up()
  }
  await control.click()
  await page.waitForFunction(() => window.surf.state === 'suspended')
  await page.reload()
  await page.locator('.intro h1').click()
  assert.equal(await control.getAttribute('aria-label'), 'Sound off')
  assert.equal(await page.evaluate(() => !!window.surf), false)
  assert.deepEqual(errors, [])
  console.log('First press, tap, key, Play sound and persisted mute passed')
} finally {
  await browser.close()
}
