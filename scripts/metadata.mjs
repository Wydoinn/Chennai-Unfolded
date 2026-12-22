import { guides } from '../src/catalog/guides.js'
import { writeFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { places } from '../src/catalog/content.js'
import { escapeHTML as esc } from '../src/shared/core.js'
export function metadata(dir, env = process.env) {
  const productionHost = env.VERCEL_ENV === 'production' && env.VERCEL_PROJECT_PRODUCTION_URL
  const origin = env.SITE_URL || (productionHost && 'https://' + productionHost + '/')
  const base = origin ? new URL(origin) : null
  if (
    base &&
    (base.protocol !== 'https:' ||
      base.username ||
      base.password ||
      base.search ||
      base.hash ||
      !base.pathname.endsWith('/'))
  )
    throw Error('SITE_URL must be a public HTTPS directory, ending with /')
  const url = (path) => (base ? new URL(path, base).href : './' + path)
  const out = (file, text) => writeFileSync(resolve(dir, file), text)
  const list = places
    .map(
      (p) =>
        '<li><a href="./?view=atlas&amp;story=' +
        p.id +
        '">' +
        esc(p.en.name) +
        ' · <span lang="ta">' +
        esc(p.ta.name) +
        '</span></a><p>' +
        esc(p.en.story) +
        '</p><p lang="ta">' +
        esc(p.ta.story) +
        '</p></li>',
    )
    .join('')
  const head = '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
  out(
    'places.html',
    '<!doctype html><html lang="en"><head>' +
      head +
      '<title>Place index - Chennai Unfolded</title></head><body><main><h1>Chennai Unfolded · இடங்கள்</h1><ol>' +
      list +
      '</ol></main></body></html>',
  )
  let html = readFileSync(resolve(dir, 'index.html'), 'utf8')
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Chennai Unfolded',
    inLanguage: ['en', 'ta'],
    ...(base ? { url: base.href } : {}),
  }
  html = html.replace(
    '</head>',
    '<script type="application/ld+json">' + JSON.stringify(schema) + '</script></head>',
  )
  if (base) {
    html = html.replace('./images/art/marina.webp', url('images/art/marina.webp'))
    const routes = [
      '',
      'places.html',
      '?view=map',
      '?view=atlas',
      '?view=history',
      ...guides.map((g) => '?view=walk&guide=' + g.image),
      ...places.map((p) => '?view=atlas&story=' + p.id),
    ]
    out(
      'sitemap.xml',
      '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        routes.map((r) => '<url><loc>' + esc(url(r)) + '</loc></url>').join('') +
        '</urlset>',
    )
    out('robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + url('sitemap.xml') + '\n')
  }
  out('index.html', html)
}
