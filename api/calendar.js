import { createRefresh } from './refresh.js'

export const city = createRefresh({
  enabled: process.env.CITY_UPDATES !== 'off',
  directory: process.env.CITY_CACHE_DIR || '.cache/city',
})

function handler(service, legacy = false) {
  return async (req, res) => {
    if (req.method !== 'GET') {
      res.writeHead(405, { Allow: 'GET' })
      res.end()
      return
    }
    const job = service.refresh()
    if (!service.warmed()) {
      // Limit cold-start latency. Slow sources finish independently.
      let timer
      await Promise.race([
        job,
        new Promise((resolve) => {
          timer = setTimeout(resolve, 2600)
        }),
      ])
      clearTimeout(timer)
    }
    const { items, publishers, at, version } = service.snapshot()
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    if (legacy) {
      const good = publishers.filter(
        (s) => ['rss', 'city'].includes(s.id) && ['ok', 'stale'].includes(s.status),
      )
      if (!good.length) res.statusCode = 503
      else res.setHeader('X-Feed-Checked', new Date(Math.min(...good.map((s) => s.checked))).toISOString())
      res.end(
        JSON.stringify(
          items
            .filter((r) => ['city', 'rss'].includes(r.sourceId))
            .map((r) => ({
              title: r.title,
              link: r.url,
              start: r.start + 'T' + (r.time || '00:00') + ':00+05:30',
            })),
        ),
      )
    } else res.end(JSON.stringify({ version, at, publishers, items }))
  }
}
export const updates = handler(city)
export default handler(city, true)
