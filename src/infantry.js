import { faceMesh, faceMaterial } from './faces.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const K = STATE_OFFSETS
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const black = 0x101418,
  rubber = 0x22262b,
  strap = 0x333839,
  metal = 0x555b60,
  red = 0xa52c17
import operator from '../assets/operator.glb'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

// The CC0 model is supplied in a relaxed A pose. Bind it to the same
// coordinate system as the game, with hips and arms driven by IK.
const bind = [vec(0, 1.53, 0), vec(0, 1.53, 0)]
for (const side of [-1, 1]) {
  bind.push(
    vec(0.11 * side, 0.958, -0.034),
    vec(0.16 * side, 0.505, -0.046),
    vec(0.185 * side, 0.11, -0.062),
    vec(0.205 * side, 1.475, -0.054),
    vec(0.294 * side, 1.175, -0.032),
    vec(0.34 * side, 0.952, 0.044),
  )
}
const inverse = bind.map((v) => new T.Matrix4().makeTranslation(-v.x, -v.y, -v.z))
const smooth = (v, a, b) => T.MathUtils.smoothstep(v, a, b)
function weightMesh(geo) {
  geo.translate(0, 0.952, 0)
  const p = geo.attributes.position,
    indices = [],
    weights = [],
    colors = []
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(p.getX(i)),
      y = p.getY(i)
    // Leave the helmet and ear protectors intact and recess the original
    // balaclava under the fitted face and chin.
    if (y > 1.56 && y < 1.758 && x < 0.092 && p.getZ(i) > 0) {
      const inset = smooth(y, 1.56, 1.614) * (1 - smooth(y, 1.735, 1.758)) * (1 - smooth(x, 0.074, 0.092))
      p.setZ(i, p.getZ(i) * (1 - 0.62 * inset))
    }
    const offset = p.getX(i) < 0 ? 2 : 8
    const armEdge = 0.259 - 0.073 * smooth(y, 1.02, 1.4)
    const arm =
      smooth(x, armEdge - 0.018, armEdge + 0.022) * smooth(y, 0.73, 0.795) * (1 - smooth(y, 1.46, 1.58))
    const neck = smooth(y, 1.55, 1.635)
    const hip = (1 - smooth(y, 0.85, 1.02)) * (1 - arm)
    const wrist = 1 - smooth(y, 0.907, 1.007),
      elbow = 1 - smooth(y, 1.095, 1.25)
    const knee = 1 - smooth(y, 0.416, 0.596),
      ankle = 1 - smooth(y, 0.08, 0.192)
    const w = [
      [0, (1 - arm - hip) * (1 - neck)],
      [1, neck],
      [offset, hip * (1 - knee)],
      [offset + 1, hip * (knee - ankle)],
      [offset + 2, hip * ankle],
      [offset + 3, arm * (1 - elbow)],
      [offset + 4, arm * (elbow - wrist)],
      [offset + 5, arm * wrist],
    ]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
    const total = w.reduce((n, a) => n + a[1], 0)
    for (const [j, f] of w) {
      indices.push(j)
      weights.push(f / total)
    }
    const factor = y < 0.2 ? 0.22 : y > 1.64 ? 1.32 : 2.16
    colors.push(factor, factor, factor)
  }
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
}
let source
export const infantryReady = new GLTFLoader()
  .parseAsync(operator.buffer.slice(operator.byteOffset, operator.byteOffset + operator.byteLength), '')
  .then((file) => {
    const mesh = file.scene.children[0]
    weightMesh(mesh.geometry)
    mesh.material.vertexColors = true
    mesh.material.map.anisotropy = 4
    mesh.material.normalScale.set(0.82, 0.82)
    mesh.material.roughness = 0.89
    source = mesh
  })

