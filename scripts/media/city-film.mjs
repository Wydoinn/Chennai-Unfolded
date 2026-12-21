// With Vite dev running, record each licensed photograph as its own silent clip.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, writeFile, rename } from 'node:fs/promises'
const base = process.env.BASE || 'http://127.0.0.1:5173/'
await mkdir('.cache', { recursive: true })
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  await page.route(base, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<title>Chennai</title><body style="margin:0;height:100vh"></body>',
    }),
  )
  page.on('pageerror', (e) => console.error(e))
  await page.goto(base)
  await page.evaluate(async () => {
    const { panorama } = await import('/src/cinema/scene.js')
    const draw = await panorama(document.body, new AbortController().signal, () => {
      throw Error('Context lost')
    })
    const canvas = document.querySelector('canvas')
    window.shot = ([id, index]) => {
      draw(id, index / 191, 0, false)
      return canvas.toDataURL('image/png').split(',')[1]
    }
  })
  for (const id of ['light', 'central', 'ripon']) {
    const get = async (i) => Buffer.from(await page.evaluate((arg) => window.shot(arg), [id, i]), 'base64')
    if (process.argv.includes('--stills')) {
      for (const i of [0, 48, 96, 144, 191]) await writeFile('.cache/' + id + '-' + i + '.png', await get(i))
      continue
    }
    const out = '.cache/' + id + '.mp4'
    const ff = spawn(
      'ffmpeg',
      [
        '-v',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        '24',
        '-i',
        'pipe:0',
        '-an',
        '-vf',
        'scale=out_color_matrix=bt709,format=yuv420p',
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        '-c:v',
        'libx264',
        '-threads',
        '3',
        '-crf',
        '23',
        '-preset',
        'medium',
        '-movflags',
        '+faststart',
        out,
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
    const done = once(ff, 'close')
    for (let i = 0; i < 192; i++) {
      if (!ff.stdin.write(await get(i))) await once(ff.stdin, 'drain')
    }
    ff.stdin.end()
    if ((await done)[0] !== 0) throw Error('Encoder failed')
    await rename(out, 'public/video/' + id + '.mp4')
    console.log('Encoded', id)
  }
} finally {
  await browser.close()
}
