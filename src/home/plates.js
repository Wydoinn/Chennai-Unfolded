import { frameFor, cancelFrame } from '../shared/frames.js'
// Textures are decoded on demand. Keep these requests in the page so
// the worker and direct renderer share caching, failures and byte accounting.
export async function loadPlates(compact, signal, poster) {
  // Keep all four textures out of the critical path for the cover. A
  // stalled image must still allow the painting to take its place.
  if (poster) {
    let timer
    try {
      await Promise.race([
        poster.decode().catch(() => {}),
        new Promise((resolve) => {
          timer = setTimeout(resolve, 1500)
        }),
      ])
    } finally {
      clearTimeout(timer)
    }
    signal.throwIfAborted()
    await new Promise((resolve) => {
      function finish() {
        signal.removeEventListener('abort', finish)
        cancelFrame(queued)
        resolve()
      }
      let queued = frameFor(() => {
        queued = frameFor(finish)
      })
      signal.addEventListener('abort', finish, { once: true })
    })
    signal.throwIfAborted()
  }
  const layers = await Promise.all(
    [compact ? 'coast-compact' : 'coast', 'planes', 'boat', 'kites'].map(async (name) => {
      const img = new Image()
      img.fetchPriority = 'low'
      img.src = './scenes/tide/' + name + '.webp'
      await img.decode()
      return img
    }),
  )
  signal.throwIfAborted()
  return layers
}
