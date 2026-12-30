import { stationImage } from './images.js'
import { imageNote } from '../catalog/cards.js'
import { t, pic, icon, link, href } from '../shared/ui.js'
import { load, normalize } from './data.js'
import { directions, timetableOnly, stopNames } from './bus-directory.js'
import { nav, label, ends } from './common.js'

export async function transitScope(query) {
  const db = await load(query.get('layer'))
  const line = db.lines.get(query.get('line'))
  const busOverview = !db.rail && !line
  const params = line ? { line: line.id } : {}
  const network =
    line || !db.rail
      ? null
      : db.routes.map((r, i) => ({
          line: r.id,
          stops: r.stops,
          color: ['#bb3c23', '#175881', '#8b3b89', '#137463', '#806221', '#806221', '#8b3b89', '#435f70'][i],
        }))
  const list = (line ? line.stops : db.stops).map((stop) => ({
    stop,
    id: stop.code,
    category: 'transit',
    coordinates: stop.coordinates,
    en: { name: stop.en, area: stop.en },
    ta: { name: stop.ta || stop.en, area: stop.ta || stop.en },
  }))
  const points = new Map(list.map((p) => [p.stop, p]))
  const groups = busOverview ? stopNames(db.stops) : []
  const selected = list.find((p) => p.id === query.get('place'))
  const trace = !line
    ? []
    : line.shape?.length
      ? line.shape.map(([x, y]) => ({ coordinates: [x / 1e5, y / 1e5] }))
      : list
  const title = line
    ? label(line)
    : db.rail
      ? t('Rail stations', 'ரயில் நிலையங்கள்')
      : t('Bus stops', 'பேருந்து நிறுத்தங்கள்')
  const directory = nav(
    db,
    db.rail ? t('Rail directory', 'ரயில் பட்டியல்') : t('Bus directory', 'பேருந்துப் பட்டியல்'),
    {},
    'inline',
  )
  function routeLinks(value) {
    const term = normalize(value)
    if (line || !term) return []
    const routes = db.routes.filter((r) =>
      db.rail ? [r.id, r.en, r.ta].some((n) => normalize(n).includes(term)) : normalize(r.en) === term,
    )
    const rows = db.rail ? routes.map((line) => ({ line, variants: [line] })) : directions(routes)
    return rows.map(({ line: r, variants }) => {
      const text = `<span><small>${label(r)}${!db.rail && timetableOnly(r.en) ? t(' · Extra timetable code', ' · கூடுதல் அட்டவணைக் குறியீடு') : ''}</small>${ends(r)}</span>${icon('ArrowRight', 16)}`
      const draw = (route, title) =>
        href('map', title, 'listing', '&amp;layer=' + db.mode + '&amp;line=' + encodeURIComponent(route.id))
      if (variants.length === 1) return draw(r, text)
      return `<details class="map-boarding"><summary>${label(r)} · ${ends(r)}<small>${variants.length} ${t('stop patterns', 'நிறுத்த வரிசைகள்')}</small></summary>${variants
        .map((route) => {
          const via = route.stops.find((s, i) => variants.some((v) => v.stops[i] !== s))
          const hint = via ? t('Via ', 'வழி ') + label(via) + ' · ' + via.code : ends(route)
          return draw(
            route,
            `<span>${hint}<small>${route.stops.length} ${t('stops', 'நிறுத்தங்கள்')}</small></span>`,
          )
        })
        .join('')}</details>`
    })
  }
  const credit = link('./routes/README.txt', 'Reclaim Chennai / CUMTA · ODbL')
  function content(p, active = false) {
    const s = p.stop
    const place = stationImage(db, s)
    const photo = place ? pic(place, false, active) : ''
    const numbers = [...new Set(s.routes.map(label))]
    const services = numbers.slice(0, 4).join(' · ') + (numbers.length > 4 ? ' +' + (numbers.length - 4) : '')
    return `${photo}<span><small>${line ? title : services} · ${p.id}${place ? imageNote(place) : ''}</small><span class="title">${label(s)}</span></span>${icon('ArrowUpRight', 18)}`
  }
  const listing = (p) => `<button class="listing" data-select="${p.id}">${content(p)}</button>`
  return {
    pins: [],
    tour: false,
    trip: null,
    route: [],
    metro: false,
    category: '',
    list,
    selected,
    current: selected || list[0],
    trace,
    title,
    busOverview,
    nameCount: groups.length,
    routeLinks,
    credit,
    mode: db.mode,
    network,
    line: line?.id,
    details: line ? nav(db, ends(line), params) : directory,
    matches(value) {
      const term = normalize(value)
      if (!busOverview) return term ? list.filter((p) => p.stop.terms.includes(term)) : list
      if (!term) return groups
      const code = db.index.get(value.trim().toUpperCase())
      if (code) return [points.get(code)]
      return stopNames(db.stops.filter((s) => s.terms.includes(term)))
    },
    listing(row) {
      if (!row.points) return listing(row)
      if (row.points.length === 1) return listing(points.get(row.stop))
      return `<details class="map-boarding"><summary>${label(row.stop)}<small>${row.points.length} ${t('boarding points', 'ஏறும் இடங்கள்')}</small></summary>${row.points.map((s) => listing(points.get(s))).join('')}</details>`
    },
    preview: (p) => nav(db, content(p, true), { stop: p.id, ...params }, 'listing'),
  }
}
