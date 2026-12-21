import fragment from './tide.frag?raw'

// One triangle and four textures. Coordinates in the shader are in the painter's frame.
const vertex = `#version 300 es
out vec2 uv;
void main(){
  vec2 corner=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(corner*2.-1.,0.,1.);
  uv=vec2(corner.x,1.-corner.y);
}`

export async function createPrint(canvas, compact, signal, poster) {
  const gl = canvas.getContext('webgl2', {
    powerPreference: 'low-power',
    antialias: false,
    alpha: false,
    stencil: false,
    depth: false,
  })
  if (!gl) throw Error('No WebGL')
  const program = gl.createProgram()
  const textures = []
  signal.addEventListener(
    'abort',
    () => {
      for (const tex of textures) gl.deleteTexture(tex)
      gl.deleteProgram(program)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
    { once: true },
  )
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, code)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  const layers = await Promise.all(
    [compact ? 'coast-compact' : 'coast', 'planes', 'boat', 'kites'].map(async (name) => {
      // Let the desktop poster finish before requesting a second full-width sky.
      // The other layers and shader can load in parallel. A missing or stalled
      // poster must not prevent the live painting from taking over.
      if (name === 'coast' && poster && !poster.complete) {
        let timeout
        try {
          await Promise.race([
            poster.decode().catch(() => {}),
            new Promise((resolve) => {
              timeout = setTimeout(resolve, 1500)
            }),
          ])
        } finally {
          clearTimeout(timeout)
        }
        signal.throwIfAborted()
      }
      const img = new Image()
      img.src = './scenes/tide/' + name + '.webp'
      await img.decode()
      return img
    }),
  )
  signal.throwIfAborted()
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  const uniform = (key) => gl.getUniformLocation(program, key)
  gl.useProgram(program)
  layers.forEach((img, i) => {
    const target = gl.TEXTURE_2D
    const tex = gl.createTexture()
    textures.push(tex)
    gl.activeTexture(gl.TEXTURE0 + i)
    gl.bindTexture(target, tex)
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texImage2D(target, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
    gl.uniform1i(uniform(['coast', 'planes', 'boat', 'kites'][i]), i)
  })
  const [phase, travel, dark, anchor] = ['phase', 'travel', 'dark', 'anchor'].map(uniform)
  return (t, x = 0, y = 0, light = 0, boatX = 655) => {
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform1f(phase, ((t % 16) * Math.PI) / 8)
    gl.uniform2f(travel, x, y)
    gl.uniform1f(dark, light)
    gl.uniform1f(anchor, boatX)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}
