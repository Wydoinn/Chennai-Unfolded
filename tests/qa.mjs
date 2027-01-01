import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { startServer } from './server.mjs'

// Separate processes keep clocks, browser state and hosting flags isolated.
const suites = [
  'browser',
  'map',
  'transit',
  'extended',
  'history',
  'catalog',
  'features',
  'planner',
  'refresh',
  'edition',
  'city-film',
  'audio',
  'craft',
  'legibility',
  'contrast',
  'contrast dusk',
  'contrast moon',
  'contrast poster dark',
  'contrast dusk dark',
  'contrast moon dark',
  'appearance',
  'hosting',
  'map-update',
  'discovery',
  'inbox',
]
const server = await startServer()
// Optional bounded concurrency for local review. Each suite retains its own
// browser process, clocks and reports. Collect every failure before shutdown.
const jobs = Math.max(1, Math.min(4, Number.parseInt(process.env.QA_JOBS, 10) || 1))
const failures = []
async function worker() {
  while (suites.length) {
    const suite = suites.shift()
    const [file, ...args] = suite.split(' ')
    console.log('\nRunning ' + suite)
    const child = spawn(process.execPath, ['tests/' + file + '.mjs', ...args], {
      env: { ...process.env, BASE: server.base, CITY_UPDATES: 'off' },
      stdio: 'inherit',
    })
    const [code, signal] = await once(child, 'exit')
    if (code !== 0) failures.push(suite + ' failed (' + (signal || code) + ')')
    else console.log('Passed ' + suite)
  }
}
try {
  await Promise.all(Array.from({ length: jobs }, worker))
  if (failures.length) throw Error(failures.join('\n'))
} finally {
  await server.stop()
}
