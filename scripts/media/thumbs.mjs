import transit from '../../data/transit-photos.json' with { type: 'json' }
import { gallery } from '../../src/catalog/content.js'
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
mkdirSync('public/images/thumbs', { recursive: true })
for (const p of [...gallery, ...transit]) {
  const file = 'public/images/places/atlas-' + p.id + '.webp'
  const output = 'public/images/thumbs/' + p.id + '.webp'
  const compact = p.id.startsWith('transit-')
  execFileSync('cwebp', [
    '-quiet',
    '-resize',
    compact ? '360' : '480',
    '0',
    '-q',
    compact ? '76' : '78',
    file,
    '-o',
    output,
  ])
}
console.log(gallery.length + transit.length, 'thumbnails')
