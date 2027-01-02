import './history.css'
import { byId, chapters, sources } from '../catalog/content.js'
import { credit } from '../catalog/cards.js'
import { t, icon, reduced, link, pic, name, href } from '../shared/ui.js'

function comparison() {
  const p = byId.get('central')
  return `<section class="comparison">
 <div><p class="eyebrow">1905 - 2006</p><h2>${t('Central, a century apart', 'ஒரு நூற்றாண்டு இடைவெளியில் சென்ட்ரல்')}</h2>
 <p class="text">${t('Find the clock tower in each frame. From street level in 1905, it rises above carts and pedestrians. The later view looks down on the station from a different angle.', 'இரு படங்களிலும் கடிகாரக் கோபுரத்தைக் கண்டுபிடியுங்கள். 1905 இல் தெருவிலிருந்து எடுத்த படத்தில் வண்டிகளுக்கும் பாதசாரிகளுக்கும் மேலே கோபுரம் தெரிகிறது. பிந்தைய படம் உயரத்திலிருந்து வேறு கோணத்தில் எடுக்கப்பட்டது.')}</p></div>
 <div class="then-now"><figure><img loading="lazy" width="597" height="408" src="./images/art/central-1905.webp" alt="${t('Carts and people outside Madras Central in 1905', '1905 இல் மதராஸ் சென்ட்ரலுக்கு முன் வண்டிகளும் மக்களும்')}"><figcaption>1905 · ${link('https://commons.wikimedia.org/wiki/File:The_Central_Station,_Chennai.jpeg', 'India Illustrated')} · ${t('Public domain', 'பொதுக் களம்')}<br><span lang="en">Courtesy of Special Collections, University of Houston Libraries.</span></figcaption></figure>
 <figure>${pic(p, true)}<figcaption>2006 · ${credit(p)}</figcaption></figure></div>
 </section>`
}

function chapterImage(year, p) {
  if (year === '1639')
    return `<figure class="fort-print"><img src="./images/art/fort-coromandel.jpg" width="873" height="547"
      alt="${t('Ships off the walls of Fort St. George in a later engraving', 'பிற்காலச் செதுக்கோவியத்தில் புனித ஜார்ஜ் கோட்டை மதில்களுக்கு முன் கப்பல்கள்')}">
      <figcaption>${t('Fort St. George · Mid-18th-century engraving', 'புனித ஜார்ஜ் கோட்டை · 18ஆம் நூற்றாண்டின் நடுப்பகுதிச் செதுக்கோவியம்')} · ${link('https://commons.wikimedia.org/wiki/File:Fort_St_George_on_the_Coromandel_Coast.jpg', t('Public domain', 'பொதுக் களம்'))}</figcaption></figure>`
  if (!p.photo) return `<div class="archive-caption"><strong>${year}</strong>${name(p)}</div>`
  return `<figure>${pic(p, true, true)}<figcaption>${name(p)} · ${p.photo.date?.slice(0, 4) || t('Undated', 'தேதி இல்லை')} · ${credit(p)}</figcaption></figure>`
}

function story(index) {
  const [year, id, source, title, story] = chapters[index],
    p = byId.get(id)
  return `${chapterImage(year, p)}
 <div class="archive-note"><small>${year}</small><h2>${t(...title)}</h2><p>${t(...story)}</p><div class="row"><button data-story="${id}" class="primary">${name(p)} ${icon('ArrowUpRight')}</button>${href('atlas', t('Related trail', 'தொடர்புடைய பயணம்'), 'inline', '&amp;collection=' + (['icf', 'royapuram', 'rail'].includes(source) ? 'railway' : source === 'avm' ? 'cinema' : source === 'acl' ? 'books' : source === 'light' ? 'maritime' : 'architecture'))}${link(sources[source], t('Source', 'ஆதாரம்'))}</div></div>`
}

export function historyView(index) {
  return `<section class="wrap page archive">
  <h1>${t('Madras to Chennai', 'மதராசிலிருந்து சென்னை வரை')}</h1>
  <div class="eras">
 <div class="timeline" role="group" aria-label="${t('Timeline', 'காலவரிசை')}">
 <button class="round" data-earlier aria-label="${t('Earlier years', 'முந்தைய ஆண்டுகள்')}">${icon('ChevronLeft', 18)}</button>
 <div class="years"><div class="year-strip">${chapters
   .map(([y], i) => ({ y, i }))
   .sort((a, b) => a.y - b.y)
   .map(({ y, i }) => `<button data-year="${i}" aria-pressed="${index === i}">${y}</button>`)
   .join('')}</div></div>
 <button class="round" data-later aria-label="${t('Later years', 'பிந்தைய ஆண்டுகள்')}">${icon('ChevronRight', 18)}</button>
 </div>
 <article class="chapter" aria-live="polite" aria-atomic="true">${story(index)}</article></div><section class="time-map"><p role="status">${t('Preparing the 1914 map…', '1914 வரைபடம் தயாராகிறது…')}</p></section>${comparison()}</section>`
}

