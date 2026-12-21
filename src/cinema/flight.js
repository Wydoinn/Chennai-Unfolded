import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three'

// Small birds on the far side of the tower. Each wing has separate humerus
// and outer-wing angles. The tips lag the elbow on the recovery stroke.
export function seabirds(scene, resources) {
  const plumage = new MeshBasicMaterial({ color: 0x3c4750, side: DoubleSide })
  resources.push(plumage)
  const birds = [
    [0.01, 0.375, 1.56, 0.047],
    [0.083, 0.346, 1.67, 0.044],
    [0.121, 0.402, 1.73, 0.042],
    [0.22, 0.372, 1.57, 0.046],
  ].map(([offset, altitude, depth, span], i) => {
    const geometry = new BufferGeometry()
    const points = new Float32BufferAttribute(new Float32Array(23 * 3), 3)
    geometry.setAttribute('position', points)
    const faces = [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 1, 5, 2, 2, 5, 3, 3, 5, 4, 4, 5, 1, 5, 6, 7, 5, 7, 8]
    // Body points from tail to beak along the negative x axis.
    points.setXYZ(0, -0.42, 0.06, 0)
    points.setXYZ(1, -0.14, 0.107, 0)
    points.setXYZ(2, -0.14, 0, 0.085)
    points.setXYZ(3, -0.14, -0.098, 0)
    points.setXYZ(4, -0.14, 0, -0.085)
    points.setXYZ(5, 0.28, 0, 0)
    points.setXYZ(6, 0.53, 0.02, 0.134)
    points.setXYZ(7, 0.485, 0.065, 0)
    points.setXYZ(8, 0.53, 0.02, -0.134)
    for (const j of [9, 16]) {
      faces.push(
        j,
        j + 1,
        j + 2,
        j + 1,
        j + 3,
        j + 2,
        j + 2,
        j + 3,
        j + 4,
        j + 3,
        j + 5,
        j + 4,
        j + 4,
        j + 5,
        j + 6,
      )
    }
    geometry.setIndex(faces)
    resources.push(geometry)
    const bird = new Mesh(geometry, plumage)
    bird.frustumCulled = false
    bird.scale.setScalar(span)
    scene.add(bird)
    return (time, ratio) => {
      const phase = time * 1.29 + i * 1.7
      const flap = Math.max(0, Math.sin(phase)) ** 1.7
      const beat = time * (14.8 + i * 0.45) + i
      const arm = 0.29 + 0.66 * flap * Math.sin(beat)
      const wrist = -0.16 + 0.76 * flap * Math.sin(beat - 0.78)
      for (const sign of [-1, 1]) {
        const j = sign < 0 ? 9 : 16
        const elbow = 0.51 * Math.sin(arm),
          z = 0.51 * Math.cos(arm)
        const edge = (d) => sign * (z + d * Math.cos(wrist))
        points.setXYZ(j, -0.24, 0.044, 0)
        points.setXYZ(j + 1, 0.17, 0.02, 0)
        points.setXYZ(j + 2, -0.27, elbow, sign * z)
        points.setXYZ(j + 3, 0.054, elbow - 0.035, sign * z)
        points.setXYZ(j + 4, -0.165, elbow + 0.29 * Math.sin(wrist), edge(0.29))
        points.setXYZ(j + 5, 0.055, elbow + 0.29 * Math.sin(wrist) - 0.025, edge(0.29))
        points.setXYZ(j + 6, 0.145, elbow + 0.58 * Math.sin(wrist), edge(0.58))
      }
      points.needsUpdate = true
      const u = 0.848 + offset - time * 0.105
      const v = altitude + 0.022 * Math.sin(time * 0.73 + i) + 0.005 * flap * Math.cos(beat)
      const z = depth + 0.038 * time
      bird.position.set((u - 0.5) * 2 * ratio * z, (0.5 - v) * 2 * z, -z)
      bird.rotation.set(
        0.29 + 0.19 * Math.sin(phase * 0.73),
        -0.43 - 0.17 * Math.cos(time * 0.88 + i),
        0.065 * Math.sin(phase),
      )
    }
  })
  return (time, ratio) => birds.forEach((update) => update(time, ratio))
}
