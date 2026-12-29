import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { clock, range, instant, localDate, localTime, day } from '../server/dates.js'
import { combine, normalize, sameSite } from '../server/records.js'
import { sources } from '../server/sources.js'
import { createRefresh } from '../server/refresh.js'
import { downloader } from '../server/http.js'
import { validItem } from '../src/live/feeds.js'

const now = instant('2028-12-12')
const get = (id) => sources.find((s) => s.id === id)
const parse = (id, body) => get(id).read(body, get(id))
const base = { title: 'Chennai Concert', start: '2028-12-15', venue: 'The Music Academy' }
const event = (row = {}, id = 'city') => normalize({ ...base, ...row }, get(id), now)

test('Strict dates and Chennai day boundaries, including leap years and annual transitions', () => {
  assert.equal(localDate(instant('2028-12-31T18:30:00Z')), '2029-01-01')
  assert.equal(localTime(instant('2028-12-31T23:45')), '23:45')
  assert.equal(clock('12.30 a.m.'), '00:30')
  assert.equal(clock('12:30 PM'), '12:30')
  assert.equal(clock('6.30 pm'), '18:30')
  assert.equal(clock('13.30 pm'), null)
  assert.deepEqual(range('29th February 2028'), { start: '2028-02-29', end: '2028-02-29' })
  assert.deepEqual(range('18 to 27 December 2029'), { start: '2029-12-18', end: '2029-12-27' })
  assert.deepEqual(range('December 18, 2028 to January 2, 2029'), { start: '2028-12-18', end: '2029-01-02' })
  assert.deepEqual(range('Dec 26 to Dec 28, 2028'), { start: '2028-12-26', end: '2028-12-28' })
  for (const s of [
    '13 December',
    'tomorrow',
    '29 Feb 2027',
    'Dec 31 to Jan 1, 2029',
    '1 Nov 2029 – 18 Dec 2028',
    '2028-04-31',
  ])
    assert.equal(range(s), null, s)
  for (const s of ['2028-13-01', '2028-02-31', '2028-12-15T24:00', 'next Monday', undefined])
    assert.ok(Number.isNaN(instant(s)))
  const programme = event({ end: '2029-01-01' })
  const end = instant('2029-01-02')
  assert.equal(combine([programme], end - 1).length, 1)
  assert.deepEqual(combine([programme], end), [])
  assert.deepEqual(combine([programme], end + 365 * day), [])
  assert.equal(event({ end: '2028-12-01' }), null)
  assert.equal(event({ start: '2028-12-15T10:00', end: '2028-12-15T09:45' }), null)
})

