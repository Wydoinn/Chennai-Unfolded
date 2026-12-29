import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { temporaryFile } from '../scripts/temporary.mjs'

const read = (path) => readFileSync(path, 'utf8')
const pkg = JSON.parse(read('package.json'))

test('Public files are reviewed assets, attribution or site metadata', () => {
  const index = JSON.parse(read('data/assets.json'))
  for (const folder of ['places', 'thumbs']) {
    const entries = index.filter((row) => row.path.startsWith('public/images/' + folder + '/'))
    assert.equal(
      new Set(entries.map((row) => row.sha256)).size,
      entries.length,
      folder + ' contains duplicate images',
    )
    assert.ok(entries.every((row) => row.width && row.height && row.subject && row.author && row.license))
  }
  const approved = new Set([
    ...index.map((r) => r.path).filter((p) => p.startsWith('public/')),
    ...index.map((r) => r.licensePath).filter(Boolean),
    'public/lucide-license.txt',
    'public/three-license.txt',
    'public/maplibre-license.txt',
    'public/routes/README.txt',
    'public/robots.txt',
    'public/manifest.webmanifest',
  ])
  const actual = new Set()
  for (const file of readdirSync('public', { recursive: true, withFileTypes: true })) {
    if (file.isDirectory()) continue
    assert.ok(file.isFile(), 'Unexpected link or special file in public: ' + file.name)
    if (temporaryFile.test(file.name)) continue
    actual.add(join(file.parentPath, file.name).replaceAll('\\', '/'))
  }
  assert.deepEqual(actual, approved)
})

test('Browser dependency notices match the installed packages', () => {
  for (const [source, notice] of [
    ['lucide/LICENSE', 'lucide'],
    ['maplibre-gl/LICENSE.txt', 'maplibre'],
    ['three/LICENSE', 'three'],
  ]) {
    assert.equal(
      read('public/' + notice + '-license.txt').trim(),
      read('node_modules/' + source).trim(),
      source,
    )
  }
})

test('Local documentation links, anchors and npm commands resolve', () => {
  const files = [
    'README.md',
    ...readdirSync('docs')
      .filter((f) => f.endsWith('.md'))
      .map((f) => 'docs/' + f),
  ]
  const commands = new Set()
  for (const path of files) {
    const content = read(path)
    for (const [, name] of content.matchAll(/(?:^|\x60|=\S+ )npm (?:run )?([\w:-]+)/gm)) {
      if (['ci', 'install', 'audit'].includes(name)) continue
      assert.ok(Object.hasOwn(pkg.scripts, name), path + ' references an unknown npm command: ' + name)
      if (path === 'README.md') commands.add(name)
    }
    for (const [, target] of content.matchAll(/\]\(([^)]+)\)/g)) {
      if (/^https?:\/\//.test(target)) continue
      const [file, anchor] = target.split('#')
      const dest = file ? resolve(path, '..', decodeURIComponent(file)) : path
      assert.ok(existsSync(dest), path + ' references missing ' + target)
      if (anchor) {
        const ids = [...read(dest).matchAll(/^#+ (.+)$/gm)].map(([, title]) =>
          title
            .toLowerCase()
            .replace(/[^\p{L}\p{N} -]/gu, '')
            .replaceAll(' ', '-'),
        )
        assert.ok(ids.includes(anchor), path + ' references missing heading ' + target)
      }
    }
  }
  assert.deepEqual(commands, new Set(Object.keys(pkg.scripts)))
})
