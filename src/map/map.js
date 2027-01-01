import { frameFor, cancelFrame } from '../shared/frames.js'
import { busMarkers, busOrder } from './bus-markers.js'
import { mapFrame } from './map-frame.js'
import outlineUrl from './city-outline.json?url'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { placeMarkers, positionLabel } from './place-markers.js'
import { t, reduced } from '../shared/ui.js'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Map as CityMap, Marker, LngLatBounds, ScaleControl, setWorkerUrl } from 'maplibre-gl'

const streets = 'openmaptiles'
const world = 'https://tiles.openfreemap.org/planet'
const glyphs = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf'
const centre = [80.271, 13.056]
const smallScreen = matchMedia('(max-width: 720px)')
const landscapePhone = matchMedia('(max-height: 500px) and (orientation: landscape)')

const get = (property) => ['get', property]

function line(id, sourceLayer, color, width, filter) {
  return {
    id,
    type: 'line',
    source: streets,
    'source-layer': sourceLayer,
    ...(filter && { filter }),
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': color, 'line-width': width },
  }
}

function labels(id, sourceLayer, size, filter, language) {
  return {
    id,
    type: 'symbol',
    source: streets,
    'source-layer': sourceLayer,
    minzoom: sourceLayer === 'transportation_name' ? 14 : id === 'city-names' ? 8 : 11,
    ...(filter && { filter }),
    layout: {
      ...(sourceLayer === 'transportation_name' && {
        'symbol-placement': 'line',
        'symbol-spacing': 390,
        'text-rotation-alignment': 'map',
        'text-pitch-alignment': 'viewport',
      }),
      'text-field': ['coalesce', get(`name:${language}`), get('name')],
      'text-font': ['Noto Sans Regular'],
      'text-size': size,
      'text-padding': 6,
      'text-max-width': 9,
    },
    paint: { 'text-color': '#31483d', 'text-halo-color': '#f1eddf', 'text-halo-width': 1.1 },
  }
}

