import { lines, batches, wiki, write } from './sources.mjs'
const metro = lines('metro').map(([en, ta, aliases = '', scope], i) => [
  'metro-' + en.toLowerCase().replace(/[^a-z]+/g, '-'),
  'metro',
  en + ' metro station',
  en + ' Metro',
  ta + ' மெட்ரோ',
  en,
  aliases,
  i,
  scope,
])
const inputs = [...lines('places'), ...metro]
const entries = []
await batches(inputs, async (rows) => {
  const { query } = await wiki('en.wikipedia.org', {
    action: 'query',
    redirects: '1',
    titles: rows.map((row) => row[2]).join('|'),
    prop: 'coordinates|pageprops',
    ppprop: 'wikibase_item|page_image_free|wikibase-shortdesc',
  })
  const changes = [...(query.normalized || []), ...(query.redirects || [])]
  for (const [id, category, title, en, ta, area, aliases = '', order, scope] of rows) {
    let canonical = title
    for (const { from, to } of changes) if (canonical === from) canonical = to
    const page = Object.values(query.pages).find((p) => p.title === canonical)
    const props = page?.pageprops
    entries.push({
      id,
      category,
      title: canonical,
      en,
      ta,
      area,
      aliases,
      order,
      scope,
      q: props?.wikibase_item,
      image: props?.page_image_free,
      ref: page?.coordinates?.[0],
      description: props?.['wikibase-shortdesc'],
    })
  }
})
// The English article can redirect to the railway station. Pin the Metro item.
const mount = entries.find((e) => e.id === 'metro-st-thomas-mount')
if (mount.q !== 'Q17074640') {
  Object.assign(mount, {
    q: 'Q17074640',
    title: 'St. Thomas Mount metro station',
    ref: undefined,
    image: undefined,
  })
}
write('.cache/discovered.json', entries)
await batches(
  entries.filter((e) => e.q),
  async (rows) => {
    const { entities } = await wiki('www.wikidata.org', {
      action: 'wbgetentities',
      ids: rows.map((row) => row.q).join('|'),
      props: 'labels|claims',
      languages: 'en|ta',
    })
    for (const row of rows) {
      const entity = entities[row.q]
      const claim = (key) =>
        entity?.claims?.[key]?.find((v) => v.rank !== 'deprecated' && v.mainsnak.datavalue)?.mainsnak
          .datavalue.value
      const coords = claim('P625')
      if (coords?.latitude && coords.longitude)
        row.coordinates = [coords.longitude, coords.latitude].map((x) => Number(x.toFixed(6)))
      row.image ??= claim('P18')
      row.label = entity?.labels?.en?.value
    }
  },
  15,
)
// The museum is indexed under the earlier name of the Exchange Building.
const fort = entries.find((e) => e.id === 'fort')
const item = (
  await wiki('www.wikidata.org', {
    action: 'wbgetentities',
    ids: 'Q97481094',
    props: 'labels|claims',
    languages: 'en|ta',
  })
).entities.Q97481094
const position = item.claims.P625[0].mainsnak.datavalue.value
Object.assign(fort, {
  q: 'Q97481094',
  label: item.labels.en.value,
  coordinates: [position.longitude, position.latitude].map((x) => Number(x.toFixed(6))),
})
write('.cache/discovered.json', entries)
console.table(entries.map((e) => [e.id, e.label, e.coordinates?.join(), e.image?.slice(0, 35)]))
