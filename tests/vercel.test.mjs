import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { headers } from '../scripts/headers.mjs'
import { metadata } from '../scripts/metadata.mjs'
import config from '../vercel.json' with { type: 'json' }

test('Vercel exposes only public handlers and preserves production headers', () => {
  assert.deepEqual(readdirSync('api').sort(), ['calendar.js', 'healthz.js', 'updates.js'])
  const rules = Object.fromEntries(
    config.headers.map((rule) => [
      rule.source,
      Object.fromEntries(rule.headers.map((h) => [h.key, h.value])),
    ]),
  )
  assert.deepEqual(rules['/(.*)'], headers)
  assert.equal(rules['/sw.js']['Cache-Control'], 'no-cache')
  assert.match(rules['/assets/(.*)']['Cache-Control'], /immutable/)
  assert.deepEqual(config.rewrites, [{ source: '/healthz', destination: '/api/healthz' }])
})

test('Vercel function entry points return HTTP JSON with collection disabled', async (t) => {
  process.env.CITY_UPDATES = 'off'
  for (const name of ['updates', 'calendar', 'healthz']) {
    const { default: handler } = await import('../api/' + name + '.js')
    const server = createServer(handler).listen(0, '127.0.0.1')
    t.after(() => server.close())
    await once(server, 'listening')
    const url = 'http://127.0.0.1:' + server.address().port + '/api/' + name
    assert.equal((await fetch(url, { method: 'POST' })).status, 405)
    const result = await fetch(url)
    assert.equal(result.headers.get('cache-control'), 'no-store')
    assert.equal(result.status, name === 'calendar' ? 503 : 200)
    const body = await result.json()
    if (name === 'updates') {
      assert.equal(body.version, 1)
      assert.ok(body.publishers.length > 0 && body.publishers.every((p) => p.status === 'disabled'))
      assert.deepEqual(body.items, [])
    } else if (name === 'calendar') assert.deepEqual(body, [])
    else {
      assert.deepEqual(body, { status: 'ok' })
      assert.equal((await fetch(url, { method: 'HEAD' })).status, 200)
    }
  }
})

test('Vercel production metadata uses the production hostname or an explicit override', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'city-meta-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const env = { VERCEL_ENV: 'production', VERCEL_PROJECT_PRODUCTION_URL: 'guide.vercel.app' }
  for (const origin of ['https://guide.vercel.app/', 'https://example.org/']) {
    writeFileSync(join(dir, 'index.html'), readFileSync('index.html'))
    metadata(dir, env)
    assert.ok(readFileSync(join(dir, 'robots.txt'), 'utf8').includes(origin + 'sitemap.xml'))
    assert.ok(readFileSync(join(dir, 'index.html'), 'utf8').includes(origin + 'images/art/marina.webp'))
    env.SITE_URL = 'https://example.org/'
  }
})
