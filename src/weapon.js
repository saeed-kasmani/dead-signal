import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { paint } from './surfaces.js'

const PI = Math.PI
const smooth = (t, a, b) => T.MathUtils.smoothstep(t, a, b)
function group(parent) {
  const g = new T.Group()
  parent.add(g)
  return g
}
// Each rigid assembly has its own pivot. Bake fine hardware by material so
// the number of screws and rail slots doesn't determine the draw count.
function fuse(g) {
  const bins = new Map()
  g.updateWorldMatrix(true, true)
  const local = g.matrixWorld.clone().invert()
  g.traverse((o) => {
    if (!o.isMesh) return
    const geom = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry
    geom.applyMatrix4(new T.Matrix4().multiplyMatrices(local, o.matrixWorld))
    const list = bins.get(o.material) || []
    list.push(geom)
    bins.set(o.material, list)
  })
  g.clear()
  for (const [m, list] of bins) {
    const combined = mergeGeometries(list)
    const component = new T.Mesh(combined, m)
    component.receiveShadow = component.castShadow = !m.transparent
    g.add(component)
    for (const geo of list) geo.dispose()
  }
}
export function weapon(parent, id, { glow, label }, preview = false) {
  const o = group(parent),
    body = group(o),
    bolt = group(o),
    mag = group(o),
    pump = group(o),
    hand = group(o)
  const pistol = id === 1,
    smg = id === 2,
    shotgun = id === 3,
    scope = id === 4
  const end = [-1.095, -0.617, -0.831, -1.24, -1.42][id]
  const sight = [0.163, 0.104, 0.137, 0.123, 0.175][id]
  const metal = paint(0x37414a, 0.32, 0.68),
    black = paint(0x151a1f, 0.46, 0.54),
    grey = paint(0x68727a, 0.28, 0.71)
  const skin = paint([0x364048, 0x424b52, 0xa08a63, 0x484746, 0x5a6353][id], 0.45, 0.48)
  const grip = paint(0x212529, 0.83, 0.01),
    glove = paint(0x35393b, 0.81, 0.03)
  const cloth = paint(0x535748, 0.95, 0),
    leather = paint(0x704127, 0.65, 0.11)
  const brass = paint(0xdba562, 0.25, 0.65)
  const diode = new T.MeshBasicMaterial({ color: 0xff4422 })
  const white = new T.MeshBasicMaterial({ color: 0xd0ebd4 })
  let target = body
  function add(geo, m, x, y, z) {
    const obj = new T.Mesh(geo, m)
    obj.position.set(x, y, z)
    target.add(obj)
    return obj
  }
  function box(m, x, y, z, w, h, d, r = 0.003) {
    return add(new RoundedBoxGeometry(w, h, d, 1, r), m, x, y, z)
  }
  function drum(m, x, y, z, r, d, axis = 'z', n = 20) {
    const part = add(new T.CylinderGeometry(r, r, d, n), m, x, y, z)
    if (axis === 'z') part.rotation.x = PI / 2
    if (axis === 'x') part.rotation.z = PI / 2
    return part
  }
  function ring(m, y, z, r, tube) {
    return add(new T.TorusGeometry(r, tube, 8, 36), m, 0, y, z)
  }
  // Knurled adjustment dials, a raised cap and engraved index marks.
  function dial(x, y, z, r, h, axis) {
    const parent = target,
      base = group(target)
    base.position.set(x, y, z)
    if (axis) base.rotation.z = (axis * PI) / 2
    target = base
    drum(black, 0, 0, 0, r, h, 'y', 32)
    drum(metal, 0, h * 0.46, 0, r * 1.05, h * 0.22, 'y', 32)
    drum(grip, 0, h * 0.59, 0, r * 0.89, h * 0.075, 'y', 32)
    box(grey, 0, h * 0.635, 0, r * 0.17, h * 0.02, r * 1.35)
    for (let j = 0; j < 30; j++) {
      const a = (j * PI) / 15
      box(
        j % 5 ? metal : grey,
        Math.sin(a) * r,
        h * 0.06,
        Math.cos(a) * r,
        r * 0.08,
        h * 0.62,
        r * 0.055,
        0.00015,
      ).rotation.y = a
    }
    target = parent
  }
  function screw(x, y, z) {
    drum(black, x, y, z, 0.008, 0.005, 'z', 10)
    box(grey, x, y, z + 0.0028, 0.011, 0.0014, 0.001).rotation.z = 0.6
  }
  function stamp(text, x, y, z, w, h) {
    add(new T.PlaneGeometry(w, h), label(text, null, '#ccccba', 113), x, y, z)
  }
  // Lower receiver and grip, with the stock cut away in first person.
  const magZ = pistol ? -0.343 : smg ? -0.403 : shotgun ? -0.46 : -0.49
  box(grip, 0, -0.135, -0.337, 0.089, 0.246, 0.126, 0.016).rotation.x = -0.24
  for (let j = 0; j < 9; j++) box(black, 0, -0.08 - j * 0.018, -0.35 + j * 0.004, 0.093, 0.006, 0.121)
  box(black, 0, -0.058, -0.407, 0.09, 0.048, 0.236)
  box(black, 0, -0.113, -0.418, 0.045, 0.014, 0.112)
  box(black, 0, -0.086, -0.466, 0.045, 0.071, 0.014)
  box(metal, 0, -0.089, -0.401, 0.016, 0.044, 0.016).rotation.x = 0.21
  if (preview && !pistol) {
    box(black, 0, -0.012, -0.13, 0.083, 0.094, 0.34)
    box(shotgun ? leather : skin, 0, -0.035, 0.034, 0.103, 0.146, 0.26, 0.018)
    box(grip, 0, -0.046, 0.159, 0.108, 0.191, 0.035, 0.012)
  }
  if (!pistol) {
    box(skin, 0, -0.012, -0.396, 0.123, 0.139, 0.343, 0.017)
    box(black, 0, 0.039, -0.402, 0.119, 0.063, 0.368, 0.014)
    box(metal, 0, -0.048, -0.257, 0.134, 0.05, 0.155, 0.01)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        drum(black, side * 0.061, -0.029, -0.302 - i * 0.094, 0.012, 0.009, 'x', 10)
      box(black, side * 0.061, 0.019, -0.42, 0.006, 0.045, 0.178)
      box(grey, side * 0.064, 0.018, -0.408, 0.006, 0.023, 0.105)
      box(black, side * 0.066, -0.048, -0.311, 0.017, 0.021, 0.082).rotation.x = 0.18
    }
    for (let k of [-1, 1]) {
      for (let j = 0; j < 6; j++) box(black, k * 0.062, -0.045, -0.421 - 0.012 * j, 0.007, 0.032, 0.005)
      for (let j of [-0.265, -0.522]) {
        drum(metal, k * 0.064, 0.013, j, 0.011, 0.009, 'x', 10)
        box(black, k * 0.069, 0.014, j, 0.002, 0.004, 0.017).rotation.x = 0.72
      }
      box(grey, k * 0.057, 0.058, -0.416, 0.003, 0.002, 0.285)
    }
    if (!shotgun) {
      const length = smg ? 0.146 : scope ? 0.421 : 0.329
      box(skin, 0, 0.006, -0.56 - length / 2, 0.112, 0.116, length, 0.019)
      for (let k of [-1, 1])
        for (let i = 0; i < Math.floor(length / 0.039); i++) {
          box(black, k * 0.055, 0.022, -0.584 - i * 0.039, 0.007, 0.025, 0.027, 0.003)
          box(metal, k * 0.058, -0.029, -0.584 - i * 0.039, 0.009, 0.015, 0.031)
        }
      drum(metal, 0, 0.009, (end - 0.55) / 2, 0.028, -end - 0.55)
      drum(black, 0, 0.009, end + 0.064, 0.045, 0.148)
      for (let i = 0; i < 5; i++) drum(grey, 0, 0.009, end + 0.012 + i * 0.015, 0.046, 0.003)
      box(black, 0, 0.075, -0.447, 0.078, 0.014, 0.485)
      const teeth = smg ? 18 : scope ? 32 : 28
      for (let i = 0; i < teeth; i++) {
        const z = -0.257 - i * 0.022
        box(metal, 0, 0.082, z, 0.081, 0.018, 0.014)
        box(grey, 0, 0.091, z, 0.063, 0.001, 0.011)
      }
    } else {
      drum(metal, 0, 0.032, -0.889, 0.043, 0.711)
      drum(black, 0, -0.05, -0.846, 0.035, 0.615)
      for (let i = 0; i < 4; i++) drum(grey, 0, 0.032, end + 0.016 * i, 0.044, 0.005)
      box(black, 0, 0.079, -0.831, 0.018, 0.012, 0.731)
      box(diode, 0, 0.12, -1.164, 0.014, 0.021, 0.032)
      for (let i = 0; i < 5; i++) {
        drum(black, -0.078, -0.005, -0.29 - i * 0.054, 0.028, 0.099, 'y')
        drum(i === 4 ? leather : brass, -0.078, 0.048, -0.29 - i * 0.054, 0.026, 0.014, 'y')
        drum(metal, -0.078, 0.056, -0.29 - i * 0.054, 0.01, 0.003, 'y')
      }
      target = pump
      box(leather, 0, -0.056, -0.814, 0.112, 0.096, 0.282, 0.017)
      for (let k = 0; k < 11; k++) box(grip, 0, -0.058, -0.701 - k * 0.022, 0.116, 0.099, 0.008)
      target = body
    }
  } else {
    box(grip, 0, -0.042, -0.45, 0.087, 0.076, 0.295, 0.009)
    drum(black, 0, 0.026, -0.567, 0.036, 0.111)
  }
  target = bolt
  if (pistol) {
    box(skin, 0, 0.028, -0.453, 0.096, 0.095, 0.308, 0.014)
    box(black, 0, 0.018, -0.296, 0.078, 0.074, 0.014, 0.007)
    for (let k of [-1, 1]) {
      for (let j = 0; j < 9; j++)
        box(black, k * 0.048, 0.024, -0.316 - j * 0.009, 0.005, 0.056, 0.005).rotation.x = 0.23
      box(black, k * 0.031, 0.087, -0.331, 0.027, 0.034, 0.043)
      box(white, k * 0.028, 0.092, -0.308, 0.008, 0.008, 0.004)
    }
    box(black, 0, 0.087, -0.59, 0.014, 0.03, 0.014)
    box(diode, 0, 0.103, -0.59, 0.012, 0.009, 0.013)
    for (const k of [-1, 1]) {
      for (let j = 0; j < 11; j++)
        box(metal, k * 0.03, -0.004 + j * 0.004, -0.286, 0.014, 0.001, 0.003, 0.0003)
      screw(k * 0.032, 0.062, -0.292)
      for (let j = 0; j < 6; j++)
        box(black, k * 0.048, 0.025, -0.55 + j * 0.008, 0.004, 0.046, 0.003).rotation.x = 0.24
    }
    box(black, 0, 0.076, -0.453, 0.049, 0.002, 0.15)
    box(metal, 0, 0.078, -0.458, 0.04, 0.003, 0.103)
    stamp('P12', 0, 0.022, -0.287, 0.059, 0.024)
  } else {
    box(black, -0.078, 0.009, -0.413, 0.037, 0.033, 0.027)
    drum(metal, -0.098, 0.009, -0.413, 0.017, 0.028, 'x')
    box(metal, 0.061, 0.017, -0.42, 0.008, 0.035, 0.119)
  }
  target = mag
  const height = smg ? 0.28 : scope ? 0.15 : 0.218
  box(
    black,
    0,
    -0.105 - height * 0.42,
    magZ,
    smg ? 0.071 : 0.091,
    height,
    pistol ? 0.094 : smg ? 0.091 : 0.124,
    0.01,
  )
  box(grip, 0, -0.095 - height * 0.9, magZ, 0.105, 0.029, smg ? 0.098 : 0.133)
  for (let k of [-1, 1])
    for (let j = 0; j < 3; j++)
      box(
        metal,
        k * (smg ? 0.036 : 0.046),
        -0.105 - height * 0.43,
        magZ - 0.029 + j * 0.029,
        0.007,
        height * 0.75,
        0.012,
      )
  target = body
  if (scope) {
    for (let j of [-0.313, -0.553]) {
      box(black, 0, 0.119, j, 0.119, 0.087, 0.058)
      ring(grey, sight, j, 0.081, 0.01)
    }
    drum(metal, 0, sight, -0.422, 0.079, 0.399)
    for (let i = 0; i < 9; i++) drum(black, 0, sight, -0.238 - i * 0.009, 0.087, 0.006)
    drum(black, 0, sight, -0.707, 0.1, 0.194)
    drum(grip, 0, sight, -0.22, 0.093, 0.061)
    ring(black, sight, -0.19, 0.084, 0.011)
    drum(
      new T.MeshPhysicalMaterial({ color: 0x193448, metalness: 0.54, roughness: 0.12, clearcoat: 1 }),
      0,
      sight,
      -0.191,
      0.076,
      0.007,
    )
    dial(0, sight + 0.091, -0.452, 0.042, 0.063, 0)
    for (let j = 0; j < 20; j++) {
      const angle = (PI * j) / 10
      box(
        j % 5 === 0 ? white : grey,
        Math.sin(angle) * 0.042,
        sight + 0.091,
        -0.452 + Math.cos(angle) * 0.042,
        0.003,
        0.012,
        0.003,
      )
    }
    for (let j of [-1, 1]) dial(j * 0.086, sight, -0.452, 0.042, 0.054, -j)
  } else if (!pistol) {
    const z = shotgun ? -0.329 : smg ? -0.435 : -0.387
    const radius = shotgun ? 0.03 : smg ? 0.047 : 0.06
    if (!shotgun) {
      box(black, 0, 0.099, z, 0.132, 0.055, 0.133, 0.008)
      box(metal, 0, 0.098, z + 0.067, 0.116, 0.043, 0.009)
      stamp(smg ? 'VX–9' : 'A3  /  07', 0, 0.098, z + 0.073, 0.073, 0.026)
      for (let k of [-1, 1]) {
        screw(k * 0.045, 0.1, z + 0.074)
        drum(grip, k * (radius + 0.013), sight - 0.027, z, 0.022, 0.031, 'x')
      }
      drum(
        new T.MeshPhysicalMaterial({
          color: 0x62acf0,
          transparent: true,
          opacity: 0.18,
          clearcoat: 1,
          iridescence: 0.8,
          roughness: 0.21,
          depthWrite: false,
        }),
        0,
        sight,
        z,
        radius,
        0.001,
      )
    }
    const steps = shotgun ? 2 : smg ? 4 : 7
    for (let i = 0; i < steps; i++)
      ring(i === 0 || i === steps - 1 ? metal : black, sight, z - i * 0.01, radius, 0.008)
    ring(grey, sight, z + 0.006, radius, 0.0014)
    if (!shotgun) {
      dial(-radius - 0.011, sight, z - 0.018, smg ? 0.018 : 0.025, 0.024, 1)
      dial(0, sight + radius + 0.009, z - 0.02, 0.018, 0.021, 0)
      for (let i = 0; i < 48; i++) {
        const a = (PI * i) / 24
        box(
          i % 6 ? metal : grey,
          Math.sin(a) * (radius + 0.007),
          sight + Math.cos(a) * (radius + 0.007),
          z - 0.004,
          0.002,
          0.003,
          0.012,
          0.0003,
        ).rotation.z = -a
      }
      ring(black, sight, z + 0.002, radius - 0.006, 0.0026)
      ring(grey, sight, z + 0.006, radius - 0.006, 0.00075)
      for (const sign of [-1, 1]) {
        const u = sign * 0.067
        box(black, u, 0.083, z - 0.006, 0.013, 0.06, 0.151, 0.004)
        for (const q of [-0.054, 0.034]) {
          drum(grey, u, 0.085, z + q, 0.012, 0.024, 'x', 8)
          drum(black, sign * 0.081, 0.085, z + q, 0.008, 0.006, 'x', 6)
        }
        box(metal, sign * 0.061, 0.074, -0.242, 0.023, 0.026, 0.033)
        screw(sign * 0.061, 0.073, -0.222)
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const z = -0.29 - i * 0.054
        drum(grey, -0.078, 0.059, z, 0.009, 0.002, 'y')
        drum(black, -0.078, 0.06, z, 0.003, 0.001, 'y')
        drum(brass, -0.078, 0.041, z, 0.027, 0.003, 'y')
        box(grip, -0.101, 0.007, z, 0.011, 0.017, 0.048, 0.003)
      }
      for (let k of [-1, 1]) {
        screw(k * 0.041, 0.032, -0.215)
        box(grey, k * 0.045, 0.068, -0.35, 0.002, 0.002, 0.222)
      }
      stamp('H-6', 0, 0.026, -0.215, 0.047, 0.018)
    }
    if (!shotgun) {
      box(black, 0, 0.086, -0.246, 0.149, 0.024, 0.043)
      for (let i = -2; i < 3; i++)
        box(i === 0 ? diode : grey, i * 0.017, 0.084, -0.222, 0.011, 0.007, 0.002)
    }
  }
  // The support hand moves with the pump and reaches for the magazine.
  const hold = pistol ? -0.357 : shotgun ? -0.806 : smg ? -0.587 : scope ? -0.766 : -0.688
  if (!preview) {
    target = hand
    function pad(m, x, y, z, w, h, d, angle = 0) {
      const piece = add(new T.SphereGeometry(1, 18, 12), m, x, y, z)
      piece.scale.set(w, h, d)
      piece.rotation.z = angle
      return piece
    }
    pad(glove, -0.062, -0.099, 0, 0.078, 0.081, 0.119, -0.42)
    for (let i = 0; i < 4; i++) {
      const z = -0.073 + i * 0.042
      pad(grip, -0.01, -0.117, z, 0.091, 0.034, 0.025, 0.16)
      pad(glove, 0.052, -0.081, z, 0.029, 0.052, 0.022, -0.16)
      box(grip, -0.115, -0.081, z, 0.029, 0.044, 0.032, 0.01).rotation.z = 0.33
    }
    pad(glove, -0.078, -0.012, -0.011, 0.031, 0.044, 0.105, -0.27).rotation.x = 0.23
    for (let j = 0; j < 4; j++) box(grip, -0.103, -0.006, -0.045 + j * 0.01, 0.009, 0.036, 0.006)
    function forearm(x, y, z, dx, dy, dz) {
      const start = new T.Vector3(x, y, z),
        dir = new T.Vector3(dx, dy, dz).normalize()
      function cuff(m, a, b, r1, r2) {
        const pos = start.clone().addScaledVector(dir, (a + b) * 0.5)
        const band = add(new T.CylinderGeometry(r2, r1, b - a, 20), m, pos.x, pos.y, pos.z)
        band.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir)
      }
      cuff(glove, -0.036, 0.075, 0.064, 0.078)
      cuff(grip, 0.045, 0.123, 0.083, 0.085)
      cuff(glove, 0.048, 0.056, 0.084, 0.085)
      cuff(glove, 0.11, 0.117, 0.086, 0.086)
      // Angle the folds across the forearm and vary their depth around it.
      const sleeve = new T.CylinderGeometry(0.135, 0.082, 0.52, 24, 40)
      const p = sleeve.attributes.position
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          theta = Math.atan2(x, z)
        const crease = Math.sin(98 * y + 0.86 * Math.sin(theta * 2 + y * 18) + 14 * x)
        const f =
          1 + 0.046 * crease + 0.035 * Math.cos(4 * theta + y * 21) + 0.027 * Math.sin(41 * y + theta)
        p.setXYZ(i, x * f, y, z * f)
      }
      sleeve.computeVertexNormals()
      const pos = start.clone().addScaledVector(dir, 0.374)
      add(sleeve, cloth, pos.x, pos.y, pos.z).quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir)
      cuff(grip, 0.119, 0.131, 0.092, 0.095)
    }
    forearm(-0.083, -0.109, 0.061, -0.53, -0.56, 0.77)
    box(grip, -0.185, -0.126, 0.092, 0.061, 0.032, 0.067, 0.008).rotation.z = 0.76
    box(glove, -0.196, -0.113, 0.09, 0.045, 0.012, 0.052, 0.006).rotation.z = 0.76
    target = body
    pad(grip, 0.032, -0.155, -0.319, 0.094, 0.094, 0.101, 0.21)
    forearm(0.064, -0.17, -0.284, 0.5, -0.53, 0.72)
  }
  if (!pistol) {
    target = body
    box(black, -0.064, -0.012, -0.355, 0.005, 0.05, 0.101)
    const info = add(
      new T.PlaneGeometry(0.085, 0.02),
      label('S.N.   73    02866', null, '#c0b49f', 80),
      -0.067,
      -0.014,
      -0.354,
    )
    info.rotation.y = -PI / 2
    for (let j = 0; j < 6; j++) box(metal, -0.07, 0.017, -0.323 - j * 0.007, 0.008, 0.018, 0.004, 0.0003)
    for (let k of [-1, 1]) {
      drum(metal, k * 0.061, -0.013, -0.254, 0.013, 0.022, 'x', 16)
      drum(black, k * 0.074, -0.013, -0.254, 0.008, 0.007, 'x', 6)
    }
  }
  for (const part of [body, mag, bolt, pump, hand]) if (part.children.length) fuse(part)
  const flash = glow(o, 0, 0.02, end - 0.056, 0xff9235, 0.54),
    fire = glow(o, 0, 0.02, end - 0.061, 0xfffbe1, 0.245)
  flash.visible = fire.visible = false
  const smoke = glow(o, 0, 0, end, 0xc3c6c9, 0.4)
  smoke.material.blending = T.NormalBlending
  smoke.visible = false
  function mechanics(reload, age, recoil) {
    const reach = smooth(reload, 0.08, 0.31) * (1 - smooth(reload, 0.73, 0.97))
    const extract = smooth(reload, 0.29, 0.5) * (1 - smooth(reload, 0.57, 0.75))
    const cycle = shotgun ? smooth(age, 0.14, 0.34) * (1 - smooth(age, 0.38, 0.54)) : 0
    bolt.position.z = (pistol ? 0.052 : 0.082) * recoil + cycle * 0.091
    pump.position.z = 0.142 * cycle
    mag.position.set(-0.085 * extract, -0.31 * extract, 0.082 * extract)
    mag.rotation.z = -extract * 0.29
    hand.position.set(
      -0.067 * extract + 0.022 * reach,
      -0.048 * reach - 0.31 * extract,
      hold + (magZ - hold) * reach + 0.142 * cycle + 0.06 * extract,
    )
    hand.rotation.x = 0.16 * reach
    smoke.visible = age < 0.42
    if (smoke.visible) {
      smoke.position.set(-0.084 * age, 0.04 + 0.43 * age, end - 0.04 - age * 0.29)
      smoke.scale.setScalar(0.19 + age * 1.4)
      smoke.material.opacity = (shotgun ? 0.41 : 0.22) * (1 - age / 0.42)
    }
    flash.visible = fire.visible = age < 0.052
    flash.material.rotation = age * 37
    flash.scale.setScalar((shotgun ? 0.96 : 0.61) * Math.max(0, 1 - age * 6))
  }
  return { o, mechanics, sight, end }
}
