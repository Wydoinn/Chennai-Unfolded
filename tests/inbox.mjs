// A separate private instance exercises opt-in review without using any supplied BASE.
import { chromium } from 'playwright'
import { startServer } from './server.mjs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:net'

const listener = createServer()
listener.listen(0, '127.0.0.1')
await once(listener, 'listening')
const { port } = listener.address()
listener.close()
await once(listener, 'close')
const reviewDirectory = await mkdtemp(join(tmpdir(), 'chennai-inbox-'))
let server, browser
try {
  server = await startServer({ port, reviewDirectory })
  browser = await chromium.launch()
  const page = await browser.newPage({
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
    viewport: { width: 320, height: 740 },
  })
  page.setDefaultTimeout(6000)
  const url = server.base + 'api/suggestions'
  const sent = []
  page.on('request', (request) => {
    if (request.url() === url) sent.push(request.postDataJSON())
  })
  await page.route('**/*', (route) =>
    route.request().url().startsWith(server.base) ? route.continue() : route.abort(),
  )
  await page.goto(server.base + '?view=atlas&story=avm')
  const form = page.locator('#modal [data-proposal]')
  await page.locator('#modal details:has([data-proposal]) summary').click()
  await form.locator('[name=topic]').selectOption('hours')
  await form.locator('[name=evidence]').fill('https://www.avm.in/avm-heritage-museum')
  await form.locator('[name=detail]').fill('Please confirm the museum holiday hours.')
  await form.locator('button').click()
  const send = form.getByRole('button', { name: 'Send to editor for review' })
  await send.waitFor()
  assert.equal(sent.length, 0)
  const journal = join(reviewDirectory, 'review.jsonl')
  await assert.rejects(readFile(journal), { code: 'ENOENT' })
  await send.click()
  await form.getByText('Received for review.', { exact: false }).waitFor()
  assert.equal(sent.length, 1)
  assert.equal(sent[0].place, 'avm')
  assert.equal(sent[0].topic, 'hours')
  assert.deepEqual(JSON.parse(await readFile(journal, 'utf8')).value, sent[0])
  assert.equal((await fetch(server.base + 'review.jsonl')).status, 404)
  console.log('Chromium · explicit send, private journal and no release of visitor text')
} finally {
  await browser?.close()
  await server?.stop()
  await rm(reviewDirectory, { recursive: true, force: true })
}
