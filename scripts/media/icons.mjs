import { chromium } from 'playwright'
import { read } from '../data/sources.mjs'
const browser = await chromium.launch()
for (const size of [192, 512]) {
  const p = await browser.newPage({ viewport: { width: size, height: size } })
  await p.setContent(
    '<body style="margin:0;background:#fcf9f1;display:grid;place-items:center"><div style="width:72vw">' +
      read('public/mark.svg') +
      '</div>',
  )
  await p.screenshot({ path: 'public/mark-' + size + '.png' })
}
await browser.close()