test('Organizer pages discover new captions, links and years independently of the release', () => {
  const kal =
    '<div><h2 class="entry-title">Annual Art Festival</h2><div class="event-meta"><li>18 to 27 December 2029</li><li>Time - 6:00 PM</li></div></div>'
  assert.equal(parse('kalakshetra', kal)[0].start, '2029-12-18T18:00')
  assert.throws(() => parse('kalakshetra', kal.replace('2029', '')))
  assert.throws(() => parse('kalakshetra', '<html>Sorry</html>'))
  const heritage =
    '<body>Schedule for the season<br><b>Dance Festival</b> (28 Dec 2028 - 1 Jan 2029)<br><a href="https://musicacademymadras.in/new-schedule/">Schedule</a><br><a name="Other"></a></body>'
  const [row] = parse('heritage', heritage)
  assert.equal(row.end, '2029-01-01')
  assert.equal(row.officialUrl, 'https://musicacademymadras.in/new-schedule/')
  assert.throws(() => parse('heritage', heritage.replace('musicacademymadras.in', 'untrusted.example')))
  const bhavan =
    '<div class="modal-content"><h5 class="modal-title">Arts – Programme Schedule</h5><img alt="Programme Schedule 15.12.2028 to 30.12.2028"><img alt="Programme Schedule 31.12.2028 to 03.01.2029"><a href="/new.pdf"></a></div>'
  const prefixed = bhavan.replaceAll('alt="Programme', 'alt="Arts 2028 Second Edition - Programme')
  assert.deepEqual(parse('bhavan', prefixed), parse('bhavan', bhavan))
  assert.throws(() => parse('bhavan', prefixed.replaceAll('Programme Schedule ', 'Poster ')))
  assert.equal(parse('bhavan', bhavan)[0].end, '2029-01-03')
  assert.equal(parse('bhavan', bhavan)[0].url, 'https://www.bhavanschennai.org/new.pdf')
  assert.equal(
    parse(
      'krishna',
      '<div><img class="m-title" alt="Annual mela"><p class="m-dates">December 12, 2028<br>to January 2, 2029</p></div>',
    )[0].title,
    'Annual mela',
  )
  const dec =
    '<section class="post"><h3 class="post-title">Dance season</h3><div class="post-body">Runs from Dec 12, 2028 to Jan 2, 2029<br>Venue: Hall, Chennai</div><a class="timestamp-link" href="/arts"></a></section>'
  assert.equal(parse('december', dec)[0].end, '2029-01-02')
})
test('RSS consumes the event instant, decodes entities and never schedules a publication', () => {
  const feed =
    '<rss><channel><item><title>Arts &amp; crafts</title><link>https://mychennaicity.in/chennai-local-events/arts</link><pubDate>Sun, 01 Jan 2023 12:00:00 GMT</pubDate><description>Museum · Egmore · 2028-12-15T15:30:00.000Z</description></item></channel></rss>'
  const [record] = parse('rss', feed)
  assert.equal(record.title, 'Arts & crafts')
  assert.equal(event(record, 'rss').time, '21:00')
  assert.throws(() => parse('rss', feed.replace('mychennaicity.in', 'example.org')))
  assert.throws(() => parse('rss', feed.replace('2028-12-15T15:30:00.000Z', 'no date')))
  assert.throws(() => parse('rss', feed.slice(0, -6)))
  const md =
    '<rss><channel><item><title>Heritage walk</title><link>https://themadrasday.in/walk/</link><description>22 August 2029 | 5:00 pm–7:00 pm Venue: Gallery, Egmore</description></item></channel></rss>'
  assert.equal(parse('madras', md)[0].end, '2029-08-22T19:00')
  assert.deepEqual(parse('madras', md.replace('August 2029', 'August')), [])
})
test('JSON-LD graph and list items carry structured times, status and ticket fields, reject foreign links', () => {
  const item = {
    '@type': 'MusicEvent',
    url: 'https://mychennaicity.in/chennai-local-events/music',
    name: 'இசை விழா',
    location: { name: 'Music Academy' },
    organizer: { name: 'Sabha' },
    startDate: '2028-12-13T11:30:00Z',
    endDate: '2028-12-13T14:00:00Z',
    offers: { priceCurrency: 'INR', price: 200 },
    eventStatus: 'https://schema.org/EventScheduled',
  }
  const html =
    '<script type="application/ld+json">' +
    JSON.stringify({ '@graph': [{ '@type': 'ItemList', itemListElement: [{ item }] }] }) +
    '</script>'
  const row = event(parse('city', html)[0])
  assert.deepEqual(
    [row.title, row.venue, row.place, row.time, row.endTime, row.tickets, row.organizer],
    ['இசை விழா', 'Music Academy', 'music', '17:00', '19:30', '₹200', 'Sabha'],
  )
  assert.equal(combine([row], instant(item.endDate) - 1).length, 1)
  assert.equal(combine([row], instant(item.endDate)).length, 0)
  assert.throws(() => parse('city', html.replace('mychennaicity.in', 'mychennaicity.in.evil.org')))
  assert.throws(() => parse('city', '<html>Login</html>'))
  assert.equal(sameSite('javascript:alert(1)', get('city').url), null)
  assert.equal(sameSite('https://a@mychennaicity.in/', get('city').url), null)
  assert.equal(event({ status: 'Draft' }), null)
})
test('Deduplicate editions, remove cancellations and superseded dates, retain distinct sessions', () => {
  const a = event(),
    copy = event({ title: 'CHENNAI - concert!', venue: 'Music Academy Madras' }, 'heritage')
  assert.equal(combine([a, copy], now).length, 1)
  assert.deepEqual(combine([a, event({ title: 'Cancelled - Chennai Concert' })], now), [])
  assert.deepEqual(combine([a, event({ status: 'https://schema.org/EventPostponed' })], now), [])
  const moved = event({ status: 'EventRescheduled', previous: a.start, start: '2028-12-20' })
  assert.deepEqual(combine([a, moved, copy], now), [moved])
  assert.equal(
    combine([event({ start: a.start + 'T12:00' }), event({ start: a.start + 'T18:00' })], now).length,
    2,
  )
  const noon = event({ start: a.start + 'T12:00' })
  const night = event({ start: a.start + 'T18:00' })
  const later = event({ start: a.start + 'T13:00', previous: a.start + 'T12:00', status: 'EventRescheduled' })
  assert.deepEqual(combine([noon, night, copy, { ...noon, status: 'cancelled' }], now), [night])
  assert.deepEqual(combine([noon, night, copy, later], now), [later, night])
  assert.deepEqual(combine([noon, night, { ...a, status: 'cancelled' }], now), [])
})
test('Civic releases link to the publisher, expire in Chennai time and stay separate from events', () => {
  const metro = JSON.stringify([
    {
      content: {
        rendered:
          '<table><tr><td class="column-1">11/12/2028</td><td class="column-2">Revised train timings</td><td class="column-3"><a href="/release.pdf">View</a></td></tr></table>',
      },
    },
  ])
  const row = normalize(parse('metro', metro)[0], get('metro'), now)
  assert.equal(row.url, 'https://chennaimetrorail.org/release.pdf')
  assert.equal(combine([row], now + 15 * day).length, 0)
  const story = {
    kind: 'report',
    title: 'Vandalur Zoo closed until 13 December 2028',
    published: '2028-12-12',
  }
  const alert = normalize(story, get('district'), now)
  assert.equal(alert.place, 'zoo')
  assert.equal(alert.start, undefined)
  assert.equal(combine([alert], instant('2028-12-14')).length, 0)
  assert.equal(normalize({ ...story, published: '2029-01-01' }, get('district'), now), null)
  const news = JSON.stringify([
    {
      date_gmt: '2028-12-11T10:00:00',
      link: 'https://www.mylaporetimes.com/article',
      title: { rendered: '<img src=x>Roads &amp; parks' },
    },
  ])
  assert.equal(parse('local', news)[0].title, 'Roads & parks')
  assert.throws(() => parse('local', news.replace('www.mylaporetimes.com', 'untrusted.invalid')))
  const gcc = '<li><a href="/news/news_20281211_5.pdf"></a><p>மெரினா கடற்கரை</p></li>'
  assert.equal(parse('gcc', gcc)[0].published, '2028-12-11')
})
test('Scheduled hours and museum restrictions come from specific sections, fail safely on change', () => {
  assert.throws(() => parse('zoo', '<table>Monday</table>'))
  const rows = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    .map((d, i) => '<tr><td>' + d + '</td><td>' + (i === 1 ? 'Closed' : '09:00 AM - 05:00 PM') + '</td></tr>')
    .join('')
  assert.match(parse('zoo', '<table>' + rows + '</table>')[0].detail, /Tue · Closed/)
  for (const bad of ['99:30 AM', '09:85 AM', '06:00 PM'])
    assert.throws(() => parse('zoo', '<table>' + rows.replace('09:00 AM', bad) + '</table>'))
  const park = '<body>Timings 9.30 am - 5.30 pm Tuesday - closed</body>'
  assert.match(parse('park', park)[0].detail, /9.30 am/)
  assert.throws(() => parse('park', park.replace('Tuesday', 'Allday')))
  const html =
    '<section class="about"><h5>ANNOUNCEMENT</h5><p>Galleries temporarily closed for renovation:<br>Geology, Arts.</p></section>'
  assert.match(parse('museum-access', html)[0].detail, /Geology, Arts/)
  assert.deepEqual(parse('museum-access', html.replace('temporarily closed', 'reopened')), [])
  assert.throws(() => parse('museum-access', 'No access'))
})
test('Single flight, exponential backoff, stale bounds, independent recovery, 304 and disk restart', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'city-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  let at = now,
    calls = 0,
    body = [base]
  const source = { ...get('kalakshetra'), interval: 300000, limit: 600000, read: JSON.parse }
  const options = {
    directory,
    registry: [source],
    now: () => at,
    download: async (_, prior) => {
      calls++
      if (body === false) throw Error('offline')
      if (body === null) {
        assert.equal(prior.etag, 'v1')
        return { unchanged: true }
      }
      return { body: JSON.stringify(body), etag: 'v1' }
    },
  }
  const service = createRefresh(options)
  await Promise.all([service.refresh(), service.refresh(), service.refresh()])
  assert.equal(calls, 1)
  const first = service.snapshot().items[0]
  assert.equal(first.checked, now)
  assert.equal(validItem(first, now), true)
  assert.equal(validItem({ ...first, url: 'https://evil.example/' }, now), false)
  assert.equal(validItem(first, now + 600000), false)
  at += 300000
  body = null
  await service.refresh()
  assert.equal(service.snapshot().items[0].checked, at)
  body = false
  at += 300000
  await service.refresh()
  assert.equal(service.snapshot().items[0].stale, true)
  const restart = createRefresh(options)
  assert.deepEqual(restart.snapshot(), service.snapshot())
  at += 59999
  await restart.refresh()
  assert.equal(calls, 3)
  at++
  await restart.refresh()
  assert.equal(calls, 4)
  at += 119999
  await restart.refresh()
  assert.equal(calls, 4)
  at++
  body = [{ title: 'malformed' }]
  await restart.refresh()
  assert.equal(calls, 5)
  assert.equal(restart.snapshot().items[0].checked, now + 300000)
  at += 120000
  assert.equal(restart.snapshot().items.length, 0)
  at += 120000
  body = [{ ...base, start: '2028-12-16' }]
  await restart.refresh()
  assert.deepEqual(
    restart.snapshot().items.map((x) => x.start),
    ['2028-12-16'],
  )
  body = []
  at += source.interval
  await restart.refresh()
  assert.deepEqual(restart.snapshot().items, [])
  await writeFile(join(directory, source.id + '.json'), '{')
  assert.deepEqual(createRefresh(options).snapshot().items, [])
})
test('One inaccessible publisher does not block the others or resurrect a withdrawn listing', async () => {
  let at = now,
    online = false,
    rows = [base]
  const registry = ['kalakshetra', 'madras'].map((id) => ({ ...get(id), read: JSON.parse, interval: 60000 }))
  const service = createRefresh({
    now: () => at,
    registry,
    download: async (s) => {
      if (!online && s.id === 'madras') throw Error('down')
      return { body: JSON.stringify(s.id === 'madras' ? [base] : rows) }
    },
  })
  await service.refresh()
  assert.equal(service.snapshot().items.length, 1)
  at += 60000
  online = true
  rows = [{ ...base, status: 'cancelled' }]
  await service.refresh()
  assert.equal(service.snapshot().items.length, 0)
  at += 60000
  rows = []
  await service.refresh()
  assert.equal(service.snapshot().items.length, 0)
  at += 60000
  rows = [base]
  await service.refresh()
  assert.equal(service.snapshot().items.length, 1)
})
test('Robots, crawl delay, conditional requests, MIME and size bounds, Retry-After', async () => {
  let at = now,
    count = 0
  const source = get('kalakshetra')
  const request = async (url, opts) => {
    count++
    assert.equal(opts.redirect, 'error')
    if (url.endsWith('/robots.txt')) return new Response('User-agent: *\nDisallow: /private\nCrawl-delay: 3')
    assert.equal(opts.headers['If-None-Match'], 'tag')
    assert.equal(opts.headers['If-Modified-Since'], 'yesterday')
    assert.ok(opts.signal instanceof AbortSignal)
    assert.ok(at >= now + 3000)
    if (count === 2) return new Response(null, { status: 304 })
    if (count === 3) return new Response('bad')
    if (count === 4)
      return new Response('bad', { headers: { 'content-type': 'text/html', 'content-length': '5000000' } })
    return new Response(null, { status: 429, headers: { 'retry-after': '600' } })
  }
  const load = downloader({
    request,
    now: () => at,
    wait: async (ms) => {
      at += ms
    },
  })
  const prior = { etag: 'tag', modified: 'yesterday', checked: now }
  await assert.rejects(
    load({ ...source, url: new URL('/private/data', source.url).href }, prior),
    /Disallowed/,
  )
  assert.equal(count, 1)
  assert.ok((await load(source, prior)).unchanged)
  await assert.rejects(load(source, prior), /Invalid/)
  await assert.rejects(load(source, prior), /large/)
  await assert.rejects(load(source, prior), (e) => e.retry === at + 600000)
  await assert.rejects(load(source, prior), /cooldown/)
  assert.equal(count, 5)
})

