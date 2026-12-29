import { instant, day } from '../../server/dates.js'
export const calendarNotes = [
  {
    title: ['50th Chennai Book Fair', '50வது சென்னைப் புத்தகக் கண்காட்சி'],
    organizer: 'BAPASI',
    match: /chennai book fair|சென்னைப்? புத்தகக்? கண்காட்சி/i,
    venue: ['YMCA, Nandanam', 'ஒய்.எம்.சி.ஏ., நந்தனம்'],
    start: '2027-01-07',
    end: '2027-01-19',
    checked: '2026-12-29',
    url: 'https://www.bapasi.com/',
    programme: 'https://www.chennaibookfair.com/events',
    category: 'festival',
  },
]
export function editorial(now, events) {
  return calendarNotes.filter(
    (n) =>
      instant(n.checked) <= now &&
      now < Math.min(instant(n.end) + day, instant(n.checked) + 28 * day) &&
      !events.some(
        (r) => r.kind === 'event' && n.match.test(r.title) && r.start <= n.end && r.end >= n.start,
      ),
  )
}
