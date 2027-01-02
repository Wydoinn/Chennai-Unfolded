import { registerLists, lists, mergeLists } from './catalog/personal.js'
import { selectLight, lightPhotos } from './home/lights.js'
import { walk, downloadCard } from './home/postcards.js'
import { refreshCity, filterEvents, keepCalendarState, retryUpdates } from './live/events.js'
import './styles/styles.css'
import './styles/edition.css'
import './styles/atlas.css'
import './styles/shell.css'
import { byId, gallery, chapters } from './catalog/content.js'
import { search, nearest, ids, readBackup } from './shared/core.js'
import {
  $,
  t,
  lang,
  language,
  link,
  href,
  clock,
  toast,
  modal,
  get,
  save,
  closeButton,
  lite,
  reduced,
  km,
} from './shared/ui.js'
import { mountDay } from './home/day.js'
import { home, updateSoundControl } from './home/home.js'
import { header, footer, moreLinks, titles } from './shared/navigation.js'
import './catalog/discover.css'
import './shared/offline.js'
import { listing, saved, visited, recent, track, bookmark } from './catalog/cards.js'
import { story, photoView, credits } from './catalog/story.js'
import {
  compareDay,
  loadRoad,
  planner,
  openPlan,
  change,
  day,
  add,
  planLink,
  ideas,
  copyDays,
  savedDays,
  schedulePanel,
  restoreDays,
} from './planner/plan.js'
import { surf, surfPlaying } from './shared/sound.js'

let directory, historyPage, city
function loadView(view) {
  if ((view === 'atlas' || view === 'saved') && !directory)
    return import('./catalog/discover.js').then((module) => {
      directory = module
    })
  if (view === 'history' && !historyPage)
    return import('./history/history.js').then((module) => {
      historyPage = module
    })
  if (view === 'live' && !city)
    return import('./live/live.js').then((module) => {
      city = module
    })
}

const main = $('main'),
  dialog = $('#modal'),
  box = $('#lightbox')
const params = () => new URLSearchParams(location.search)
let view,
  sound = get('sound', true) !== false,
  replacing = null,
  picking = false,
  photos = [],
  photoIndex = 0,
  viewSession
