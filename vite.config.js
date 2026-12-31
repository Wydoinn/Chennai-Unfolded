import calendar, { updates } from './server/local.js'
import { metadata } from './scripts/metadata.mjs'
import { defineConfig } from 'vite'
import { readFileSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'

import { headers } from './scripts/headers.mjs'
import { temporaryFile } from './scripts/temporary.mjs'
function serveCalendar(server) {
  const base = server.config.base
  server.middlewares.use((base === './' ? '/' : base) + 'api/updates', updates)
  server.middlewares.use((base === './' ? '/' : base) + 'api/calendar', calendar)
}
export default defineConfig({
  base: './',
  preview: { headers },
  plugins: [
    {
      // Keep acquisition URLs, checksums and raster windows in the audit register only.
      name: 'transit-photo-catalogue',
      enforce: 'pre',
      transform(source, id) {
        if (!id.endsWith('/data/transit-photos.json')) return
        const records = JSON.parse(source).map(({ id, mode, stops, route, en, ta, photo }) => ({
          id,
          mode,
          stops,
          route,
          en,
          ta,
          photo,
        }))
        return JSON.stringify(records)
      },
    },
    { name: 'city-calendar', configureServer: serveCalendar, configurePreviewServer: serveCalendar },
    {
      // Classic script so the preference is applied before CSS paints, including static pages.
      name: 'appearance',
      transformIndexHtml(html, { server }) {
        const src = server ? './src/appearance.js' : './appearance.js'
        return html.replace('<!-- appearance -->', `<script src="${src}" data-guide></script>`)
      },
    },
    {
      name: 'local-offline-guide',
      apply: 'build',
      writeBundle({ dir }) {
        writeFileSync(join(dir, 'appearance.js'), readFileSync('src/appearance.js'))
        metadata(dir)
        // Finder and editors can recreate metadata under public/ between cleans.
        // Discard only the build copies before computing the offline manifest.
        const output = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
        for (const f of output) {
          if (temporaryFile.test(f.name)) unlinkSync(join(f.parentPath, f.name))
        }
        const files = output
          .filter((f) => !temporaryFile.test(f.name))
          .map(
            (f) =>
              f.parentPath.slice(dir.length + 1).replaceAll('\\', '/') +
              (f.parentPath === dir ? '' : '/') +
              f.name,
          )
          .filter((file) =>
            /^(index\.html|appearance\.js|places\.html|place\/place\.css|mark.*|manifest.webmanifest|routes\/.+|images\/(thumbs|art)\/.+|fonts\/.+|assets\/(?!scene-|rooftops-).+)$/.test(
              file,
            ),
          )
          .sort()
        if (!files.includes('index.html') || !files.some((f) => f.startsWith('assets/index-')))
          throw Error('Missing offline shell')
        const hash = createHash('sha256')
        for (const f of files) hash.update(f).update(readFileSync(dir + '/' + f))
        const template = readFileSync('src/sw.js', 'utf8')
        writeFileSync(
          dir + '/sw.js',
          template
            .replace('__VERSION__', hash.update(template).digest('hex').slice(0, 14))
            .replace('__SHELL__', JSON.stringify(files)),
        )
        writeFileSync(
          dir + '/_headers',
          '/*\n' +
            Object.entries(headers)
              .map(([key, val]) => '  ' + key + ': ' + val)
              .join('\n') +
            '\n/sw.js\n  Cache-Control: no-cache\n',
        )
        // Produce HTTP variants after hashing. A cache key always refers to
        // the original URL, independent of the browser's Accept-Encoding.
        for (const path of [
          'index.html',
          'appearance.js',
          'places.html',
          'place/place.css',
          'routes/stops.json',
          'sw.js',
          ...readdirSync(dir + '/assets').map((f) => 'assets/' + f),
        ]) {
          if (!/\.(js|css|html|json)$/.test(path)) continue
          const bytes = readFileSync(dir + '/' + path)
          writeFileSync(dir + '/' + path + '.gz', gzipSync(bytes, { level: 9 }))
          writeFileSync(
            dir + '/' + path + '.br',
            brotliCompressSync(bytes, {
              params: { [constants.BROTLI_PARAM_QUALITY]: 6 },
            }),
          )
        }
      },
    },
  ],
})