test('News sitemap selects dated access headlines, never treating them as event dates', () => {
  const xml =
    '<urlset xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"><url><loc>https://mychennaicity.in/chennai-local-news/egmore</loc><news:news><news:title>Government Museum closed until 13 December 2028</news:title><news:publication_date>2028-12-11T15:00:00Z</news:publication_date></news:news></url></urlset>'
  const row = normalize(parse('city-news', xml)[0], get('city-news'), now)
  assert.equal(row.kind, 'report')
  assert.equal(row.place, 'museum')
  assert.equal(row.access, true)
  assert.throws(() => parse('city-news', xml.replace('mychennaicity.in', 'example.org')))
})
test('A secondary index dropping a listing does not erase an organizer announcement', () => {
  const main = event({ venue: 'Sri Krishna Sabha, Chennai' }, 'krishna')
  const directory = event({ venue: 'Sri Krishna Sabha, T Nagar' }, 'heritage')
  assert.deepEqual(combine([main, directory], now), [main])
  assert.deepEqual(combine([main, { ...directory, status: 'withdrawn' }], now), [main])
  assert.deepEqual(combine([{ ...main, status: 'withdrawn' }, directory], now), [])
})

test('A structured cancellation with only a permalink removes a listing even while RSS still advertises it', async () => {
  let at = now
  const url = 'https://mychennaicity.in/chennai-local-events/dance'
  let row = {
    '@type': 'Event',
    name: 'Dance',
    url,
    location: { name: 'Kalakshetra' },
    startDate: '2028-12-15T19:00',
    endDate: '2028-12-15T20:00',
  }
  const registry = ['city', 'rss'].map((id) => ({ ...get(id), interval: 60000 }))
  const service = createRefresh({
    registry,
    now: () => at,
    download: async (s) => ({
      body:
        s.id === 'city'
          ? '<script type="application/ld+json">' + JSON.stringify(row) + '</script>'
          : '<rss><channel><item><title>Dance</title><link>' +
            url +
            '</link><description>Kalakshetra · Chennai · 2028-12-15T13:30:00Z</description></item></channel></rss>',
    }),
  })
  await service.refresh()
  assert.equal(service.snapshot().items.length, 1)
  for (row of [
    { '@type': 'Event', url, eventStatus: 'https://schema.org/EventCancelled' },
    { '@type': 'ItemList', numberOfItems: 0, itemListElement: [] },
  ]) {
    at += 60000
    await service.refresh()
    assert.deepEqual(service.snapshot().items, [])
    assert.equal(service.snapshot().changes[0].status, 'cancelled')
    assert.ok(service.snapshot().publishers.every((p) => p.status === 'ok'))
  }
})