// A failed rendition may still have a local counterpart, even before the worker takes control.
document.addEventListener(
  'error',
  ({ target }) => {
    if (!(target instanceof HTMLImageElement) || target.dataset.retried) return
    const file = new URL(target.currentSrc || target.src)
    if (file.origin !== location.origin) return
    const match = file.pathname.match(/\/images\/(places\/atlas-|thumbs\/)([a-z-]+)\.webp$/)
    if (!match || (!byId.has(match[2]) && !match[2].startsWith('transit-'))) return
    target.dataset.retried = 'true'
    target.removeAttribute('srcset')
    target.src = './images/' + (match[1] === 'thumbs/' ? 'places/atlas-' : 'thumbs/') + match[2] + '.webp'
  },
  true,
)
const power = get('lite', navigator.connection?.saveData === true)
document.documentElement.classList.toggle('lite', power === true)
const updateFoot = () => ($('footer').innerHTML = footer())
function loadComparison(root, signal) {
  const print = new Image()
  print.alt = ''
  print.draggable = false
  print.src = './images/art/madras-1914.webp'
  return Promise.all([import('./history/time-map.js'), print.decode()])
    .then(([{ mountTimeMap }]) => mountTimeMap(root, signal, print))
    .catch(() => {
      if (signal.aborted) return
      root.inert = false
      const source = print.naturalWidth
        ? './images/art/madras-1914.webp'
        : 'https://commons.wikimedia.org/wiki/File:Madras_1914.jpg'
      root.innerHTML = `<p class="text">${t('Interactive comparison unavailable.', 'வரைபட ஒப்பீடு கிடைக்கவில்லை.')} ${link(source, t('View the 1914 map', '1914 வரைபடத்தைப் பார்') + ' · Wagner &amp; Debes')}</p>`
    })
}
const updateHead = () => ($('header').innerHTML = header(view))
function render(navigated = false, restore) {
  const query = params()
  const requested = query.get('view')
  view = Object.hasOwn(titles(), requested) ? requested : byId.has(query.get('place')) ? 'map' : 'home'
  const changed = main.dataset.view !== view
  const restoreCalendar = !changed && view === 'live' ? keepCalendarState() : null
  const firstVisit = !main.dataset.view
  main.dataset.view = view
  // Let the cover and fonts start before opening an audio device.
  if (firstVisit && view === 'home') setTimeout(syncSound, 0)
  else syncSound()
  viewSession?.abort()
  viewSession = null
  dialog.close()
  box.close()
  document.documentElement.lang = lang
  document.title =
    t('Chennai Unfolded', 'விரியும் சென்னை') +
    ' - ' +
    (view === 'home' ? t('A City Beyond the Map', 'வரைபடத்தைத் தாண்டிய நகரம்') : titles()[view])
  $('#skip').textContent = t('Skip to content', 'உள்ளடக்கத்திற்குச் செல்க')
  updateHead()
  networkIndicator()
  updateFoot()
  const pending = loadView(view)
  if (pending) {
    const session = new AbortController()
    viewSession = session
    delete main.dataset.view
    const loading = () => {
      main.inert = false
      main.innerHTML = `<section class="wrap" role="status">${t('Loading…', 'ஏற்றுகிறது…')}</section>`
    }
    // Retain the outgoing sheet during a warm route import. The header stays
    // live so another navigation can always supersede this one.
    if (navigated) {
      main.inert = true
      const delay = setTimeout(loading, 320)
      session.signal.addEventListener(
        'abort',
        () => {
          clearTimeout(delay)
          main.inert = false
        },
        { once: true },
      )
    } else loading()
    pending.then(
      () => {
        if (!session.signal.aborted) render(navigated, restore)
      },
      () => {
        if (session.signal.aborted) return
        session.abort()
        main.innerHTML = `<section class="wrap" role="alert">${t('Unable to load this page.', 'பக்கத்தை ஏற்ற முடியவில்லை.')} <a href="">${t('Reload', 'மீண்டும் ஏற்று')}</a></section>`
      },
    )
    return
  }
  const renderers = {
    home,
    walk: () => walk(query.get('guide')),
    atlas: () => directory.atlas(false, query.get('section'), query, restore),
    saved: () => directory.atlas(true),
    history: () => historyPage.historyView(Number(query.get('year')) || 0),
    plan: planner,
    live: () => city.live(),
  }
  if (view === 'history' && !chapters[Number(query.get('year'))]) query.set('year', '0')
  if (['map', 'tour'].includes(view)) {
    const session = new AbortController()
    viewSession = session
    main.innerHTML = `<section class="wrap" role="status">${t('Opening map…', 'வரைபடம் திறக்கிறது…')}</section>`
    import('./map/explorer.js')
      .then(({ explore }) => {
        if (!session.signal.aborted) return explore(main, query, session.signal, share, go)
      })
      .catch((e) => {
        if (session.signal.aborted) return
        console.error(e)
        main.innerHTML = `<div class="empty">${t('Map unavailable', 'வரைபடம் கிடைக்கவில்லை')} ${href('atlas', titles().atlas, 'primary')}</div>`
      })
  } else main.innerHTML = renderers[view]()
  if (view === 'atlas' && $('#filter')) directory.syncFilters()
  const travel = $('#transport')
  if (travel)
    import('./transit/screen.js')
      .then(({ mount }) => mount(travel, query, share, go))
      .catch(() => {
        if (travel.isConnected)
          travel.innerHTML =
            t('Routes unavailable. ', 'தடங்கள் கிடைக்கவில்லை. ') +
            href('atlas', t('Try again', 'மீண்டும் முயல்க'), 'inline', '&amp;section=' + query.get('section'))
      })
  if (view === 'home') {
    soundControls()
    viewSession = new AbortController()
    const { signal } = viewSession
    mountDay(main, signal, loadComparison)
    function loadPreview(target) {
      if (!target?.dataset.preview || signal.aborted) return
      previews.unobserve(target)
      target.src = target.dataset.preview
      target.removeAttribute('data-preview')
      if (target.closest('.park-town') && navigator.onLine && !reduced() && !get('paused', false)) {
        import('./home/rooftops.js')
          .then(({ rooftops }) => rooftops(target.parentElement, signal))
          .catch(() => {})
      }
    }
    const previews = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) if (isIntersecting) loadPreview(target)
      },
      { rootMargin: '0px 32px' },
    )
    // Home and End can move focus across the rail before an observer tick.
    main.addEventListener(
      'focusin',
      (event) => loadPreview(event.target.closest('.print, .study-photo, .tile')?.querySelector('img')),
      { signal },
    )
    // Start wide painted scenes before their leading edge reaches the screen.
    // Keep the cover's initial bandwidth free of offscreen postcard requests.
    const scenes = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue
          scenes.unobserve(target)
          target.querySelectorAll('img[data-preview]').forEach(loadPreview)
        }
      },
      { rootMargin: '520px 0px' },
    )
    main.querySelectorAll('.street, .sunset, .park-town').forEach((scene) => scenes.observe(scene))
    main.querySelectorAll('img[data-preview]').forEach((image) => {
      if (!image.closest('.street, .sunset, .park-town')) previews.observe(image)
    })
    signal.addEventListener(
      'abort',
      () => {
        previews.disconnect()
        scenes.disconnect()
      },
      { once: true },
    )
  }
  if (view === 'atlas' && $('.field-intro h2'))
    document.title = $('.field-intro h2').textContent + ' - ' + document.title
  if (view === 'walk')
    document.title = $('.dispatch h1').textContent + ' - ' + t('Chennai Unfolded', 'விரியும் சென்னை')
  updateGalleryButton()
  if (view === 'home' && !lite() && navigator.onLine) {
    const { signal } = viewSession
    const hero = $('.hero')
    import('./home/tide.js')
      .then(({ mountTide }) => {
        if (!signal.aborted) return mountTide(hero, signal)
      })
      .catch(() => {})
  }
  if (view === 'history') {
    const root = $('.time-map'),
      session = new AbortController()
    viewSession = session
    historyPage.mountTimeline(session.signal)
    void loadComparison(root, session.signal)
  }
  if (view === 'plan') void loadRoad()
  if (view === 'live') {
    restoreCalendar?.()
    city?.refresh()
  }
  refreshCity()
  if (navigated && changed && !reduced() && main.animate) {
    // Move the printed page inside the stationary masthead. The thin rule
    // crosses the seam even when the next view is the interactive map.
    const sheet = main.firstElementChild
    if (sheet && !sheet.matches('[role=status]'))
      sheet.animate(
        [
          { opacity: 0.6, transform: 'translateX(16px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 220, easing: 'cubic-bezier(.2,.72,.3,1)' },
      )
    const rule = document.createElement('i')
    rule.className = 'turn-rule'
    rule.setAttribute('aria-hidden', 'true')
    document.querySelector('header').append(rule)
    rule
      .animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)', offset: 0.78 }, { opacity: 0 }], {
        duration: 250,
        easing: 'ease-out',
      })
      .finished.then(
        () => rule.remove(),
        () => rule.remove(),
      )
  }
  if (navigated) {
    window.scrollTo(0, restore?.scroll || 0)
    main.focus({ preventScroll: true })
  }
  const year = query.get('lighthouse')
  const light =
    year && view === 'home' && lightPhotos.find((p) => p.lightYear && String(p.lightYear) === year)
  if (light) {
    const field = $('.field')
    selectLight(field, light.lightIndex)
    field.scrollIntoView({ block: 'center' })
    showStory(light.id, light.lightIndex)
  } else if (byId.has(query.get('story'))) showStory(query.get('story'))
}
let updatedGuide = false
function go(url) {
  if (updatedGuide) {
    location.assign(url)
    return
  }
  if (view === 'atlas' && $('#filter'))
    history.replaceState({ discover: directory.snapshot() }, '', location.href)
  history.pushState(null, '', url)
  openPlan(params().get('days'))
  render(true)
}
// Measure both orders by place, including wrapped titles and action rows.
function captureStops() {
  const rows = () => [...main.querySelectorAll('.stop [data-story]')]
  const before = new Map(
    rows().map((row) => [row.dataset.story, row.parentElement.getBoundingClientRect().top]),
  )
  return () => {
    for (const row of rows()) {
      const stop = row.parentElement
      const delta = before.get(row.dataset.story) - stop.getBoundingClientRect().top
      if (delta)
        stop.animate([{ transform: `translateY(${delta}px)` }, { transform: 'none' }], {
          duration: 230,
          easing: 'cubic-bezier(.22,1,.36,1)',
        })
    }
  }
}
function openTile(el, id) {
  const picture = el.querySelector('.frame img')
  if (!picture || reduced() || !document.startViewTransition) return showStory(id)
  // Pair only the selected plate, even when a second copy appears in a guide.
  picture.style.viewTransitionName = 'selected-place'
  let incoming
  const turn = document.startViewTransition(() => {
    picture.style.viewTransitionName = ''
    if (!el.isConnected || dialog.open) return
    showStory(id)
    incoming = dialog.querySelector('.story-image img')
    if (incoming) incoming.style.viewTransitionName = 'selected-place'
  })
  turn.finished.finally(() => {
    picture.style.viewTransitionName = ''
    if (incoming) incoming.style.viewTransitionName = ''
  })
}
function showStory(id, lightIndex) {
  box.close()
  const place = lightPhotos[lightIndex] ?? byId.get(id)
  save('recent', track(id))
  modal(story(place, day))
  refreshCity()
}
function showGallery(id, lightIndex, album) {
  photos = album || (lightIndex !== undefined ? lightPhotos : id ? gallery : directory.filtered(false))
  if (!photos.length) {
    toast(t('No images in this selection', 'இதில் படங்கள் இல்லை'))
    return
  }
  photoIndex =
    lightIndex !== undefined
      ? Number(lightIndex)
      : Math.max(
          0,
          photos.findIndex((p) => p.id === id),
        )
  stepPhoto(0)
}
function stepPhoto(step) {
  photoIndex = (photoIndex + step + photos.length) % photos.length
  const action = box.open && document.activeElement.dataset.action
  modal(photoView(photos[photoIndex], photoIndex, photos.length), '#lightbox')
  if (action === 'back-photo' || action === 'next-photo')
    box.querySelector('[data-action="' + action + '"]').focus({ preventScroll: true })
}
function toggle(set, key, id) {
  if (set.has(id)) set.delete(id)
  else set.add(id)
  save(key, [...set])
}
function listSearch() {
  const q = $('#query').value
  const source = q.trim()
    ? search(q)
    : [
        ...ids([
          ...(picking ? saved : recent),
          'marina',
          'kapali',
          'central',
          'light',
          'ripon',
          'elliot',
          ...byId.keys(),
        ]),
      ].map((id) => byId.get(id))
  $('#matches').innerHTML = source.length
    ? source.map((p) => listing(p, '', picking ? 'add' : 'story')).join('')
    : `<p role="status">${t('No matches. Try an area or another spelling.', 'இடங்கள் இல்லை. வேறு பெயரை முயலவும்.')}</p>`
  if (!picking && q.trim())
    $('#matches').insertAdjacentHTML(
      'afterbegin',
      '<div class="row">' +
        ['rail', 'bus']
          .map((mode) =>
            href(
              'atlas',
              mode === 'rail' ? t('Search rail', 'ரயில் தேடுக') : t('Search buses', 'பேருந்து தேடுக'),
              'outline',
              '&amp;section=' + mode + '&amp;q=' + encodeURIComponent(q),
            ),
          )
          .join('') +
        '</div>',
    )
}
function openSearch(pick = false, index = null) {
  replacing = index
  picking = pick
  const label =
    index !== null
      ? t('Replace stop', 'இடத்தை மாற்று')
      : pick
        ? t('Add a stop', 'இடம் சேர்')
        : t('Search places', 'இடங்களைத் தேடுக')
  modal(`${closeButton()}<section class="pad"><h2 id="modal-title">${label}</h2><input id="query" aria-label="${label}" type="search" placeholder="${t('Place, area or category', 'இடம், பகுதி அல்லது வகை')}" autocomplete="off" autofocus>
 <button class="inline" data-action="near">${t('Use my location for nearby places', 'அருகிலுள்ள இடங்களைத் தேடு')}</button><div id="matches"></div></section>`)
  listSearch()
}
function locate() {
  const node = $('#matches'),
    last = $('#query').value
  const failure = () => {
    if (node.isConnected && last === $('#query').value)
      node.textContent = t(
        'Location unavailable. Search by neighbourhood instead.',
        'இருப்பிடம் கிடைக்கவில்லை. பகுதியின் பெயரைத் தேடவும்.',
      )
  }
  node.textContent = t('Finding your location…', 'இருப்பிடத்தைத் தேடுகிறது…')
  if (!navigator.geolocation) return failure()
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      if (node.isConnected && last === $('#query').value)
        node.innerHTML = nearest([coords.longitude, coords.latitude])
          .slice(0, 10)
          .map(({ p, km: d }) =>
            listing(p, km(d) + ' · ' + t('direct', 'நேர்கோடு'), picking ? 'add' : 'story'),
          )
          .join('')
    },
    failure,
    { timeout: 10000 },
  )
}
async function share(relative) {
  const url = new URL(relative, location.href).href
  try {
    await navigator.clipboard.writeText(url)
    const message = t('Link copied', 'இணைப்பு நகலெடுக்கப்பட்டது')
    if (dialog.open && $('#feedback')) $('#feedback').textContent = message
    else toast(message)
  } catch {
    modal(
      `${closeButton()}<div class="pad"><h2 id="modal-title">${t('Copy link', 'இணைப்பை நகலெடு')}</h2><input id="share" readonly aria-label="URL"></div>`,
    )
    $('#share').value = url
    $('#share').select()
  }
}
function updateGalleryButton() {
  const galleryButton = $('[data-action=gallery]')
  if (galleryButton) galleryButton.disabled = !$('#transport') && !$('#results [data-story]')
}
function updateResults() {
  if ($('#results')) $('#results').innerHTML = directory.results(view === 'saved')
  updateGalleryButton()
}
function refine(changes) {
  // When searching from deep in the list, bring the first match under the sticky bar.
  const delta = $('#filter-chips').getBoundingClientRect().top - $('.filters').getBoundingClientRect().bottom
  if (delta < 0) window.scrollBy(0, delta)
  directory.changeFilters(changes)
  updateResults()
  const intro = $('.field-intro h2')
  document.title =
    (intro ? intro.textContent + ' - ' : '') + t('Chennai Unfolded', 'விரியும் சென்னை') + ' - ' + titles().atlas
}
function syncSound() {
  const active = view === 'home' && sound && !document.hidden
  void surf(active, soundControls).catch((error) => {
    // Some browsers reject resume instead of leaving the request pending.
    if (error.name === 'NotAllowedError') return
    if (!active || !sound || view !== 'home') return
    sound = false
    soundControls()
    toast(t('Audio is unavailable', 'ஒலி கிடைக்கவில்லை'))
  })
}
// Resume inside the first eligible input, before click dispatch or any animation work.
function unlockSound(event) {
  if (
    !event.isTrusted ||
    view !== 'home' ||
    !sound ||
    surfPlaying() ||
    event.target.closest?.('[data-action=sound]')
  )
    return
  if (event.type === 'pointerdown' && event.pointerType !== 'mouse') return
  if (event.type === 'pointerup' && event.pointerType === 'mouse') return
  syncSound()
}
for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'])
  document.addEventListener(type, unlockSound, { capture: true, passive: true })
