import { lines } from '../catalog/lines.js'
import { places, byId } from '../catalog/content.js'
import { nearest } from '../shared/core.js'
// Short names and ordering from the CMRL line diagram. Only include stations
// whose positions are in this edition. Shared IDs connect the lines.
export const stations = places.filter((p) => p.category === 'metro')
const network = new Map(stations.map((p) => [p.order, []]))
export const metroLines = lines.map(({ line, sequence, color, label, short }) => ({
  line,
  color,
  short,
  label,
  stops: sequence.map((n) => stations.find((p) => p.order === n)),
}))
for (const { line, stops } of metroLines) {
  const sequence = stops.map((p) => p.order)
  for (const [i, from] of sequence.entries()) {
    for (const to of [sequence[i - 1], sequence[i + 1]]) {
      if (network.has(from) && network.has(to)) network.get(from).push({ to, line })
    }
  }
}
export function metroLeg(from, to) {
  const start = nearest(byId.get(from).coordinates, stations)[0]
  const finish = nearest(byId.get(to).coordinates, stations)[0]
  if (Math.max(start.km, finish.km) > 2 || start.p === finish.p) return null
  const queue = [{ at: start.p.order, edges: [] }],
    seen = new Set()
  while (queue.length) {
    const { at, edges } = queue.shift()
    if (at === finish.p.order) return { start, finish, edges }
    if (seen.has(at)) continue
    seen.add(at)
    for (const edge of network.get(at))
      queue.push({
        at: edge.to,
        edges: [...edges, { line: edge.line, p: stations.find((p) => p.order === edge.to) }],
      })
  }
  return null
}
export const timetable = 'https://chennaimetrorail.org/time-table/'
