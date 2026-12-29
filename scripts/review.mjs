// The queue belongs outside dist and outside the working copy.
import { readFileSync, appendFileSync, existsSync, statSync } from 'node:fs'
import { proposal, sameProposal } from '../src/shared/submission.js'
import { byId } from '../src/catalog/content.js'
const [queue, command, target, ...reason] = process.argv.slice(2)
if (!queue?.endsWith('.jsonl')) throw Error('Supply a private .jsonl journal and a review command')
const history = existsSync(queue)
  ? readFileSync(queue, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((v) => JSON.parse(v))
  : []
const record = { at: new Date().toISOString(), action: command }
if (command === 'receive') {
  if (statSync(target).size > 8000) throw Error('File too large')
  const value = proposal(JSON.parse(readFileSync(target, 'utf8')), byId)
  if (!value || history.some((r) => r.value && sameProposal(r.value, value)))
    throw Error('Invalid or duplicate proposal')
  record.id = history.length + 1
  record.value = value
} else if (command === 'approve' || command === 'reject') {
  record.id = Number(target)
  if (history.filter((r) => r.id === record.id).at(-1)?.action !== 'receive' || !reason.length)
    throw Error('Specify a pending ID and editorial rationale')
  record.reason = reason.join(' ')
} else if (command === 'list') {
  for (const item of history) console.log(JSON.stringify(item))
  process.exit(0)
} else throw Error('Expected receive, list, approve or reject')
appendFileSync(queue, JSON.stringify(record) + '\n', { mode: 0o600 })
console.log(JSON.stringify(record))