test('The production timer discovers programmes without visitors and stops cleanly', async (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setInterval'], now })
  let pulls = 0
  const service = createRefresh({
    registry: [{ ...get('kalakshetra'), interval: 60000 }],
    download: async () => ({
      body:
        ++pulls === 1
          ? '<main>No upcoming events</main>'
          : '<div><h2 class="entry-title">New performance</h2><div class="event-meta"><li>15 December 2028</li></div></div>',
    }),
  })
  const settle = () => new Promise((resolve) => setImmediate(resolve))
  service.start()
  service.start()
  await settle()
  assert.equal(pulls, 1)
  assert.deepEqual(service.snapshot().items, [])
  t.mock.timers.tick(30000)
  await settle()
  assert.equal(pulls, 1)
  t.mock.timers.tick(30000)
  await settle()
  assert.equal(pulls, 2)
  assert.equal(service.snapshot().items[0].title, 'New performance')
  service.stop()
  t.mock.timers.tick(60000)
  await settle()
  assert.equal(pulls, 2)
})

test('Relative headlines expire at midnight and confirmed reopening supersedes the older closure', () => {
  const outlet = get('district')
  const report = (title, published = '2028-12-11T23:50') =>
    normalize({ title, published, kind: 'report' }, outlet, now)
  assert.deepEqual(combine([report('Government Museum closed today')], now), [])
  assert.deepEqual(combine([report('Government Museum closed until 2028-12-11')], now), [])
  assert.deepEqual(combine([report('Government Museum closed on 11th December, 2028')], now), [])
  const before = report('Government Museum closed for repairs')
  const after = report('Government Museum has reopened', '2028-12-12')
  const other = report('Vandalur Zoo closed for repairs')
  assert.deepEqual(combine([before, after, other], now), [after, other])
})