function cityStyle(language) {
  const hasClass = (...classes) => ['match', get('class'), classes, true, false]
  const local = (kind) => ['==', get('kind'), kind]
  const height = (property, fallback) => [
    'interpolate',
    ['linear'],
    ['zoom'],
    12.8,
    0,
    14.2,
    ['coalesce', get(property), fallback],
  ]

  return {
    version: 8,
    glyphs,
    light: { anchor: 'viewport', color: '#fff3d8', intensity: 0.44, position: [1.3, 205, 37] },
    sources: {
      [streets]: { type: 'vector', url: world },
      outline: { type: 'geojson', data: outlineUrl },
    },
    layers: [
      { id: 'city-ground', type: 'background', paint: { 'background-color': '#e9e6d8' } },
      {
        id: 'coast-outline',
        type: 'fill',
        source: 'outline',
        filter: local('sea'),
        paint: { 'fill-color': '#a9c4c1' },
      },
      {
        id: 'park',
        type: 'fill',
        source: streets,
        'source-layer': 'park',
        paint: { 'fill-color': '#c1cfad', 'fill-opacity': 0.74 },
      },
      {
        id: 'plant-cover',
        type: 'fill',
        source: streets,
        'source-layer': 'landcover',
        filter: ['match', get('class'), ['wood', 'grass', 'wetland'], true, false],
        paint: { 'fill-color': '#ced8bc', 'fill-opacity': 0.7 },
      },
      {
        id: 'beach-sand',
        type: 'fill',
        source: streets,
        'source-layer': 'landcover',
        filter: ['==', get('class'), 'sand'],
        paint: { 'fill-color': '#e0d0a9' },
      },
      {
        id: 'sea-and-water',
        type: 'fill',
        source: streets,
        'source-layer': 'water',
        paint: { 'fill-color': '#a9c4c1' },
      },
      {
        id: 'local-rivers',
        type: 'line',
        source: 'outline',
        filter: local('rivers'),
        paint: { 'line-color': '#a6c1b8', 'line-width': 1.5 },
      },
      line('waterways', 'waterway', '#9ab9b3', ['interpolate', ['linear'], ['zoom'], 11, 0.7, 15, 2.8]),
      {
        id: 'local-streets',
        type: 'line',
        source: 'outline',
        filter: local('streets'),
        paint: { 'line-color': '#e1d9c8', 'line-width': 1.1 },
      },
      line(
        'neighbourhood-streets',
        'transportation',
        '#f8f4e8',
        ['interpolate', ['linear'], ['zoom'], 11.5, 0.4, 14, 1.6, 18, 8],
        hasClass('minor', 'service', 'path', 'tertiary'),
      ),
      line(
        'main-street-edges',
        'transportation',
        '#c4bca7',
        ['interpolate', ['linear'], ['zoom'], 10, 0.65, 14, 3, 18, 13],
        hasClass('primary', 'secondary', 'trunk', 'motorway'),
      ),
      line(
        'main-streets',
        'transportation',
        '#faf3dd',
        ['interpolate', ['linear'], ['zoom'], 10, 0.5, 14, 2, 18, 11.3],
        hasClass('primary', 'secondary', 'trunk', 'motorway'),
      ),
      line(
        'railways',
        'transportation',
        '#8c9385',
        ['interpolate', ['linear'], ['zoom'], 11, 0.45, 17, 1.25],
        hasClass('rail', 'transit'),
      ),
      {
        id: 'building-models',
        type: 'fill-extrusion',
        source: streets,
        'source-layer': 'building',
        minzoom: 12.8,
        filter: ['!', ['has', 'hide_3d']],
        paint: {
          'fill-extrusion-color': '#bbbda9',
          'fill-extrusion-height': height('render_height', 7),
          'fill-extrusion-base': height('render_min_height', 0),
          'fill-extrusion-opacity': 0.94,
        },
      },
      {
        ...labels('city-names', 'place', 13, hasClass('town', 'city', 'suburb'), language),
        maxzoom: 11,
      },
      labels(
        'neighbourhood-names',
        'place',
        ['interpolate', ['linear'], ['zoom'], 11, 10, 15, 13],
        ['match', get('class'), ['neighbourhood', 'suburb', 'quarter', 'town', 'city'], true, false],
        language,
      ),
      labels(
        'street-names',
        'transportation_name',
        ['interpolate', ['linear'], ['zoom'], 14, 10, 17, 13],
        hasClass('primary', 'secondary', 'trunk', 'motorway', 'tertiary'),
        language,
      ),
    ],
  }
}
setWorkerUrl(workerUrl)
const palette = [
  ['city-ground', 'background', '#f2eadd', '#f1d4b3', '#1e3342'],
  ['sea-and-water', 'fill', '#8fc6c5', '#c89279', '#092333'],
  ['coast-outline', 'fill', '#8fc6c5', '#c89279', '#092333'],
  ['park', 'fill', '#b9cfaa', '#bfb587', '#294c48'],
  ['plant-cover', 'fill', '#cfdbb8', '#d5bd8a', '#35514d'],
  ['neighbourhood-streets', 'line', '#fffbee', '#ffe7bd', '#304552'],
  ['main-street-edges', 'line', '#d3b996', '#c88c5c', '#443e42'],
  ['main-streets', 'line', '#fffcf4', '#fff3ce', '#ad956e'],
  ['railways', 'line', '#758b8c', '#926354', '#7e969e'],
  ['local-streets', 'line', '#e8ddcd', '#dbaf85', '#405263'],
  ['local-rivers', 'line', '#88b8b5', '#ab8872', '#0a2539'],
  ['building-models', 'fill-extrusion', '#bac4b8', '#c49173', '#426070'],
]
const routeData = (list) => ({
  type: 'FeatureCollection',
  features:
    list.length < 2
      ? []
      : [
          {
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates: list.map((p) => p.coordinates) },
          },
        ],
})
export function setup(
  container,
  {
    lang,
    signal,
    list,
    current,
    tour,
    metro,
    dense,
    choose,
    chosen,
    route,
    state,
    selected,
    select,
    message,
    overview,
    interrupt,
  },
) {
  const style = cityStyle(lang)
  style.sources.plan = { type: 'geojson', lineMetrics: true, data: routeData(route) }
  style.layers.push({
    id: 'route',
    source: 'plan',
    type: 'line',
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: {
      'line-color': '#c34321',
      'line-width': 4,
      ...(route.length > 5 ? {} : { 'line-dasharray': [2, 2] }),
    },
  })
  const order = dense ? busOrder(list) : null
  if (metro)
    for (const { line: code, stops, color } of metro) {
      const id = 'metro-' + code
      style.sources[id] = { type: 'geojson', data: routeData(stops) }
      style.layers.push({
        id,
        source: id,
        type: 'line',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': color, 'line-width': 4 },
      })
      style.sources[id + '-stations'] = {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: stops.map(({ coordinates }) => ({
            type: 'Feature',
            properties: {},
            geometry: { type: 'Point', coordinates },
          })),
        },
      }
      style.layers.push({
        id: id + '-dots',
        source: id + '-stations',
        type: 'circle',
        paint: {
          'circle-radius': 3,
          'circle-color': '#fffaf1',
          'circle-stroke-color': color,
          'circle-stroke-width': 1.5,
        },
      })
    }
  else if (!dense)
    style.layers.push(
      line('rapid-transit', 'transportation', '#22809e', 2.5, [
        'in',
        ['get', 'subclass'],
        ['literal', ['subway', 'light_rail']],
      ]),
    )
  const settings = () => ({
    center: smallScreen.matches ? [80.281, 13.056] : centre,
    zoom: smallScreen.matches ? 12.25 : 13.25,
    pitch: reduced() ? 0 : 47,
    bearing: reduced() ? 0 : -14,
  })
  const options = state || settings()
  const map = new CityMap({
    container,
    style,
    attributionControl: false,
    maxPitch: 70,
    minZoom: 7,
    maxZoom: 19,
    pixelRatio: Math.min(window.devicePixelRatio, 1.75),
    ...options,
  })
  map.addControl(new ScaleControl({ maxWidth: 90, unit: 'metric' }), 'bottom-right')
  map.on('movestart', (e) => {
    if (e.originalEvent) interrupt()
  })
  const duration = (ms) => (reduced() ? 0 : tour ? ms : Math.min(ms, 260))
  let active = chosen ? current : null,
    markers = [],
    loaded = false,
    reported = false
  const sync = () => {
    const pitch = document.querySelector('[data-action=map-pitch]')
    if (!pitch) return
    pitch.setAttribute('aria-pressed', String(map.getPitch() > 5))
  }
  const fly = (p) => {
    const pitched = map.getPitch() > 5
    const { top, bottom } = mapFrame(container)
    map.flyTo({
      center: p.coordinates,
      zoom: tour ? 16.4 : 15.6,
      pitch: pitched ? (tour ? 63 : 52) : 0,
      bearing: pitched && tour ? -28 + (list.indexOf(p) % 5) * 14 : map.getBearing(),
      offset: landscapePhone.matches
        ? [container.clientWidth * 0.12, 0]
        : smallScreen.matches
          ? [-17, (top - bottom) / 2]
          : [60, -12],
      duration: duration(tour ? 2400 : 1150),
      essential: false,
    })
  }
  const fit = () =>
    map.fitBounds(
      [...list, ...route].reduce((b, p) => b.extend(p.coordinates), new LngLatBounds()),
      {
        padding: mapFrame(container),
        duration: duration(750),
        maxZoom: 16,
        bearing: 0,
        pitch: 0,
      },
    )
  function pins() {
    const zoom = (p) => {
      interrupt()
      map.easeTo({ center: p.coordinates, zoom: Math.min(19, map.getZoom() + 2), duration: duration(500) })
    }
    const project = (p) => map.project(p.coordinates)
    const maxZoom = map.getZoom() >= 18.95
    const groups = order
      ? busMarkers(container, order, project, active, maxZoom, zoom, choose, select)
      : placeMarkers(container, list, project, active, {
          metro,
          route,
          hubs: metro && map.getZoom() < 13,
          maxZoom,
          zoom,
          choose,
          select,
        })
    const focused = document.activeElement?.dataset.pin
    markers.forEach((m) => m.remove())
    markers = groups.map(({ p, button }) =>
      new Marker({ element: button, anchor: 'center' }).setLngLat(p.coordinates).addTo(map),
    )
    positionLabel(container, groups)
    if (focused) container.querySelector(`[data-pin="${focused}"]`)?.focus({ preventScroll: true })
  }
  function theme(which) {
    if (!loaded) return
    for (const [layer, type, ...colors] of palette)
      map.setPaintProperty(layer, type + '-color', colors[which])
    for (const layer of ['city-names', 'neighbourhood-names', 'street-names']) {
      map.setPaintProperty(layer, 'text-color', which === 2 ? '#efe4cf' : '#234443')
      map.setPaintProperty(layer, 'text-halo-color', which === 2 ? '#162f38' : '#f1eddf')
    }
  }
  const offline = t(
    'Street tiles unavailable · local outline only',
    'தெரு வரைபடம் கிடைக்கவில்லை · உள்ளூர் வரைவு மட்டும்',
  )
  const timeout = setTimeout(() => {
    if (!reported) message(offline)
  }, 8000)
  let frame = 0
  function traceRoute() {
    if (route.length < 6 || reduced()) return
    const start = performance.now()
    let step = -1
    function draw(now) {
      if (signal.aborted) return
      const progress = Math.max(0, Math.floor((now - start) / 6))
      if (progress >= 42 || reduced() || document.hidden) {
        map.setPaintProperty('route', 'line-gradient', null)
        return
      }
      if (progress !== step) {
        map.setPaintProperty('route', 'line-gradient', [
          'step',
          ['line-progress'],
          '#c34321',
          progress / 42,
          'rgba(195,67,33,0.22)',
        ])
        step = progress
      }
      frame = frameFor(draw)
    }
    frame = frameFor(draw)
  }
  map.on('style.load', () => {
    loaded = true
    theme(0)
    if (!state) {
      if (active && (!chosen || (selected && active.stop))) fly(active)
      else if (overview) fit()
      else if (route.length) {
        fit()
        traceRoute()
      } else if (tour || selected) fly(active)
      else if (metro) fit()
      else if (!reduced())
        map.easeTo({ pitch: 50, bearing: -9, zoom: settings().zoom + 0.24, duration: duration(260) })
    }
  })
  map.on('idle', () => {
    if (!loaded) return
    const hasTiles = map.queryRenderedFeatures({ layers: ['sea-and-water', 'main-streets'] }).length > 0
    if (hasTiles && !reported) {
      reported = true
      message('')
      clearTimeout(timeout)
    }
  })
  map.on('error', (e) => {
    if (!reported && e.sourceId === streets) message(offline)
  })
  map.on('moveend', () => {
    sync()
    pins()
  })
  if (metro)
    map.on('click', (event) => {
      if (event.originalEvent.target.closest('.pin')) return
      let range = 14,
        nearest
      for (const p of list) {
        const delta = map.project(p.coordinates).dist(event.point)
        if (delta < range) {
          range = delta
          nearest = p
        }
      }
      if (nearest) select(nearest)
    })
  map.on('resize', pins)
  pins()
  sync()
  signal.addEventListener(
    'abort',
    () => {
      clearTimeout(timeout)
      cancelFrame(frame)
      map.remove()
      markers = []
    },
    { once: true },
  )
  return {
    select(p) {
      active = p
      fly(p)
      pins()
    },
    refreshPins: pins,
    resize() {
      map.resize()
    },
    camera() {
      const c = map.getCenter()
      return [c.lng, c.lat, map.getZoom(), map.getBearing(), map.getPitch()]
        .map((n) => n.toFixed(5))
        .join(',')
    },
    route(points) {
      if (loaded) {
        cancelFrame(frame)
        map.setPaintProperty('route', 'line-gradient', null)
        map.getSource('plan').setData(routeData(points))
      }
    },
    theme,
    change(key) {
      if (key === 'in' || key === 'out')
        map.zoomTo(map.getZoom() + (key === 'in' ? 1 : -1), { duration: duration(230) })
      if (key === 'reset') map.flyTo({ ...settings(), duration: duration(900) })
      if (key === 'fit') fit()
      if (key === 'pitch')
        map.easeTo({
          pitch: map.getPitch() > 5 ? 0 : 58,
          bearing: map.getPitch() > 5 ? 0 : -15,
          duration: duration(600),
        })
    },
  }
}
