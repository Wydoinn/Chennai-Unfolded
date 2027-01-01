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
  const front = main.querySelector('.frontage')
  const bus = main.querySelector('.tram')
  const sunset = main.querySelector('.sunset')
  const field = main.querySelector('.field')
  const tower = field.querySelector('.tower')
  const opts = { signal, passive: true }
  const quiet = matchMedia('(prefers-reduced-motion: reduce)')
  const still = () => reduced() || hero.classList.contains('quiet')
  let staticPainted = false
  let manual = false
  let lastStep = -1
  let pending
  let jumpFrame
  const map = main.querySelector('.time-map')
  const dial = hero.querySelector('.light-dial')
  if (lite() || !navigator.onLine) dial.hidden = false
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      loadComparison(map, signal)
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
    const progress = frozen ? 0 : clamp(scrollY / cover.height)
    if (cover.bottom > -100 || frozen) {
      intro.style.transform = 'translate3d(0,' + progress * -64 + 'px,0)'
      seam.style.transform = 'translate3d(' + (progress - 0.5) * 9 + '%,0,0)'
    }
    if ((block.bottom > 0 && block.top < innerHeight) || frozen) {
      const position = frozen ? 0.5 : clamp((innerHeight - block.top) / (innerHeight + block.height))
      sun.style.transform =
        'translate3d(' + (position - 0.5) * -42 + 'vw,' + -Math.sin(position * Math.PI) * 7 + 'vw,0)'
      front.style.transform = 'translateX(' + (position - 0.5) * -230 + 'px)'
      bus.style.transform =
        'translateX(' +
        (frozen ? 520 : clamp((innerHeight - block.bottom + 130) / (innerHeight + 130)) * 1200) +
        'px)'
      const offset = frozen ? 0 : clamp((innerHeight - strip.top) / (innerHeight + strip.height)) - 0.5
      prints.style.setProperty('--drift', offset * 18 + '%')
    }
    if (!frozen && track > 1 && dusk.top < innerHeight && dusk.bottom > 0) {
      const phase = clamp((cover.top + scrollY - dusk.top) / track)
      const step = Math.round(phase * 3)
      tower.style.transform = 'translateY(' + (1 - phase) * 40 + '%)'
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
