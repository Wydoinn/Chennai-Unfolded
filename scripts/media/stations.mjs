// Original wayfinding plates for stations without reusable photography.
// Run from the repository root with Playwright Chromium and cwebp installed.
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { metroLines } from '../../src/planner/transit.js'
const stations = metroLines.find((l) => l.line === 'yellow').stops
const font = (name) => readFileSync('public/fonts/' + name + '.woff2').toString('base64')
const palette = ['#f7b477', '#df9a8d', '#91cfc4', '#98c4dc']
const browser = await chromium.launch()
try {
  const p = await browser.newPage({ viewport: { width: 1200, height: 800 } })
  for (const [i, s] of stations.entries()) {
    if (!s.photo.diagram) continue
    const station = s.ta.area
    const sky = palette[i - 3]
    const repeat = (n, fn) => Array.from({ length: n }, (_, j) => fn(j)).join('')
    await p.setContent(`<style>
 @font-face{font-family:Inter;src:url(data:font/woff2;base64,${font('inter')})}
 @font-face{font-family:Tamil;src:url(data:font/woff2;base64,${font('noto-sans-tamil')})}
 body{margin:0}text{font:600 60px Inter,Tamil;fill:#fff8ec}
 </style>
 <svg viewBox="0 0 1200 800" xmlns="http://www.w3.org/2000/svg">
 <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".78" stop-color="#fff4d7"/></linearGradient></defs>
 <rect width="1200" height="800" fill="url(#sky)"/>
 <circle cx="${220 + (i - 3) * 245}" cy="146" r="96" fill="#ffedc6"/>
 <path d="M0 130h1200" stroke="#154346" stroke-width="4"/>
 <g fill="#12474a">${repeat(2, (j) => `<rect x="${306 + j * 482}" y="130" width="18" height="120"/>`)}
 <rect x="145" y="215" width="910" height="350" rx="26"/>
 </g>
 <path d="M145 255H1055" stroke="#edb320" stroke-width="26"/>
 <g text-anchor="middle">
 <text x="600" y="365" style="font:600 52px Tamil">${station}</text>
 <text x="600" y="451">${s.en.area}</text></g>
 <path d="M245 512H955" stroke="#ffcb46" stroke-width="7"/>
 ${repeat(stations.length, (j) => `<circle cx="${245 + j * 71}" cy="512" r="${j === i ? 17 : 8}" stroke="#ffcb46" stroke-width="6" fill="${j === i ? '#fff8e9' : '#12474a'}"/>`)}
 <g fill="#245c60" opacity=".32">${repeat(25, (j) => `<rect x="${j * 53}" y="${594 + 64 * Math.sin(j * 7 + i)}" width="50" height="220"/>`)}</g>
 <g transform="translate(${(i - 4) * 40} 0)">
 <path d="M-120 615H850Q900 615 961 712L938 748H-120Z" fill="#fbf4df" stroke="#12474a" stroke-width="6"/>
 <path d="M-120 702H952L940 726H-120" fill="#e4a51c"/>
 <path d="M859 629H887L952 698H898Z" fill="#17484b"/>
 ${repeat(10, (j) => `<rect x="${j * 92 - 82}" y="636" width="78" height="55" rx="9" fill="#164a4f"/>`)}
 </g>
 <rect y="746" width="1200" height="54" fill="#12474a"/>
 </svg>`)
    await p.evaluate(() => document.fonts.ready)
    const input = await p.screenshot()
    for (const [file, options] of [
      ['places/atlas-', []],
      ['thumbs/', ['-resize', '480', '0']],
    ]) {
      execFileSync(
        'cwebp',
        [
          '-quiet',
          ...options,
          '-q',
          options.length ? '78' : '88',
          '-o',
          'public/images/' + file + s.id + '.webp',
          '--',
          '-',
        ],
        { input },
      )
    }
  }
} finally {
  await browser.close()
}
