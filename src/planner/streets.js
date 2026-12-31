// Each graph is the union of least-cost paths between the guide's street anchors.
// Paths describe the road network, not the walk from an entrance to a pin.
const cached = new Map()
const unpack = (x, y) => [80 + x / 1e5, 13 + y / 1e5]
export function network({ nodes, edges, anchors, mode }, expected) {
  if (
    mode !== expected ||
    !Array.isArray(nodes) ||
    !Array.isArray(edges) ||
    !anchors ||
    typeof anchors !== 'object' ||
    Array.isArray(anchors) ||
    !nodes.length ||
    nodes.length > 100000 ||
    edges.length > 200000
  )
    throw Error('Invalid network')
  const graph = nodes.map(([x, y]) => {
    if (!Number.isInteger(x) || !Number.isInteger(y) || Math.abs(x) > 60000 || Math.abs(y) > 60000)
      throw Error('Invalid coordinates')
    return { point: unpack(x, y), links: [] }
  })
  const validNode = (i) => Number.isInteger(i) && i >= 0 && i < graph.length
  for (const value of Object.values(anchors)) {
    if (
      !Array.isArray(value) ||
      value.length !== 2 ||
      !validNode(value[0]) ||
      !Number.isInteger(value[1]) ||
      value[1] < 0 ||
      value[1] > 450
    )
      throw Error('Invalid anchor')
  }
  for (const row of edges) {
    const [a, b, length, seconds] = row
    if (
      !validNode(a) ||
      !validNode(b) ||
      !Array.isArray(row) ||
      row.some((x, i) => i >= 4 && (!Number.isInteger(x) || Math.abs(x) > 60000)) ||
      !Number.isInteger(seconds) ||
      seconds <= 0 ||
      !Number.isInteger(length) ||
      length <= 0 ||
      row.length % 2
    )
      throw Error('Invalid edge')
    graph[a].links.push(row)
  }
  return { graph, anchors, mode }
}
async function load(mode) {
  const res = await fetch('./routes/' + mode + '.bin', { signal: AbortSignal.timeout(12000) })
  if (!res.ok || !res.body) throw Error('Missing network')
  const data = res.body.pipeThrough(new DecompressionStream('gzip'))
  return network(await new Response(data).json(), mode)
}
export async function itinerary(ids, mode) {
  return (await estimateItinerary(ids, mode)).route
}
export async function estimateItinerary(ids, mode) {
  if (!['walk', 'drive', 'cycle'].includes(mode)) return { route: null }
  if (!cached.has(mode))
    cached.set(
      mode,
      load(mode).catch((error) => {
        cached.delete(mode)
        throw error
      }),
    )
  return routeEstimate(await cached.get(mode), ids)
}

// Binary min-heap. Positive edge weights allow settling each junction once.
function leg(graph, start, finish) {
  const best = new Float64Array(graph.length).fill(Infinity)
  const parents = new Array(graph.length)
  best[start] = 0
  const heap = [[0, start]]
  while (heap.length) {
    const [seconds, at] = heap[0]
    if (at === finish) break
    const tail = heap.pop()
    if (heap.length) {
      let i = 0
      while (2 * i + 1 < heap.length) {
        let j = 2 * i + 1
        if (heap[j + 1]?.[0] < heap[j][0]) j++
        if (heap[j][0] >= tail[0]) break
        heap[i] = heap[j]
        i = j
      }
      heap[i] = tail
    }
    if (seconds !== best[at]) continue
    for (const edge of graph[at].links) {
      const next = edge[1],
        cost = seconds + edge[3]
      if (cost >= best[next]) continue
      best[next] = cost
      parents[next] = edge
      let i = heap.length
      while (i && heap[(i - 1) >> 1][0] > cost) {
        heap[i] = heap[(i - 1) >> 1]
        i = (i - 1) >> 1
      }
      heap[i] = [cost, next]
    }
  }
  if (!Number.isFinite(best[finish])) return null
  const edges = []
  for (let cursor = finish; cursor !== start; cursor = parents[cursor][0]) edges.push(parents[cursor])
  let metres = 0
  const line = [graph[start].point]
  for (const edge of edges.reverse()) {
    metres += edge[2]
    for (let j = 4; j < edge.length; j += 2) line.push(unpack(edge[j], edge[j + 1]))
    line.push(graph[edge[1]].point)
  }
  return { line, metres, seconds: best[finish] }
}
export const cycleLimit = 20000
export function routeThrough(network, ids) {
  return routeEstimate(network, ids).route
}
function routeEstimate({ graph, anchors, mode }, ids) {
  if (ids.length < 2 || ids.length > 5 || ids.some((id) => !Object.hasOwn(anchors, id)))
    return { route: null }
  const legs = []
  const line = []
  let longLeg = false
  for (let i = 1; i < ids.length; i++) {
    const [a] = anchors[ids[i - 1]],
      [b] = anchors[ids[i]]
    if (!graph[a] || !graph[b]) return { route: null }
    const path = leg(graph, a, b)
    if (!path) return { route: null }
    if (mode === 'cycle') {
      // A disconnected local street can otherwise produce a cross-city detour.
      const [x, y] = graph[a].point,
        [u, v] = graph[b].point
      const direct = Math.hypot((x - u) * 108450, (y - v) * 111195)
      if (path.metres > Math.max(800, 3 * direct)) return { route: null }
      if (path.metres > 12000) longLeg = true
    }
    legs.push({ metres: path.metres, seconds: path.seconds })
    line.push(...path.line.slice(i > 1 ? 1 : 0))
  }
  const metres = legs.reduce((a, v) => a + v.metres, 0)
  if (mode === 'cycle' && metres > cycleLimit) return { route: null, reason: 'cycle-limit' }
  if (line.length < 2 || longLeg) return { route: null }
  return {
    route: {
      mode,
      legs,
      line,
      metres,
      seconds: legs.reduce((a, v) => a + v.seconds, 0),
      offset: Math.max(...ids.map((id) => anchors[id][1])),
    },
  }
}

// At most four destinations after the starting stop. Keep costs directional
// (a drive back may use different roads) and retain the original order on ties.
export function fastestOrder({ graph, anchors }, ids) {
  if (
    ids.length < 3 ||
    ids.length > 5 ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !Object.hasOwn(anchors, id))
  )
    return null
  const costs = ids.map((id, i) =>
    ids.map((other, j) => {
      if (i === j || !j) return Infinity
      return leg(graph, anchors[id][0], anchors[other][0])?.seconds ?? Infinity
    }),
  )
  let best = null
  function visit(order, left, seconds) {
    if (!Number.isFinite(seconds) || (best && seconds >= best.seconds)) return
    if (!left.length) {
      best = { ids: order.map((i) => ids[i]), seconds }
      return
    }
    for (const next of left)
      visit(
        [...order, next],
        left.filter((i) => i !== next),
        seconds + costs[order.at(-1)][next],
      )
  }
  visit([0], ids.map((_, i) => i).slice(1), 0)
  return best
}

export async function compareOrders(ids, mode) {
  // The compare action only appears after a successful estimate, so reuse that graph.
  if (mode === 'cycle') return null
  const road = await cached.get(mode)
  return road ? fastestOrder(road, ids) : null
}
