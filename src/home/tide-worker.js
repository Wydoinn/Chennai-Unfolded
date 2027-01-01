import { createPrint } from './print.js'

let draw, canvas
self.onmessage = ({ data }) => {
  try {
    if (data.surface) {
      canvas = data.surface
      canvas.addEventListener('webglcontextlost', () => self.postMessage('failed'))
      draw = createPrint(canvas, data.images, new AbortController().signal)
      data.images.forEach((image) => image.close())
      self.postMessage('ready')
      return
    }
    if (canvas.width !== data.width) canvas.width = data.width
    if (canvas.height !== data.height) canvas.height = data.height
    draw(...data.args)
    self.postMessage('drawn')
  } catch {
    self.postMessage('failed')
  }
}
