import { byId } from '../catalog/content.js'
import { t, pic, icon, link } from '../shared/ui.js'
import { load, normalize } from './data.js'
import { nav, label, ends } from './common.js'

export async function transitScope(query) {
  const db = await load(query.get('layer'))
  const line =
    db.lines.get(query.get('line')) || (!db.rail && (db.routes.find((r) => r.en === '21G') || db.routes[0]))
  if (query.has('line') && !db.lines.has(query.get('line'))) throw Error('Unknown route')
  const params = line ? { line: line.id } : {}
  const network = line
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
  const selected = list.find((p) => p.id === query.get('place'))
  const trace = network
    ? []
    : line.shape?.length
      ? line.shape.map(([x, y]) => ({ coordinates: [x / 1e5, y / 1e5] }))
      : list
  const title = line ? label(line) : t('Rail', 'ரயில்')
  const back = nav(db, icon('ArrowLeft', 17) + (db.rail ? t('Rail', 'ரயில்') : title), params, 'map-back')
  const note =
    t('Approximate', 'தோராயம்') + ' · ' + link('./routes/README.txt', 'Reclaim Chennai / CUMTA · ODbL')
  function content(p) {
    const s = p.stop
    const photo = s.place
      ? pic(byId.get(s.place), false, true)
      : `<span class="type-icon">${icon('MapPin')}</span>`
    return `${photo}<span><small>${line ? title : p.stop.routes.map(label).join(' · ')} · ${p.id}</small><span class="title">${label(s)}</span></span>${icon('ArrowUpRight', 18)}`
  }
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
    back,
    note,
    mode: db.mode,
    network,
    line: line?.id,
    details: nav(db, line ? ends(line) : t('All corridors', 'எல்லாத் தடங்கள்'), params),
    matches: (value) => list.filter((p) => p.stop.terms.includes(normalize(value))),
    listing: (p) => `<button class="listing" data-select="${p.id}">${content(p)}</button>`,
    preview: (p) => nav(db, content(p), { stop: p.id, ...params }, 'listing'),
  }
}
