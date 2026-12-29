import { createServer } from 'node:http'
import { existsSync } from 'node:fs'
import sirv from 'sirv'
import { headers } from './headers.mjs'
import calendar, { city, updates } from '../server/local.js'

const port = process.env.PORT || '4173'
if (!/^\d+$/.test(port) || Number(port) > 65535) throw Error('PORT must be an integer from 0 to 65535')
for (const file of ['dist/index.html', 'dist/sw.js', 'dist/places.html']) {
  if (!existsSync(file)) throw Error(`Missing ${file}. Run npm run check before npm start.`)
}
const assets = sirv('dist', { etag: true, brotli: true, gzip: true })
const { REVIEW_DIRECTORY, REVIEW_ORIGIN } = process.env
const inbox =
  REVIEW_DIRECTORY || REVIEW_ORIGIN
    ? (await import('../server/inbox.js')).reviewInbox(REVIEW_DIRECTORY, REVIEW_ORIGIN)
    : null
const server = createServer((req, res) => {
  for (const [key, value] of Object.entries(headers)) res.setHeader(key, value)
  const path = req.url.split('?')[0]
  res.setHeader('Cache-Control', 'no-store')
  if (path === '/api/suggestions' && inbox) return inbox(req, res)
  if (path === '/api/updates') return updates(req, res)
  if (path === '/api/calendar') return calendar(req, res)
  if (!['HEAD', 'GET'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' })
    res.end()
    return
  }
  // Liveness is independent of the publishers and never triggers a feed request.
  if (path === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify(inbox ? { status: 'ok', review: true } : { status: 'ok' }))
    return
  }
  res.setHeader(
    'Cache-Control',
    path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
  )
  assets(req, res, () => {
    res.writeHead(404, { 'Cache-Control': 'no-store' })
    res.end()
  })
})
server.listen(Number(port), process.env.HOST || '0.0.0.0', () => {
  city.start()
  console.log('Chennai Unfolded listening on port ' + server.address().port)
})

function shutdown() {
  if (!server.listening) return
  city.stop()
  server.close()
  // Give active transfers and the bounded calendar request time to finish.
  setTimeout(() => server.closeAllConnections(), 15000).unref()
}
process.once('SIGTERM', shutdown)
process.once('SIGINT', shutdown)
