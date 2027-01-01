import { equipment } from './equipment.js'
import * as T from 'three'
import { guideFor, destination } from './route.js'
const K = STATE_OFFSETS

export function trail(scene, s, api) {
  const { box, group, flat, decal, label, glow } = api
  const update = equipment(scene, s, api)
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
    label(
      (s[K.TASKS + 3 * (s[K.TASK_COUNT] - 1)] === K.BOARD
        ? 'SHUTTLE  0'
        : s[K.STAGE] + 1 < K.STAGES
          ? 'RALLY  0'
          : 'EXTRACT  0') + s[K.TASKS + 3 * (s[K.TASK_COUNT] - 1) + 2],
      '#102328',
      '#80ffe4',
      135,
    ),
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

  let pathTo = guideFor(s, K),
    breached = 0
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
  let parked = ''
  let previous = '',
    path = []
  return () => {
    const count = [0, 1, 2, 3].filter((i) => !s[K.BOARDS + i]).length
    const seat = s.subarray(K.SEAT, K.SEAT + 4).join('/')
    if (count !== breached || parked !== seat) {
      parked = seat
      breached = count
      previous = ''
      pathTo = guideFor(s, K)
    }
    gate.visible = [K.EXTRACT, K.BOARD].includes(s[K.TASKS + 3 * (s[K.TASK_COUNT] - 1)])
    gate.position.set(s[K.EXIT_X], 0, s[K.EXIT_Z])
    const target = destination(s, K)
    const kind = s[K.TASKS + s[K.TASK_INDEX] * 3]
    update(target, kind)
    const high = target?.[2] ?? s[K.UP_TASK] === s[K.TASK_INDEX] + 1,
      height = high ? K.DECK : 0
    consoleUnit.visible =
      !!target &&
      (kind === K.SCAN ||
        kind === K.HOLD ||
        [K.CHARGE, K.CHAIN, K.USE, K.TAP, K.LURE, K.SPRINT_TO].includes(kind))
    if (consoleUnit.visible) consoleUnit.position.set(target[0] + 0.72, height, target[1])
    ring.visible = !!target
    if (!target) {
      marks.count = 0
      return null
    }
    const [tx, tz] = target,
      px = s[K.PX],
      pz = s[K.PZ]
    ring.position.set(tx, height + 0.065, tz)
    ring.scale.setScalar(kind === K.EXTRACT ? 1.6 / 3 : kind === K.ESCORT ? 2.8 : 1)
    const key = [px, pz, tx, tz, height, s[K.EYE] + s[K.LOWER]].map((v) => Math.round(v * 2)).join('/')
    if (key !== previous) {
      previous = key
      path = pathTo(px, pz, tx, tz, high)
      marks.count = 0
      for (let i = 1; i < path.length - 2 && marks.count < marks.instanceMatrix.count; i += 3) {
        const [x, z] = path[i],
          [nx, nz] = path[i + 2]
        pose.position.set(x, (path[i][2] ?? 0) + 0.067, z)
        pose.rotation.set(-Math.PI / 2, -Math.atan2(nx - x, z - nz), 0, 'YXZ')
        pose.updateMatrix()
        marks.setMatrixAt(marks.count++, pose.matrix)
      }
      marks.instanceMatrix.needsUpdate = true
    }
    const distance = Math.hypot(tx - px, tz - pz, height - s[K.EYE] - s[K.LOWER] + 1.65)
    const [x, z] = path.length > 8 ? path[6] : target
    const y = path.length > 8 ? (path[6][2] ?? 0) + 1 : height + 1
    if (target[3] && distance < 14) {
      const aim = [K.KEYPAD, K.SCOPE, K.FUSE, K.BRANCH].includes(kind)
      return {
        x: kind === K.BREACH ? tx - 1.5 : tx,
        z: aim ? tz - 2.15 : [K.BLACKOUT, K.EYE_CAM].includes(kind) ? tz - 1 : tz,
        y: target[3],
        focus: true,
        distance,
        path,
      }
    }
    if (kind === K.DISABLE && distance < 16) return { x: tx, z: tz - 1, y: 3.58, distance, path }
    if (kind === K.OFFICER && distance < 15) return { x: tx, z: tz, y: 1.95, distance, path }
    return { x, z, y, distance, path }
  }
}
