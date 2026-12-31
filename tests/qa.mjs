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
try {
  for (const suite of suites) {
    const [file, ...args] = suite.split(' ')
    console.log('\nRunning ' + suite)
    const child = spawn(process.execPath, ['tests/' + file + '.mjs', ...args], {
      env: { ...process.env, BASE: server.base, CITY_UPDATES: 'off' },
      stdio: 'inherit',
    })
    const [code, signal] = await once(child, 'exit')
    if (code !== 0) throw Error(suite + ' failed (' + (signal || code) + ')')
  }
} finally {
  await server.stop()
}
