// Capture an actual session. Frame timings for performance are measured separately.
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu'] })
const root = 'test-results/showcase/'
await mkdir(root, { recursive: true })
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' })
  p.setDefaultTimeout(15000)
  const start = process.env.BASE || 'http://127.0.0.1:4173/'
  p.on('pageerror', (e) => console.log(e))
  p.on('console', (e) => {
    if (e.type() === 'error') console.log(e.text().slice(0, 240))
  })
  const pause = (n) => p.waitForTimeout(n)
  const snap = async (name, ms = 900) => {
    await pause(ms)
    await p.screenshot({ path: root + name + '.jpg', quality: 93 })
  }
  const click = (a) => p.click('[data-action="' + a + '"]')
  await p.goto(start)
  await p.waitForSelector('.hero canvas.visible')
  await pause(700)
  await p.screencast.start({
    path: root + 'tour.webm',
    size: { width: 1440, height: 900 },
    quality: 92,
    fps: 30,
  })
  await snap('day', 600)
  await p.mouse.move(1130, 326, { steps: 27 })
  await pause(620)
  await p.mouse.move(1322, 728, { steps: 22 })
  await click('dusk')
  await snap('sunset', 1650)
  await pause(600)
  await click('moon')
  await snap('night', 1700)
  await pause(580)
  await p.mouse.move(431, 533, { steps: 30 })
  await click('cinema')
  await p.waitForSelector('.film-window.rendered')
  await snap('lighthouse', 2000)
  await pause(6400)
  await click('film-light')
  await snap('station', 1450)
  await p.click('[data-shot="2"]')
  await snap('ripon', 1200)
  await pause(1250)
  await p.keyboard.press('Escape')
  await pause(600)
  await p.evaluate(() => document.querySelector('.editions').scrollIntoView({ behavior: 'smooth' }))
  await snap('prints', 1350)
  await p.mouse.move(225, 270, { steps: 15 })
  await snap('stamp', 950)
  await p.evaluate(() =>
    document.querySelector('.field').scrollIntoView({ block: 'center', behavior: 'smooth' }),
  )
  await pause(950)
  await p.click('[data-light="1"]')
  await snap('lights', 1000)
  await p.evaluate(() => window.scrollTo({ top: 9999, behavior: 'smooth' }))
  await pause(1250)
  await p.waitForSelector('.park-town canvas')
  await p.mouse.move(1300, 581, { steps: 38 })
  await snap('close', 900)
  await p.screencast.stop()
  await p.setViewportSize({ width: 390, height: 844 })
  for (const view of ['home', 'atlas', 'history', 'plan', 'live', 'saved', 'walk']) {
    await p.goto(start + '?view=' + view, { waitUntil: 'domcontentloaded' })
    await snap('mobile-' + view, 1100)
    if (view === 'home') {
      await click('dusk')
      await snap('mobile-dusk', 1200)
      await click('cinema')
      await p.waitForSelector('.film-window.rendered')
      await snap('mobile-film', 1300)
      await p.keyboard.press('Escape')
      await p.evaluate(() => scrollTo(0, 9999))
      await snap('mobile-close')
    }
  }
} finally {
  await b.close()
}

const encode = (...args) =>
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', root + 'tour.webm', ...args], { stdio: 'inherit' })
encode('-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', root + 'tour.mp4')
encode('-vf', 'fps=0.7,scale=360:-2,tile=4x5', '-frames:v', '1', root + 'frames.jpg')
