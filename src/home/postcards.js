import { imageNote } from '../catalog/cards.js'
import { updatesFor } from '../live/events.js'
import { guides } from '../catalog/walks.js'
import { byId } from '../catalog/content.js'
import { t, href, icon, button, name, pic, toast } from '../shared/ui.js'

const src = (g) => './images/art/cards/' + g.image + '.webp'
const area = (g) => t(...g.area).split(' · ')[0]
const folio = (i) => String(i + 1).padStart(2, '0')
const route = (g) => '&amp;guide=' + g.image
const stamp = `<svg class="flower" viewBox="-20 -20 40 40" width="38" height="38" fill="none" stroke="currentColor" stroke-width="1.45" aria-hidden="true">${Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45})" d="M0-3C-8-10-4-14 0-18C4-14 8-10 0-3Z"/><circle transform="rotate(${i * 45 + 22.5})" cy="-16" r=".55"/>`).join('')}<circle r="2.5"/></svg>`
export function postcards() {
  return `<div class="section-line editions"><h2>${stamp}<span>${t('Postcards from <em>Chennai</em>', 'சென்னை அஞ்சலட்டைகள்')}</span></h2>
  <div class="row">${button('prev', t('Previous postcards', 'முந்தைய அட்டைகள்'), 'ArrowLeft')}${button('next', t('Next postcards', 'அடுத்த அட்டைகள்'), 'ArrowRight')}</div></div>
  <div class="rail prints">${guides
    .map((g, i) =>
      href(
        'walk',
        `<span class="print-image"><img alt="" decoding="async" data-preview="${src(g)}" width="488" height="488"><span class="postmark"><strong>${g.ids.length}</strong> ${t('stops', 'இடங்கள்')}<svg viewBox="0 0 38 10" width="30" height="8" fill="none" aria-hidden="true"><path stroke="currentColor" stroke-width="1.5" d="M1 3q5-3 9 0t9 0t9 0t9 0M1 7q5-3 9 0t9 0t9 0t9 0"/></svg></span><span class="round">${icon('ArrowUpRight')}</span></span>
    <span class="print-legend"><small>${folio(i)}</small><span class="title">${area(g)}</span></span>
    <span class="print-sub">${t(...g.title)}</span>`,
        'print',
        route(g),
      ),
    )
    .join('')}</div>`
}
export function walk(key) {
  const i = Math.max(
    0,
    guides.findIndex((g) => g.image === key),
  )
  const g = guides[i]
  const next = guides[(i + 1) % guides.length]
  return `<article class="wrap dispatch page">
   <div class="collector">
    <figure><img alt="${t('Illustration of ', 'ஓவியம் · ')}${area(g)}" src="${src(g)}" width="488" height="488" fetchpriority="high">
    <figcaption><span>${area(g)}</span>${stamp}</figcaption></figure>
    <button data-action="download" class="inline" data-guide="${g.image}">${icon('Download', 17)}${t('Download postcard', 'அட்டையைப் பதிவிறக்கு')}</button>
   </div>
   <section>
    <div class="row"><p class="eyebrow">${t('Postcard', 'அஞ்சலட்டை')} ${folio(i)} / ${folio(guides.length - 1)}</p>${button('share-walk', t('Share guide', 'பகிர்'), 'Share2', 'bare', `data-guide="${g.image}"`)}</div>
    <h1>${t(...g.title)}</h1>
    <p class="text">${t(...g.story)}</p>
    <div class="row">${href('map', icon('Map', 17) + t('Trace route', 'வழித்தடம்'), 'primary', '&amp;mode=walk&amp;route=' + g.ids.join(','))}
    ${href('plan', t('Preview day', 'முன்னோட்டம்') + icon('ArrowRight', 16), 'outline', '&amp;days=' + g.ids.join(','))}</div>
    <h2 class="sr">${t('Stops on this walk', 'இந்த நடைப்பயணத்தின் இடங்கள்')}</h2>
    <ol>${g.ids
      .map((id) => {
        const p = byId.get(id)
        return `<li><button class="listing" data-story="${id}">${pic(p)}<span>${name(p)}${imageNote(p)}</span>${icon('ArrowUpRight', 16)}</button></li>`
      })
      .join('')}</ol>
    ${updatesFor('guide', g.ids, g.area[0])}
    ${href('walk', t('Next postcard', 'அடுத்த அட்டை') + ' · ' + area(next) + icon('ArrowRight', 18), 'inline', route(next))}
   </section></article>`
}

// A local, bilingual print to keep. No upload and no third-party imagery.
export async function downloadCard(key) {
  const g = guides.find((item) => item.image === key)
  if (!g) return
  try {
    const img = new Image()
    img.src = src(g)
    await Promise.all([
      img.decode(),
      document.fonts.load('italic 28px "Source Serif 4"'),
      document.fonts.load('64px "Source Serif 4"'),
      document.fonts.load('25px "Noto Sans Tamil"', 'சென்னை'),
    ])
    const canvas = document.createElement('canvas')
    canvas.width = 840
    canvas.height = 1000
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff6df'
    ctx.fillRect(0, 0, 840, 1000)
    ctx.drawImage(img, 28, 28, 784, 784)
    ctx.fillStyle = '#133e3e'
    ctx.font = '80px "Source Serif 4"'
    ctx.fillText(g.area[0].split(' · ')[0], 37, 909, 620)
    ctx.fillStyle = '#ab411e'
    ctx.font = '26px "Noto Sans Tamil"'
    ctx.fillText(g.area[1].split(' · ')[0], 41, 960, 510)
    ctx.beginPath()
    ctx.arc(728, 904, 63, 0, Math.PI * 2)
    ctx.lineWidth = 2
    ctx.strokeStyle = ctx.fillStyle
    ctx.stroke()
    ctx.textAlign = 'center'
    ctx.font = '28px "Source Serif 4"'
    ctx.fillText('Chennai', 728, 900)
    ctx.font = 'italic 26px "Source Serif 4"'
    ctx.fillText('Unfolded', 728, 930)
    const a = document.createElement('a')
    a.download = 'chennai-' + g.image + '.jpg'
    a.href = canvas.toDataURL('image/jpeg', 0.94)
    a.click()
  } catch {
    toast(t('Postcard unavailable', 'அட்டை கிடைக்கவில்லை'))
  }
}