addEventListener('pagehide', () => void surf(false))
addEventListener('pageshow', syncSound)
function soundControls() {
  updateSoundControl(sound, surfPlaying())
}
document.addEventListener('click', (event) => {
  const el = event.target.closest('a,button')
  if (!el) return
  if (el.matches('[data-more-events],[data-reset-events]')) return filterEvents(el)
  const { nav, story: id, action: a, section, add: toAdd, gallery: photo, id: placeId, index } = el.dataset
  if (nav) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    go(el.href)
    return
  }
  if (el.dataset.light !== undefined) return selectLight(el.closest('.field'), Number(el.dataset.light))
  if (a === 'facts') {
    const note = dialog.querySelector('#visit-note')
    note.focus({ preventScroll: true })
    note.scrollIntoView({ block: 'center', behavior: reduced() ? 'instant' : 'smooth' })
    return
  }
  if (id && view === 'atlas' && el.matches('.discover .tile')) return openTile(el, id)
  if (id) return showStory(id, el.dataset.lightStory)
  if (photo) return showGallery(photo, el.dataset.lightPhoto)
  if (a === 'replace') return openSearch(true, Number(index))
  if (toAdd) {
    const replace = el.closest('#matches') ? replacing : null
    const msg = add(toAdd, replace)
    replacing = null
    if (dialog.open && $('#feedback')) {
      $('#feedback').textContent = msg
      if (view !== 'plan' && savedDays()[day]?.includes(toAdd))
        $('#feedback').insertAdjacentHTML('beforeend', href('plan', t('View plan', 'திட்டத்தைப் பார்'), 'inline'))
    } else {
      dialog.close()
      toast(msg)
    }
    if (view === 'plan') {
      main.innerHTML = planner()
      refreshCity()
      void loadRoad()
      if (!dialog.open) {
        const focus = (replace !== null && $('[data-action=undo]')) || $(`.stop [data-story="${toAdd}"]`)
        focus?.focus()
      }
    }
    return
  }
  if (section) {
    directory.filters.section = section
    main.innerHTML = directory.atlas(true)
    $(`[data-section="${section}"]`).focus()
    return
  }
  if (el.dataset.removeFilter) {
    refine(directory.removeFilter(el.dataset.removeFilter))
    $('[data-action=filters]').focus({ preventScroll: true })
  }
  if (!a) return
  if (a === 'retry-live') city.refresh(false, el)
  if (a === 'retry-updates') void retryUpdates(el)
  if (a === 'compare-order') void compareDay(el)
  if (a === 'travel') void loadRoad(el.dataset.mode)
  if (a === 'appearance' || el.dataset.appearance) {
    const theme =
      el.dataset.appearance || (document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')
    document.dispatchEvent(new CustomEvent('set-appearance', { detail: theme }))
    return save('appearance', theme)
  }
  if (a === 'menu') {
    el.focus({ preventScroll: true })
    modal(closeButton() + moreLinks(view, params().get('section')))
    $('.more-links a').focus({ preventScroll: true })
  }
  if (a === 'language') {
    language(lang === 'ta' ? 'en' : 'ta')
    render()
    $('.language').focus({ preventScroll: true })
  }
  if (a === 'lite') {
    document.documentElement.classList.toggle('lite')
    save('lite', lite())
    render()
    $('[data-action=lite]').focus({ preventScroll: true })
  }
  if (a === 'sound') {
    // A browser-blocked first click should enable playback, not save a mute.
    sound = el.getAttribute('aria-pressed') !== 'true'
    syncSound()
    soundControls()
    save('sound', sound)
  }
  if (a === 'download') void downloadCard(el.dataset.guide)
  if (a === 'share-walk') void share('?view=walk&guide=' + el.dataset.guide)
  if (a === 'cinema') {
    const { signal } = viewSession
    import('./cinema/cinema.js').then(
      ({ showCinema }) => {
        if (!signal.aborted && !dialog.open) showCinema()
      },
      () => {
        if (!signal.aborted) toast(t('Film unavailable', 'காணொளி கிடைக்கவில்லை'))
      },
    )
  }
  if (a === 'credits') modal(credits())
  if (a === 'ideas')
    modal(
      `${closeButton()}<section class="pad"><h2 id="modal-title">${t('Weekend ideas', 'வார இறுதிப் பயணங்கள்')}</h2>${ideas()}</section>`,
    )
  if (a === 'close') el.closest('dialog').close()
  if (a === 'search' || a === 'pick') openSearch(a === 'pick')
  if (a === 'near') locate()
  if (a === 'share')
    share(
      el.dataset.yearLink ? '?view=home&lighthouse=' + el.dataset.yearLink : '?view=atlas&story=' + placeId,
    )
  if (a === 'share-plan') share(planLink())
  const copying = a === 'copy-day' || a === 'copy-all'
  if (copying || ['up', 'down', 'remove', 'undo', 'more', 'less', 'day', 'mine'].includes(a)) {
    const result = copying && copyDays(a === 'copy-all')
    if (copying && !result) return
    const reorder = (a === 'up' || a === 'down') && main.animate && !reduced() ? captureStops() : null
    if (!copying) change(a, Number(index))
    if (a === 'mine' || copying) history.replaceState(null, '', '?view=plan')
    main.innerHTML = planner(a === 'copy-all' && result)
    reorder?.()
    refreshCity()
    void loadRoad()
    const focus =
      (a === 'remove' && $('[data-action=undo]')) ||
      (a === 'undo' && document.querySelectorAll('.stop .listing')[Number(index)]) ||
      (a === 'copy-all' && $('.plan-notice')) ||
      $(`[data-action="${a}"][data-index="${index}"]:enabled`) ||
      $('[data-action=day][aria-pressed=true]')
    focus?.focus({ preventScroll: !copying && a !== 'remove' && a !== 'undo' })
  }
  if (a === 'save') {
    toggle(saved, 'saved', placeId)
    const p = byId.get(placeId)
    const inside = dialog.open
    document
      .querySelectorAll(`[data-action=save][data-id="${placeId}"]`)
      .forEach((b) => (b.outerHTML = bookmark(p, !!b.closest('.place-tools'))))
    $('.saved').classList.toggle('marked', saved.size > 0)
    if (view === 'saved') updateResults()
    $(`${inside ? 'dialog' : 'main'} [data-action=save][data-id="${placeId}"]`)?.focus({
      preventScroll: true,
    })
  }
  if (a === 'print') window.print()
  if (a === 'manage-saved') {
    $('#manage-saved').focus({ preventScroll: true })
    $('#manage-saved').scrollIntoView({ block: 'start' })
  }
  if (a === 'export-data') {
    const link = document.createElement('a')
    const data = {
      app: 'chennai-unfolded',
      lists,
      saved: [...saved],
      visited: [...visited],
      days: savedDays(),
    }
    link.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
    link.download = 'chennai-unfolded-backup.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  if (a === 'clear-recent') {
    recent.splice(0)
    save('recent', [])
    main.innerHTML = directory.atlas(true)
    $('[data-section=recent]').focus()
  }
  if (a === 'visited') {
    toggle(visited, 'visited', placeId)
    el.setAttribute('aria-pressed', String(visited.has(placeId)))
    $('#feedback').textContent = visited.has(placeId)
      ? t('Marked visited', 'பார்த்ததாகக் குறிக்கப்பட்டது')
      : t('Removed from visited', 'நீக்கப்பட்டது')
    if (view === 'saved') updateResults()
  }
  if (a === 'next' || a === 'prev') {
    const rail = $('.rail'),
      amount = rail.children[1].offsetLeft - rail.children[0].offsetLeft
    const end = rail.scrollWidth - rail.clientWidth
    rail.scrollTo({
      left:
        a === 'next'
          ? rail.scrollLeft >= end - 1
            ? 0
            : rail.scrollLeft + amount
          : rail.scrollLeft < 1
            ? end
            : rail.scrollLeft - amount,
      behavior: reduced() ? 'instant' : 'smooth',
    })
  }
  if (a === 'clear') {
    if (view === 'saved') {
      directory.changeFilters()
      return go('?view=atlas')
    }
    $('#filter').value = ''
    refine()
    $('#filter').focus({ preventScroll: true })
  }
  if (a === 'show-more') directory.showMore()
  if (a === 'filters') {
    // WebKit does not focus tapped buttons before opening a native dialog.
    el.focus({ preventScroll: true })
    directory.editFilters(refine)
  }
  if (['grid', 'list'].includes(a)) {
    directory.filters.layout = a
    updateResults()
    $(`.layout-switch [data-action="${a}"]`).focus({ preventScroll: true })
  }
  if (a === 'guide-prev' || a === 'guide-next') {
    $('.guide').innerHTML = directory.guideStrip(a === 'guide-next' ? 1 : -1)
    refreshCity()
    $(`[data-action=${a}]`).focus({ preventScroll: true })
  }
  if (a === 'gallery') {
    const root = $('#transport')
    if (!root) return showGallery()
    const start =
      el.dataset.transportPhoto || root.querySelector('[data-transport-photo]')?.dataset.transportPhoto
    return import('./transit/images.js').then(({ photoAlbum }) => {
      if (!root.isConnected) return
      const sitesOnly = !!root.querySelector('[data-photo-filter]:not([hidden]) [data-site-photos]:checked')
      showGallery(start, undefined, photoAlbum(sitesOnly))
    })
  }
  if (a === 'next-photo' || a === 'back-photo') stepPhoto(a === 'next-photo' ? 1 : -1)
})
document.addEventListener('input', ({ target: el }) => {
  if (el.matches('#event-search,#event-date,#event-category')) filterEvents(el)
  if (el.id === 'query') listSearch()
  if (el.id === 'filter') refine({ query: el.value })
})
document.addEventListener('keydown', (event) => {
  if (event.target.closest?.('.print') && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
    event.preventDefault()
    const items = [...document.querySelectorAll('.print')]
    const i = items.indexOf(event.target.closest('.print'))
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? items.length - 1
          : i + (event.key === 'ArrowLeft' ? -1 : 1)
    const target = items[(next + items.length) % items.length]
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduced() ? 'instant' : 'smooth' })
  }
  if (box.open && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
    event.preventDefault()
    stepPhoto(event.key === 'ArrowRight' ? 1 : -1)
  }
  if (event.key === 'Enter' && event.target.id === 'query') {
    event.preventDefault()
    $('#matches button')?.click()
  }
  if (!dialog.open && !box.open && event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault()
    openSearch()
  }
})
function networkIndicator() {
  let banner = $('#offline-state')
  if (!banner) {
    banner = document.createElement('div')
    banner.id = 'offline-state'
    banner.className = 'wrap'
    banner.setAttribute('role', 'status')
    main.before(banner)
  }
  banner.hidden = navigator.onLine
  banner.textContent = navigator.onLine
    ? ''
    : t('Offline · cached content only', 'இணையமில்லை · சேமித்தவை மட்டும்')
}
addEventListener('online', () => {
  networkIndicator()
  refreshCity(true)
  if (view === 'live') city?.refresh(true)
  if ((view === 'map' || view === 'tour') && !lite() && !dialog.open) render()
})
addEventListener('offline', () => {
  networkIndicator()
  refreshCity()
  // The map already reserves space for the status banner above its controls.
  if ($('.explorer:not(.expanded)')) return
  toast(t('Offline · saved guide available where cached', 'இணையமில்லை · சேமித்த தகவல்கள் மட்டும் கிடைக்கும்'))
})
let start
box.addEventListener('touchstart', (e) => (start = e.touches[0].clientX), { passive: true })
box.addEventListener('touchend', (e) => {
  const dx = start - e.changedTouches[0].clientX
  if (Math.abs(dx) > 65) stepPhoto(Math.sign(dx))
})
dialog.addEventListener('close', () => {
  if (!dialog.open && dialog.querySelector('.more-panel')) dialog.replaceChildren()
  if (!dialog.open && view === 'saved' && directory?.filters.section === 'recent') updateResults()
  if (!dialog.open && params().has('story')) {
    const url = new URL(location.href)
    url.searchParams.delete('story')
    history.replaceState(null, '', url)
  }
})
dialog.addEventListener('click', (e) => {
  if (e.target !== dialog) return
  const b = dialog.getBoundingClientRect()
  if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close()
})
function tick() {
  refreshCity()
  document.querySelectorAll('[data-time]').forEach((n) => (n.textContent = clock()))
}
setInterval(() => {
  if (!document.hidden) tick()
}, 15000)
setInterval(() => {
  if (!document.hidden && view === 'live') city?.refresh()
}, 60000)
document.addEventListener('visibilitychange', () => {
  syncSound()
  if (!document.hidden) {
    tick()
    if (view === 'live') city?.refresh()
  }
})
addEventListener('popstate', (event) => {
  openPlan(params().get('days'))
  render(true, event.state?.discover)
})
openPlan(params().get('days'))
render()
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const workers = navigator.serviceWorker
  // Only refresh an old entry, never a first installation or the matching build.
  workers.addEventListener('controllerchange', () => {
    workers.controller?.postMessage({ type: 'check-entry', entry: import.meta.url })
  })
  workers.addEventListener('message', (event) => {
    if (event.source !== workers.controller || event.data?.type !== 'new-guide' || updatedGuide) return
    updatedGuide = true
    if ((view === 'tour' || view === 'map') && !document.querySelector('dialog[open]')) location.reload()
  })
  window.addEventListener('load', () =>
    workers
      .register('./sw.js', { updateViaCache: 'none' })
      .then((registration) => {
        if (!registration?.update) return
        let lastCheck = Date.now()
        function check() {
          if (document.hidden || !navigator.onLine || Date.now() - lastCheck < 30000) return
          lastCheck = Date.now()
          registration.update().catch(() => {})
        }
        document.addEventListener('visibilitychange', check)
        window.addEventListener('online', check)
        window.addEventListener('pageshow', check)
        // A visitor may stay on the same page through a deploy.
        document.addEventListener(
          'click',
          (event) => {
            if (event.target.closest('[data-nav="map"],[data-nav="tour"]')) check()
          },
          { capture: true },
        )
      })
      .catch(() => toast(t('Offline mode unavailable', 'இணையமில்லா வசதி கிடைக்கவில்லை'))),
  )
}
// Import adds to what is already stored; it never removes anything.
document.addEventListener('change', async ({ target }) => {
  if (target.id !== 'import-data' || !target.files[0]) return
  const data = target.files[0].size <= 500000 && readBackup(await target.files[0].text().catch(() => ''))
  if (!data) {
    target.value = ''
    return toast(t('That file is not a backup', 'இது காப்புப்பிரதிக் கோப்பு அல்ல'))
  }
  for (const [set, key] of [
    [saved, 'saved'],
    [visited, 'visited'],
  ]) {
    data[key].forEach((id) => set.add(id))
    save(key, [...set])
  }
  const missed = mergeLists(data.lists || [])
  const skipped = restoreDays(data.days)
  $('.saved').classList.toggle('marked', saved.size > 0)
  main.innerHTML = directory.atlas(true)
  $('.saved-tabs [aria-pressed=true]').focus()
  toast(
    missed
      ? t(
          'Some lists did not fit. Check your plan and lists.',
          'சில பட்டியல்களுக்கு இடமில்லை. திட்டத்தையும் பட்டியல்களையும் பாருங்கள்.',
        )
      : skipped
        ? t(
            `Imported. ${skipped} day(s) did not fit the 7-day limit`,
            `சேர்க்கப்பட்டது. 7 நாள் வரம்பில் ${skipped} நாள் பொருந்தவில்லை`,
          )
        : t('Backup imported', 'காப்புப்பிரதி சேர்க்கப்பட்டது'),
  )
})

document.addEventListener(
  'toggle',
  ({ target }) => {
    if (target.id === 'schedule-plan' && target.open && !target.dataset.loaded) {
      target.dataset.loaded = 'true'
      schedulePanel(target.lastElementChild)
    }
  },
  true,
)

registerLists(share)
