import './explorer.css'
import { places, tours, categories } from '../catalog/content.js'
import {
  button,
  closeButton,
  icon,
  href,
  link,
  pic,
  name,
  area,
  lang,
  t,
  lite,
  reduced,
  km,
  $,
} from '../shared/ui.js'
import { camera, search, distance } from '../shared/core.js'
import { bookmark, listing, imageNote, artwork } from '../catalog/cards.js'
import { metroLines, timetable } from '../planner/transit.js'
import { itinerary } from '../planner/streets.js'
import { mapScope } from './map-scope.js'
import { localMap } from './local-map.js'

export async function explore(root, query, signal, share, go) {
  const transit =
    query.get('view') === 'map' && ['rail', 'bus'].includes(query.get('layer'))
      ? await (await import('../transit/map.js')).transitScope(query)
      : null
  const {
    pins,
    tour,
    trip,
    route,
    metro,
    metroLine,
    category,
    list,
    selected,
    current: initial,
  } = transit || mapScope(query)
  const scoped = !!transit || !!pins.length || tour || metro || route.length > 0
  const layers = !tour && !pins.length && !route.length
  const layer = transit?.mode || (metro ? 'metro' : 'places')
  const network = transit?.network || (metroLine ? [metroLine] : metro ? metroLines : null)
  const dense = !!transit?.busOverview
  let chosen = !!selected || tour || !!route.length || pins.length === 1
  let current = initial
  const overview = () => !chosen || (current === initial && query.get('overview') === '1')
  const path =
    route.length > 1 && !tour
      ? await itinerary(
          route.map((p) => p.id),
          query.get('mode'),
        ).catch(() => null)
      : null
  if (signal.aborted) return
  const trace = transit?.trace || (path ? path.line.map((coordinates) => ({ coordinates })) : route)
  const traceLabel = path
    ? (path.mode === 'cycle'
        ? t('Cycle · mixed traffic', 'மிதிவண்டி · பொதுச் சாலை')
        : path.mode === 'walk'
          ? t('Walk', 'நடை')
          : t('Drive', 'வாகனம்')) +
      ' · ' +
      km(path.metres / 1000)
    : t('Direct', 'நேர்கோடு')
  const state = camera(query.get('cam'))
  const allLabel = t('All places', 'அனைத்து இடங்கள்')
  const listTitle = transit
    ? transit.title
    : pins.length
      ? t('Selection', 'தேர்வு')
      : tour
        ? t('Flyover stops', 'வான்வழி இடங்கள்')
        : route.length
          ? t('Route stops', 'பயண இடங்கள்')
          : metro
            ? metroLine
              ? t(...metroLine.label)
              : t('Metro stations', 'மெட்ரோ நிலையங்கள்')
            : category
              ? t(...categories[category])
              : allLabel
  const flightLabel = trip
    ? t(...trip.title)
    : category
      ? t(...categories[category])
      : t('Chennai flyover', 'சென்னை வான்வழி')
  const back = () =>
    href(
      'map',
      icon('ArrowLeft', 17) + allLabel + `<b>${places.length}</b>`,
      'map-back',
      chosen ? '&amp;place=' + current.id + '&amp;overview=1' : '',
    )
  const fitTitle =
    scoped || category
      ? ['Fit these stops', 'இந்த இடங்களைக் காட்டு']
      : ['Show all places', 'அனைத்து இடங்களையும் காட்டு']
  const flyLink = () =>
    href(
      'tour',
      icon('Play', 14) + t('Flyover', 'வான்வழி'),
      'inline map-fly',
      '&amp;trip=all&amp;start=' +
        current.id +
        '&amp;place=' +
        current.id +
        (category ? '&amp;category=' + category : ''),
    )
  const searchLabel = dense
    ? t('Route number or stop', 'தட எண் அல்லது நிறுத்தம்')
    : transit?.mode === 'bus'
      ? t('Search stops', 'நிறுத்தம் தேடுக')
      : transit && !transit.line
        ? t('Station or corridor', 'நிலையம் அல்லது தடம்')
        : metro || transit
          ? t('Search stations', 'நிலையம் தேடுக')
          : t('Place or area', 'இடம் அல்லது பகுதி')
  const modes = {
    places: t('Places', 'இடங்கள்'),
    metro: t('Metro', 'மெட்ரோ'),
    rail: t('Rail', 'ரயில்'),
    bus: t('Bus', 'பேருந்து'),
  }
  const searchText = dense
    ? t('Route or stop', 'தடம் அல்லது நிறுத்தம்')
    : layers
      ? t('Search', 'தேடுக')
      : listTitle
  const layerTitle = t('Map layer', 'வரைபட வகை')
  const layerUrl = (key) => '?view=map' + (key === 'places' ? '' : '&layer=' + key)
  const layerSwitch = `<div class="map-layers" role="group" aria-label="${layerTitle}">${Object.entries(modes)
    .map(
      ([key, title]) =>
        `<a href="${layerUrl(key)}" data-nav="map" data-layer="${key}" ${key === layer ? 'aria-current="page"' : ''}>${title}</a>`,
    )
    .join('')}</div>
  <select id="map-layer" aria-label="${layerTitle}">${Object.entries(modes)
    .map(([key, title]) => `<option value="${key}" ${key === layer ? 'selected' : ''}>${title}</option>`)
    .join('')}</select>`
  const networkLink = (key, text) => href('map', text, 'inline', '&amp;layer=' + key)
  let playing = tour && !reduced(),
    timer,
    controller,
    measure = false,
    start,
    mode = 0,
    flat = lite() || !navigator.onLine
  const themes = [
    ['Day', 'பகல்', 'Sun'],
    ['Sunset', 'மாலை', 'Sunset'],
    ['Night', 'இரவு', 'Moon'],
  ]
  const control = (action, en, ta, symbol, attrs = '') =>
    button('map-' + action, t(en, ta), symbol, 'bare', attrs)
  const tool = (key, en, ta, symbol, attrs = '') =>
    `<button data-action="map-${key}" ${attrs}>${icon(symbol)}<span>${t(en, ta)}</span></button>`
  const toolsTitle = t('Map tools', 'வரைபடக் கருவிகள்')
  root.innerHTML = `<section class="explorer${dense ? ' bus-overview' : ''}${transit ? ' transit-map' : ''}"><h1 class="sr">${t('Explore Chennai', 'சென்னை வரைபடம்')}</h1>
 <div id="canvas" role="region" aria-label="${t('Map of Chennai', 'சென்னை வரைபடம்')}"></div>
 <div class="map-top">
 ${layers ? layerSwitch : back()}
 <button data-action="map-list" class="open-directory" aria-expanded="false" aria-controls="place-directory" title="${searchLabel} · ${listTitle}">${icon('Search', 18)} <span>${searchText}</span>${dense ? '' : ` <b>${list.length.toLocaleString('en-IN')}</b>`}<span class="sr"> · ${searchLabel}</span>${icon('List', 17)}</button>
 ${
   !scoped
     ? `<label class="category-pick">${icon('MapPin', 16)}<select aria-label="${t('Filter places', 'இடங்களை வடிகட்டு')}" id="map-category"><option value="">${t('All types', 'வகை')}</option>${Object.entries(
         categories,
       )
         .filter(([key]) => key !== 'metro' || category === key)
         .map(
           ([key, label]) =>
             `<option value="${key}" ${key === category ? 'selected' : ''}>${t(...label)}</option>`,
         )
         .join('')}</select></label>`
     : ''
 }
 </div>
 <aside id="place-directory" class="map-directory" hidden>
 <div class="directory-header"><div class="directory-search">${icon('Search', 17)}<input id="map-query" type="search" autocomplete="off" placeholder="${searchLabel}" aria-label="${searchLabel}">${control('close-list', 'Close list', 'பட்டியலை மூடு', 'X')}</div>
 <div class="directory-heading"><strong>${listTitle}</strong><small role="status"></small></div>
 ${transit ? '<div class="row">' + transit.details + (transit.line ? networkLink(layer, t('All stops', 'எல்லா நிறுத்தங்களும்')) : '') + '</div>' : ''}
 ${metro ? '<div class="row">' + (metroLine ? networkLink('metro', t('All lines', 'அனைத்து வழிகளும்')) : '') + link(timetable, t('CMRL line map', 'மெட்ரோ வரைபடம்')) + '</div>' : ''}</div>
 <div class="map-results"></div></aside>
 <div class="map-tools">
 <div class="zoom">
 ${control('in', 'Zoom in', 'பெரிதாக்கு', 'Plus')}${control('out', 'Zoom out', 'சிறிதாக்கு', 'Minus')}
 </div>
 <button class="tool-toggle" data-action="map-tools" aria-haspopup="dialog" aria-controls="map-options">${icon('SlidersHorizontal', 18)}${t('Tools', 'கருவிகள்')}</button></div>
 <dialog id="map-options" aria-labelledby="tools-title">
 ${closeButton()}<div class="pad"><h2 id="tools-title">${toolsTitle}</h2>
 <div class="tool-list">
 ${tool('fit', ...fitTitle, 'Scan')}
 ${tool('reset', 'City overview', 'நகரக் காட்சி', 'Compass')}
 ${tool('pitch', '3D view', '3D காட்சி', 'Landmark', 'aria-pressed="false"')}
 ${tool('theme', 'Change light', 'ஒளி மாற்று', 'Sun')}
 ${tool('measure', 'Measure distance', 'தூரம் அளக்க', 'Ruler', 'aria-pressed="false"')}
 ${tool('share', 'Copy map link', 'வரைபட இணைப்பை நகலெடு', 'Share2')}
 ${tool('full', 'Expand map', 'விரிவாக்கு', 'Maximize')}
 </div></div></dialog>
 <div class="map-status" role="status"></div>
 <div class="place-info"></div>
 <div class="attributes">${transit?.credit || ''} ${path ? link('https://docs.overturemaps.org/attribution/', 'Overture · TomTom') : ''} ${link('https://openfreemap.org/', 'OpenFreeMap')} ${link('https://openmaptiles.org/', '© OpenMapTiles')} ${link('https://www.openstreetmap.org/copyright', '© OpenStreetMap')}</div></section>`
  const shell = $('.explorer'),
    canvas = $('#canvas'),
    status = $('.map-status')
  let availability = ''
  const message = (msg) => {
    if (!measure && availability !== msg && !status.querySelector('.retry-map')) status.textContent = msg
    availability = msg
  }
  const directory = $('.map-directory')
  const tools = $('#map-options')
  const toggle = $('.tool-toggle')
  tools.addEventListener(
    'click',
    (event) => {
      if (event.target !== tools) return
      const rect = tools.getBoundingClientRect()
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
        tools.close()
    },
    { signal },
  )
  const listButton = $('[data-action=map-list]')
  const input = $('#map-query')
  const results = $('.map-results')
  $('#map-layer')?.addEventListener(
    'change',
    (e) => {
      const target = new URL(layerUrl(e.target.value), location.href)
      if (shell.classList.contains('expanded')) target.searchParams.set('full', '1')
      go(target)
    },
    { signal },
  )
  function choose(items) {
    interrupt()
    directory.hidden = false
    listButton.setAttribute('aria-expanded', 'true')
    input.value = ''
    $('.directory-heading strong').textContent = dense
      ? t('Choose a boarding point', 'ஏறும் இடத்தைத் தேர்ந்தெடுக்கவும்')
      : t('Choose a place', 'இடத்தைத் தேர்ந்தெடுக்கவும்')
    $('.directory-heading small').textContent = items.length
    results.innerHTML = items.map((p) => (transit ? transit.listing(p) : listing(p, '', 'select'))).join('')
    results.scrollTop = 0
    results.querySelector('button').focus({ preventScroll: true })
  }
  function resultList() {
    const links = transit?.routeLinks(input.value) || []
    const matches =
      dense && links.length
        ? []
        : transit
          ? transit.matches(input.value)
          : input.value.trim()
            ? search(input.value).filter((p) => list.includes(p))
            : list
    const limit = dense ? 40 : matches.length
    $('.directory-heading strong').textContent = dense
      ? links.length
        ? t('Directions', 'திசைகள்')
        : t('Stop names', 'நிறுத்தப் பெயர்கள்')
      : listTitle
    $('.directory-heading small').textContent =
      links.length && !matches.length
        ? links.length
        : matches.length + ' / ' + (transit?.nameCount || list.length)
    results.innerHTML = links.join('')
    let offset = 0
    function append() {
      const chunk = matches.slice(offset, offset + limit)
      results.insertAdjacentHTML(
        'beforeend',
        chunk.map((p) => (transit ? transit.listing(p) : listing(p, '', 'select'))).join(''),
      )
      if (offset) {
        const first = results.children[results.children.length - chunk.length]
        ;(first.querySelector('summary') || first).focus()
      }
      offset += chunk.length
      if (chosen) results.querySelector(`[data-select="${current.id}"]`)?.setAttribute('aria-current', 'true')
      if (offset < matches.length) {
        const more = document.createElement('button')
        more.className = 'outline'
        more.textContent = t('Show more', 'மேலும்') + ' · ' + offset + ' / ' + matches.length
        more.onclick = () => {
          more.remove()
          append()
        }
        results.append(more)
      }
    }
    append()
    if (!matches.length && !links.length)
      results.innerHTML = `<p>${t('No matches. Try a shorter name.', 'பொருத்தம் இல்லை. குறுகிய பெயரை முயலவும்.')}</p>`
    if (links.length) syncLinks()
    results.scrollTop = 0
  }
  const setList = (open, restore = false) => {
    directory.hidden = !open
    listButton.setAttribute('aria-expanded', String(open))
    if (open) {
      input.value = ''
      resultList()
      input.focus({ preventScroll: true })
    } else if (restore) listButton.focus({ preventScroll: true })
    schedule()
  }
  input.addEventListener('input', resultList, { signal })
  input.addEventListener(
    'keydown',
    (e) => {
      if (e.isComposing || !['Enter', 'ArrowDown'].includes(e.key)) return
      e.preventDefault()
      const first = results.querySelector('a, summary, button')
      if (e.key === 'ArrowDown' || (first?.matches('a') && results.children.length > 1)) first?.focus()
      else first?.click()
    },
    { signal },
  )
  $('#map-category')?.addEventListener(
    'change',
    (e) => {
      const url = new URL(location.pathname, location.origin)
      url.searchParams.set('view', 'map')
      if (e.target.value) url.searchParams.set('category', e.target.value)
      if (chosen && (!e.target.value || current.category === e.target.value))
        url.searchParams.set('place', current.id)
      url.searchParams.set('overview', '1')
      if (shell.classList.contains('expanded')) url.searchParams.set('full', '1')
      go(url)
    },
    { signal },
  )
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!directory.hidden && !directory.contains(e.target) && !listButton.contains(e.target)) setList(false)
    },
    { signal },
  )
  function syncLinks() {
    const returnLink = shell.querySelector('.map-back')
    if (returnLink && chosen) returnLink.href = '?view=map&place=' + current.id + '&overview=1'
    for (const link of shell.querySelectorAll('[data-nav]')) {
      const url = new URL(link.href)
      if (link.dataset.nav !== 'atlas' && shell.classList.contains('expanded'))
        url.searchParams.set('full', '1')
      else url.searchParams.delete('full')
      link.href = url.href
    }
  }
  const outside = ['header', 'footer', '#skip'].map((selector) => $(selector))
  function setExpanded(full) {
    shell.classList.toggle('expanded', full)
    const url = new URL(location.href)
    if (full) url.searchParams.set('full', '1')
    else url.searchParams.delete('full')
    if (url.href !== location.href) history.replaceState(null, '', url)
    const control = $('[data-action=map-full]')
    const label = full ? t('Exit expanded map', 'முழுத் திரையிலிருந்து வெளியேறு') : t('Expand map', 'விரிவாக்கு')
    control.innerHTML = icon(full ? 'Minimize' : 'Maximize') + '<span>' + label + '</span>'
    outside.forEach((node) => (node.inert = full))
    syncLinks()
    controller?.resize?.()
  }
  function schedule() {
    clearTimeout(timer)
    if (!playing || document.hidden || signal.aborted || !directory.hidden) return
    timer = setTimeout(() => {
      if (document.querySelector('dialog[open]')) return schedule()
      const next = list[list.indexOf(current) + 1]
      if (next) select(next, true)
      else {
        playing = false
        preview()
      }
    }, 7000)
  }
  function overviewCard() {
    const browse = transit
      ? transit.details
      : metroLine
        ? networkLink('metro', t('All lines', 'அனைத்து வழிகளும்'))
        : metro
          ? metroLines
              .map((l) =>
                href(
                  'map',
                  `<i style="background:${l.color}"></i>` + t(...l.short),
                  'inline',
                  '&amp;layer=metro&amp;line=' + l.line,
                ),
              )
              .join(' ')
          : pins.length
            ? ''
            : flyLink()
    const unit =
      layer === 'bus'
        ? t('boarding points', 'ஏறும் இடங்கள்')
        : transit || metro
          ? t('stations', 'நிலையங்கள்')
          : t('places', 'இடங்கள்')
    const count = dense
      ? t('Tap a number to see nearby stops', 'நிறுத்தங்களைக் காண எண்ணைத் தொடவும்')
      : list.length.toLocaleString('en-IN') + ' ' + unit
    return `<div class="map-card map-overview${scoped ? '' : ' city-key'}"><div><strong>${listTitle}</strong><small>${count}</small></div><div class="row">${browse}</div></div>`
  }
  function updateMeasure() {
    const measureButton = $('[data-action=map-measure]')
    measureButton.setAttribute('aria-pressed', String(measure))
    measureButton.disabled = !chosen
    measureButton.querySelector('span').textContent = !chosen
      ? t('Select a place to measure', 'தூரம் அளக்க இடத்தைத் தேர்வு செய்க')
      : measure
        ? t('Stop measuring', 'அளப்பதை நிறுத்து')
        : t('Measure distance', 'தூரம் அளக்க')
  }
  function preview(focus) {
    updateMeasure()
    if (!chosen) {
      $('.place-info').innerHTML = overviewCard()
      syncLinks()
      return
    }
    const index = list.indexOf(current)
    const last = index === list.length - 1
    const subtitle = current.line
      ? current.photo.context
        ? `<small class="photo-kind">${artwork(current)}</small>`
        : ''
      : `<small>${area(current)}${!tour && !route.length ? ' · ' + t(...categories[current.category]) : ''}${imageNote(current)}</small>`
    const endTour = tour
      ? href(
          'map',
          icon('X', 16) + t('Exit flyover', 'வெளியேறு'),
          'end-flight',
          '&amp;place=' + current.id + '&amp;overview=1',
        )
      : ''
    const sheet = !tour && !transit
    $('.place-info').innerHTML = `<div class="map-card${sheet ? ' place-sheet' : ''}">${
      tour
        ? `<div class="flight-head"><span>${flightLabel}</span>${endTour}</div>
     <div class="flight-progress" aria-hidden="true"><i style="width:${(100 * (index + 1)) / list.length}%"></i></div>`
        : ''
    }
     ${sheet ? `<button class="sheet-toggle" aria-label="${t('Place details', 'இட விவரங்கள்')} · ${name(current)}" data-action="map-sheet" aria-expanded="true" aria-controls="place-actions"><span>${name(current)}</span>${icon('ChevronRight', 18)}</button>` : ''}
     <div id="place-actions">
     ${transit ? transit.preview(current) : `<button class="listing" title="${name(current)}" data-story="${current.id}">${pic(current, false, true)}<span>${sheet && current.photo ? `<span class="pin-position" dir="ltr">${current.coordinates[1].toFixed(4)}° N · ${current.coordinates[0].toFixed(4)}° E</span>` : ''}${subtitle}<span class="title">${name(current)}</span>${sheet ? `<span class="sheet-link">${t('View place', 'விவரங்கள்')} ${icon('ArrowUpRight', 15)}</span>` : ''}</span>${icon('ArrowUpRight')}</button>`}
  ${
    metro
      ? `<div class="metro-key"><span>${t('Metro lines', 'மெட்ரோ வழிகள்')}</span> ${metroLines
          .filter(({ stops }) => stops.includes(current))
          .map(({ line, short }) => `<b class="${line}">${t(...short)}</b>`)
          .join(' ')}</div>`
      : ''
  }
  ${sheet ? `<div class="sheet-actions"><button class="primary" data-add="${current.id}">${icon('Plus', 17)}${t('Add to plan', 'திட்டத்தில் சேர்')}</button>${bookmark(current)}</div>` : ''}
  <div class="row">${dense ? networkLink('bus', icon('Scan', 16) + t('All stops', 'எல்லா நிறுத்தங்களும்')) : `<small class="counter" aria-live="polite">${index + 1} / ${list.length}</small>`}
  ${tour ? control('play', playing ? 'Pause' : last ? 'Replay' : 'Play', playing ? 'நிறுத்து' : last ? 'மீண்டும்' : 'தொடங்கு', playing ? 'Pause' : 'Play') : route.length ? `<small class="route-label">${traceLabel}</small>` : transit ? `<small class="route-label">${t('Approximate', 'தோராயம்')}</small>` : metro ? link(timetable, 'CMRL') : pins.length ? '' : flyLink()}
  ${dense ? '' : control('prev', 'Previous place', 'முந்தைய இடம்', 'ArrowLeft') + control('next', 'Next place', 'அடுத்த இடம்', 'ArrowRight')}</div></div></div>`
    syncLinks()
    if (focus) $(`[data-action="${focus}"]`)?.focus({ preventScroll: true })
    schedule()
  }
  function updateQuery() {
    const url = new URL(location.href)
    url.searchParams.set('place', current.id)
    url.searchParams.delete('cam')
    url.searchParams.delete('overview')
    if (tour && !trip) url.searchParams.set('start', list[0].id)
    history.replaceState(null, '', url)
  }
  function select(p, auto = false, focus) {
    if (!list.includes(p)) return
    if (!auto) playing = false
    current = p
    chosen = true
    if (!directory.hidden) setList(false)
    if (measure) {
      controller?.route([start, p])
      status.textContent = `${t('Direct', 'நேர்கோடு')} · ${km(distance(start.coordinates, p.coordinates))}`
    }
    updateQuery()
    preview(focus)
    controller?.select(p)
  }
  function interrupt() {
    if (playing) {
      playing = false
      preview()
    }
  }
  async function fallback(retry = false) {
    const startingPoint = current,
      wasChosen = chosen
    flat = true
    shell.classList.add('offline-map')
    controller = await localMap({
      canvas,
      current,
      tour,
      list,
      trace,
      metro: network,
      dense,
      choose,
      chosen,
      select,
      signal,
      overview: overview(),
      message,
      interrupt,
    })
    if (retry && !signal.aborted && controller) {
      const retryButton = document.createElement('button')
      retryButton.className = 'retry-map'
      retryButton.textContent = t('Reload street map', 'தெரு வரைபடத்தை ஏற்று')
      retryButton.addEventListener('click', () => location.reload(), { signal })
      status.replaceChildren(retryButton)
    }
    if (controller && !signal.aborted && (wasChosen !== chosen || startingPoint !== current))
      controller.select(current)
  }
  if (!dense) resultList()
  if (query.get('full') === '1') setExpanded(true)
  preview()
  if (flat) void fallback()
  else
    import('./map.js')
      .then(({ setup }) => {
        if (signal.aborted) return
        controller = setup(canvas, {
          lang,
          signal,
          list,
          current,
          tour,
          metro: network,
          dense,
          choose,
          chosen,
          route: trace,
          state,
          selected: !!selected || (chosen && !tour && !route.length),
          overview: overview(),
          interrupt,
          select,
          message,
        })
      })
      .catch(() => {
        if (!signal.aborted) void fallback(true)
      })
  root.addEventListener(
    'click',
    (e) => {
      const target = e.target.closest('[data-select],button')
      if (!target) return
      if (target.dataset.select)
        return select(
          list.find((p) => p.id === target.dataset.select),
          false,
          target.closest('.map-directory') ? 'map-list' : undefined,
        )
      const action = target.dataset.action
      if (!action?.startsWith('map-')) return
      const key = action.slice(4)
      if (key === 'tools') {
        if (!directory.hidden) setList(false)
        toggle.focus({ preventScroll: true })
        tools.showModal()
        return
      }
      if (tools.contains(target)) tools.close()
      if (key === 'sheet') {
        const actions = $('#place-actions')
        actions.hidden = !actions.hidden
        target.setAttribute('aria-expanded', String(!actions.hidden))
        controller?.refreshPins()
        return
      }
      if (key === 'list') setList(directory.hidden, true)
      if (key === 'close-list') setList(false, true)
      if (key === 'prev' || key === 'next')
        select(
          list[(list.indexOf(current) + (key === 'prev' ? -1 : 1) + list.length) % list.length],
          false,
          action,
        )
      if (key === 'play') {
        playing = !playing
        if (playing && current === list.at(-1)) select(list[0], true, action)
        else preview(action)
      }
      if (key === 'share') {
        const url = new URL(location.pathname, location.origin)
        url.searchParams.set('view', tour ? 'tour' : 'map')
        if (transit) {
          url.searchParams.set('layer', transit.mode)
          if (transit.line) url.searchParams.set('line', transit.line)
        }
        if (metro) url.searchParams.set('layer', 'metro')
        if (metroLine) url.searchParams.set('line', metroLine.line)
        if (tour) url.searchParams.set('trip', trip ? tours.indexOf(trip) : 'all')
        if (tour && !trip) url.searchParams.set('start', list[0].id)
        if (pins.length) url.searchParams.set('pins', pins.map((p) => p.id).join(','))
        if (category) url.searchParams.set('category', category)
        if (route.length) url.searchParams.set('route', route.map((p) => p.id).join(','))
        if (path) url.searchParams.set('mode', path.mode)
        if (chosen) url.searchParams.set('place', current.id)
        if (!flat && controller) url.searchParams.set('cam', controller.camera())
        share(url)
      }
      if (key === 'full') setExpanded(!shell.classList.contains('expanded'))
      if (!controller) return
      if (playing && ['fit', 'reset', 'measure', 'in', 'out', 'pitch'].includes(key)) {
        playing = false
        preview()
      }
      if (flat) {
        controller.change(key)
        return
      }
      if (key === 'theme') {
        mode = (mode + 1) % 3
        controller.theme(mode)
        const [en, ta, symbol] = themes[mode]
        target.innerHTML =
          icon(symbol) + '<span>' + t('Change light', 'ஒளி மாற்று') + ' · ' + t(en, ta) + '</span>'
      }
      if (key === 'measure') {
        measure = !measure
        start = current
        updateMeasure()
        status.textContent = measure
          ? t('Select another pin or list item', 'வேறு இடத்தைத் தேர்ந்தெடுக்கவும்')
          : availability
        if (!measure) controller.route(trace)
      }
      if (['pitch', 'in', 'out', 'reset', 'fit'].includes(key)) controller.change(key)
    },
    { signal },
  )
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) {
        if (!directory.hidden) setList(false, true)
        else if (tour) $('.end-flight').click()
        else if (shell.classList.contains('expanded')) {
          setExpanded(false)
          toggle.focus({ preventScroll: true })
        }
      }
    },
    { signal },
  )
  document.addEventListener('visibilitychange', schedule, { signal })
  signal.addEventListener('abort', () => {
    tools.close()
    clearTimeout(timer)
    outside.forEach((node) => (node.inert = false))
  })
}
