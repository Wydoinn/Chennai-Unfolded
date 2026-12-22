// Fixed public resources only. Priority follows registry order. A visitor
// cannot supply a URL, selector, account, or upstream query parameter.
function source(id, name, url, read, minutes, hours, format = 'html') {
  return { id, name, url, read, interval: minutes * 60000, limit: hours * 3600000, format }
}
const museum = 'https://govtmuseumchennai.org/'
const city = 'https://mychennaicity.in/chennai-local-events'
export const publishers = [
  source(
    'kalakshetra',
    'Kalakshetra Foundation',
    'https://kalakshetra.in/others/programs-events/',
    'kalakshetra',
    180,
    36,
  ),
  source(
    'bhavan',
    'Bharatiya Vidya Bhavan',
    'https://www.bhavanschennai.org/events_news.php',
    'bhavan',
    240,
    36,
  ),
  source('krishna', 'Krishna Gana Sabha', 'https://krishnaganasabha.com/home', 'krishna', 180, 36),
  source('madras', 'Madras Day', 'https://themadrasday.in/feed/', 'madrasDay', 120, 24, 'xml'),
  source('museum-events', 'Government Museum', museum + 'events', 'museumEvents', 240, 36),
  source('museum-access', 'Government Museum', museum, 'museumAccess', 60, 6),
  source('admission', 'Government Museum', museum + 'online-booking', 'admission', 720, 48),
  source(
    'park',
    'Chennai Wildlife Division',
    'https://www.wlwchennai.tn.gov.in/guindy_children_park.html',
    'park',
    720,
    48,
  ),
  source('croc', 'Madras Crocodile Bank', 'https://madrascrocodilebank.org/visit_us', 'croc', 720, 48),
  source('zoo', 'Arignar Anna Zoological Park', 'https://aazp.in/zoo-timings/', 'zoo', 720, 48),
  source(
    'metro',
    'Chennai Metro Rail',
    'https://chennaimetrorail.org/wp-json/wp/v2/posts?slug=press-release&_fields=content',
    'metro',
    30,
    6,
    'json',
  ),
  source(
    'gcc',
    'Greater Chennai Corporation',
    'https://chennaicorporation.gov.in/gcc/',
    'corporation',
    60,
    6,
  ),
  source('district', 'Chennai District', 'https://chennai.nic.in/category/press-release/', 'district', 60, 6),
  source(
    'local',
    'Mylapore Times',
    'https://www.mylaporetimes.com/wp-json/wp/v2/posts?categories=4,20&per_page=6&_fields=date_gmt,title,link',
    'localNews',
    60,
    12,
    'json',
  ),
  source(
    'heritage',
    'Indian Heritage',
    'https://www.indian-heritage.org/musicseason/sch.html',
    'heritage',
    240,
    36,
  ),
  source(
    'december',
    'Chennai December Season',
    'https://www.chennaidecemberseason.com/',
    'december',
    180,
    24,
  ),
  // The full event index can take over ten seconds to respond.
  { ...source('city', 'mychennaicity.in', city, 'structured', 60, 12), timeoutMs: 18000 },
  source('rss', 'mychennaicity.in', city + '/feed.xml', 'cityRSS', 90, 12, 'xml'),
  source(
    'city-news',
    'mychennaicity.in',
    'https://mychennaicity.in/news-sitemap.xml',
    'newsMap',
    60,
    6,
    'xml',
  ),
]
