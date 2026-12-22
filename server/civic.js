import { load } from 'cheerio/slim'
import { clean, sameSite } from './records.js'
import { range, clock } from './dates.js'
import { requireShape } from './programmes.js'

export function metro(json, source) {
  const html = JSON.parse(json)?.[0]?.content?.rendered
  requireShape(typeof html === 'string')
  const $ = load(html),
    rows = []
  let valid = 0
  for (const el of $('tr').get()) {
    const row = $(el),
      title = clean(row.find('.column-2').text())
    const published = range(clean(row.find('.column-1').text()))?.start
    if (!published || !title) continue
    valid++
    if (
      !/train service|priority seating|passenger (?:service|facility|restroom)|train timing|train operation|metro rail trip|frequency|ticket|schedule|disruption|diversion|extended|closure|inauguration|commencement of service/i.test(
        title,
      )
    )
      continue
    const link = row.find('.column-3 a').attr('href')
    const url = sameSite(link, source.url) || 'https://chennaimetrorail.org/press-release/'
    rows.push({ kind: 'metro', title, published, url })
  }
  requireShape(valid)
  return rows
}
export function localNews(json, source) {
  const items = JSON.parse(json)
  requireShape(Array.isArray(items))
  const rows = items.flatMap((item) => {
    const url = sameSite(item?.link, source.url)
    if (!url || !item?.date_gmt || typeof item.title?.rendered !== 'string') return []
    return [
      { kind: 'report', url, title: load(item.title.rendered).root().text(), published: item.date_gmt + 'Z' },
    ]
  })
  requireShape(!items.length || rows.length)
  return rows
}
export function corporation(html, source) {
  const $ = load(html),
    rows = []
  for (const node of $('li a[href^="/news/news_"]').get()) {
    const path = $(node).attr('href')
    const match = /^\/news\/news_(20\d\d)(\d\d)(\d\d)_\d+\.pdf$/i.exec(path)
    const title = clean($(node).closest('li').find('p').first().text())
    if (!match || !title) continue
    rows.push({ kind: 'report', title, published: match.slice(1).join('-'), url: sameSite(path, source.url) })
  }
  requireShape(rows.length)
  return rows
}
export function district(html, source) {
  const $ = load(html),
    rows = []
  let valid = 0
  for (const el of $('.pressRelease-content').get()) {
    const card = $(el),
      title = clean(card.find('h2').text())
    const published = range(clean(card.find('.uppercase').text()).replace(/^Published on:\s*/i, ''))?.start
    const url = sameSite(card.find('a.btn-gov').attr('href'), source.url)
    if (!title || !published || !url) continue
    valid++
    if (
      /\brain\b|flood|transport|traffic|advisory|festival|tourism|cultural|exhibition|museum|holiday|closure|closed|diversion|beach|restriction|reopen|public safety|cyclone|park\b/i.test(
        title,
      )
    )
      rows.push({ kind: 'report', published, url, title })
  }
  requireShape(valid)
  return rows
}
export function museumEvents(html, source) {
  const $ = load(html),
    rows = []
  let valid = 0
  for (const el of $('p.events').get()) {
    const dates = range(clean($(el).text()))
    const title = clean($(el).next('.inner_banner_title').text())
    if (!title || !dates) continue
    valid++
    if (
      /exhibition|workshop|celebration|lecture|festival|competition|tour|performance|walk/i.test(title) &&
      !/inaugurated|was held/i.test(title)
    )
      rows.push({
        ...dates,
        title,
        venue: source.name,
        organizer: source.name,
        location: 'Egmore',
        place: 'museum',
      })
  }
  requireShape(valid)
  return rows
}
export function museumAccess(html) {
  const $ = load(html)
  const section = $('.about h5')
    .filter((_, e) => /^announcement$/i.test(clean($(e).text())))
    .next('p')
  // An undated gallery notice is a pointer for verification, never a claim
  // that the entire museum is closed or a prediction about reopening.
  requireShape(section.length || ($('.about').length && /Government Museum/i.test($('title').text())))
  if (!/temporarily closed/i.test(section.text())) return []
  const galleries = clean(
    section
      .text()
      .split(/temporarily closed[^:]*:/i)[1]
      ?.split(/\.|\n\s*\n/)[0],
  )
  requireShape(galleries && galleries.length < 200)
  return [
    {
      kind: 'notice',
      place: 'museum',
      title: 'Government Museum',
      detail:
        'Undated renovation notice lists these galleries for closure. Confirm access before travelling. ' +
        galleries,
      detailTa:
        'தேதியில்லாத சீரமைப்பு அறிவிப்பில் இந்தக் காட்சியகங்கள் குறிப்பிடப்பட்டுள்ளன. செல்லும் முன் அனுமதியை உறுதிப்படுத்துங்கள். ' +
        galleries,
    },
  ]
}
export function admission(html) {
  const $ = load(html)
  const fees = $('h3')
    .filter((_, h) => /entrance fee\s*-\s*chennai museum/i.test($(h).text()))
    .closest('.row')
  const price = (type) => {
    const table = fees
      .find('h5')
      .filter((_, e) => type.test(clean($(e).text())))
      .first()
      .next('table')
    return clean(
      table
        .find('tr')
        .filter((_, r) => /^adult$/i.test(clean($(r).find('td').first().text())))
        .find('td')
        .last()
        .text(),
    ).match(/^Rs\.?\s*(\d{1,5})\s*\/?-?$/i)?.[1]
  }
  const indian = price(/^Indian$/i),
    foreign = price(/^Foreigners$/i)
  const holidays = clean($('.tempo strong').text())
    .match(/holidays\s*:\s*([^()]+?)(?:\s*\(|, For District|$)/i)?.[1]
    ?.replace(/\s*-$/, '')
  requireShape(indian && foreign && holidays)
  return [
    {
      kind: 'venue',
      place: 'museum',
      title: 'Government Museum',
      detail:
        'Adult entry · Indian visitors ₹' +
        indian +
        ' · foreign visitors ₹' +
        foreign +
        '. Holidays · ' +
        holidays,
      detailTa: 'பெரியவர்கள் · இந்தியர்கள் ₹' + indian + ' · வெளிநாட்டவர் ₹' + foreign + '. விடுமுறை · ' + holidays,
    },
  ]
}
function openingSpan(value) {
  const [start, end, extra] = value.split(/[-–]/)
  const a = clock(start),
    b = clock(end)
  return !extra && a && b && a < b
}
function hours(html, place, title, pattern) {
  const $ = load(html)
  $('script,style,noscript').remove()
  $('br').replaceWith(' ')
  const [, span, holiday] = clean($('body').text()).match(pattern) || []
  requireShape(span && openingSpan(span) && /^(?:mon|tues|wednes|thurs|fri|satur|sun)days?$/i.test(holiday))
  return [
    {
      kind: 'venue',
      place,
      title,
      detail: 'Usual hours · ' + span + ' · Closed ' + holiday,
      detailTa: 'வழக்கமான நேரம் · ' + span + ' · விடுமுறை ' + holiday,
    },
  ]
}
export function park(html) {
  return hours(
    html,
    'guindy',
    'Guindy Children’s Park',
    /Timings\s*(\d{1,2}[.:]\d\d\s*am\s*[-–]\s*\d{1,2}[.:]\d\d\s*pm)\s*([a-z]+day)\s*[-–]\s*closed/i,
  )
}
export function croc(html) {
  const rows = hours(
    html,
    'croc',
    'Madras Crocodile Bank',
    /opening hours:\s*(\d{1,2}[.:]\d\d\s*am\s*[-–]\s*\d{1,2}[.:]\d\d\s*pm)\s*\*?\s*Holidays\s*:\s*(?:all )?([a-z]+days?)/i,
  )
  const $ = load(html)
  const adult = clean(
    $('.ticket-title')
      .filter((_, e) => /^Adult Ticket$/i.test(clean($(e).text())))
      .next('.ticket-price')
      .text(),
  ).match(/^Rs\.?\s*(\d{1,5})$/)?.[1]
  if (adult) {
    rows[0].detail += ' · Adults ₹' + adult
    rows[0].detailTa += ' · பெரியவர்கள் ₹' + adult
  }
  return rows
}
export function zoo(html) {
  const $ = load(html)
  const hours = new Map()
  for (const el of $('table tr').get()) {
    const cells = $(el).find('th,td')
    const key = clean(cells.first().text())
    if (!/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)$/i.test(key)) continue
    const value = clean(cells.last().text())
    const weekday = key[0].toUpperCase() + key.slice(1).toLowerCase()
    requireShape(!hours.has(weekday) && (/^closed$/i.test(value) || openingSpan(value)))
    hours.set(weekday, value)
  }
  requireShape(hours.size === 7)
  const spans = new Set(hours.values())
  const detail = Array.from(
    spans,
    (value) =>
      [...hours]
        .filter(([, v]) => v === value)
        .map(([d]) => d.slice(0, 3))
        .join(', ') +
      ' · ' +
      value,
  ).join(' / ')
  return [
    {
      kind: 'venue',
      place: 'zoo',
      title: 'Arignar Anna Zoological Park',
      detail: 'Usual hours · ' + detail,
      detailTa: 'வழக்கமான நேரம் · ' + detail,
    },
  ]
}

export function newsMap(xml, source) {
  requireShape(/<\/urlset>\s*$/.test(xml) && !/<!(?:DOCTYPE|ENTITY)/i.test(xml))
  const $ = load(xml, { xml: true })
  let valid = 0
  const rows = []
  for (const el of $('urlset > url').get()) {
    const node = $(el)
    const url = sameSite(node.find('loc').text(), source.url)
    const title = clean(node.find('news\\:title').text())
    const published = clean(node.find('news\\:publication_date').text())
    if (!title || !published || !url || !new URL(url).pathname.startsWith('/chennai-local-news/')) continue
    valid++
    if (
      /closure|access|closed|diversion|reopen|flood|traffic|museum|train service|beach|park\b|zoo\b|தடை|போக்குவரத்து|மூட/i.test(
        title,
      )
    )
      rows.push({ kind: 'report', title, published, url })
  }
  requireShape(valid || ($('urlset').length && !$('url').length))
  return rows
}
