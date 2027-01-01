import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const K = STATE_OFFSETS
const pi = Math.PI

// Horizontal body sections. The front of each model points down local -Z.
function coachwork(sections) {
  const vertices = [],
    uv = [],
    indices = [],
    sides = 40
  for (const [j, [y, width, front, rear, p = 0.32]] of sections.entries()) {
    const curve = (t) => Math.sign(t) * Math.abs(t) ** p
    for (let a = 0; a < sides; a++) {
      const theta = (a * 2 * pi) / sides
      vertices.push(
        width * curve(Math.cos(theta)),
        y,
        (front + rear + (rear - front) * curve(Math.sin(theta))) / 2,
      )
      uv.push(a / sides, j / (sections.length - 1))
      const k = j * sides + a,
        n = j * sides + ((a + 1) % sides)
      if (j) indices.push(k - sides, k, n, n, n - sides, k - sides)
    }
  }
  const last = (sections.length - 1) * sides
  for (let i = 1; i < sides - 1; i++) indices.push(0, i, i + 1, last, last + i + 1, last + i)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

export function motorPool(scene, s, api) {
  const { mesh, group, box, cyl, rod, vec, batch, flat, decal, label, texture } = api
  const paint = (color, roughness = 0.55, metalness = 0.24) =>
    new T.MeshStandardMaterial({ color, roughness, metalness })
  const rubber = paint(0x16191b, 0.91, 0),
    trim = paint(0x25292b),
    alloy = paint(0xbcc1bc, 0.32, 0.7)
  const glass = paint(0x364657, 0.12, 0.53)
  glass.envMapIntensity = 2.1
  // A shared stipple and vertical rain streaks break up the paint finish.
  const patina = texture(512, 256, (c, w, h) => {
    c.fillStyle = '#fff'
    c.fillRect(0, 0, w, h)
    let seed = 177
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (let i = 0; i < 2500; i++) {
      c.fillStyle = 'rgba(90,78,64,' + random() * 0.13 + ')'
      c.fillRect(random() * w, random() * h, 1 + random() * 2, random() ** 3 * 42)
    }
    for (let i = 0; i < 3800; i++) {
      c.fillStyle = 'rgba(122,107,92,' + random() * 0.55 + ')'
      c.fillRect(random() * w, h - random() ** 3 * 100, random() * 4, random() * 3)
    }
  })
  const headlights = flat(0xfff2be, {
    map: texture(128, 256, (c) => {
      const f = c.createLinearGradient(0, 0, 0, 256)
      f.addColorStop(0, '#ffffff00')
      f.addColorStop(0.84, '#ffffff66')
      f.addColorStop(1, '#ffffff00')
      c.fillStyle = f
      c.fillRect(0, 0, 128, 256)
      c.globalCompositeOperation = 'destination-in'
      const fall = c.createLinearGradient(0, 0, 128, 0)
      for (const [at, tint] of [
        [0, '#fff0'],
        [0.5, '#ffff'],
        [1, '#fff0'],
      ])
        fall.addColorStop(at, tint)
      c.fillStyle = fall
      c.fillRect(0, 0, 128, 256)
    }),
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    opacity: 0.61,
  })
  const white = flat(0xfff2cc),
    amber = flat(0xff9b32),
    ruby = paint(0x8a0b10, 0.24),
    red = flat(0xff3524)
  const shade = flat(0x090a0c, {
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
    map: texture(128, 128, (c) => {
      const f = c.createRadialGradient(64, 64, 26, 64, 64, 64)
      f.addColorStop(0, '#ffffffff')
      f.addColorStop(1, '#ffffff00')
      c.fillStyle = f
      c.fillRect(0, 0, 128, 128)
    }),
  })
  function round(g, m, x, y, z, w, h, d, r = 0.04) {
    return mesh(g, new RoundedBoxGeometry(w, h, d, 1, r), m, x, y, z)
  }
  function drum(g, m, x, y, z, r, w) {
    return cyl(g, m, x, y, z, r, w, 24).rotateZ(pi / 2)
  }
  // Bake distant vehicles and rotating wheels into vertex colors. Keep
  // each of these to one draw call even with many parked cars on screen.
  const baked = paint(0xffffff, 0.57, 0.21)
  baked.vertexColors = true
  function bake(g) {
    const parts = g.children.map((o) => {
      const shape = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry
      const count = shape.attributes.position.count,
        colors = new Float32Array(3 * count)
      for (let j = 0; j < count; j++) o.material.color.toArray(colors, 3 * j)
      shape.setAttribute('color', new T.BufferAttribute(colors, 3))
      if (shape !== o.geometry) o.geometry.dispose()
      return shape
    })
    g.clear()
    mesh(g, mergeGeometries(parts), baked, 0, 0, 0)
    parts.forEach((p) => p.dispose())
  }
  function tire(truck) {
    const g = new T.Group(),
      r = truck ? 0.51 : 0.365,
      width = truck ? 0.35 : 0.225
    drum(g, rubber, 0, 0, 0, r * 0.986, width)
    for (let i = 0; i < 32; i++) {
      const a = (i * pi) / 16
      box(
        g,
        rubber,
        0,
        Math.cos(a) * r * 0.987,
        Math.sin(a) * r * 0.987,
        width * 1.03,
        0.017,
        r * 0.13,
      ).rotation.x = a
    }
    const x = width * 0.5
    drum(g, alloy, x, 0, 0, r * 0.67, 0.019)
    drum(g, trim, x + 0.013, 0, 0, r * 0.59, 0.018)
    drum(g, alloy, x + 0.033, 0, 0, r * 0.25, 0.052)
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4,
        u = Math.cos(a),
        v = Math.sin(a)
      box(
        g,
        alloy,
        x + 0.024,
        r * 0.41 * u,
        r * 0.41 * v,
        0.033,
        r * 0.42,
        r * (truck ? 0.21 : 0.112),
      ).rotation.x = a + 0.14
      drum(g, trim, x + 0.062, r * 0.165 * u, r * 0.165 * v, 0.014, 0.013)
    }
    batch(g)
    bake(g)
    return g
  }
  const wheels = new Map()
  function prototype(truck, variant, far) {
    const root = new T.Group(),
      body = group(root)
    const skin = paint(
      (truck ? [0x56604c, 0x967140, 0x454e59] : [0xa93825, 0x45627c, 0xbbc1bd])[variant],
      truck ? 0.64 : 0.25,
      truck ? 0.28 : 0.49,
    )
    if (!far) skin.map = patina
    const base = truck ? 1.05 : 0.9
    const r = truck ? 0.51 : 0.365
    const axles = truck ? [-2.34, 1.24, 2.58] : [-1.38, 1.38]
    const shell = (m, sections) => mesh(body, coachwork(sections), m, 0, 0, 0)
    const block = (m, ...args) => box(body, m, ...args)
    if (truck) {
      block(trim, 0, 0.68, 0, 1.72, 0.42, 6.5)
      round(body, skin, 0, 1.23, -2.285, 2.4, 1.04, 2.1, 0.14)
      shell(glass, [
        [1.65, 1.167, -3.26, -1.38, 0.16],
        [2.41, 1.09, -2.96, -1.42, 0.2],
      ])
      round(body, skin, 0, 2.46, -2.18, 2.31, 0.15, 1.68, 0.07)
      block(skin, 0, 1.18, 1.078, 2.46, 0.68, 4.54)
      const tarp = paint(variant === 1 ? 0x948568 : 0x636b56, 0.99, 0)
      if (!far) tarp.map = patina
      shell(tarp, [
        [1.49, 1.24, -1.21, 3.36, 0.1],
        [2.41, 1.24, -1.21, 3.36, 0.1],
        [2.67, 1.04, -1.18, 3.33, 0.14],
        [2.74, 0.62, -1.17, 3.32, 0.16],
      ])
      block(trim, 0, 1.3, -3.34, 1.25, 0.64, 0.058)
      block(trim, 0, 0.729, -3.32, 2.47, 0.23, 0.21)
      block(trim, 0, 0.693, 3.31, 2.45, 0.23, 0.21)
      block(alloy, 0, 1.49, 3.362, 2.41, 0.052, 0.033)
      if (!far) {
        // Tail-mounted spare, towing hooks and a high exhaust stack.
        if (!wheels.has(true)) wheels.set(true, tire(true))
        const spare = wheels.get(true).clone()
        spare.position.set(-0.468, 1.975, 3.498)
        spare.rotation.y = -pi / 2
        spare.scale.setScalar(0.86)
        body.add(spare)
        for (const side of [-1, 1]) {
          mesh(body, new T.TorusGeometry(0.082, 0.018, 6, 14), alloy, side * 0.602, 0.59, 3.417)
          block(amber, side * 0.882, 2.538, -2.813, 0.136, 0.06, 0.089)
        }
        cyl(body, trim, 1.04, 1.876, -1.288, 0.076, 1.911)
        cyl(body, alloy, 1.04, 2.819, -1.288, 0.092, 0.083)
        for (let n = 0; n < 7; n++) block(alloy, 0, 1.04 + n * 0.081, -3.376, 1.2, 0.023, 0.012)
        block(skin, 0, 2.03, -3.12, 0.045, 0.81, 0.05).rotation.x = 0.375
        for (let n = 0; n < 6; n++) {
          const z = -1.09 + n * 0.852
          block(trim, 0, 2.736, z, 1.42, 0.025, 0.051)
          for (const side of [-1, 1]) {
            block(trim, side * 1.247, 1.96, z, 0.036, 0.96, 0.054)
            block(skin, side * 1.245, 1.211, z, 0.064, 0.65, 0.085)
            rod(body, trim, vec(side * 1.248, 2.42, z), vec(side * 1.05, 2.686, z), 0.032)
            rod(body, trim, vec(side * 1.05, 2.686, z), vec(side * 0.67, 2.738, z), 0.028)
            block(alloy, side * 1.271, 1.51, z, 0.022, 0.107, 0.084)
          }
        }
        round(body, trim, 0, 2.04, 3.363, 1.76, 0.79, 0.027)
        round(body, glass, 0, 2.04, 3.384, 1.65, 0.706, 0.02)
        for (let i = 0; i < 3; i++) block(trim, 0, 0.967 + i * 0.14, 3.361, 2.392, 0.021, 0.021)
        for (const side of [-1, 1]) {
          for (let i = 0; i < 5; i++) block(alloy, side * 0.941, 1.77 + i * 0.134, 3.377, 0.076, 0.025, 0.049)
          block(trim, side * 1.081, 1.201, 3.372, 0.072, 0.389, 0.065)
          block(amber, side * 1.095, 0.936, 3.408, 0.111, 0.097, 0.028)
          block(ruby, side * 0.984, 1.397, 3.375, 0.226, 0.064, 0.059)
          block(trim, side * 1.098, 0.414, 3.216, 0.362, 0.491, 0.063)
        }
        for (let i = -4; i <= 4; i++) block(i % 2 ? white : amber, i * 0.234, 0.7, 3.425, 0.21, 0.059, 0.027)
      }
    } else {
      shell(trim, [
        [0.185, 0.8, -2.02, 2.02],
        [0.32, 0.968, -2.174, 2.148],
        [0.42, 0.96, -2.16, 2.16],
      ])
      shell(skin, [
        [0.317, 0.95, -2.162, 2.15],
        [0.405, 0.978, -2.196, 2.17],
        [0.632, 0.997, -2.18, 2.19],
        [0.754, 0.99, -2.117, 2.18],
        [0.805, 0.968, -2.025, 2.14],
        [0.882, 0.941, -1.335, 2.043],
        [0.916, 0.925, -1.19, 1.93],
      ])
      shell(glass, [
        [0.903, 0.929, -1.24, 1.878, 0.35],
        [1.005, 0.893, -1.074, 1.75, 0.37],
        [1.403, 0.781, -0.412, 1.12, 0.42],
        [1.437, 0.758, -0.34, 1.065, 0.44],
      ])
      shell(skin, [
        [1.4, 0.788, -0.44, 1.145, 0.43],
        [1.468, 0.733, -0.344, 1.024, 0.46],
        [1.495, 0.58, -0.17, 0.87, 0.54],
      ])
      round(body, trim, 0, 0.523, -2.183, 1.12, 0.31, 0.054, 0.024)
      round(body, trim, 0, 0.706, 2.182, 1.63, 0.144, 0.048)
      if (!far) {
        for (let n = 0; n < 4; n++) block(alloy, 0, 0.415 + 0.067 * n, -2.217, 1.02, 0.013, 0.012)
        block(trim, 0, 0.35, 2.16, 1.776, 0.164, 0.05)
        block(skin, 0, 0.94, 2.021, 1.682, 0.042, 0.088)
        block(alloy, 0, 0.797, 2.18, 0.151, 0.037, 0.027)
        rod(body, trim, vec(0, 1.493, 0.622), vec(0, 1.604, 0.814), 0.024)
        for (let n = 0; n < 5; n++) {
          const t = (n + 1) / 6
          block(trim, 0, 1.005 + 0.398 * t, 1.758 - 0.63 * t, 1.19, 0.006, 0.012)
        }
        block(alloy, 0, 0.308, 2.155, 1.357, 0.026, 0.024)
        for (const side of [-1, 1]) {
          block(trim, side * 0.674, 0.324, 2.17, 0.287, 0.107, 0.038)
          block(alloy, side * 0.674, 0.322, 2.197, 0.225, 0.052, 0.028)
          block(ruby, side * 0.672, 0.684, 2.208, 0.472, 0.063, 0.019)
          block(flat(0xe63124), side * 0.655, 0.722, 2.218, 0.439, 0.023, 0.021)
          block(amber, side * 0.859, 0.718, 2.168, 0.075, 0.034, 0.023)
          block(trim, side * 0.722, 0.632, 2.161, 0.24, 0.018, 0.043)
        }
        for (const a of [-1, 1])
          block(trim, a * 0.42, 0.923, -1.214, 0.536, 0.022, 0.024).rotation.y = a * 0.088
      }
    }
    for (const side of [-1, 1]) {
      if (truck) {
        block(skin, side * 1.076, 2.014, -1.472, 0.137, 0.79, 0.139)
        block(white, side * 0.918, 1.141, -3.345, 0.413, 0.179, 0.06)
        block(amber, side * 1.12, 1.148, -3.312, 0.066, 0.167, 0.07)
        block(ruby, side * 0.92, 0.932, 3.363, 0.387, 0.16, 0.065)
        if (!far) {
          rod(body, skin, vec(side * 1.104, 1.697, -3.206), vec(side * 1.052, 2.412, -2.908), 0.072)
          block(trim, side * 1.274, 1.978, -2.774, 0.384, 0.04, 0.043)
          round(body, trim, side * 1.408, 2.028, -2.769, 0.18, 0.386, 0.116)
          block(alloy, side * 1.41, 2.03, -2.701, 0.14, 0.326, 0.024)
          block(trim, side * 1.154, 0.575, -1.601, 0.346, 0.074, 0.774)
          block(alloy, side * 1.206, 1.493, -1.61, 0.039, 0.056, 0.207)
          round(body, alloy, side * 0.952, 0.683, -0.272, 0.46, 0.638, 1.337, 0.1)
          for (const z of [-0.695, 0.145]) block(trim, side * 1.18, 0.675, z, 0.032, 0.549, 0.107)
          for (const z of [-1.805, 3.175]) block(rubber, side * 1.026, 0.448, z, 0.426, 0.583, 0.037)
          for (let j = 0; j < 3; j++) block(trim, side * 1.238, 1.032 + j * 0.17, 1.08, 0.025, 0.035, 4.46)
          block(trim, side * 0.888, 1.179, 3.363, 0.065, 0.491, 0.068)
        }
      } else {
        const x = side * 0.99
        const lamp = (m, y, z, w, h) => block(m, side * 0.736, y, z, w, h, 0.066).rotateY(-side * 0.22)
        lamp(trim, 0.69, -2.089, 0.433, 0.166)
        lamp(white, 0.72, -2.119, 0.397, 0.044)
        lamp(white, 0.658, -2.132, 0.137, 0.058)
        block(ruby, side * 0.722, 0.713, 2.152, 0.426, 0.131, 0.075).rotation.y = side * 0.17
        if (!far) {
          block(trim, x, 0.296, 0, 0.074, 0.09, 1.989)
          block(trim, x, 0.61, 0.295, 0.011, 0.553, 0.019)
          for (const z of [0.119, 1.162]) block(alloy, side * 0.964, 0.808, z, 0.037, 0.031, 0.179)
          for (const [a, b] of [
            [-1.084, -0.364],
            [0.278, 0.268],
            [1.59, 1.006],
          ]) {
            rod(
              body,
              a === 0.278 ? trim : skin,
              vec(side * 0.895, 0.911, a),
              vec(side * 0.749, 1.426, b),
              a === 0.278 ? 0.064 : 0.045,
            )
          }
          block(trim, x, 0.983, -0.811, 0.203, 0.056, 0.074)
          round(body, skin, x * 1.082, 1.023, -0.799, 0.209, 0.107, 0.158, 0.049)
          block(glass, x * 1.085, 1.02, -0.718, 0.162, 0.069, 0.021)
          block(trim, side * 0.96, 0.601, -0.737, 0.023, 0.427, 0.018)
          block(trim, side * 0.952, 0.883, 0, 0.029, 0.021, 1.65)
          block(alloy, side * 0.933, 0.907, 0.024, 0.031, 0.015, 1.87)
          block(amber, side * 0.909, 0.705, -2.057, 0.046, 0.075, 0.036)
        }
      }
      for (const z of axles) {
        drum(body, trim, side * (base + 0.077), r, z, r * 1.154, 0.064)
        if (far) drum(body, rubber, side * base, r, z, r, 0.282)
        else {
          const pivot = group(root, side * base, r, z)
          pivot.name = 'steering'
          if (!wheels.has(truck)) wheels.set(truck, tire(truck))
          const wheel = wheels.get(truck).clone()
          if (side < 0) wheel.rotation.y = pi
          pivot.add(wheel)
        }
      }
    }
    if (!far) {
      const plate = label(truck ? 'SK  7632' : 'DS  4209', '#d5d7ca', '#22262b', 151)
      decal(body, plate, 0, truck ? 1.211 : 0.532, truck ? 3.403 : 2.207, 0.499, 0.137)
      decal(body, plate, 0, truck ? 0.758 : 0.471, truck ? -3.435 : -2.234, 0.5, 0.14).rotation.y = pi
    }
    batch(body)
    if (far) bake(body)
    if (!far) {
      const lights = group(root)
      lights.name = 'brakeLights'
      for (const a of [-1, 1])
        box(
          lights,
          red,
          a * (truck ? 0.92 : 0.678),
          truck ? 0.936 : 0.739,
          truck ? 3.41 : 2.213,
          0.315,
          0.049,
          0.026,
        )
      box(lights, red, 0, truck ? 2.52 : 1.394, truck ? 3.363 : 1.156, 0.45, 0.04, 0.042)
      batch(lights)
      decal(root, shade, 0, 0.047, 0, truck ? 3.57 : 2.84, truck ? 9.04 : 6.2, true)
      const beams = group(root)
      beams.name = 'headlights'
      for (const side of [-1, 1])
        decal(beams, headlights, side * 0.986, 0.052, truck ? -6.28 : -5.02, 3.37, 6, true)
    }
    return root
  }
  const models = new Map(),
    fleet = []
  for (let i = 56; i < K.BOXES; i++) {
    const kind = s[K.PROPS + i]
    if (kind !== K.CAR && kind !== K.TRUCK) continue
    const truck = kind === K.TRUCK
    const variant = i >= 196 ? 0 : i % 3
    const make = (far) => {
      const key = [truck, variant, far].join()
      if (!models.has(key)) models.set(key, prototype(truck, variant, far))
      return models.get(key).clone()
    }
    const group3 = group(scene)
    const distant = make(true)
    group3.add(distant)
    fleet.push({ i, truck, make, group3, distant })
  }
  return (camera, range) => {
    const seat = s[K.SEAT + s[K.SELF]]
    for (const car of fleet) {
      const { i, truck, group3, distant } = car,
        b = K.COVER + i * 5,
        v = K.FLEET + i * K.ENGINE
      group3.position.set(s[b], 0, s[b + 1])
      group3.rotation.y = Math.atan2(-s[v], -s[v + 1])
      const dist = group3.position.distanceToSquared(camera.position)
      group3.visible = dist < 10000
      const near = seat === i || dist < range ** 2
      distant.visible = !near
      if (!near) {
        if (car.detail) car.detail.visible = false
        continue
      }
      if (!car.detail) {
        car.detail = car.make(false)
        group3.add(car.detail)
        car.lamps = car.detail.getObjectByName('headlights')
        car.brakes = car.detail.getObjectByName('brakeLights')
        car.axles = car.detail.children.filter((p) => p.name === 'steering')
      }
      const detail = car.detail
      detail.visible = true
      detail.children[0].rotation.z = s[v + 3] * Math.abs(s[v + 2]) * 0.0025
      const occupied = s[b + 4] < (truck ? 2 : 1)
      car.lamps.visible = occupied
      car.brakes.visible =
        occupied &&
        (seat === i
          ? !!s[K.TRIGGER] || s[K.WALK] * s[v + 2] < 0
          : Math.abs(s[v + 2]) < Math.abs(car.lastSpeed))
      car.lastSpeed = s[v + 2]
      for (const pivot of car.axles) {
        pivot.rotation.y = pivot.position.z < 0 ? -s[v + 3] * 0.53 : 0
        pivot.children[0].rotation.x = (-s[v + 4] / (truck ? 0.51 : 0.365)) * (pivot.position.x < 0 ? -1 : 1)
      }
    }
  }
}

