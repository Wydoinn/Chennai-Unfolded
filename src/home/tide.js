import { frameFor, cancelFrame } from '../shared/frames.js'
import { t, icon, get, save } from '../shared/ui.js'
import { createPrint } from './print.js'
import { loadPlates } from './plates.js'
import { paintOffscreen } from './offscreen.js'

// The poster is always present. Animation can fail, be paused, or be retired on
// navigation without affecting the links or the first paint.
export async function mountTide(host, signal) {
  const art = host.querySelector('picture')
  const pause = host.querySelector('[data-action=motion]')
  const dial = host.querySelector('.light-dial')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let userPaused = get('paused', false) === true
  let paused = motion.matches || userPaused
  let frame = 0,
    last = 0,
    time = 0,
    x = 0,
    y = 0,
    ax = 0,
    ay = 0,
    light = 0,
    goal = 0
  let visible = false,
    dirty = true,
    draw,
    video,
    resize,
    userPlayed = false,
    starting = false,
    boatX = 655,
    scroll = 0
  let view = document.createElement('canvas')
  let offscreen
  view.setAttribute('aria-hidden', 'true')
  const opts = { signal }
  const ready = () => {
    // A video waiting for opt-in is independent of scroll-driven artwork.
    host.classList.toggle('quiet', userPaused || motion.matches)
    pause.title = t(paused ? 'Play painting' : 'Pause painting', paused ? 'ஓவியத்தை இயக்கு' : 'ஓவியத்தை நிறுத்து')
    pause.setAttribute('aria-label', pause.title)
    pause.innerHTML = icon(paused ? 'Play' : 'Pause', 16)
    pause.hidden = false
  }
  const active = () =>
    visible && !signal.aborted && !document.hidden && !document.querySelector('dialog[open]')
  function paint(now) {
    frame = 0
    if (!active() || !draw) return
    if (!paused) frame = frameFor(paint)
    const elapsed = last ? Math.min(100, now - last) : 0
    // Spend the extra frames on following the pointer and changing light.
    const moving = dirty || Math.abs(ax - x) + Math.abs(ay - y) > 0.4 || Math.abs(light - goal) > 0.012
    if (!dirty && last && elapsed < (moving ? 15 : 32)) return
    last = now
    if (!paused) {
      const k = 1 - Math.exp(-elapsed / 410)
      time += elapsed / 1000
      x += (ax - x) * k
      y += (ay - y) * k
      light += (goal - light) * (1 - Math.exp(-elapsed / 270))
    } else light = goal
    host.classList.toggle('night', light >= 0.74)
    host.classList.toggle('dusk', light > 0.24 && light < 0.74)
    dirty = false
    draw(time, x, y - scroll, light, boatX, scroll / 4)
    if (!offscreen) reveal()
  }
  function reveal() {
    if (!view.classList.contains('visible')) {
      view.classList.add('visible')
      if (!paused) {
        view.classList.add('developing')
        const done = () => view.classList.remove('developing')
        view.addEventListener('animationend', done, { once: true, signal })
        view.addEventListener('animationcancel', done, { once: true, signal })
      }
    }
  }
  function update() {
    ready()
    cancelFrame(frame)
    frame = 0
    last = 0
    dirty = true
    if (video) {
      if (video.error) {
        pause.hidden = true
        return
      }
      if (active() && !paused)
        video.play().catch((err) => {
          if (err.name !== 'AbortError') {
            paused = true
            ready()
          }
        })
      else video.pause()
    } else if (active() && draw) frame = frameFor(paint)
  }
  function fit() {
    followScroll()
    const ratio = art.clientWidth / host.clientWidth
    boatX = ratio > 1.1 ? 1816 - (1816 / ratio) * 0.46 : 655
    const scale = Math.min(devicePixelRatio, 1.55, 1920 / art.clientWidth)
    const width = Math.round(art.clientWidth * scale)
    const height = Math.round(art.clientHeight * scale)
    if (offscreen) {
      offscreen.size(width, height)
      update()
      return
    }
    if (view.width === width && view.height === height) return
    view.width = width
    view.height = height
    update()
  }
  function film(contextLost) {
    if (signal.aborted || video) return
    draw = null
    offscreen?.stop()
    resize?.disconnect()
    view.remove()
    host.classList.remove('night', 'dusk')
    // On machines without WebGL, keep the poster until the visitor opts into
    // the larger download. Continue an active scene if its context was lost.
    if (!contextLost && !userPlayed) paused = true
    video = document.createElement('video')
    video.preload = 'none'
    video.muted = true
    video.loop = true
    video.playsInline = true
    video.setAttribute('aria-hidden', 'true')
    video.addEventListener(
      'loadeddata',
      () => {
        video.classList.add('visible')
      },
      opts,
    )
    video.addEventListener(
      'error',
      () => {
        pause.hidden = true
        video.remove()
      },
      opts,
    )
    video.src = './video/marina.mp4'
    art.append(video)
    update()
  }
  async function start() {
    if (starting) return
    starting = true
    try {
      const compact = innerWidth <= 760
      const layers = await loadPlates(compact, signal, art.querySelector('img'))
      // Keep one frame clock. Move the expensive context setup and texture
      // uploads off the UI thread on compact layouts where supported.
      if (compact && view.transferControlToOffscreen && window.createImageBitmap && window.Worker) {
        try {
          offscreen = await paintOffscreen(view, layers, signal, reveal, () => film(true))
          draw = offscreen.draw
        } catch {
          signal.throwIfAborted()
          // A transferred element cannot be reused by the direct renderer.
          view = document.createElement('canvas')
          view.setAttribute('aria-hidden', 'true')
        }
      }
      if (!draw) {
        view.addEventListener('webglcontextlost', film, opts)
        draw = createPrint(view, layers, signal)
      }
      if (video || signal.aborted) return
      art.append(view)
      dial.hidden = false
      resize = new ResizeObserver(fit)
      resize.observe(art)
      fit()
    } catch (err) {
      if (!signal.aborted) {
        if (import.meta.env.DEV) console.warn('Using the filmed coast', err)
        film()
      }
    }
  }
  pause.addEventListener(
    'click',
    () => {
      paused = !paused
      userPlayed = true
      userPaused = paused
      save('paused', userPaused)
      followScroll()
      if (!paused && !draw && !video) void start()
      update()
    },
    opts,
  )
  const sky = [...dial.querySelectorAll('button')]
  sky.forEach((item, index) =>
    item.addEventListener(
      'click',
      () => {
        goal = index * 0.5
        if (!draw && !video && goal) void start()
        for (const control of sky) control.setAttribute('aria-pressed', String(control === item))
        update()
      },
      opts,
    ),
  )
  motion.addEventListener(
    'change',
    () => {
      paused = motion.matches || userPaused || (!!video && !userPlayed && !video.currentSrc)
      if (!paused && !draw && !video) void start()
      update()
    },
    opts,
  )
  host.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch' || paused) return
      ax = 19 * (e.clientX / innerWidth - 0.5)
      ay = 7 * (e.clientY / innerHeight - 0.5)
    },
    opts,
  )
  host.addEventListener(
    'pointerleave',
    () => {
      ax = ay = 0
    },
    opts,
  )
  function followScroll() {
    if (!visible || paused) return
    scroll = 4 * Math.min(1, Math.max(0, scrollY / host.clientHeight))
    dirty = true
  }
  window.addEventListener('scroll', followScroll, { passive: true, signal })
  const watch = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    followScroll()
    update()
  })
  watch.observe(host)
  const overlays = new MutationObserver(update)
  document
    .querySelectorAll('dialog')
    .forEach((dialog) => overlays.observe(dialog, { attributes: true, attributeFilter: ['open'] }))
  document.addEventListener('visibilitychange', update, opts)
  signal.addEventListener(
    'abort',
    () => {
      cancelFrame(frame)
      overlays.disconnect()
      watch.disconnect()
      resize?.disconnect()
      if (video) {
        video.pause()
        video.removeAttribute('src')
        video.load()
      }
    },
    { once: true },
  )
  if (!paused) await start()
  else {
    // A still can be relit without starting the animation.
    ready()
    dial.hidden = false
  }
}
