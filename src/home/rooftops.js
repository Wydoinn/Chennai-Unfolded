import { frameFor, cancelFrame } from '../shared/frames.js'
// Render the closing print only in response to motion. The depth grid is in
// painter's coordinates, independent of the portrait/landscape crop.
const vertex = `#version 300 es
in float relief;
uniform vec2 move;
out vec2 uv;
void main() {
  uv = vec2(float(gl_VertexID%192)/191.,float(gl_VertexID/192)/71.);
  vec2 pos=(uv-.5)*2.045 + move*(relief-.27);
  gl_Position=vec4(pos.x,-pos.y,0.,1.);
}`
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D plate;
uniform float angle;
out vec4 pixel;
void main(){
  vec3 c=texture(plate,uv).rgb;
  // A glint travels down the carriage windows. The clock keeps its own halo.
  float windows=smoothstep(.3,.6,c.r-c.b)*smoothstep(.6,.9,c.r);
  float sweep=1.-smoothstep(0.,.045,abs(uv.x-(.31+angle*.24)));
  float clock=1.-smoothstep(.0,.04,length((uv-vec2(.104,.637))*vec2(1.,.43)));
  c+=vec3(1.,.6,.23)*(.16*clock+.38*windows*sweep*step(.76,uv.y));
  pixel=vec4(c,1.);
}`

export async function rooftops(art, signal) {
  const img = art.querySelector('img')
  const [grid] = await Promise.all([
    fetch('./scenes/park-town.bin', { signal }).then((r) => r.arrayBuffer()),
    img.decode(),
  ])
  if (signal.aborted || grid.byteLength !== 192 * 72) return
  const canvas = document.createElement('canvas')
  canvas.width = Math.min(img.naturalWidth, innerWidth <= 760 ? 1024 : 1792)
  canvas.height = Math.round((canvas.width * img.naturalHeight) / img.naturalWidth)
  canvas.setAttribute('aria-hidden', 'true')
  const gl = canvas.getContext('webgl2', {
    powerPreference: 'low-power',
    antialias: false,
    // A cleared surface must show the poster underneath, including on re-entry.
    alpha: true,
    depth: false,
  })
  if (!gl) return
  let frame = 0,
    x = 0,
    y = 0,
    ax = 0,
    ay = 0,
    visible = false
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const host = art.closest('.journeys')
  const cover = document.querySelector('.hero')
  const opts = { signal, passive: true }
  const program = gl.createProgram()
  const texture = gl.createTexture()
  const depth = gl.createBuffer()
  const faces = gl.createBuffer()
  const watch = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) scroll()
  })
  signal.addEventListener(
    'abort',
    () => {
      cancelFrame(frame)
      watch.disconnect()
      gl.deleteTexture(texture)
      gl.deleteBuffer(depth)
      gl.deleteBuffer(faces)
      gl.deleteProgram(program)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
    { once: true },
  )
  for (const [kind, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(kind)
    gl.shaderSource(shader, code)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
  gl.useProgram(program)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
  gl.bindBuffer(gl.ARRAY_BUFFER, depth)
  gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(grid), gl.STATIC_DRAW)
  const relief = gl.getAttribLocation(program, 'relief')
  gl.enableVertexAttribArray(relief)
  gl.vertexAttribPointer(relief, 1, gl.UNSIGNED_BYTE, true, 0, 0)
  const triangles = []
  for (let j = 0; j < 71; j++)
    for (let i = 0; i < 191; i++) {
      const k = j * 192 + i
      triangles.push(k, k + 192, k + 1, k + 1, k + 192, k + 193)
    }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faces)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW)
  const move = gl.getUniformLocation(program, 'move')
  const angle = gl.getUniformLocation(program, 'angle')
  function paint() {
    frame = 0
    if (
      !visible ||
      signal.aborted ||
      reduce.matches ||
      cover.classList.contains('quiet') ||
      document.hidden ||
      document.querySelector('dialog[open]')
    )
      return
    x += (ax - x) * 0.105
    y += (ay - y) * 0.105
    gl.uniform2f(move, 0.025 * x, 0.026 * y)
    gl.uniform1f(angle, 0.5 + 0.5 * x)
    gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0)
    if (!canvas.isConnected) art.append(canvas)
    if (Math.abs(x - ax) + Math.abs(y - ay) > 0.003) request()
  }
  function request() {
    if (!frame && visible && !gl.isContextLost()) frame = frameFor(paint)
  }
  function scroll() {
    if (!visible) return
    ay = Math.max(-1, Math.min(1, 1 - (2 * art.getBoundingClientRect().top) / innerHeight))
    request()
  }
  host.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'touch') {
        ax = (2 * e.clientX) / innerWidth - 1
        request()
      }
    },
    opts,
  )
  host.addEventListener(
    'pointerleave',
    () => {
      ax = 0
      request()
    },
    opts,
  )
  host.addEventListener(
    'focusin',
    (e) => {
      if (!e.target.href) return
      ax = Number(new URL(e.target.href).searchParams.get('trip')) / 1.5 - 1
      request()
    },
    opts,
  )
  canvas.addEventListener('webglcontextlost', () => canvas.remove(), opts)
  window.addEventListener('scroll', scroll, opts)
  window.addEventListener('resize', scroll, opts)
  watch.observe(art)
}