const parts = {}
function gear(name, build) {
  const pieces = []
  function add(geo, color, x, y, z, ax = 0, ay = 0, az = 0) {
    if (geo.index) geo = geo.toNonIndexed()
    geo.rotateX(ax).rotateY(ay).rotateZ(az).translate(x, y, z)
    const rgb = new T.Color(color)
    const { position, uv } = geo.attributes
    const data = new Float32Array(position.count * 3)
    for (let i = 0; i < position.count; i++) {
      const u = position.getX(i),
        v = position.getY(i),
        w = position.getZ(i)
      uv.setXY(i, u * 1.7 + w * 0.76, v * 1.7 + w * 0.86)
      const f = 0.91 + 0.08 * Math.sin(u * 30 + v * 48 + w * 16)
      data.set([rgb.r * f, rgb.g * f, rgb.b * f], i * 3)
    }
    geo.setAttribute('color', new T.BufferAttribute(data, 3))
    pieces.push(geo)
  }
  function plate(c, x, y, z, w, h, d, r = 0.008, ax = 0, ay = 0, az = 0) {
    add(new RoundedBoxGeometry(w, h, d, 1, r), c, x, y, z, ax, ay, az)
  }
  function ball(c, x, y, z, w, h, d, ax = 0, ay = 0, az = 0) {
    add(new T.SphereGeometry(1, 12, 9).scale(w, h, d), c, x, y, z, ax, ay, az)
  }
  function tube(c, x, y, z, r, len, ax = 0, az = 0) {
    add(new T.CylinderGeometry(r, r, len, 10), c, x, y, z, ax, 0, az)
  }
  build(plate, ball, tube)
  parts[name] = mergeGeometries(pieces)
}
function buildKit() {
  gear('rig', (p, b, t) => {
    // Shouldered rifle points along local +Z. Hands meet the two grips.
    p(black, -0.078, -0.02, 0.244, 0.086, 0.102, 0.45, 0.016)
    p(metal, -0.078, 0.029, 0.298, 0.079, 0.026, 0.376)
    p(black, -0.078, -0.126, 0.37, 0.066, 0.179, 0.087, 0.011, -0.19)
    p(rubber, -0.078, -0.021, 0.563, 0.077, 0.083, 0.284)
    t(black, -0.078, -0.015, 0.766, 0.022, 0.208, Math.PI / 2)
    t(metal, -0.078, -0.015, 0.849, 0.03, 0.07, Math.PI / 2)
    t(black, -0.078, 0.081, 0.354, 0.049, 0.167, Math.PI / 2)
    t(0x752416, -0.078, 0.081, 0.44, 0.035, 0.008, Math.PI / 2)
    for (let j = 0; j < 6; j++) p(black, -0.078, 0.022, 0.448 + j * 0.042, 0.089, 0.022, 0.018)
    for (let j = 0; j < 4; j++) {
      t(rubber, -0.078, -0.015, 0.83 + j * 0.014, 0.032, 0.006, Math.PI / 2)
      p(metal, -0.078, -0.119 - j * 0.024, 0.39, 0.07, 0.006, 0.082, 0.002, -0.19)
    }
    t(black, -0.078, -0.015, 0.888, 0.018, 0.009, Math.PI / 2)
    p(strap, -0.03, -0.034, 0.548, 0.045, 0.057, 0.169)
    t(rubber, -0.028, -0.027, 0.655, 0.031, 0.1, Math.PI / 2)
    t(metal, -0.028, -0.027, 0.707, 0.021, 0.005, Math.PI / 2)
    for (let i = 0; i < 7; i++) p(metal, -0.078, -0.021, 0.472 + i * 0.033, 0.08, 0.016, 0.015)
    for (let i of [-1, 1]) {
      for (let j = 0; j < 3; j++)
        p(strap, -0.078 + i * 0.036, -0.14, 0.34 + 0.023 * j, 0.006, 0.124, 0.009, 0.003, -0.19)
      t(black, -0.078 + i * 0.047, 0.081, 0.364, 0.017, 0.031, 0, Math.PI / 2)
    }
    t(black, -0.078, 0.081, 0.445, 0.037, 0.009, Math.PI / 2)
    t(0x477485, -0.078, 0.081, 0.451, 0.028, 0.004, Math.PI / 2)
  })
}
function segment(mesh, from, to, index) {
  const dir = to.clone().sub(from)
  const original = bind[index + 1].clone().sub(bind[index])
  mesh.position.copy(from)
  mesh.scale.y = dir.length() / original.length()
  mesh.quaternion.setFromUnitVectors(original.normalize(), dir.normalize())
}
export function soldier(scene, map, glow, ally = false) {
  if (!parts.rig) buildKit()
  const g = new T.Group()
  scene.add(g)
  const bones = bind.map((v) => {
    const b = new T.Bone()
    b.position.copy(v)
    g.add(b)
    return b
  })
  const body = bones[0],
    head = bones[1]
  body.add(head)
  const rig = new T.Mesh(
    parts.rig,
    new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.56, roughness: 0.39 }),
  )
  rig.castShadow = rig.receiveShadow = true
  body.add(rig)
  {
    const { geometry, material } = source
    const suit = material.clone()
    suit.color.setRGB(
      ...[
        [1.04, 1.09, 1.08],
        [1.83, 1.52, 1.08],
        [1.54, 1.81, 2.04],
      ][map],
    )
    const model = new T.SkinnedMesh(geometry, suit)
    model.bind(new T.Skeleton(bones, inverse), new T.Matrix4())
    // A conservative bound covers standing, kneeling and fallen poses.
    // Avoid skinning every vertex on the CPU to recompute it per frame.
    model.boundingSphere = new T.Sphere(vec(0, 0.9, 0), 2.25)
    model.castShadow = model.receiveShadow = true
    g.add(model)
  }
  const pads = new T.MeshStandardMaterial({ roughness: 0.71, color: 0x353c3a })
  const webbing = new T.MeshStandardMaterial({ roughness: 0.86, color: 0x515544 })
  // Webbing, helmet comms and kneepads ride on their own bones.
  const buckle = new T.MeshStandardMaterial({ roughness: 0.45, metalness: 0.49, color: 0x6c7474 })
  const gearBins = new Map()
  function fit(parent, m, x, y, z, w, h, d, r = 0.004) {
    const geo = new RoundedBoxGeometry(w, h, d, 1, r)
    geo.translate(x, y, z)
    let materials = gearBins.get(parent)
    if (!materials) gearBins.set(parent, (materials = new Map()))
    if (!materials.has(m)) materials.set(m, [])
    materials.get(m).push(geo)
  }
  for (const side of [-1, 1]) {
    fit(head, pads, side * 0.116, 0.168, -0.038, 0.036, 0.094, 0.09, 0.016)
    fit(head, buckle, side * 0.123, 0.224, -0.035, 0.017, 0.017, 0.073)
    fit(body, pads, side * 0.128, -0.137, 0.137, 0.061, 0.098, 0.033)
    fit(body, buckle, side * 0.128, -0.12, 0.156, 0.048, 0.012, 0.011)
    for (let j = 0; j < 4; j++)
      fit(body, webbing, side * 0.137, -0.207 - j * 0.022, 0.166, 0.061, 0.012, 0.022)
    for (let j = 0; j < 3; j++) fit(body, pads, side * 0.109, -0.35 - j * 0.036, 0.193, 0.073, 0.019, 0.016)
    fit(body, webbing, side * 0.182, -0.49, 0.069, 0.094, 0.128, 0.093, 0.018)
    fit(body, pads, side * 0.182, -0.481, 0.12, 0.037, 0.115, 0.012)
    fit(body, buckle, side * 0.182, -0.499, 0.126, 0.029, 0.021, 0.009)
  }
  fit(body, pads, 0.17, 0.012, -0.14, 0.013, 0.331, 0.013)
  fit(body, webbing, 0.17, -0.21, -0.137, 0.09, 0.18, 0.105)
  const faceSkin = new T.Mesh(faceMesh(0), faceMaterial())
  faceSkin.castShadow = faceSkin.receiveShadow = true
  head.add(faceSkin)
  // Retaining straps wrap around the jaw, with a short headset boom.
  for (const sign of [-1, 1]) {
    const strap = new T.Mesh(new T.CapsuleGeometry(0.006, 0.108, 3, 7), pads)
    strap.position.set(0.072 * sign, 0.115, 0.051)
    strap.rotation.x = -0.5
    strap.rotation.z = -sign * 0.22
    head.add(strap)
  }
  const boom = new T.Mesh(
    new T.TubeGeometry(
      new T.CatmullRomCurve3([
        vec(0.12, 0.147, 0.018),
        vec(0.105, 0.107, 0.093),
        vec(0.068, 0.092, 0.128),
        vec(0.048, 0.093, 0.133),
      ]),
      10,
      0.0026,
      6,
      false,
    ),
    buckle,
  )
  head.add(boom)
  fit(head, pads, 0.04, 0.093, 0.133, 0.028, 0.014, 0.016, 0.007)
  const legs = [-1, 1].map((side, i) => {
    const ix = 2 + 6 * i
    const [thigh, shin, boot, arm, sleeve, hand] = bones.slice(ix, ix + 6)
    const patch = new T.Mesh(
      new T.CylinderGeometry(0.083, 0.08, 0.048, 16),
      new T.MeshStandardMaterial({ color: ally ? 0x22edec : red }),
    )
    patch.position.set(0.036 * side, -0.128, 0.011)
    patch.rotation.z = side * 0.27
    patch.userData.team = true
    arm.add(patch)
    fit(shin, pads, 0, -0.013, 0.082, 0.126, 0.14, 0.046, 0.021)
    fit(shin, webbing, 0, -0.017, 0.108, 0.103, 0.112, 0.019, 0.008)
    for (let j = 0; j < 3; j++) fit(shin, pads, 0, -0.041 + j * 0.02, 0.12, 0.063, 0.007, 0.004)
    return { side, ix, thigh, shin, boot, arm, sleeve, hand, plant: vec() }
  })
  for (const [parent, bins] of gearBins)
    for (const [m, parts] of bins) {
      const gear = new T.Mesh(mergeGeometries(parts), m)
      gear.castShadow = gear.receiveShadow = true
      parent.add(gear)
    }
  gearBins.clear()
  const flash = glow(rig, -0.078, -0.015, 0.91, 0xff9b37, 1.25)
  const core = glow(rig, -0.078, -0.015, 0.93, 0xffedb1, 0.56)
  const shadow = glow(g, 0, 0.03, 0, 0x000000, 1.3)
  shadow.material.blending = T.NormalBlending
  shadow.material.opacity = 0.95
  // Use a horizontal contact shadow instead of a camera-facing sprite.
  const ground = new T.Mesh(
    new T.PlaneGeometry(1.6, 1.3),
    new T.MeshBasicMaterial({
      map: shadow.material.map,
      color: 0,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    }),
  )
  shadow.removeFromParent()
  ground.rotation.x = -Math.PI / 2
  ground.position.y = 0.059
  g.add(ground)
  const detail = []
  g.traverse((part) => {
    if (part.isMesh && !part.isSkinnedMesh && part !== rig && part !== ground && !part.userData.team)
      detail.push(part)
  })
  let close = true
  let airborne = 0,
    land = 0,
    kick = 0,
    flinch = 0,
    lean = 0
  let initialized = false,
    run = 0,
    ready = 1,
    stride = 0,
    fallen = 0,
    heading = 0,
    stepX = 0,
    stepZ = 1
  function pose(s, a, i, dt, player = 0, range = 21) {
    const t = (player ? K.POSES : K.TACTICS) + i * K.RECORD
    const style = (i + map + (player ? 1 : 0)) % 4
    const range2 = (s[a] - s[K.PX]) ** 2 + (s[a + 2] - s[K.PZ]) ** 2
    const limit = (s[K.ADS] ? Math.max(56, range * 1.5) : range) + (close ? 2 : 0)
    if (range2 < limit * limit !== close) {
      close = !close
      for (const mesh of detail) mesh.visible = close
    }
    if (close) faceSkin.geometry = faceMesh(style)
    const alive = s[a + 3] > 0
    fallen = alive ? 0 : fallen + dt * 1.8
    const vx = s[a] - g.position.x,
      vz = s[a + 2] - g.position.z
    g.visible = true
    const foot = player ? s[a + 5] : s[K.LOOK + 3 * i + 2]
    g.position.set(s[a], foot, s[a + 2])
    const target = !player && s[K.ONLINE] === 2 ? K.PLAYERS + s[a + 7] * K.PLAYER_SIZE : 0
    const x = player ? s[player + K.AIM_X] : s[target + K.PX] - s[a],
      z = player ? s[player + K.AIM_Z] : s[target + K.PZ] - s[a + 2]
    const distance = Math.hypot(vx, vz)
    const patrolling = !player && s[K.TASK_COUNT] && s[t + K.PHASE] === 0
    const face = patrolling ? Math.atan2(s[K.LOOK + i * 3], s[K.LOOK + i * 3 + 1]) : Math.atan2(x, z)
    const speed = alive ? s[t + K.MOVING] : 0
    const sprint = smooth(speed, 5.9, 9)
    const reloadTime = player ? s[player + K.RELOAD] : 0
    const progress = reloadTime
      ? 1 - reloadTime / Math.max(0.01, s[player + K.INVENTORY + K.RELOAD_LENGTH - K.SMG_MAG])
      : 0
    const reload = smooth(progress, 0, 0.2) * (1 - smooth(progress, 0.75, 1))
    const traveling =
      alive &&
      (player ? sprint > 0.2 && !s[player + K.TRIGGER] : (patrolling || s[t + K.PHASE] === 1) && speed > 0)
    const duck = s[t + K.DUCK]
    const stepLength = 0.71 + 0.15 * smooth(speed, 2, 4) + 0.42 * sprint - 0.19 * duck
    const settled = initialized && distance < 1.4 && dt < 0.18
    const delta = (a) => Math.atan2(Math.sin(a), Math.cos(a))
    const damp = (a, b, k) => T.MathUtils.damp(a, b, k, dt)
    if (alive) {
      if (!settled) {
        g.rotation.y = face
        stride = i * 1.37
        heading = face
        initialized = true
      } else if (distance > 0.0001) {
        heading = Math.atan2(vx, vz)
        stride += (distance * Math.PI) / stepLength
      }
      g.rotation.y +=
        delta((traveling && !player && !patrolling ? heading : face) - g.rotation.y) *
        (1 - Math.exp(-dt * 16))
      stepX = Math.sin(heading - g.rotation.y)
      stepZ = Math.cos(heading - g.rotation.y)
    } else initialized = false
    const jumping = alive && player && Math.abs(s[player + K.VY]) > 0.09
    if (!jumping && airborne > 0.6) land = 0.065
    airborne = damp(airborne, jumping ? 1 : 0, 19)
    land = damp(land, 0, 12)
    run = damp(run, Math.min(1, speed / 2.1) * (1 - airborne), 16)
    lean = damp(lean, run * stepX, 10)
    const transfer = Math.sin(stride) * run
    const torsion = Math.cos(stride) * run
    const shoulderWidth = [1.03, 1.08, 1, 0.97][style]
    body.scale.x = shoulderWidth
    head.scale.x = 1 / shoulderWidth
    const firing = s[t + K.TRACER] > 0 && alive
    const breathe = Math.sin(s[K.ELAPSED] * 3.2 + i * 1.83)
    const lift = -(1 + Math.cos(2 * stride)) * (0.021 + 0.011 * sprint) * run + 0.005 * breathe - land
    kick = firing ? Math.max(kick, s[t + K.TRACER] * 0.84) : damp(kick, 0, 26)
    const recoil = kick
    const fall = Math.min(fallen, 1)
    const slump = fall * fall * (3 - 2 * fall)
    const height = s[a + 1] - foot + lift
    const pitch = player
      ? -Math.asin(s[player + K.AIM_Y])
      : -Math.atan2(s[target + K.EYE] - height, Math.hypot(x, z))
    flinch = Math.max(s[a + 9], damp(flinch, 0, 17))
    const hit = flinch
    const twist = T.MathUtils.clamp(delta(face - g.rotation.y), -0.55, 0.55)
    ready = damp(ready, traveling ? 0.08 : 1 - duck * 0.23 - 0.49 * reload, 10)
    body.position.set(
      0.027 * transfer + 0.038 * lean + 0.055 * slump * (style % 2 ? 1 : -1),
      height * (1 - slump) + 0.204 * slump,
      -recoil * 0.44 - 0.042 * duck - 0.44 * slump - 0.025 * reload,
    )
    body.rotation.set(
      0.107 + 0.095 * run + 0.11 * sprint + 0.18 * duck + 0.07 * reload - 0.9 * hit - 1.48 * slump,
      0.066 + twist * 0.4 + torsion * (0.08 + 0.065 * sprint) - 0.24 * reload + 0.28 * slump,
      0.049 * transfer - 0.14 * lean + slump * (style % 2 ? 0.41 : -0.41) - 0.027,
    )
    head.position.set(-0.035 * ready, 0.003 - duck * 0.018, 0.025 + ready * 0.041)
    head.rotation.set(
      T.MathUtils.clamp(0.68 * pitch, -0.58, 0.6) -
        0.09 -
        0.1 * run -
        0.08 * duck -
        hit * 0.9 +
        0.27 * reload +
        0.2 * slump,
      -body.rotation.y + twist + 0.03 * breathe + 0.37 * slump,
      -0.082 * ready - 0.5 * body.rotation.z,
    )
    rig.position.set(0.04 * reload, 0.009 * transfer + 0.03 * reload, -recoil - 0.079 * reload)
    rig.rotation.set(
      pitch * ready -
        0.105 +
        0.49 * (1 - ready) +
        0.038 * run * Math.cos(stride * 2) -
        0.06 * run -
        0.16 * duck -
        recoil * 2 +
        0.009 * breathe +
        slump * 0.41,
      -body.rotation.y + twist * ready,
      0.16 * (1 - ready) + 0.025 + hit + 0.67 * reload - 0.08 * transfer,
    )
    flash.visible = core.visible = firing
    body.updateMatrix()
    rig.updateMatrix()
    for (const { side, ix, thigh, shin, boot, arm, sleeve, hand, plant } of legs) {
      const shoulder = vec(side * 0.205, -0.055, -0.054).applyMatrix4(body.matrix)
      const wrist = (side < 0 ? vec(-0.136, -0.111, 0.214) : vec(0.002, -0.104, 0.463))
        .applyMatrix4(rig.matrix)
        .applyMatrix4(body.matrix)
      if (side > 0 && reload) {
        // Support hand releases the fore-end, draws from the belt and seats the magazine.
        const belt = vec(0.143, -0.413, 0.179).applyMatrix4(body.matrix)
        const well = vec(-0.028, -0.149, 0.355).applyMatrix4(rig.matrix).applyMatrix4(body.matrix)
        wrist.lerp(belt.lerp(well, smooth(progress, 0.32, 0.61)), reload)
      }
      const elbow = shoulder.clone().lerp(wrist, 0.55)
      const elbowAxis = wrist.clone().sub(shoulder).normalize()
      const outward = vec(side * 0.56, -1, -0.11)
      outward.addScaledVector(elbowAxis, -elbowAxis.dot(outward)).normalize()
      elbow.addScaledVector(
        outward,
        Math.sqrt(Math.max(0.002, 0.31 ** 2 - shoulder.distanceToSquared(wrist) / 4)),
      )
      segment(arm, shoulder, elbow, ix + 3)
      segment(sleeve, elbow, wrist, ix + 4)
      hand.position.copy(wrist)
      hand.quaternion.copy(body.quaternion).multiply(rig.quaternion)
      hand.rotateY(-side * 0.71)
      hand.rotateX(-1.47 + (side > 0 ? 0.64 * reload : 0))
      hand.scale.set(0.87, 0.72, 0.98)

      const hip = vec(
        side * 0.108 + body.position.x,
        body.position.y - 0.56 * Math.cos(body.rotation.x),
        -0.045 - 0.56 * Math.sin(body.rotation.x) + body.position.z,
      )
      const phase = (stride / (2 * Math.PI) + (side === 1 ? 0 : 0.5)) % 1
      const contact = 0.54 - 0.19 * sprint
      const swing = smooth(phase, contact, 1)
      const reach = stepLength * contact
      const travel = run * reach * (phase < contact ? 1 - (2 * phase) / contact : 2 * swing - 1)
      const clearance = phase < contact ? 0 : Math.sin((Math.PI * (phase - contact)) / (1 - contact))
      const ankle = vec(
        side * (0.145 + 0.081 * duck) + stepX * travel,
        0.11 + run * clearance * (0.14 + 0.16 * sprint - 0.05 * duck) + airborne * (0.19 + 0.095 * side),
        side * (0.14 * (1 - run) + duck * 0.119 + airborne * 0.17) +
          stepZ * travel +
          slump * (0.73 + 0.1 * side),
      )
      // Hold a planted foot in world space while the pelvis turns over it.
      const cosine = Math.cos(g.rotation.y),
        sine = Math.sin(g.rotation.y)
      if (settled && alive && phase < contact && run > 0.65 && airborne < 0.05 && plant.y > 0) {
        const px = plant.x - g.position.x,
          pz = plant.z - g.position.z
        const localX = px * cosine - pz * sine,
          localZ = px * sine + pz * cosine
        if (Math.hypot(localX - ankle.x, localZ - ankle.z) < 0.21) {
          ankle.x = localX
          ankle.z = localZ
        }
      }
      plant.set(
        g.position.x + ankle.x * cosine + ankle.z * sine,
        phase < contact ? 1 : 0,
        g.position.z - ankle.x * sine + ankle.z * cosine,
      )
      const knee = hip.clone().lerp(ankle, 0.5)
      const bend = Math.sqrt(Math.max(0.004, 0.452 ** 2 - hip.distanceToSquared(ankle) / 4))
      const normal = vec(0.28 * side, 0, 1)
      const axis = ankle.clone().sub(hip).normalize()
      normal.addScaledVector(axis, -normal.dot(axis)).normalize()
      knee.addScaledVector(normal, bend * (1 - slump))
      knee.y = Math.max(0.13, knee.y)
      segment(thigh, hip, knee, ix)
      segment(shin, knee, ankle, ix + 1)
      boot.scale.set(1, 1, 1)
      boot.position.copy(ankle)
      boot.rotation.x = run * clearance * (0.69 - 1.04 * swing) + 0.33 * airborne - 0.18 * slump
      boot.rotation.y = side * (0.17 + slump)
    }
    if (!alive && fallen > 6) g.visible = false
  }
  return { g, pose, type: K.SOLDIER }
}
