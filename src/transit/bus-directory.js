import review from '../../data/mtc-route-review.json' with { type: 'json' }

export const routeReview = review
const extra = new Set(review.timetableOnly)
export const timetableOnly = (number) => extra.has(number)

// A directory heading never becomes a transit node. Codes keep their own
// coordinates, stop order, direction, schedules, saved links and transfers.
function group(rows, key) {
  const buckets = new Map()
  for (const row of rows) {
    const name = key(row)
    if (!buckets.has(name)) buckets.set(name, [])
    buckets.get(name).push(row)
  }
  return [...buckets.values()]
}
export function stopNames(stops) {
  return group(stops, (s) => s.en).map((points) => ({ points, stop: points[0] }))
}
export function routeNumbers(routes, includeExtra = true) {
  return group(includeExtra ? routes : routes.filter((r) => !extra.has(r.en)), (r) => r.en).map((lines) => ({
    number: lines[0].en,
    line: lines[0],
    lines,
  }))
}
export function directions(lines) {
  return group(lines, (r) => [r.en, r.stops[0].en, r.stops.at(-1).en].join('|')).map((variants) => ({
    variants,
    line: variants[0],
  }))
}
// Prefer an onward stop as a direction cue. Termini may have inbound calls only.
export function neighbour(stop) {
  let previous
  for (const line of stop.routes) {
    const i = line.stops.indexOf(stop)
    const next = line.stops[i + 1]
    if (next && next.en !== stop.en) return { next }
    if (line.stops[i - 1]?.en !== stop.en) previous ||= line.stops[i - 1]
  }
  return { previous }
}
// Keep different paths, but do not repeat the same segment of a number
// just because the service starts earlier or continues beyond the destination.
export function distinctJourneys(paths) {
  return group(paths, (path) =>
    path
      .map(({ line, a, b }) => {
        const calls = line.stops.slice(line.stops.indexOf(a), line.stops.indexOf(b) + 1)
        return line.en + ':' + calls.map((s) => s.code).join(',')
      })
      .join('|'),
  ).map((items) => items[0])
}

// Only contiguous calls share a heading. A later visit keeps its original position.
export function orderedCalls(stops) {
  const runs = []
  for (const [index, stop] of stops.entries()) {
    const previous = runs.at(-1)
    if (previous && previous.points[0].en === stop.en) previous.points.push(stop)
    else runs.push({ index, points: [stop] })
  }
  return runs
}
