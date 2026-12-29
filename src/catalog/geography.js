import { scopes } from './content.js'
import { href } from '../shared/ui.js'
import { slug } from '../shared/core.js'

export const zones = {
  north: ['North', 'வடக்கு'],
  central: ['Central', 'மத்தியப் பகுதி'],
  south: ['South', 'தெற்கு'],
  west: ['West', 'மேற்கு'],
  metroArea: scopes.metroArea,
  coastal: scopes.coastal,
}
export const defaults = { facility: '', zone: '', facets: [], anchor: '', radius: '2' }
export const areaLink = (n, label) => href('atlas', label, 'inline', '&amp;district=' + slug(n))
