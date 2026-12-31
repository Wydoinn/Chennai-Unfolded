import { imageLabel } from '../src/catalog/image-labels.js'
import { areas, around } from '../src/catalog/neighbourhoods.js'
import { guides, collections, photoTrails } from '../src/catalog/guides.js'
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { hours, trait, schedules, practical, stationDetails, stationChecked } from '../src/catalog/visits.js'
import { places, byId } from '../src/catalog/content.js'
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
  // One static page per place, so crawlers get content without running the app.
  mkdirSync(resolve(dir, 'place'), { recursive: true })
  out(
    'place/place.css',
    readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8') +
      'body{margin:0;background:var(--paper);color:var(--ink);font:1.0625rem/1.65 Inter,"Noto Sans Tamil",system-ui,sans-serif}' +
      'main{max-width:42rem;margin:auto;padding:1.5rem;overflow-wrap:anywhere}main img{display:block;width:100%;height:auto}h1,h2{font-family:"Source Serif 4",Georgia,serif;line-height:1.25}' +
      'h1{font-size:2.25rem;margin:1.5rem 0 0}a{color:var(--accent)}a:focus-visible{outline:3px solid;outline-offset:3px}' +
      'nav ol{display:flex;flex-wrap:wrap;gap:.5rem;list-style:none;margin:0;padding:0;font-size:.875rem}' +
      'nav li+li::before{content:"/";margin-right:.5rem;color:var(--soft)}.area{color:var(--soft);margin:.25rem 0 1.5rem}' +
      'section{border-top:1px solid var(--line);margin-top:2rem}' +
      '.open{display:inline-block;background:var(--ink);color:var(--paper);border-radius:2rem;padding:.75rem 1.25rem;text-decoration:none}',
  )
  // Neighbourhood pages use catalog data only; station distances are straight-line.
  mkdirSync(resolve(dir, 'area'), { recursive: true })
  const slug = Object.fromEntries(areas.map((a) => [a.name, a.id]))
  mkdirSync(resolve(dir, 'collection'), { recursive: true })
  function social(page, title, desc, p) {
    const image = p?.photo ? 'images/places/atlas-' + p.id + '.webp' : 'images/art/marina.webp'
    const fields = {
      title,
      description: desc,
      locale: 'en_IN',
      'locale:alternate': 'ta_IN',
      type: 'article',
      ...(base
        ? {
            url: url(page),
            image: url(image),
            'image:alt': image.includes('/art/')
              ? 'Illustrated Chennai waterfront'
              : [imageLabel(p.photo)?.[0], p.en.alt || p.en.name].filter(Boolean).join(' · '),
          }
        : {}),
    }
    return Object.entries(fields)
      .map(([k, v]) => `<meta property="og:${k}" content="${esc(v)}">`)
      .join('')
  }
  const areaLinks = (rows) =>
    rows
      .map((a) => `<a href="../area/${a.id}.html">${esc(a.name)} · <span lang="ta">${esc(a.ta)}</span></a>`)
      .join(' · ')
  const trailLinks = Object.entries(collections)
    .map(
      ([id, c]) =>
        `<a href="./collection/${id}.html">${esc(c.name[0])} · <span lang="ta">${esc(c.name[1])}</span></a>`,
    )
    .join(' · ')
  const pageList = (rows) =>
    rows
      .map(
        ({ p, km }) =>
          `<li><a href="../place/${p.id}.html">${esc(p.en.name)} · <span lang="ta">${esc(p.ta.name)}</span></a>${km == null ? '' : ' · ' + km.toFixed(1) + ' km'}</li>`,
      )
      .join('')
  function directory(kind, id, title, tamil, story, here, route, extra = '') {
    const page = kind + '/' + id + '.html'
    const heading = title + (kind === 'area' ? ' neighbourhood guide' : ' collection')
    const summary = heading + '. ' + story[0]
    const ref = kind === 'area' ? areas.find((a) => a.id === id).source : collections[id].source
    const cover = here.find((p) => p.photo && !imageLabel(p.photo)) || here[0]
    const nav = base
      ? {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: ['Chennai Unfolded', 'All places', title].map((name, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name,
            item: url(['', 'places.html', page][i]),
          })),
        }
      : null
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: title,
      alternateName: tamil,
      inLanguage: ['en', 'ta'],
      description: story[0],
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: here.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: p.en.name,
          ...(base ? { url: url('place/' + p.id + '.html') } : {}),
        })),
      },
    }
    out(
      page,
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(heading)} - Chennai Unfolded</title><meta name="description" content="${esc(summary)}">${social(page, heading, summary, cover)}${base ? ' <link rel="canonical" href="' + esc(url(page)) + '">' : ''}<script src="../appearance.js"></script><link rel="stylesheet" href="../place/place.css"><script type="application/ld+json">${JSON.stringify([schema, nav].filter(Boolean)).replaceAll('<', '\\u003c')}</script></head><body><main>
    <nav aria-label="Breadcrumb"><ol><li><a href="../">Chennai Unfolded</a></li><li><a href="../places.html">All places</a></li><li aria-current="page">${esc(title)}</li></ol></nav>
    <h1>${esc(title)}</h1><p lang="ta">${esc(tamil)}</p>${photo(cover)}
    <p>${esc(story[0])} ${ref ? '<a href="' + esc(ref) + '">Source</a>' : ''}</p><p lang="ta">${esc(story[1])}</p>
    <a class="open" href="../?view=map&amp;overview=1&amp;pins=${here.map((p) => p.id).join(',')}">Explore map · வரைபடம்</a>
    <h2>Places · இடங்கள்</h2><ol>${pageList(here.map((p) => ({ p })))}</ol>
    ${route.length > 1 ? `<h2>Suggested sequence · பயண வரிசை</h2><ol>${pageList(route.map((key) => ({ p: byId.get(key) })))}</ol><a class="open" href="../?view=plan&amp;days=${route.join(',')}">Check travel times · பயண நேரம்</a>` : ''}
    ${extra}<p><a href="../?view=atlas&amp;${kind === 'area' ? 'district' : 'collection'}=${id}">Open in Discover · மேலும்</a></p></main></body></html>`,
    )
  }
  function photo(p) {
    if (!p?.photo) return ''
    const f = p.photo
    const label = imageLabel(f)
    const caption = label
      ? `${label[0]}${f.context ? ' · ' + esc(p.en.alt) : ''}<br><span lang="ta">${label[1]} · ${esc(p.ta.alt || p.ta.name)}</span><br>`
      : ''
    const credit = f.artificial
      ? 'Chennai Unfolded'
      : `<a href="${esc(f.source)}">${esc(f.author)}</a> · <a href="${esc(f.licenseUrl)}">${esc(f.license)}</a> · resized WebP`
    const full = `../images/places/atlas-${p.id}.webp`
    return `<img width="${f.width}" height="${f.height}" src="${full}" srcset="../images/thumbs/${p.id}.webp 480w, ${full} ${f.width}w" sizes="(max-width: 720px) calc(100vw - 3rem), 672px" alt="${esc(p.en.alt || p.en.name)}"><small>${caption}${credit}</small>`
  }
  for (const a of areas) {
    const { transit, local, neighbours } = around(a)
    directory(
      'area',
      a.id,
      a.name,
      a.ta,
      a.story,
      a.here,
      a.route,
      `<section><h2>Nearby transport · போக்குவரத்து</h2><p>From ${esc(a.here[0].en.name)} · straight-line distances · நேர்கோட்டுத் தொலைவு</p><ul>${pageList(transit)}</ul>
    ${local.length ? '<h2>Food, shopping & green space · அருகிலுள்ள இடங்கள்</h2><ul>' + pageList(local) + '</ul>' : ''}
    ${neighbours.length ? '<h2>Nearby neighbourhoods · அருகிலுள்ள பகுதிகள்</h2>' + areaLinks(neighbours) : ''}</section>`,
    )
  }
  for (const [id, c] of Object.entries(collections))
    directory(
      'collection',
      id,
      ...c.name,
      c.story,
      c.ids.map((id) => byId.get(id)),
      c.ids.filter((id) => !trait(byId.get(id), 'context')).slice(0, 5),
      photoTrails.includes(id)
        ? '<h2>Photography trails · புகைப்பட வழித்தடங்கள்</h2><ul>' +
            photoTrails
              .filter((k) => k !== id)
              .map(
                (k) =>
                  `<li><a href="./${k}.html">${esc(collections[k].name[0])} · <span lang="ta">${esc(collections[k].name[1])}</span></a></li>`,
              )
              .join('') +
            '</ul>'
        : '',
    )
  for (const p of places) {
    const page = 'place/' + p.id + '.html'
    const f = practical[p.id] || {}
    const address = f.address || p.address
    const station = stationDetails(p.id)
    const details = [
      station && esc(station[0]) + ' <a href="' + esc(p.url) + '">CMRL</a> (' + stationChecked + ')',
      station && '<span lang="ta">' + esc(station[1]) + '</span>',
      address && esc(address),
      f.phone && esc(f.phone),
      f.adult != null && 'Adult admission · <span lang="ta">பெரியவர் கட்டணம்</span> ₹' + f.adult,
      f.note && esc(f.note[0]),
      f.note && '<span lang="ta">' + esc(f.note[1]) + '</span>',
      f.source &&
        '<a href="' + esc(f.source) + '">Visitor information · பயணத் தகவல்</a> (' + esc(f.checked) + ')',
      f.facilities && '<a href="' + esc(f.facilities) + '">Facilities · வசதிகள்</a>',
    ].filter(Boolean)
    const data = {
      '@context': 'https://schema.org',
      '@type': 'Place',
      name: p.en.name,
      alternateName: p.ta.name,
      description: p.en.story,
      ...(address ? { address } : {}),
      ...(f.phone ? { telephone: f.phone } : {}),
      ...(base && p.photo && !imageLabel(p.photo)
        ? { image: url('images/places/atlas-' + p.id + '.webp') }
        : {}),
      geo: { '@type': 'GeoCoordinates', longitude: p.coordinates[0], latitude: p.coordinates[1] },
      ...(base ? { url: url(page) } : {}),
    }
    const crumbs = base && {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        ['Chennai Unfolded', url('')],
        ['All places', url('places.html')],
        [p.en.name, url(page)],
      ].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
    }
    out(
      page,
      '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
        esc(p.en.name) +
        ' - Chennai Unfolded</title><meta name="description" content="' +
        esc(p.en.story) +
        '">' +
        social(page, p.en.name, p.en.story, p) +
        (base ? '<link rel="canonical" href="' + esc(url(page)) + '">' : '') +
        '<script type="application/ld+json">' +
        JSON.stringify(data).replaceAll('<', '\\u003c') +
        '</script>' +
        (crumbs
          ? '<script type="application/ld+json">' +
            JSON.stringify(crumbs).replaceAll('<', '\\u003c') +
            '</script>'
          : '') +
        '<script src="../appearance.js"></script><link rel="stylesheet" href="./place.css"></head><body><main><nav aria-label="Breadcrumb"><ol><li><a href="../">Chennai Unfolded</a></li><li><a href="../places.html">All places</a></li><li aria-current="page">' +
        esc(p.en.name) +
        '</li></ol></nav><h1>' +
        esc(p.en.name) +
        '</h1><p class="area">' +
        (slug[p.en.area] ? '<a href="../area/' + slug[p.en.area] + '.html">' : '') +
        esc(p.en.area) +
        (slug[p.en.area] ? '</a>' : '') +
        '</p>' +
        photo(p) +
        (p.diagram
          ? `<details><summary>Station diagram · <span lang="ta">நிலைய வரைவு</span></summary><img loading="lazy" width="1200" height="800" src="../${p.diagram}" alt="${esc(p.en.name)} · Yellow Line station sign and train illustration"></details>`
          : '') +
        '<p>' +
        esc(p.en.story) +
        '</p>' +
        (trait(p, 'context') ? '<p>Map reference only. No public entry confirmed.</p>' : '') +
        (schedules[p.id]?.disputed ? '<p>Published hours conflict. Confirm with the venue.</p>' : '') +
        (hours[p.id]
          ? '<p>' +
            esc(hours[p.id].en) +
            ' <a href="' +
            esc(hours[p.id].source) +
            '">Source</a>, checked ' +
            hours[p.id].checked +
            '.</p>'
          : '') +
        (details.length ? '<p>' + details.join('<br>') + '</p>' : '') +
        '<p><a href="' +
        esc(p.url) +
        '">Reference</a>' +
        (p.pin && p.pin !== p.url ? ' · <a href="' + esc(p.pin) + '">Pin source</a>' : '') +
        '</p>' +
        '<section lang="ta"><h2>' +
        esc(p.ta.name) +
        '</h2><p>' +
        esc(p.ta.area) +
        '</p><p>' +
        esc(p.ta.story) +
        '</p>' +
        (trait(p, 'context') ? '<p>வரைபடத் தகவல் மட்டும். பொது அனுமதி உறுதியாகவில்லை.</p>' : '') +
        (schedules[p.id]?.disputed ? '<p>வெளியிடப்பட்ட நேரங்கள் மாறுபடுகின்றன. முன்பே உறுதிப்படுத்துங்கள்.</p>' : '') +
        (hours[p.id] ? '<p>' + esc(hours[p.id].ta) + '</p>' : '') +
        '</section><p><a class="open" href="../?view=atlas&amp;story=' +
        p.id +
        '">Open in the atlas</a></p></main></body></html>',
    )
  }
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
        '</p><a href="./place/' +
        p.id +
        '.html">Page for ' +
        esc(p.en.name) +
        '</a></li>',
    )
    .join('')
  const head = '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
  const indexSummary = 'Browse Chennai places, neighbourhoods and curated collections in English and Tamil.'
  out(
    'places.html',
    '<!doctype html><html lang="en"><head>' +
      head +
      `<script src="./appearance.js"></script><link rel="stylesheet" href="./place/place.css"><meta name="description" content="${indexSummary}">` +
      social('places.html', 'Place index', indexSummary) +
      (base ? '<link rel="canonical" href="' + esc(url('places.html')) + '">' : '') +
      '<title>Place index - Chennai Unfolded</title></head><body><main><h1>Chennai Unfolded · இடங்கள்</h1><h2>Neighbourhoods</h2><p>' +
      areaLinks(areas).replaceAll('../area/', './area/') +
      '</p><h2>Collections</h2><p>' +
      trailLinks +
      '</p><ol>' +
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
    html = html.replace('</head>', '<link rel="canonical" href="' + esc(url('')) + '"></head>')
    html = html.replace('./images/art/marina.webp', url('images/art/marina.webp'))
    const routes = [
      '',
      'places.html',
      '?view=map',
      '?view=atlas',
      '?view=history',
      ...guides.map((g) => '?view=walk&guide=' + g.image),
      ...areas.map(({ id }) => 'area/' + id + '.html'),
      ...Object.keys(collections).map((id) => 'collection/' + id + '.html'),
      ...places.map((p) => 'place/' + p.id + '.html'),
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
