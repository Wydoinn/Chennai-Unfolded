import { frameFor, cancelFrame } from '../shared/frames.js'
import { reduced, lite } from '../shared/ui.js'
import { selectLight } from './lights.js'

const clamp = (n) => Math.min(1, Math.max(0, n))
export function mountDay(main, signal, loadComparison) {
  const hero = main.querySelector('.hero')
  const intro = hero.querySelector('.intro')
  const seam = main.querySelector('.daybreak')
  const morning = main.querySelector('.morning')
  const prints = main.querySelector('.prints')
  const sun = main.querySelector('.sun-track i')
  const street = main.querySelector('.street')
  const layers = [
    ['.street-sun', -14, 18],
    ['.station-print', -5, 1],
    ['.arcade', -12, 0],
    ['.market-goers', -17, 0],
    ['.auto-print', -67, 0],
    ['.flowers', -21, 1],
  ].map(([selector, x, y]) => [street.querySelector(selector), x, y])
  const passages = [...main.querySelectorAll('.wayside')].map((path) => ({
    region: path.parentElement,
    frames: [...path.querySelectorAll('.frame img')],
    thread: path.querySelector('svg'),
  }))
  const sunset = main.querySelector('.sunset')
  const field = main.querySelector('.field')
  const tower = field.querySelector('.tower')
  const boats = field.querySelector('.fishing-boats')
  const globe = field.querySelector('.setting-sun')
  const opts = { signal, passive: true }
  const quiet = matchMedia('(prefers-reduced-motion: reduce)')
  const still = () => reduced() || hero.classList.contains('quiet')
  let staticPainted = false
  let manual = false
  let lastStep = -1
  let pending
  let jumpFrame
  const map = main.querySelector('.time-map')
  const sheet = map.querySelector('.sheet-view')
  const paper = main.querySelector('.chart-paper')
  let revealMap
  let reading = false
  for (const type of ['pointerdown', 'focusin', 'input'])
    map.addEventListener(
      type,
      () => {
        reading = true
      },
      opts,
    )
  const dial = hero.querySelector('.light-dial')
  if (lite() || !navigator.onLine) dial.hidden = false
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      loadComparison(map, signal).then((reveal) => {
        if (signal.aborted) return
        // Reuse the decoded historical image for the margin of the sheet.
        if (reveal) paper.src = sheet.querySelector('.sheet-old img').src
        revealMap = reveal
        update()
      })
    },
    { rootMargin: '400px' },
  )
  observer.observe(map)

  // Read geometry together. Do not set scrollLeft or interfere with native rail gestures.
  function travel() {
    const frozen = still()
    if (frozen && staticPainted) return
    staticPainted = frozen
    const cover = hero.getBoundingClientRect()
    const block = morning.getBoundingClientRect()
    const dusk = sunset.getBoundingClientRect()
    const track = dusk.height - field.parentNode.offsetHeight
    const strip = prints.getBoundingClientRect()
    // Each depth plane crosses the viewport once. Read all geometry before drawing.
    function crossing(node, bleed = 0) {
      if (frozen) return 0
      const rect = node.getBoundingClientRect()
      const margin = 80 + rect.height * bleed
      return rect.bottom < -margin || rect.top > innerHeight + margin
        ? null
        : clamp((innerHeight - rect.top) / (innerHeight + rect.height)) - 0.5
    }
    const market = crossing(street)
    const paths = passages.map(({ region }) => crossing(region))
    const chart = crossing(map, 0.5)
    const evening = crossing(sunset)
    const archive = revealMap && !reading ? crossing(sheet) : null
    const progress = frozen ? 0 : clamp(scrollY / cover.height)
    if (cover.bottom > -100 || frozen) {
      intro.style.transform = 'translate3d(0,' + progress * -64 + 'px,0)'
      seam.style.transform = 'translate3d(' + (progress - 0.5) * 9 + '%,0,0)'
    }
    if ((block.bottom > 0 && block.top < innerHeight) || frozen) {
      const position = frozen ? 0.5 : clamp((innerHeight - block.top) / (innerHeight + block.height))
      sun.style.transform =
        'translate3d(' + (position - 0.5) * -42 + 'vw,' + -Math.sin(position * Math.PI) * 7 + 'vw,0)'
      const offset = frozen ? 0 : clamp((innerHeight - strip.top) / (innerHeight + strip.height)) - 0.5
      prints.style.setProperty('--drift', offset * 18 + '%')
    }
    if (chart !== null) paper.style.transform = `translate3d(0,${chart * -22}%,0)`
    if (archive !== null) revealMap(Math.round(clamp(0.48 - archive * 1.15) * 100))
    if (market !== null) {
      for (const [el, x, y] of layers) el.style.transform = `translate3d(${market * x}%,${market * y}%,0)`
    }
    passages.forEach(({ frames, thread }, i) => {
      const offset = paths[i]
      if (offset === null) return
      thread.style.transform = `translate3d(${offset * 22}%,0,0)`
      frames.forEach((img, j) => {
        img.parentElement.style.transform = `translate3d(0,${offset * (j ? -10 : 9)}%,0)`
        img.style.translate = `0 ${-9 + offset * (j ? 15 : -14)}%`
      })
    })
    if (evening !== null) {
      const height = track > 1 && !frozen ? clamp((cover.top + scrollY - dusk.top) / track) - 0.5 : evening
      tower.style.transform = `translate3d(0,${-height * 12}%,0)`
      boats.style.transform = `translate3d(${height * 19}%,0,0)`
      globe.style.transform = `translate3d(${height * 39}%,${height * 66}%,0)`
    }
    if (!frozen && track > 1 && dusk.top < innerHeight && dusk.bottom > 0) {
      const phase = clamp((cover.top + scrollY - dusk.top) / track)
      const step = Math.round(phase * 3)
      if (step !== lastStep) {
        lastStep = step
        if (
          !manual &&
          !field.contains(document.activeElement) &&
          !document.querySelector('dialog[open]') &&
          field.querySelector('[aria-pressed=true]').dataset.light !== String(step)
        )
          selectLight(field, step)
      }
    }
  }
  function jump(destination) {
    destination.tabIndex = -1
    destination.focus({ preventScroll: true })
    destination.scrollIntoView({ block: 'start', behavior: still() ? 'instant' : 'smooth' })
  }
  hero
    .querySelector('.downstage')
    .addEventListener('click', () => jump(main.querySelector('.editions')), opts)
  // The original dial still relights the coast. Wait for the new frame before
  // moving away so its still image is also available on return.
  dial.addEventListener(
    'click',
    (e) => {
      const action = e.target.closest('button')?.dataset.action
      if (!action) return
      pending = action === 'sun' ? null : action
      if (!pending) jump(hero)
      else if (lite() || !navigator.onLine || hero.querySelector('video')) {
        jump(pending === 'moon' ? main.querySelector('.journeys') : sunset)
        pending = null
      } else scheduleJump()
    },
    opts,
  )
  function scheduleJump() {
    cancelFrame(jumpFrame)
    const start = performance.now()
    function test(now) {
      if (!pending || signal.aborted) return
      if (
        (hero.classList.contains(pending === 'moon' ? 'night' : 'dusk') && (still() || now - start > 600)) ||
        now - start > 1800
      ) {
        jump(pending === 'moon' ? main.querySelector('.journeys') : sunset)
        pending = null
      } else jumpFrame = frameFor(test)
    }
    jumpFrame = frameFor(test)
  }
  for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown'])
    addEventListener(
      type,
      () => {
        pending = null
      },
      opts,
    )
  field.addEventListener(
    'click',
    (e) => {
      if (e.target.closest('[data-light]')) manual = true
    },
    opts,
  )
  const update = () => frameFor(travel)
  addEventListener('scroll', update, opts)
  addEventListener('resize', update, opts)
  quiet.addEventListener('change', update, opts)
  hero.querySelector('.motion').addEventListener('click', update, opts)
  signal.addEventListener(
    'abort',
    () => {
      cancelFrame(travel)
      cancelFrame(jumpFrame)
      observer.disconnect()
    },
    { once: true },
  )
  update()
}
