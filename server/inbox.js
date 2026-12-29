// Standalone, single-writer intake. Review decisions use the same local journal.
// No user-provided URLs are requested. No address or user agent is logged.
import { appendFileSync, existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs'
import { isAbsolute, join, relative, sep } from 'node:path'
import { byId } from '../src/catalog/content.js'
import { proposal, sameProposal } from '../src/shared/submission.js'

export function reviewInbox(directory, origin, clock = Date.now) {
  if (!directory && !origin) return null
  const url = new URL(origin)
  if (
    url.origin !== origin ||
    (url.protocol !== 'https:' &&
      !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)))
  )
    throw Error('Use an HTTPS review origin or local loopback')
  const folder = realpathSync(directory)
  const outside = relative(realpathSync('.'), folder)
  const dir = lstatSync(folder)
  if (!isAbsolute(directory) || !outside.startsWith('..' + sep) || !dir.isDirectory() || dir.mode & 0o077)
    throw Error('Use a private directory outside this project, with mode 0700')
  const path = join(folder, 'review.jsonl')
  const recent = new Map()
  let attempts = 0,
    minute = 0
  return async (req, res) => {
    const finish = (status) => {
      res.statusCode = status
      res.end()
    }
    res.setHeader('Cache-Control', 'no-store')
    if (req.method !== 'POST') return finish(405)
    if (
      req.headers.origin !== origin ||
      (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')
    )
      return finish(403)
    if (!/^application\/json(?:;\s*charset=utf-8)?$/i.test(req.headers['content-type'] || ''))
      return finish(415)
    if (!/^\d+$/.test(req.headers['content-length'] || '') || +req.headers['content-length'] > 8000)
      return finish(413)
    const now = clock(),
      client = req.socket.remoteAddress
    if (now >= minute + 60000) {
      minute = now
      attempts = 0
      recent.clear()
    }
    if (++attempts > 60 || (recent.get(client) || 0) >= 8) return finish(429)
    recent.set(client, (recent.get(client) || 0) + 1)
    let data
    try {
      const chunks = []
      let length = 0
      for await (const chunk of req) {
        length += chunk.length
        if (length > 8000) return finish(413)
        chunks.push(chunk)
      }
      data = proposal(
        JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))),
        byId,
      )
    } catch {
      return finish(400)
    }
    if (!data) return finish(422)
    try {
      // No await between reading and appending. Never expose proposal text to other readers.
      const current = existsSync(path) ? lstatSync(path) : null
      if (
        current &&
        (!current.isFile() || current.nlink !== 1 || current.mode & 0o077 || current.size > 4000000)
      )
        return finish(503)
      const rows = current
        ? readFileSync(path, 'utf8')
            .split('\n')
            .filter(Boolean)
            .map((line) => JSON.parse(line))
        : []
      if (!rows.some((r) => r.value && sameProposal(data, r.value))) {
        const record = {
          at: new Date(now).toISOString(),
          action: 'receive',
          id: rows.length + 1,
          value: data,
        }
        appendFileSync(path, JSON.stringify(record) + '\n', { mode: 0o600, flush: true })
      }
      return finish(202)
    } catch {
      return finish(503)
    }
  }
}
