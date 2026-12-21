import { seabirds } from './flight.js'
import {
  Scene,
  WebGLRenderer,
  PerspectiveCamera,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Texture,
  LinearFilter,
  Vector2,
} from 'three'
import frames from './film-photos.json' with { type: 'json' }

// Coordinates are in the original camera's image plane at a distance of one.
// Each shot has its own framing, convergence distance and camera track.
const tracks = {
  light: { center: [0.51, 0.515], focus: 0.86, travel: 0.134, lift: 0.045, push: 0.2 },
  central: { center: [0.355, 0.432], focus: 0.94, travel: -0.09, lift: -0.038, push: -0.105 },
  ripon: { center: [0.52, 0.445], focus: 1.02, travel: 0.075, lift: -0.045, push: 0.198 },
}

const vertexShader = `
varying vec2 surface;
void main(){
  surface = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`
const fragmentShader = `
uniform sampler2D plate;
uniform sampler2D silhouette;
uniform bool splitSky;
uniform bool sky;
uniform float drift;
uniform float twilight;
uniform vec2 resolution;
varying vec2 surface;
void main(){
  if(splitSky && texture2D(silhouette,surface).r < .5) discard;
  vec2 uv = surface;
  if(sky) uv.x = .5 + (uv.x-.5)*1.28 + drift;
  // The inputs are photographic display values. Apply the look in the
  // same display space, leaving the shader's sRGB output unencoded.
  vec3 c = texture2D(plate, uv).rgb;
  vec2 screen = gl_FragCoord.xy / resolution;
  float lum = dot(c, vec3(.2126,.7152,.0722));
  vec3 day = mix(c,vec3(lum),.028);
  day = (day-.5)*1.04+.5+vec3(.014,.004,-.012);
  vec3 shadows = vec3(.033,.057,.114);
  vec3 sunset = mix(vec3(1.00,.545,.32),vec3(.14,.22,.44),smoothstep(.34,1.,uv.y));
  vec3 late = c * vec3(.50,.50,.62) + shadows * (1.-lum);
  late += vec3(.45,.185,.018) * pow(lum,2.) * (1.1-.42*uv.x);
  if(sky) late = sunset * (.41 + .79*lum) + .12*(c-lum);
  // Warm highlights, blue shade and the last oblique light over Park Town.
  float haze = 1. - smoothstep(.0,.85,distance(screen,vec2(.13,.82)));
  day += haze*vec3(.065,.029,.0)*lum + vec3(.0,.014,.023)*(1.-lum);
  late += haze*haze*vec3(.28,.094,.022) * (.42+lum);
  vec2 r = screen-.5;
  float vignette = 1. - .47*dot(r,r);
  gl_FragColor = vec4(mix(day, late, twilight)*vignette,1.);
}`

async function loadShot(id, signal, variant) {
  const root = './scenes/cinema/' + id
  const image = async (suffix) => {
    const picture = new Image()
    picture.src = root + suffix
    await picture.decode()
    signal.throwIfAborted()
    return picture
  }
  const [picture, mask, sky, data] = await Promise.all([
    image(variant + '.webp'),
    id === 'ripon' ? null : image(variant + '-mask.png'),
    id === 'ripon' ? null : image('-sky.webp'),
    fetch(root + '.bin', { signal }).then((response) => {
      if (!response.ok) throw Error('Missing camera depth')
      return response.arrayBuffer()
    }),
  ])
  signal.throwIfAborted()
  const field = new DataView(data)
  const w = field.getUint16(0, true),
    h = field.getUint16(2, true)
  if (w < 2 || h < 2 || w * h > 100000 || w * h + 4 !== field.byteLength) throw Error('Invalid camera depth')
  const ratio = picture.width / picture.height
  const geometry = new PlaneGeometry(2 * ratio, 2, w - 1, h - 1)
  const points = geometry.attributes.position
  // Unproject rays, including the x and y coordinates. From the reference
  // camera the triangles must reproduce the entire photograph exactly.
  for (let i = 0; i < points.count; i++) {
    const z = 1 / (0.55 + (0.9 * field.getUint8(i + 4)) / 255)
    points.setXYZ(i, points.getX(i) * z, points.getY(i) * z, -z)
  }
  const scene = new Scene(),
    resources = []
  const texture = (bitmap) => {
    const map = new Texture(bitmap)
    map.generateMipmaps = false
    map.minFilter = LinearFilter
    map.needsUpdate = true
    resources.push(map)
    return map
  }
  const drift = { value: 0 },
    twilight = { value: 0 },
    resolution = { value: new Vector2() }
  function add(mesh, source, matte, background) {
    const material = new ShaderMaterial({
      uniforms: {
        plate: { value: texture(source) },
        silhouette: { value: matte ? texture(matte) : null },
        splitSky: { value: Boolean(matte) },
        sky: { value: background },
        drift,
        twilight,
        resolution,
      },
      vertexShader,
      fragmentShader,
    })
    scene.add(new Mesh(mesh, material))
    resources.push(mesh, material)
  }
  if (sky) add(new PlaneGeometry(25.6 * ratio, 20).translate(0, 0, -10), sky, null, true)
  add(geometry, picture, mask, false)
  const animate = id === 'light' ? seabirds(scene, resources) : null
  return {
    scene,
    animate,
    ratio,
    drift,
    twilight,
    resolution,
    dispose: () => resources.forEach((r) => r.dispose()),
  }
}

