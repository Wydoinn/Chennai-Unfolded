import { places, sources } from '../src/catalog/content.js'
import { hours, practical, visits, metroAccess } from '../src/catalog/visits.js'
import { calendarNotes } from '../src/live/editorial.js'
import { mtc, southern } from '../src/catalog/fieldwork.js'
import { downloader } from '../server/http.js'

// Explicit maintenance run. Only checked-in references, never reader submissions.
const urls = new Set(
  [
    mtc,
    metroAccess,
    southern,
    ...places.flatMap((p) => [p.url, p.pin]),
    ...Object.values(visits),
    ...Object.values(sources),
    ...Object.values(hours).map((v) => v.source),
    ...Object.values(practical).flatMap((v) => [v.source, v.facilities]),
    ...calendarNotes.flatMap((v) => [v.url, v.programme]),
  ].filter(Boolean),
)
const check = downloader()
let bad = 0,
  unconfirmed = 0
const origins = Map.groupBy([...urls], (url) => new URL(url).origin)
const queue = [...origins.values()]
async function worker() {
  while (queue.length) {
    const group = queue.shift()
    for (const [i, url] of group.entries()) {
      try {
        const status = await check({ url, checkOnly: true }, {})
        if (status === 404 || status === 410) bad++
        else if (status !== 200) unconfirmed++
        console.log(status, url)
      } catch (err) {
        unconfirmed++
        console.log('Unconfirmed', url, err.message)
        if (!err.blocked) {
          const deferred = group.slice(i + 1)
          unconfirmed += deferred.length
          for (const remaining of deferred) console.log('Deferred', remaining, 'after failure at', url)
          break
        }
      }
    }
  }
}
await Promise.all(Array.from({ length: 5 }, worker))
console.log({ total: urls.size, bad, unconfirmed })
if (bad) process.exitCode = 1
