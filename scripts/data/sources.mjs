import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { createHash } from 'node:crypto'
export const read = (file) => readFileSync(file, 'utf8').trim()
export const write = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n')
export const lines = (file) =>
  read('data/' + file + '.txt')
    .split(/\r?\n/)
    .filter((s) => s && !s.startsWith('#'))
    .map((line) => line.split('|'))
export const hash = (data) => createHash('sha256').update(data).digest('hex')
export const headers = {
  'User-Agent':
    'ChennaiUnfolded/2.0 (' + (process.env.WIKI_CONTACT || 'local development, Chennai city atlas') + ')',
}
export async function wiki(host, params) {
  const url =
    'https://' + host + '/w/api.php?' + new URLSearchParams({ format: 'json', maxlag: '5', ...params })
  const cache = '.cache/' + hash(url) + '.json'
  if (existsSync(cache) && !process.env.REFRESH) return JSON.parse(read(cache))
  for (let i = 0; i < 3; i++) {
    await delay(1100 * 2 ** i)
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(25000) })
    if ([429, 503].includes(response.status)) {
      await delay(1000 * (Number(response.headers.get('Retry-After')) || 6))
      continue
    }
    if (!response.ok) throw Error(host + ' ' + response.status)
    const data = await response.json()
    if (data.error?.code === 'maxlag') continue
    if (data.error) throw Error(data.error.info)
    mkdirSync('.cache', { recursive: true })
    write(cache, data)
    return data
  }
  throw Error('Retry limit for ' + host)
}
export async function batches(items, fn, size = 20) {
  for (let i = 0; i < items.length; i += size) await fn(items.slice(i, i + size))
}
