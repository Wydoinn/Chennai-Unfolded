import { gallery } from '../../src/catalog/content.js'
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
mkdirSync('public/images/thumbs', { recursive: true })
for (const p of gallery) {
  const file = 'public/images/places/atlas-' + p.id + '.webp'
  const output = 'public/images/thumbs/' + p.id + '.webp'
  execFileSync('cwebp', ['-quiet', '-resize', '480', '0', '-q', '78', file, '-o', output])
}
console.log(gallery.length, 'thumbnails')
