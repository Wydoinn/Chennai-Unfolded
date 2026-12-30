import register from '../../data/transit-photos.json' with { type: 'json' }
import { byId } from '../catalog/content.js'
import { connections } from './places.js'

// Corridor covers are independent of the station album, even on overlapping tracks.
const corridors = new Map()
const stations = new Map(Object.entries(connections.rail).map(([code, id]) => [code, byId.get(id)]))
const album = [...stations.values()]
for (const { id, mode, stops, route, en, ta, photo } of register) {
  if (mode !== 'rail') continue
  const item = {
    id,
    photo,
    en: { name: en, alt: en },
    ta: { name: ta, alt: ta },
    transport: mode,
    route,
    stop: stops?.[0],
  }
  if (route) corridors.set(route, item)
  album.push(item)
  for (const code of stops || []) stations.set(code, item)
}

export function photoAlbum(sitesOnly = false) {
  return sitesOnly ? album.filter((item) => !item.route && !item.photo.context) : album
}
export function hasSitePhoto(db, stop) {
  const item = stationImage(db, stop)
  return !!item && !item.route && !item.photo.context
}
export function stationImage(db, stop) {
  return db.rail ? stations.get(stop.code) : undefined
}
export function routeImage(db, line) {
  return db.rail && line ? corridors.get(line.id) : undefined
}