// Shorten and raise the chase boom when a wall is behind the driver.
export function chase(camera, s, seat, yaw, pitch) {
  const truck = s[K.PROPS + seat] === K.TRUCK
  const dx = -Math.sin(yaw),
    dz = Math.cos(yaw),
    top = truck ? 2.84 : 1.63
  let len = (truck ? 9.15 : 6.65) + Math.max(0, 1 - camera.aspect) * 2
  const lift = truck ? 2.57 : 2.07
  for (let j = 0; j < K.BOXES; j++) {
    if (j === seat) continue
    const b = K.COVER + j * 5
    if (s[b + 4] < top) continue
    const x = s[b] - s[K.PX],
      z = s[b + 1] - s[K.PZ]
    const u = x / (dx || 1e-8),
      v = z / (dz || 1e-8)
    const a = (s[b + 2] + 0.21) / Math.abs(dx || 1e-8),
      d = (s[b + 3] + 0.21) / Math.abs(dz || 1e-8)
    const t = Math.max(u - a, v - d)
    if (t > 0 && t < len && t < Math.min(u + a, v + d) && s[b + 4] > top + (t * lift) / len) len = t
  }
  const angle = Math.max(-0.6, Math.min(0.15, pitch))
  camera.position.set(s[K.PX] + dx * len, top + lift - angle * 3, s[K.PZ] + dz * len)
  camera.rotation.set(-Math.atan2(lift + 1.15, len + 1.47) + angle * 0.6, -yaw, 0, 'YXZ')
}
