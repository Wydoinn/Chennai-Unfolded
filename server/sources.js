import * as arts from './programmes.js'
import * as civic from './civic.js'

import { publishers } from './publishers.js'
export const sources = publishers.map((s) => ({ ...s, read: arts[s.read] || civic[s.read] }))
