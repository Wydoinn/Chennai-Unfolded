import { lstatSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { temporaryFile } from './temporary.mjs'

// Keep cleanup scoped to this checkout, even when invoked from another directory.
process.chdir(join(import.meta.dirname, '..'))
const remove = (path) => rmSync(path, { recursive: true, force: true, maxRetries: 3 })
for (const path of [
  '.cache',
  '.vite',
  '.vite-temp',
  'dist',
  'test-results',
  'playwright-report',
  'blob-report',
  'coverage',
  '.eslintcache',
])
  remove(path)

if (lstatSync('node_modules', { throwIfNoEntry: false })?.isDirectory()) {
  if (process.argv.includes('--fresh')) remove('node_modules')
  else {
    for (const path of ['.vite', '.vite-temp', '.cache', '.DS_Store']) remove(join('node_modules', path))
  }
}

const caches = new Set(['__pycache__', '.pytest_cache', '.ruff_cache', '.mypy_cache'])
const skip = new Set(['.git', 'node_modules', '.recovery'])
function cleanMetadata(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isFile() && temporaryFile.test(entry.name)) remove(path)
    if (!entry.isDirectory() || skip.has(entry.name) || entry.name.startsWith('.venv')) continue
    if (caches.has(entry.name)) remove(path)
    else cleanMetadata(path)
  }
}
cleanMetadata('.')
