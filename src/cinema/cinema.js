import { frameFor, cancelFrame } from '../shared/frames.js'
import { titles } from './titles.js'
import frames from './film-photos.json' with { type: 'json' }
import { byId } from '../catalog/content.js'
import { t, name, pic, icon, button, closeButton, href, modal, lite, reduced, $ } from '../shared/ui.js'
import { credit } from '../catalog/cards.js'
const stops = ['light', 'central', 'ripon']
export function showCinema() {
  const motion = !lite() && navigator.onLine && 'WebGL2RenderingContext' in window
  const lines = [
    t('Above the surf, a red and white tower.', 'அலைகளுக்கு மேல் சிவப்பும் வெள்ளையுமான கோபுரம்.'),
    t('At Central, a clock keeps time for the trains.', 'சென்ட்ரலில் ரயில்களுக்கு நேரம் காட்டும் மணிக்கூண்டு.'),
    t('Across the road, another clock in white.', 'சாலையின் மறுபுறம் வெண்ணிறக் கட்டடத்தில் இன்னொரு மணிக்கூண்டு.'),
  ]
  const aim = t('Pan view', 'காட்சியை நகர்த்து')
  const pan = (value) => Math.max(-1, Math.min(1, value))
  modal(`<section class="film">
 <div class="film-strip"><p id="modal-title">${t('From the sea to Park Town', 'கடலிலிருந்து பார்க் டவுன் வரை')}</p>${closeButton()}</div>
 <div class="film-window"><div class="still"></div>
 <div class="film-line"></div><div class="film-veil" aria-hidden="true"></div>
 <button class="clip-play primary" hidden>${icon('Play', 16)} ${t('Play video', 'காணொளி பார்க்க')}</button>${button('film-light', t('Dusk lighting', 'மாலை ஒளி'), 'Sunset', 'round light-mode', 'aria-pressed="false" hidden')}</div>
 <div class="film-panel">
 <div class="film-slides">${stops.map((id, i) => `<button data-shot="${i}" aria-pressed="false"><small>0${i + 1}</small> ${name(byId.get(id))}</button>`).join('')}</div>
 <div class="film-controls" hidden>
 ${button('cinema-play', t('Play', 'தொடங்கு'), 'Play', 'round')}
 <input aria-label="${t('Film position', 'காட்சியின் நேரம்')}" step="0.05" min="0" max="24" value="0" type="range">
 <span class="timecode">0:00</span>${button('turn-left', aim + ' ' + t('left', 'இடது'), 'ArrowLeft', 'round')}${button('turn-right', aim + ' ' + t('right', 'வலது'), 'ArrowRight', 'round')}</div>
 <div class="film-end"><p class="caption"></p><div class="film-destination"></div></div>
 </div></section>`)
  const dialog = $('#modal'),
    stage = $('.film-window'),
    controls = $('.film-controls'),
    clipPlay = stage.querySelector('.clip-play'),
    caption = dialog.querySelector('.caption'),
    scrub = controls.querySelector('input'),
    play = controls.querySelector('button')
  const session = new AbortController(),
    { signal } = session
  let clip,
    requestedShot = false,
    time = 0,
    shot = -1,
    turn = 0,
    frame,
    playing = false,
    last = 0,
    cue,
    render
  const pause = () => {
    playing = false
    cancelFrame(frame)
    cue?.(3, false, true)
    play.innerHTML = icon('Play')
    play.title = t('Play', 'தொடங்கு')
    play.setAttribute('aria-label', play.title)
  }
  const refresh = () => {
    if (signal.aborted) return
    const index = Math.min(2, Math.floor(time / 8)),
      id = stops[index]
    if (index !== shot) {
      shot = index
      turn = 0
      stage.dataset.scene = id
      stage.querySelector('.film-line').textContent = lines[index]
      dialog
        .querySelectorAll('[data-shot]')
        .forEach((el) => el.setAttribute('aria-pressed', String(Number(el.dataset.shot) === shot)))
      if (!render) showStill(id)
      else
        caption.innerHTML =
          t('3D photograph · Drag to explore', '3D நிழற்படம் · இழுத்துப் பாருங்கள்') +
          '<br>' +
          credit({ photo: frames[id] })
      $('.film-destination').innerHTML = href(
        'map',
        icon('Map', 17) + t('Open map', 'வரைபடம்'),
        'primary',
        '&amp;place=' + id,
      )
    }
    scrub.value = time
    $('.timecode').textContent = '0:' + String(Math.floor(time)).padStart(2, '0')
    cue?.(time - index * 8, playing, reduced())
    render?.(id, (time - index * 8) / 8, turn, stage.classList.contains('dusk'))
  }
  function showStill(id) {
    const still = stage.querySelector('.still')
    const photo = byId.get(id)
    still.style.backgroundImage = `url("./images/thumbs/${id}.webp")`
    still.innerHTML = pic(photo, true, true)
    const image = still.querySelector('img')
    image
      .decode()
      .then(() => image.classList.add('loaded'))
      .catch(() => {
        if (!signal.aborted && image.isConnected) image.src = `./images/thumbs/${id}.webp`
      })
    caption.innerHTML = credit(photo)
  }
  function clearClip() {
    const old = clip
    if (!old) return
    clip = null
    old.pause()
    old.removeAttribute('src')
    old.load()
    old.remove()
  }
  // MP4s are opt-in, even in low power mode. Keep the photograph and
  // gallery navigation usable if the network or codec is unavailable.
  function startClip(index) {
    clearClip()
    const id = stops[index]
    const player = document.createElement('video')
    clip = player
    clipPlay.hidden = true
    player.playsInline = true
    player.controls = true
    player.muted = true
    player.setAttribute('aria-label', name(byId.get(id)))
    player.src = './video/' + id + '.mp4'
    player.onended = () => {
      if (player !== clip || signal.aborted || index === stops.length - 1) return
      time = (index + 1) * 8
      refresh()
      startClip(index + 1)
    }
    const failed = () => {
      if (player !== clip || signal.aborted) return
      clearClip()
      clipPlay.hidden = false
      caption.innerHTML = t('Video unavailable', 'காணொளி கிடைக்கவில்லை') + ' · ' + credit(byId.get(id))
    }
    player.onerror = failed
    stage.append(player)
    caption.innerHTML = credit({ photo: frames[id] })
    player.play().catch(failed)
  }
  clipPlay.addEventListener('click', () => startClip(shot), { signal })
  signal.addEventListener('abort', clearClip, { once: true })
  const reset = () => {
    pause()
    controls.hidden = true
    stage.querySelector('.light-mode').hidden = true
    stage.classList.remove('rendered')
    render = null
    stage.querySelector('canvas')?.remove()
    stage.classList.remove('dusk')
    showStill(stops[shot])
    clipPlay.hidden = !navigator.onLine || !document.createElement('video').canPlayType('video/mp4')
  }
  const advance = (now) => {
    if (!playing || signal.aborted) return
    if (now - last >= 32) {
      time = Math.min(24, time + Math.min(100, now - last) / 1000)
      last = now
      refresh()
    }
    if (time === 24) pause()
    else frame = frameFor(advance)
  }
  const run = () => {
    if (playing) return
    if (time === 24) time = 0
    last = performance.now()
    playing = true
    play.innerHTML = icon('Pause')
    play.title = t('Pause', 'நிறுத்து')
    play.setAttribute('aria-label', play.title)
    frame = frameFor(advance)
  }
  dialog.addEventListener(
    'close',
    () => {
      pause()
      session.abort()
    },
    { once: true },
  )
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) {
        pause()
        clip?.pause()
      }
    },
    { signal },
  )
  dialog.addEventListener(
    'click',
    (e) => {
      const item = e.target.closest('button')
      if (!item) return
      if (item.dataset.shot !== undefined) {
        pause()
        requestedShot = true
        const watching = Boolean(clip)
        time = Number(item.dataset.shot) * 8 + 3.5
        turn = 0
        refresh()
        if (watching) startClip(shot)
      }
      if (item.dataset.action === 'film-light') {
        item.setAttribute('aria-pressed', String(stage.classList.toggle('dusk')))
        refresh()
      }
      if (item === play) playing ? pause() : run()
      if (item.dataset.action?.startsWith('turn-')) {
        pause()
        turn = pan(turn + (item.dataset.action === 'turn-left' ? -0.25 : 0.25))
        refresh()
      }
    },
    { signal },
  )
  scrub.addEventListener(
    'input',
    () => {
      pause()
      time = Number(scrub.value)
      refresh()
    },
    { signal },
  )
  let start
  stage.addEventListener(
    'pointerdown',
    (e) => {
      if (!render || e.target.closest('button')) return
      stage.setPointerCapture(e.pointerId)
      pause()
      start = e.clientX / 145 + turn
    },
    { signal },
  )
  stage.addEventListener(
    'pointermove',
    (e) => {
      if (stage.hasPointerCapture(e.pointerId)) {
        turn = pan(start - e.clientX / 145)
        refresh()
      }
    },
    { signal },
  )
  const resize = new ResizeObserver(refresh)
  resize.observe(stage)
  signal.addEventListener('abort', () => resize.disconnect(), { once: true })
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener(
    'change',
    (e) => {
      if (e.matches) {
        pause()
        clip?.pause()
      }
    },
    { signal },
  )
  refresh()
  if (!motion) return reset()
  caption.prepend(t('Preparing 3D view… ', '3D காட்சி தயாராகிறது… '))
  import('./scene.js')
    .then(async ({ panorama }) => {
      if (signal.aborted || !dialog.open) return
      render = await panorama(stage, signal, reset)
      if (signal.aborted || !dialog.open) return
      cue = titles(stage)
      shot = -1
      controls.hidden = false
      stage.querySelector('.light-mode').hidden = false
      refresh()
      if (!requestedShot && !reduced() && !document.hidden) run()
    })
    .catch(() => {
      if (!signal.aborted) reset()
    })
}
