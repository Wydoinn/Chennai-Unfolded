import workerUrl from './tide-worker.js?worker&url'

// Keep at most one frame in flight and one replacement. A slow device
// should render the latest light and pointer position, never play a backlog.
export async function paintOffscreen(canvas, layers, signal, reveal, lost) {
  const images = await Promise.all(layers.map((image) => createImageBitmap(image)))
  signal.throwIfAborted()
  const worker = new Worker(workerUrl)
  let busy = false,
    shown = false,
    next,
    ready = false,
    width,
    height
  const stop = () => worker.terminate()
  const size = (w, h) => {
    width = w
    height = h
  }
  const draw = (...args) => {
    if (busy) {
      next = args
      return
    }
    busy = true
    worker.postMessage({ args, width, height })
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(failed, 4500)
    function failed() {
      clearTimeout(timer)
      stop()
      if (ready) lost()
      else reject(Error('Offscreen rendering failed'))
    }
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        stop()
        reject(signal.reason)
      },
      { once: true },
    )
    worker.onerror = failed
    worker.onmessage = ({ data }) => {
      if (signal.aborted) return
      if (data === 'failed') return failed()
      if (data === 'ready') {
        clearTimeout(timer)
        ready = true
        resolve({ draw, size, stop })
        return
      }
      if (!shown) {
        reveal()
        shown = true
      }
      busy = false
      if (next) {
        const args = next
        next = null
        draw(...args)
      }
    }
    try {
      const surface = canvas.transferControlToOffscreen()
      worker.postMessage({ surface, images }, [surface, ...images])
    } catch {
      failed()
    }
  })
}
