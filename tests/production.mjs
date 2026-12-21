import assert from 'node:assert/strict'
import { startServer } from './server.mjs'
import { test } from 'node:test'

// Test the release server on a private ephemeral port. No outside requests.
test('production HTTP delivery and graceful shutdown', { timeout: 15000 }, async (t) => {
  const server = await startServer()
  t.after(async () => assert.deepEqual(await server.stop(), [0, null]))
  const get = (path, options) => fetch(new URL(path, server.base), options)

  const health = await get('/healthz')
  assert.equal(health.status, 200)
  assert.equal(health.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await health.json(), { status: 'ok' })
  assert.equal((await get('/healthz', { method: 'HEAD' })).status, 200)
  assert.equal((await get('/api/calendar', { method: 'POST' })).status, 405)

  assert.equal((await get('/api/updates', { method: 'POST' })).status, 405)
  const updates = await get('/api/updates')
  assert.equal(updates.headers.get('cache-control'), 'no-store')
  assert.deepEqual((await updates.json()).items, [])
  const html = await get('/?view=live', { headers: { 'Accept-Encoding': 'br' } })
  assert.equal(html.status, 200)
  assert.equal(html.headers.get('content-encoding'), 'br')
  assert.equal(html.headers.get('cache-control'), 'no-cache')
  assert.match(html.headers.get('content-security-policy'), /frame-ancestors 'none'/)
  const entry = /src="([^"]*assets\/index-[^"]+\.js)"/.exec(await html.text())?.[1]
  assert.ok(entry, 'Built entry script is linked')
  const script = await get(entry, { method: 'HEAD', headers: { 'Accept-Encoding': 'gzip' } })
  assert.equal(script.status, 200)
  assert.equal(script.headers.get('content-encoding'), 'gzip')
  assert.match(script.headers.get('cache-control'), /immutable/)
  const missing = await get('/assets/missing.js')
  assert.equal(missing.status, 404)
  assert.equal(missing.headers.get('cache-control'), 'no-store')
  for (const source of ['/media/illustrations/park-town.png', '/docs/REVIEW.md', '/src/main.js']) {
    assert.equal((await get(source, { method: 'HEAD' })).status, 404)
  }

  const worker = await get('/sw.js')
  assert.equal(worker.status, 200)
  assert.equal(worker.headers.get('cache-control'), 'no-cache')
  assert.doesNotMatch(await worker.text(), /__SHELL__|__VERSION__/)
  const video = await get('/video/marina.mp4', { headers: { Range: 'bytes=0-15' } })
  assert.equal(video.status, 206)
  assert.equal((await video.arrayBuffer()).byteLength, 16)
  const graph = await get('/routes/walk.bin', { headers: { Range: 'bytes=0-1' } })
  assert.equal(graph.headers.get('content-encoding'), null)
  assert.deepEqual([...new Uint8Array(await graph.arrayBuffer())], [31, 139])
})
