import './results.mjs'
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'

const [name = 'profile', base = 'http://127.0.0.1:4173/'] = process.argv.slice(2)
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu'] })
const client = await browser.newBrowserCDPSession()
const { gpu } = await client.send('SystemInfo.getInfo')
const report = { browser: browser.version(), gpu: gpu.devices, loads: [], motion: {}, memory: {} }
const measure = async (page, key) => {
  // Separate compositor presentations from JS callbacks and WebGL submissions.
  // There is only one open page in each sample.
  const timestamps = []
  const collect = ({ value }) => {
    for (const e of value)
      if (e.name === 'Display::FrameDisplayed' && e.ph === 'I') timestamps.push(e.ts / 1000)
  }
  client.on('Tracing.dataCollected', collect)
  await client.send('Tracing.start', {
    categories: '-*,viz,benchmark',
    transferMode: 'ReportEvents',
  })
  const result = await page.evaluate(async () => {
    window.profile.draws = []
    const ticks = []
    await new Promise((resolve) => {
      function frame(t) {
        ticks.push(t)
        if (t - ticks[0] < 4000) requestAnimationFrame(frame)
        else resolve()
      }
      requestAnimationFrame(frame)
    })
    function stats(times) {
      if (times.length < 2) return { frames: times.length }
      const gaps = times
        .slice(1)
        .map((v, i) => v - times[i])
        .sort((a, b) => a - b)
      return {
        frames: times.length,
        fps: +((1000 * gaps.length) / (times.at(-1) - times[0])).toFixed(2),
        p95ms: +gaps[Math.floor(gaps.length * 0.95)].toFixed(2),
      }
    }
    return { raf: stats(ticks), webgl: stats(window.profile.draws) }
  })
  const end = new Promise((resolve) => client.once('Tracing.tracingComplete', resolve))
  await client.send('Tracing.end')
  await end
  client.off('Tracing.dataCollected', collect)
  if (timestamps.length > 1) {
    timestamps.sort((a, b) => a - b)
    const gaps = timestamps
      .slice(1)
      .map((t, i) => t - timestamps[i])
      .sort((a, b) => a - b)
    result.compositor = {
      frames: timestamps.length,
      fps: +((1000 * gaps.length) / (timestamps.at(-1) - timestamps[0])).toFixed(2),
      p95ms: +gaps[Math.floor(gaps.length * 0.95)].toFixed(2),
    }
  }
  report.motion[key] = result
  console.log(key, result)
}
// Detailed dumps from a separate pass. GPU process counters include Chromium's
// compositor and surfaces. Nested allocators overlap and must never be summed.
async function memory(key) {
  const events = []
  const collect = ({ value }) => events.push(...value)
  client.on('Tracing.dataCollected', collect)
  await client.send('Tracing.start', {
    categories: '-*,disabled-by-default-memory-infra',
    transferMode: 'ReportEvents',
  })
  await client.send('Tracing.requestMemoryDump', { levelOfDetail: 'detailed', deterministic: true })
  const end = new Promise((resolve) => client.once('Tracing.tracingComplete', resolve))
  await client.send('Tracing.end')
  await end
  client.off('Tracing.dataCollected', collect)
  const process = events.find((e) => e.name === 'process_name' && /gpu/i.test(e.args.name))
  const allocators = events
    .filter((e) => e.pid === process?.pid && e.args?.dumps?.allocators)
    .map((e) => e.args.dumps.allocators)
  const counters = {}
  for (const [k, v] of Object.entries(Object.assign({}, ...allocators))) {
    if (/^gpu(\/[^/]+)?$/.test(k) && v.attrs?.size) counters[k] = parseInt(v.attrs.size.value, 16)
  }
  report.memory[key] = counters
  console.log(key, 'GPU process bytes', counters)
}
try {
  for (const mobile of [false, true]) {
    const view = mobile ? 'mobile' : 'desktop'
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      deviceScaleFactor: mobile ? 2 : 1,
      hasTouch: mobile,
      isMobile: mobile,
      serviceWorkers: 'block',
    })
    await page.addInitScript(() => {
      window.profile = { draws: [], cls: 0 }
      // OffscreenCanvas submits outside the page's WebGL prototype.
      // Its worker acknowledges each submitted frame exactly once.
      window.Worker = class extends Worker {
        constructor(url, options) {
          super(url, options)
          if (String(url).includes('tide-worker-'))
            this.addEventListener('message', ({ data }) => {
              if (data === 'drawn') window.profile.draws.push(performance.now())
            })
        }
      }
      for (const type of ['largest-contentful-paint', 'layout-shift'])
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            if (type === 'largest-contentful-paint') window.profile.lcp = e.startTime
            else if (!e.hadRecentInput) window.profile.cls += e.value
          }
        }).observe({ type, buffered: true })
      // Count draw submissions once per JS frame, including multi-pass rendering.
      let pending = false
      const proto = WebGL2RenderingContext.prototype
      for (const method of ['drawArrays', 'drawElements']) {
        const draw = proto[method]
        proto[method] = function (...args) {
          if (!pending) {
            window.profile.draws.push(performance.now())
            pending = true
            queueMicrotask(() => (pending = false))
          }
          return draw.apply(this, args)
        }
      }
    })
    await page.goto(base)
    await page.waitForSelector('.hero canvas.visible')
    await measure(page, view + 'Day')
    if (!mobile) await memory('day')
    if (!mobile) {
      // Keep moving the pointer while sampling. Idle and input cadence have
      // separate caps in the painting.
      await Promise.all([
        measure(page, 'desktopPointer'),
        (async () => {
          for (let i = 0; i < 8; i++) await page.mouse.move(i % 2 ? 160 : 1200, 380, { steps: 32 })
        })(),
      ])
    }
    await page.click('[data-action=moon]')
    await page.waitForTimeout(2000)
    // The dial now takes the reader to the final spread. Measure the
    // relit canvas itself at the same position as the daytime sample.
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    await page.waitForSelector('.hero.night canvas.visible')
    await measure(page, view + 'Night')
    if (!mobile) {
      await page.click('.cinema')
      await page.waitForSelector('.film-window.rendered')
      await measure(page, 'film')
      await page.click('[data-shot="1"]')
      await page.click('[data-shot="2"]')
      await page.waitForTimeout(350)
      await memory('film')
      report.filmRequests = await page.evaluate(() =>
        performance
          .getEntriesByType('resource')
          .filter((r) => /scenes\/cinema|assets\/scene-/.test(r.name))
          .map((r) => [r.name.split('/').pop(), r.transferSize]),
      )
      await page.keyboard.press('Escape')
      await page.click('nav [data-nav=atlas]')
      await page.waitForTimeout(1200)
      await memory('afterExit')
    }
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: 500000,
      uploadThroughput: 125000,
      connectionType: 'cellular4g',
    })
    await page.goto(base, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.hero canvas.visible', { timeout: 30000 })
    const animated = await page.evaluate(() => Math.round(performance.now()))
    await page.waitForTimeout(4000)
    const load = await page.evaluate(() => {
      const { lcp, cls } = window.profile
      const requests = performance
        .getEntriesByType('resource')
        .filter((r) => r.name.startsWith(location.origin))
        .map((r) => [
          r.name.split('/').pop(),
          r.transferSize,
          Math.round(r.startTime),
          Math.round(r.responseEnd),
        ])
      return {
        lcp,
        cls,
        fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
        bytes: requests.reduce(
          (sum, r) => sum + r[1],
          performance.getEntriesByType('navigation')[0].transferSize,
        ),
        requests,
      }
    })
    const scroll = await page.evaluate(async () => {
      const tasks = []
      const observer = new PerformanceObserver((list) => {
        for (const { startTime, duration } of list.getEntries()) tasks.push({ startTime, duration })
      })
      observer.observe({ type: 'longtask' })
      const times = []
      const distance = document.documentElement.scrollHeight - innerHeight
      await new Promise((resolve) => {
        function advance(t) {
          times.push(t)
          const fraction = (t - times[0]) / 8500
          scrollTo(0, distance * fraction)
          if (fraction < 1) requestAnimationFrame(advance)
          else resolve()
        }
        requestAnimationFrame(advance)
      })
      await new Promise((resolve) => setTimeout(resolve, 150))
      observer.disconnect()
      const gaps = times
        .slice(1)
        .map((t, i) => t - times[i])
        .sort((a, b) => a - b)
      return {
        fps: (1000 * gaps.length) / (times.at(-1) - times[0]),
        p95ms: gaps[Math.floor(gaps.length * 0.95)],
        tasks,
      }
    })
    console.log(view, 'scroll', scroll)
    report.loads.push({ view, animated, ...load, scroll })
    console.log(view, animated, load)
    await page.close()
  }
  const offline = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await offline.goto(base)
  await offline.waitForFunction(() => !!navigator.serviceWorker.controller)
  report.worker = await offline.evaluate(async () => {
    const key = (await caches.keys()).find((k) => k.startsWith('chennai-unfolded:'))
    const cache = await caches.open(key)
    const urls = await cache.keys()
    const rows = await Promise.all(
      urls.map(async (request) => {
        const response = await cache.match(request)
        return [new URL(request.url).pathname, +(response.headers.get('content-length') || 0)]
      }),
    )
    return {
      files: rows.length,
      encodedBytes: rows.reduce((a, v) => a + v[1], 0),
      chunks: rows.filter(([url]) => url.startsWith('/assets/')),
    }
  })
  await offline.close()
} finally {
  await writeFile('test-results/' + name + '.json', JSON.stringify(report, null, 2) + '\n')
  await browser.close()
}