export function mountTimeline(signal) {
  const strip = document.querySelector('.year-strip')
  const earlier = document.querySelector('[data-earlier]')
  const later = document.querySelector('[data-later]')
  const years = [...strip.querySelectorAll('button')]
  let active = strip.querySelector('[aria-pressed=true]')
  function update() {
    earlier.disabled = strip.scrollLeft < 1
    later.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1
  }
  function reveal(button) {
    strip.scrollLeft = button.offsetLeft + (button.offsetWidth - strip.clientWidth) / 2
    update()
  }
  const page = (direction) =>
    strip.scrollBy({
      left: direction * strip.clientWidth,
      behavior: reduced() ? 'instant' : 'smooth',
    })
  earlier.onclick = () => page(-1)
  later.onclick = () => page(1)
  strip.onscroll = update
  strip.onkeydown = (event) => {
    const i = years.indexOf(event.target)
    const target = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: years.length - 1 }[event.key]
    if (!Number.isInteger(target)) return
    event.preventDefault()
    years[target]?.focus()
  }
  const chapter = document.querySelector('.chapter')
  function select(button) {
    if (button === active) return
    const index = Number(button.dataset.year)
    const url = new URL(location.href)
    url.searchParams.set('year', index)
    history.pushState(null, '', url)
    active.setAttribute('aria-pressed', 'false')
    active = button
    active.setAttribute('aria-pressed', 'true')
    active.focus({ preventScroll: true })
    reveal(active)

    // Keep the comparison and its current divider in the document. Only the
    // article changes. The old plate stays visible until the new one decodes.
    const previous = chapter.querySelector('img')?.currentSrc
    chapter.innerHTML = story(index)
    if (!reduced() && chapter.animate) {
      const next = chapter.querySelector('img')
      chapter.lastElementChild.animate([{ opacity: 0.35 }, { opacity: 1 }], 300)
      if (previous && next) {
        const plate = document.createElement('span')
        plate.className = 'old-plate'
        plate.style.backgroundImage = `url("${previous}")`
        next.after(plate)
        const dissolve = () => {
          if (signal.aborted || !plate.isConnected) return
          const fade = plate.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 430, easing: 'ease-out' })
          fade.onfinish = () => plate.remove()
        }
        next.decode().then(dissolve, dissolve)
      }
    }
    if (chapter.getBoundingClientRect().top < strip.getBoundingClientRect().bottom - 12)
      strip.closest('.eras').scrollIntoView({ block: 'start' })
  }
  let drag,
    ignoreClick = false
  strip.onpointerdown = (event) => {
    if (!event.isPrimary || event.button !== 0) return
    ignoreClick = false
    drag = { x: event.clientX, start: strip.scrollLeft, id: event.pointerId }
  }
  strip.onpointermove = (event) => {
    if (drag?.id !== event.pointerId) return
    const dx = event.clientX - drag.x
    if (!drag.moved && Math.abs(dx) < 6) return
    if (!drag.moved) {
      strip.setPointerCapture(event.pointerId)
      strip.classList.add('scrubbing')
      drag.moved = true
    }
    // A short strip acts as a ruler. On a phone the ruler moves under the finger.
    const scrolls = strip.scrollWidth > strip.clientWidth + 1
    if (scrolls) strip.scrollLeft = drag.start - dx
    const x = (scrolls ? drag.x : event.clientX) - strip.getBoundingClientRect().left + strip.scrollLeft
    const index = Math.max(0, Math.min(years.length - 1, Math.floor(x / years[0].offsetWidth)))
    drag.target?.classList.remove('preview-year')
    drag.target = years[index]
    drag.target.classList.add('preview-year')
  }
  function endDrag(event) {
    // Touch browsers implicitly capture on the individual year first.
    if (event.type === 'lostpointercapture' && event.target !== strip) return
    if (drag?.id !== event.pointerId) return
    const target = drag.target
    drag = null
    strip.classList.remove('scrubbing')
    if (!target) return
    target.classList.remove('preview-year')
    ignoreClick = true
    if (event.type === 'pointerup') select(target)
  }
  strip.onpointerup = strip.onpointercancel = strip.onlostpointercapture = endDrag
  strip.onclick = (event) => {
    if (ignoreClick && event.detail) return
    const button = event.target.closest('[data-year]')
    if (button) select(button)
  }
  const resize = new ResizeObserver(() => reveal(strip.querySelector('button:focus') || active))
  resize.observe(strip)
  signal.addEventListener('abort', () => resize.disconnect(), { once: true })
  reveal(active)
}
