// With Vite dev running, capture a deterministic 16 second loop, independent of GPU speed.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, writeFile } from 'node:fs/promises'
await mkdir('.cache', { recursive: true })
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  await page.route('http://127.0.0.1:5173/', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<title>Print</title>' }),
  )
  await page.goto('http://127.0.0.1:5173/')
  await page.evaluate(async () => {
    const { createPrint } = await import('/src/home/print.js')
    const c = document.createElement('canvas')
    c.width = 1092
    c.height = 520
    const draw = await createPrint(c, false, new AbortController().signal)
    window.poster = () => {
      draw(0, 0, 0, 0, 1328)
      return c.toDataURL('image/webp', 0.72).split(',')[1]
    }
    window.frame = (t, light) => {
      draw(t, 0, 0, light)
      return c.toDataURL('image/png').split(',')[1]
    }
  })
  const get = async (t, light = 0) =>
    Buffer.from(await page.evaluate(([t, light]) => window.frame(t, light), [t, light]), 'base64')
  await writeFile(
    'public/images/art/marina-phone.webp',
    Buffer.from(await page.evaluate(() => window.poster()), 'base64'),
  )
  await writeFile('.cache/day.png', await get(0))
  await writeFile('.cache/night.png', await get(4, 1))
  if (!process.argv.includes('--stills')) {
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
        '-c:v',
        'libx264',
        // One GOP per loop avoids an extra grain change on the stationary print.
        '-g',
        '384',
        '-sc_threshold',
        '0',
        '-preset',
        'medium',
        '-threads',
        '3',
        '-crf',
        '26',
        // Raise fidelity gradually on both sides of the cut so a detailed
        // intra frame and a motion-predicted end frame meet at similar quality.
        '-x264-params',
        'zones=0,1,b=4/2,4,b=2.5/5,8,b=1.7/9,12,b=1.25/371,374,b=1.25/375,378,b=1.7/379,381,b=2.5/382,383,b=4',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        'public/video/marina.mp4',
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
    const done = once(ff, 'close')
    for (let i = 0; i < 384; i++) {
      if (!ff.stdin.write(await get(i / 24))) await once(ff.stdin, 'drain')
      if (i % 48 === 0) console.log(i + '/384')
    }
    ff.stdin.end()
    if ((await done)[0] !== 0) throw Error('Encoding failed')
  }
} finally {
  await browser.close()
}
