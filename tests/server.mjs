import { spawn } from 'node:child_process'
import { once } from 'node:events'

// Use a private port and never start another copy of the publisher scheduler.
export async function startServer() {
  const child = spawn(process.execPath, ['scripts/serve.mjs'], {
    env: { ...process.env, HOST: '127.0.0.1', PORT: '0', NODE_ENV: 'production', CITY_UPDATES: 'off' },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const cleanup = () => {
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL')
  }
  process.once('exit', cleanup)
  const exited = once(child, 'exit')
  child.once('exit', () => process.off('exit', cleanup))
  const started = await Promise.race([once(child.stdout, 'data'), exited])
  const port = /listening on port (\d+)/.exec(String(started[0]))?.[1]
  if (!port) {
    cleanup()
    throw Error('Production server failed to start. Build the app with npm run check first.')
  }
  return {
    base: 'http://127.0.0.1:' + port + '/',
    async stop() {
      child.kill('SIGTERM')
      return exited
    },
  }
}
