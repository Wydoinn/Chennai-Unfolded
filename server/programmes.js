import { load } from 'cheerio/slim'
import { clean, sameSite } from './records.js'
import { clock, range, instant, localDate, localTime } from './dates.js'

export function requireShape(condition) {
  if (!condition) throw Error('Unrecognized publisher format')
}
const money = (offer) =>
  offer?.priceCurrency === 'INR' && /^\d{1,6}(?:\.\d{1,2})?$/.test(String(offer.price))
    ? '₹' + offer.price
    : ''
const localURL = (link, url) => {
  const target = sameSite(link, url)
  return target && /^\/chennai-local-events\/[\w-]+\/?$/.test(new URL(target).pathname) ? target : null
}
export function structured(html, source) {
  const $ = load(html)
  const rows = []
  let empty = false
  function visit(node, depth = 0) {
    if (!node || typeof node !== 'object' || depth > 10) return
    if (Array.isArray(node)) {
      for (const child of node) visit(child, depth + 1)
      return
    }
    if (node['@type'] === 'ItemList' && node.numberOfItems === 0 && node.itemListElement?.length === 0)
      empty = true
    for (const key of ['@graph', 'itemListElement', 'item', 'mainEntity', 'subEvent'])
      visit(node[key], depth + 1)
    const type = [node['@type']].flat().find((t) => typeof t === 'string' && /Event$/.test(t))
    if (!type) return
    const location = node.location,
      address = location?.address
    const url = localURL(node.url, source.url)
    if (
      !url ||
      (address?.addressCountry && address.addressCountry !== 'IN') ||
      (address?.addressRegion && address.addressRegion !== 'Tamil Nadu')
    )
      return
    if (/OnlineEventAttendanceMode/.test(node.eventAttendanceMode)) return
    let start = node.startDate,
      end = node.endDate
    // This calendar encodes all-day entries as 00:00 … 23:59 IST.
    if (
      Number.isFinite(instant(start)) &&
      Number.isFinite(instant(end)) &&
      localTime(instant(start)) === '00:00' &&
      localTime(instant(end)) === '23:59'
    ) {
      start = localDate(instant(start))
      end = localDate(instant(end))
    }
    rows.push({
      title: node.name,
      url,
      start,
      end,
      type,
      previous: node.previousStartDate,
      status: node.eventStatus,
      published: node.datePublished,
      organizer: node.organizer?.name,
      venue: location?.name,
      location: address?.addressLocality,
      tickets: node.isAccessibleForFree === true ? 'Free' : money(node.offers),
    })
  }
  for (const e of $('script[type="application/ld+json"]').get()) {
    try {
      visit(JSON.parse($(e).text()))
    } catch {
      /* unrelated structured data */
    }
  }
  requireShape(rows.length || empty)
  return rows
}
function rss(xml) {
  requireShape(/<rss\b/i.test(xml) && /<\/rss>\s*$/i.test(xml) && !/<!(?:DOCTYPE|ENTITY)/i.test(xml))
  const $ = load(xml, { xml: true })
  requireShape($('rss > channel').length === 1 && $('item').length === (xml.match(/<\/item>/g) || []).length)
  return $('channel > item')
    .slice(0, 500)
    .get()
    .map((item) => {
      const field = (s) => clean($(item).children(s).first().text())
      const pub = field('pubDate')
      const stamp = /\b(?:GMT|[+-]\d{4})$/.test(pub) ? Date.parse(pub) : NaN
      return {
        title: field('title'),
        url: field('link'),
        description: field('description'),
        published: Number.isFinite(stamp) ? new Date(stamp).toISOString() : null,
      }
    })
}
export function cityRSS(xml, source) {
  const items = rss(xml)
  const rows = []
  for (const item of items) {
    const parts = item.description.split(' · '),
      start = parts.pop()
    const url = localURL(item.url, source.url)
    if (!url || !start.endsWith('Z') || !parts[0]) continue
    // The feed uses event start as pubDate even for future events.
    rows.push({ ...item, url, start, venue: parts[0], location: parts[1], published: null })
  }
  requireShape(!items.length || rows.length)
  return rows
}
export function madrasDay(xml, source) {
  const items = rss(xml)
  const rows = []
  for (const item of items) {
    const body = clean(load(item.description).root().text())
    const match = /^(\d{1,2} [a-z]+ 20\d\d)\s*\|\s*([^|]*?)\s+Venue:\s*([^|]+)$/i.exec(body)
    if (!match || !sameSite(item.url, source.url)) continue
    const dates = range(match[1])
    const [a, b] = match[2].split(/[–-]/)
    const startTime = clock(a) || clock(a + ' ' + (b?.match(/[ap]m$/i)?.[0] || ''))
    const endTime = clock(b)
    const venue = match[3].split(/,| No\.| \d| \[…/)[0]
    if (!dates || !venue || !startTime) continue
    rows.push({
      ...item,
      venue,
      season: true,
      start: dates.start + 'T' + startTime,
      end: endTime ? dates.end + 'T' + endTime : dates.end,
    })
  }
  return rows
}

export function kalakshetra(html, source) {
  const $ = load(html)
  const rows = []
  for (const node of $('.event-meta').get()) {
    const title = clean($(node).parent().find('.entry-title').first().text()).replace(
      /\s*[-–]\s*now open for booking$/i,
      '',
    )
    const [date, time] = $(node)
      .find('li')
      .map((_, li) => clean($(li).text()))
      .get()
    const dates = range(date)
    if (!dates || !title) continue
    const hour = clock(time?.replace(/^time\s*[-:]\s*/i, ''))
    rows.push({
      ...dates,
      title,
      start: dates.start + (hour ? 'T' + hour : ''),
      place: 'dance',
      venue: 'Kalakshetra Foundation',
      location: 'Thiruvanmiyur',
      organizer: source.name,
    })
  }
  requireShape(rows.length || /no upcoming (?:events|programmes)/i.test($('main').text()))
  return rows
}
export function bhavan(html, source) {
  const $ = load(html)
  const rows = []
  for (const node of $('.modal-content').get()) {
    const body = $(node)
    const title = clean(body.find('.modal-title').text())
    if (!/programme schedule/i.test(title)) continue
    const url = sameSite(body.find('a[href$=".pdf"]').attr('href'), source.url)
    // Only the publisher's explicit schedule captions, never poster filenames.
    const spans = body
      .find('img[alt]')
      .map((_, e) =>
        range(
          $(e)
            .attr('alt')
            .replace(/^(?:.*\s[-–\u2014]\s+)?programme schedule\s+/i, ''),
        ),
      )
      .get()
    let last
    for (const dates of spans) {
      if (last && instant(dates.start) === instant(last.end) + 86400000) last.end = dates.end
      else
        rows.push({
          ...dates,
          url,
          title: title.replace(/\s*[-–]\s*programme schedule/i, ''),
          venue: source.name,
          organizer: source.name,
          location: 'Mylapore',
          season: true,
        })
      last = rows.at(-1)
    }
  }
  requireShape(rows.length)
  return rows
}
export function krishna(html, source) {
  const $ = load(html)
  const rows = []
  for (const el of $('[class$="-dates"]').get()) {
    const body = $(el).parent()
    const dates = range(
      clean(
        $(el)
          .text()
          .replace(/(\d)to\b/, '$1 to'),
      ),
    )
    const title =
      body.find('img[class$="-title"]').first().attr('alt') ||
      clean(body.find('[class$="-event-title"]').first().text())
    if (!title || !dates) continue
    rows.push({
      ...dates,
      title,
      organizer: source.name,
      venue: source.name,
      location: 'T. Nagar',
      season: true,
    })
  }
  requireShape(rows.length)
  return rows
}
// Read the independent season directory's Chennai section only. Resolve each
// schedule link from the dated line that precedes it, without fetching it.
export function heritage(html) {
  const $ = load(html)
  const rows = []
  const body = $('body')
    .html()
    ?.split(/<a name="Other"/i)[0]
  requireShape(body && /schedule for/i.test(body))
  const lines = body.split(/<br\s*\/?>/i)
  let pending
  for (const line of lines) {
    const doc = load(line)
    const text = clean(doc.root().text())
    if (doc('img[src*="blt"]').length) pending = null
    if (!text) continue
    const match = /^(.{3,120}?)\s*\(([^()]{5,60})\)$/.exec(text)
    if (match && /20\d\d/.test(match[2])) {
      const dates = range(match[2])
      pending = dates ? { title: match[1], dates, remaining: 4 } : null
      continue
    }
    if (!pending || pending.remaining-- <= 0) continue
    const link = doc('a[href]').first().attr('href')
    if (/^https:\/\/musicacademymadras\.in\/[a-z0-9-]+\/?$/i.test(link)) {
      rows.push({
        ...pending.dates,
        title: pending.title,
        officialUrl: link,
        place: 'music',
        venue: 'The Music Academy Madras',
        organizer: 'The Music Academy Madras',
        location: 'Royapettah',
        season: true,
      })
      pending = null
      continue
    }
    // Use only an explicit nearby venue within the same listing. Skip
    // multi-venue descriptions, unrelated cities and organizer duplicates.
    if (!/^venue:/i.test(text)) continue
    const venue = text.replace(/^venue:\s*/i, '')
    if (
      !/�|inauguration|krishna gana sabha|kalakshetra|bhavan.s pottipati/i.test(venue) &&
      /\b(?:Chennai|Egmore|Mylapore|Alwarpet|T\. Nagar|Taramani|Adyar|Thiruvanmiyur|Velachery)\b/i.test(venue)
    ) {
      rows.push({ ...pending.dates, title: pending.title, venue, season: true })
    }
    pending = null
  }
  requireShape(rows.length)
  return rows
}
export function december(html, source) {
  const $ = load(html),
    rows = []
  requireShape($('.post .post-body').length)
  for (const node of $('.post').get()) {
    const post = $(node),
      body = post.find('.post-body')
    body.find('br').replaceWith('\n')
    body.find('p,div').append('\n')
    const lines = body.text().split('\n').map(clean).filter(Boolean)
    const span = lines
      .join(' ')
      .match(
        /\bfrom ((?:[a-z]+ \d{1,2}(?:, 20\d\d)?|\d{1,2} [a-z]+ 20\d\d) (?:to|[-–]) (?:[a-z]+ )?\d{1,2}(?: [a-z]+)?,? 20\d\d)\b/i,
      )
    const dates = span && range(span[1])
    const venue = lines.find((s) => /^(venue\s*:|at )/i.test(s))?.replace(/^(venue\s*:|at )\s*/i, '')
    const url = sameSite(post.find('.timestamp-link').attr('href'), source.url)
    if (!dates || !venue || !url || !/chennai/i.test(venue)) continue
    rows.push({
      ...dates,
      title: clean(post.find('.post-title').text()),
      venue,
      url,
      season: true,
      published: post.find('.published').attr('title'),
    })
  }
  return rows
}
