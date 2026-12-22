import { sources } from '../server/sources.js'
import { normalize, combine } from '../server/records.js'
import { instant } from '../server/dates.js'

// Synthetic publisher snapshots only for controlled-clock browser tests.
export function snapshot(at, rows) {
  const items = rows.map(({ source = 'kalakshetra', ...r }) => {
    const s = sources.find((x) => x.id === source)
    const row = normalize(r, s, at)
    if (!row) throw Error('Bad test fixture ' + r.title)
    return {
      ...row,
      checked: at,
      refreshAt: at + s.interval,
      validUntil: Math.min(row.expires ?? Infinity, at + s.limit),
      stale: false,
    }
  })
  const publishers = [...new Set(items.map((i) => i.sourceId))].map((id) => ({
    id,
    checked: at,
    name: sources.find((s) => s.id === id).name,
    status: 'ok',
  }))
  return { version: 1, at, items: combine(items, at), publishers }
}
export const admission = {
  source: 'admission',
  kind: 'venue',
  title: 'Government Museum',
  place: 'museum',
  detail: 'Indian visitors ₹50',
  detailTa: 'இந்தியர்கள் ₹50',
}
export function mockSeason(page) {
  return page.route('**/api/updates', async (route) => {
    const at = await page.evaluate(() => Date.now())
    return route.fulfill({
      json: snapshot(at, [
        admission,
        {
          title: 'Music festival',
          venue: 'Music Academy',
          source: 'heritage',
          start: '2026-12-15',
          end: '2027-01-01',
        },
        {
          title: 'Academic sessions',
          venue: 'Music Academy',
          source: 'city',
          start: '2026-12-16',
          end: '2027-01-01',
        },
        { title: 'Annual art festival', venue: 'Kalakshetra', start: '2026-12-18', end: '2026-12-27' },
      ]),
    })
  })
}
export function mockNotices(page) {
  return page.route('**/api/updates', async (route) => {
    const at = await page.evaluate(() => Date.now())
    return route.fulfill({
      json: snapshot(
        at,
        at >= instant('2026-12-19')
          ? []
          : [
              { kind: 'notice', title: 'Zoo', place: 'zoo', source: 'zoo', detail: 'Confirm road access.' },
              {
                kind: 'notice',
                title: 'Guindy',
                place: 'guindy',
                source: 'park',
                detail: 'Check access before travelling.',
              },
            ],
      ),
    })
  })
}