// Only mounted by the film. One renderer, no animation loop of its own.
export async function panorama(host, signal, lost) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { powerPreference: 'low-power', antialias: true })
  if (!context) throw Error('WebGL2 unavailable')
  const shots = {}
  // Pick the camera plates before decoding. The portrait crop can be
  // taller than it is wide. Offline exports use the large originals.
  const pixels = Math.max(host.clientWidth, host.clientHeight * 1.72) * Math.min(devicePixelRatio, 1.55)
  const variant = host !== document.body && pixels <= 1440 ? '-screen' : ''
  signal.addEventListener(
    'abort',
    () => {
      Object.values(shots).forEach((s) => s.dispose())
      context.getExtension('WEBGL_lose_context')?.loseContext()
    },
    { once: true },
  )
  await Promise.all(
    Object.keys(frames).map(async (id) => {
      shots[id] = await loadShot(id, signal, variant)
    }),
  )
  signal.throwIfAborted()
  if (context.isContextLost()) throw Error('WebGL context lost')
  const renderer = new WebGLRenderer({ canvas, context })
  canvas.setAttribute('aria-hidden', 'true')
  canvas.addEventListener('webglcontextlost', lost, { signal })
  host.append(canvas)
  const camera = new PerspectiveCamera(90, 1, 0.1, 15)
  signal.addEventListener(
    'abort',
    () => {
      renderer.dispose()
      canvas.remove()
    },
    { once: true },
  )
  let lastWidth, lastHeight
  return (id, progress, turn, dusk) => {
    const width = host.clientWidth,
      height = host.clientHeight
    if (!width || !height || signal.aborted) return
    if (width !== lastWidth || height !== lastHeight) {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.55, 1920 / width))
      renderer.setSize(width, height, false)
      lastWidth = width
      lastHeight = height
    }
    const { scene, animate, ratio, drift, twilight, resolution } = shots[id]
    const { center, focus, travel, lift, push } = tracks[id]
    const phase = (progress * progress * (3 - 2 * progress) - 0.5) * 2
    const aspect = width / height
    const dx = travel * phase + 0.105 * turn
    const dy = lift * phase
    const dz = -0.025 - 0.03 * (push < 0 ? -phase : phase)
    // At either end of the track keep even the nearest edge inside
    // the photographed frustum. The sky plate has its own overscan.
    const reach = (d) => d / (1 + dz * d)
    const safety = (radius, shift) =>
      Math.min(
        ...[0.55, 1.45].map((d) => radius / (1 + dz * d) - Math.abs(shift * (focus - reach(d))) - 0.009),
      )
    const limitX = safety(ratio, dx)
    const limitY = safety(1, dy)
    const zoom = Math.max(
      aspect / limitX,
      1 / limitY,
      Math.max(1, aspect / ratio) * (1.145 + push * phase * 0.5),
    )
    const safeX = Math.max(0, limitX - aspect / zoom)
    const safeY = Math.max(0, limitY - 1 / zoom)
    const bound = (v, max) => Math.min(max, Math.max(-max, v))
    const x = bound((center[0] - 0.5) * 2 * ratio + phase * 0.036 + turn * 0.17, safeX)
    const panUp = id === 'central' ? Math.min(0.19, Math.max(0, aspect - 1.48) * 0.18) : 0
    const y = bound((0.5 - center[1]) * 2 + panUp + (id === 'central' ? -0.055 : 0.037) * phase, safeY)
    camera.position.set(dx, dy, dz)
    camera.aspect = aspect
    camera.zoom = zoom
    camera.updateProjectionMatrix()
    // Off-axis framing keeps verticals straight during lateral camera travel.
    camera.projectionMatrix.elements[8] = ((x - dx * focus) * zoom) / aspect
    camera.projectionMatrix.elements[9] = (y - dy * focus) * zoom
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    animate?.(progress * 8, ratio)
    drift.value = phase * 0.012
    twilight.value = dusk ? 1 : 0
    renderer.getDrawingBufferSize(resolution.value)
    renderer.render(scene, camera)
    host.classList.add('rendered')
  }
}