test('RSS can discover new links after prolonged primary downtime without reviving known cancellations', async () => {
  let at = now
  const registry = ['city', 'rss'].map((id) => ({
    ...get(id),
    interval: 60000,
    limit: 120000,
    read: JSON.parse,
  }))
  const prior = { ...base, url: 'https://mychennaicity.in/chennai-local-events/prior' }
  const next = { ...base, title: 'New exhibition', url: 'https://mychennaicity.in/chennai-local-events/new' }
  const service = createRefresh({
    registry,
    now: () => at,
    download: async (s) => {
      if (s.id === 'rss') return { body: JSON.stringify([prior, next]) }
      if (at > now) throw Error('Unavailable')
      return { body: JSON.stringify([{ ...prior, status: 'cancelled' }]) }
    },
  })
  await service.refresh()
  assert.deepEqual(service.snapshot().items, [])
  at += 180000
  await service.refresh()
  assert.deepEqual(
    service.snapshot().items.map((r) => r.title),
    [next.title],
  )
})

test('Function instances share publisher checks and retry times without extending expiry', async () => {
  let at = now,
    calls = 0
  const cache = new Map()
  const source = { ...get('kalakshetra'), interval: 300000, limit: 600000, read: JSON.parse }
  const start = () =>
    createRefresh({
      registry: [source],
      getCache: () => cache,
      now: () => at,
      download: async () => {
        if (++calls > 1) throw Error('offline')
        return { body: JSON.stringify([base]) }
      },
    })
  const first = start()
  await first.refresh()
  const second = start()
  await second.refresh()
  assert.equal(calls, 1)
  assert.deepEqual(second.snapshot(), first.snapshot())
  at += source.interval
  await second.refresh()
  await first.refresh()
  assert.equal(calls, 2)
  assert.equal(first.snapshot().items[0].stale, true)
  assert.equal(first.snapshot().items[0].checked, now)
  at += source.interval
  assert.deepEqual(first.snapshot().items, [])
})
