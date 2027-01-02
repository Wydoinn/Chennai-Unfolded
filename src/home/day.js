import { frameFor, cancelFrame } from '../shared/frames.js'
import { reduced, lite, get } from '../shared/ui.js'
import { selectLight } from './lights.js'

const clamp = (n) => Math.min(1, Math.max(0, n))
export function mountDay(main, signal, loadComparison) {
  const hero = main.querySelector('.hero')
  // The cover renderer is optional. Honour an explicit pause even while it loads.
  hero.classList.toggle('quiet', get('paused', false) === true)
  const intro = hero.querySelector('.intro')
  const seam = main.querySelector('.daybreak')
  const morning = main.querySelector('.morning')
  const prints = main.querySelector('.prints')
  const sun = main.querySelector('.sun-track i')
  const street = main.querySelector('.street')
  const layers = [
    ['.street-sun', -41, 42],
    ['.station-print', -5, 10],
    ['.arcade', -12, -3],
    ['.market-goers', -17, -4],
    ['.auto-print', -65, -2],
    ['.flowers', -22, -7],
  ].map(([selector, x, y]) => [street.querySelector(selector), x, y])
  const passages = [...main.querySelectorAll('.wayside')].map((path) => ({
    region: path.parentElement,
    frames: [...path.querySelectorAll('.frame img')].map((img) => ({ img, card: img.closest('.card') })),
    thread: path.querySelector('svg'),
  }))
  const sunset = main.querySelector('.sunset')
  const field = main.querySelector('.field')
  const tower = field.querySelector('.tower')
  const boats = field.querySelector('.fishing-boats')
  const globe = field.querySelector('.setting-sun')
  const photo = field.querySelector('.light-photo')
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
      (event) => {
        // Starting a touch scroll over a caption must not take over the divider.
        if (event.target.closest('input, button')) reading = true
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
    const dusk = sunset.getBoundingClientRect()
    const ascent = field.parentNode.getBoundingClientRect()
    const track = dusk.height - ascent.height
    const pinned = track > 1 && !frozen
    const phase = pinned ? clamp((ascent.top - dusk.top) / track) : 0
    // Each depth plane crosses the viewport once. Read all geometry before drawing.
    function crossing(node, bleed = 0) {
      if (frozen) return 0
      const rect = node.getBoundingClientRect()
      const margin = 80 + rect.height * bleed
      return rect.bottom < -margin || rect.top > innerHeight + margin
        ? null
        : clamp((innerHeight - rect.top) / (innerHeight + rect.height)) - 0.5
    }
    const sunrise = crossing(morning)
    const rail = crossing(prints)
    const market = crossing(street)
    const paths = passages.map(({ region }) => crossing(region))
    const chart = crossing(map, 0.5)
    // On portrait screens the art enters well after the reading. Follow the
    // visible shore at the foot of the article, independent of text length.
    const shoreHeight = Math.min(innerHeight * 0.55, dusk.height)
    const shoreline = clamp(1 - dusk.bottom / (innerHeight + shoreHeight))
    const archive = revealMap && !reading ? crossing(sheet) : null
    const progress = frozen ? 0 : clamp(scrollY / cover.height)
    if (cover.bottom > -100 || frozen) {
      // The sky shade and the interactive pins must travel with the skyline.
      hero.style.setProperty('--shore-drift', progress * 12 + '%')
      intro.style.transform = `translate3d(0,${progress * -86}px,0)`
      seam.style.transform = 'translate3d(' + (progress - 0.5) * 9 + '%,0,0)'
    }
    if (sunrise !== null) {
      sun.style.transform = `translate3d(${sunrise * -42}vw,${-Math.cos(sunrise * Math.PI) * 7}vw,0)`
    }
    if (rail !== null) {
      prints.style.setProperty('--drift', rail * 15 + '%')
      prints.style.setProperty('--stagger', rail * 2.8 + 'vw')
    }
    if (chart !== null) paper.style.transform = `translate3d(0,${chart * -22}%,0)`
    if (archive !== null) revealMap(Math.round(clamp(0.48 - archive * 1.15) * 100))
    if (market !== null) {
      // Pan most quickly while the vehicle is fully on screen.
      const pan = Math.sin(market * Math.PI) / 2
      for (const [el, x, y] of layers) el.style.transform = `translate3d(${pan * x}%,${market * y}%,0)`
    }
    passages.forEach(({ frames, thread }, i) => {
      const offset = paths[i]
      if (offset === null) return
      thread.style.transform = `translate3d(${offset * 22}%,0,0)`
      frames.forEach(({ img, card }, j) => {
        // The first arch starts on the cut edge of the street print.
        card.style.translate = `0 ${j ? -9 * offset : 5 * (offset + 0.5)}%`
        img.style.translate = `0 ${-9 + offset * (j ? 15 : -14)}%`
      })
    })
    if (frozen || (dusk.top < innerHeight + 80 && dusk.bottom > -80)) {
      // Anchor the masonry to its base. Only the sun travels below the horizon.
      const offset = frozen ? 0 : (pinned ? phase : shoreline) - 0.5
      tower.style.transform = `scale(${1 + offset * 0.23})`
      boats.style.transform = `translate3d(${offset * 6}%,0,0)`
      globe.style.transform = `translate3d(${offset * 20}%,${offset * 102}%,0)`
      photo.style.translate = `0 ${offset * -8}%`
    }
    if (!pinned || dusk.top >= innerHeight || dusk.bottom <= 0) {
      lastStep = -1
      manual = false
    } else {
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
  // Text, image decoding or a restored scroll position can change the scene
  // geometry even when the reader hasn't touched the scroll wheel.
  const size = new ResizeObserver(update)
  size.observe(main)
  addEventListener('pageshow', update, opts)
  quiet.addEventListener('change', update, opts)
  hero.querySelector('.motion').addEventListener('click', update, opts)
  signal.addEventListener(
    'abort',
    () => {
      size.disconnect()
      cancelFrame(travel)
      cancelFrame(jumpFrame)
      observer.disconnect()
    },
    { once: true },
  )
  update()
}
