import * as T from 'three'
import { navigatorFor, destination } from './route.js'
const K = STATE_OFFSETS

export function trail(scene, s, { box, group, flat, decal, label, glow }) {
  const gate = group(scene)
  const lamp = flat(0x55ffdd)
  for (const side of [-1, 1]) {
    box(gate, 0x213037, side * 2.6, 2, -1.8, 0.29, 4, 0.35)
    box(gate, lamp, side * 2.6, 2, -1.59, 0.07, 3.8, 0.08)
    glow(gate, side * 2.6, 3.85, -1.54, 0x47ffdc, 1.7)
  }
  box(gate, 0x172529, 0, 4, -1.8, 5.6, 0.88, 0.42)
  box(gate, lamp, 0, 3.57, -1.8, 5.58, 0.05, 0.44)
  decal(
    gate,
    label('EXTRACT  0' + s[K.TASKS + 3 * (s[K.TASK_COUNT] - 1) + 2], '#102328', '#80ffe4', 135),
    0,
    4,
    -1.57,
    4.3,
    0.8,
  )
  const consoleUnit = group(scene)
  box(consoleUnit, 0x263438, 0, 0.6, 0, 0.46, 1.2, 0.46)
  box(consoleUnit, lamp, 0, 1.18, 0, 0.52, 0.1, 0.52)
  glow(consoleUnit, 0, 1.31, 0, 0x3affd2, 1.5)

  const pathTo = navigatorFor(s, K)
  const shape = new T.Shape()
  shape.moveTo(0, 0.28)
  for (const [x, y] of [
    [0.31, -0.08],
    [0.31, -0.24],
    [0, 0.04],
    [-0.31, -0.24],
    [-0.31, -0.08],
  ])
    shape.lineTo(x, y)
  const paint = new T.MeshBasicMaterial({
    color: 0x53ffdd,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    toneMapped: false,
  })
  const marks = new T.InstancedMesh(new T.ShapeGeometry(shape), paint, 200)
  marks.frustumCulled = false
  const ring = new T.Mesh(new T.RingGeometry(2.88, 3, 64), paint)
  ring.rotation.x = -Math.PI / 2
  scene.add(marks, ring)
  const pose = new T.Object3D()
  let previous = '',
    path = []
  return () => {
    gate.visible = !!s[K.TASK_COUNT]
    gate.position.set(s[K.EXIT_X], 0, s[K.EXIT_Z])
    const target = destination(s, K)
    const kind = s[K.TASKS + s[K.TASK_INDEX] * 3]
    consoleUnit.visible = !!target && (kind === K.SCAN || kind === K.HOLD)
    if (consoleUnit.visible) consoleUnit.position.set(target[0] + 0.72, 0, target[1])
    ring.visible = !!target
    if (!target) {
      marks.count = 0
      return null
    }
    const [tx, tz] = target,
      px = s[K.PX],
      pz = s[K.PZ]
    ring.position.set(tx, 0.065, tz)
    ring.scale.setScalar(kind === K.EXTRACT ? 1.6 / 3 : 1)
    const key = [px, pz, tx, tz].map((v) => Math.round(v * 2)).join('/')
    if (key !== previous) {
      previous = key
      path = pathTo(px, pz, tx, tz)
      marks.count = 0
      for (let i = 1; i < path.length - 2 && marks.count < marks.instanceMatrix.count; i += 3) {
        const [x, z] = path[i],
          [nx, nz] = path[i + 2]
        pose.position.set(x, 0.05, z)
        pose.rotation.set(-Math.PI / 2, -Math.atan2(nx - x, z - nz), 0, 'YXZ')
        pose.updateMatrix()
        marks.setMatrixAt(marks.count++, pose.matrix)
      }
      marks.instanceMatrix.needsUpdate = true
    }
    const distance = Math.hypot(tx - px, tz - pz)
    const [x, z] = path.length > 8 ? path[6] : target
    return { x, z, distance, path }
  }
}
