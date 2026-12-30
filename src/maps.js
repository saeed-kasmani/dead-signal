import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import sand from '../assets/sand.webp'
import sandN from '../assets/sandN.webp'
import stone from '../assets/rock.webp'
import stoneN from '../assets/rockN.webp'
import snow from '../assets/snow.webp'
import snowN from '../assets/snowN.webp'
import sunset from '../assets/dusk.webp'
import polar from '../assets/polar.webp'
const K = STATE_OFFSETS
const loader = new T.TextureLoader()
const skies = [null, sunset, polar].map((file) => {
  if (!file) return null
  const t = loader.load(file)
  t.colorSpace = T.SRGBColorSpace
  t.mapping = T.EquirectangularReflectionMapping
  return t
})
function tiled(file, repeat, linear = false) {
  const t = loader.load(file)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.setScalar(repeat)
  t.anisotropy = 4
  if (!linear) t.colorSpace = T.SRGBColorSpace
  return t
}
function finish(map, normalMap, n, color) {
  return new T.MeshStandardMaterial({
    color,
    map: tiled(map, n),
    normalMap: tiled(normalMap, n, true),
    roughness: 0.91,
  })
}
export const winter = finish(snow, snowN, 9, 0xeeeef4),
  dust = finish(sand, sandN, 9, 0xffe7be)
export const stonework = [0xe9bf8f, 0xffddb0, 0xffce9f, 0xc4a077].map((c) => finish(stone, stoneN, 1, c))
const PI = Math.PI
export function buildMap(scene, s, sun, hemi, api) {
  const { group, box, mesh, cyl, rod, flat, vec, glow, decal, batch, label, texture } = api
  const ice = s[K.MAP_ID] === 2
  const g = group(scene)
  // Fixed seeds keep the geometry in map previews and live runs identical.
  let seed = 182
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const amber = flat(0xffc570),
    lamp = flat(0xe0fcff),
    red = flat(0xff2814)
  const wall = 0x495968,
    black = 0x233443,
    rust = 0xae4225,
    plaster = 0xe6bb8b
  const rock = () => stonework[Math.floor(random() * 4)]
  const shadow = flat(0x161722, {
    map: texture(128, 128, (c) => {
      c.filter = 'blur(9px)'
      c.fillRect(10, 10, 108, 108)
    }),
    opacity: 0.65,
    transparent: true,
    depthWrite: false,
  })
  const tags = ice
    ? Array.from({ length: 6 }, (_, i) => label('N • 0' + (i + 1), '#102231', '#f6dba8', 143))
    : []
  const beacon = (x, y, z, color, size) => glow(scene, x, y, z, color, size, 0.85)
  scene.fog = new T.FogExp2(ice ? 0x667e9b : 0xf1b578, ice ? 0.022 : 0.018)
  hemi.color.set(ice ? 0xabcfff : 0xffe9da)
  hemi.groundColor.set(ice ? 0x7195c6 : 0xcca378)
  hemi.intensity = ice ? 0.98 : 1.26
  sun.color.set(ice ? 0xa1caff : 0xffcc85)
  sun.intensity = ice ? 1.15 : 3.42
  sun.position.set(ice ? 9 : -18, ice ? 14 : 12, -13)
  decal(g, ice ? winter : dust, 0, 0, 0, 62, 62, true)
  const blockCache = new Map()
  function brick(parent, x, y, z, w, h, d) {
    const id = [w, h, d].join()
    if (!blockCache.has(id)) {
      const geo = new RoundedBoxGeometry(w, h, d, 1, 0.049)
      const p = geo.attributes.position
      for (let i = 0; i < p.count; i++) {
        const v = Math.sin(p.getX(i) * 42 + p.getY(i) * 39 + p.getZ(i) * 95)
        p.setY(i, p.getY(i) + 0.013 * v)
      }
      blockCache.set(id, geo)
    }
    mesh(parent, blockCache.get(id), rock(), x, y, z)
  }
  const needles = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.99, side: T.DoubleSide })
  function pine(parent, x, z, h) {
    cyl(parent, black, x, h * 0.493, z, h * 0.012, h * 0.986, 6)
    const verts = [],
      colors = []
    // Each whorl has drooping, overlapping branches. Only the upper faces
    // near the spine collect snow, leaving dark gaps between branches.
    function face(a, b, c, color) {
      verts.push(...a, ...b, ...c)
      colors.push(...color, ...color, ...color)
    }
    for (let i = 0; i < 11; i++) {
      const y = 0.29 + i * 0.072
      for (let j = 0; j < 8; j++) {
        const theta = (j * PI) / 4 + i * 2.39 + random() * 0.36
        const r = (1.16 - y) * (0.147 + random() * 0.102)
        const point = (u, v, w) => [
          r * (Math.sin(theta) * u + Math.cos(theta) * v),
          y + w * r,
          r * (Math.cos(theta) * u - Math.sin(theta) * v),
        ]
        const top = point(0, 0, 0.14),
          tip = point(1, 0, -0.24 - random() * 0.29)
        const ridge = point(0.59, 0, -0.013)
        const snow = 0.31 + random() * 0.38
        for (const sign of [-1, 1]) {
          const edge = point(0.61, 0.42 * sign, -0.39)
          const base = point(0.04, sign * 0.17, -0.48)
          const dark = [0.019, 0.048, 0.049]
          face(base, edge, top, dark)
          face(tip, edge, top, dark)
          face(top, edge, ridge, [0.05, 0.12, 0.12])
          face(tip, edge, ridge, [0.03, 0.077, 0.08])
          if (random() > 0.24) {
            const bank = point(0.59, 0.32 * sign, -0.24)
            face(top, bank, ridge, [snow * 0.78, snow * 0.93, snow])
            face(tip, bank, ridge, [snow * 0.67, snow * 0.81, snow])
          }
        }
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    mesh(parent, geo, needles, x, 0, z).scale.setScalar(h)
  }
  function peaks(side) {
    const geo = new T.PlaneGeometry(150, 1, 250, 14)
    const p = geo.attributes.position
    const heights = []
    for (let i = 0; i <= 250; i++) {
      heights.push(
        19 + 5 * Math.cos(0.093 * i) + 3 * Math.sin(i * 0.18) + 1.25 * Math.sin(i * 0.47) + random() * 2,
      )
    }
    for (let i = 0; i < p.count; i++) {
      const k = i % 251,
        t = p.getY(i) + 0.5
      p.setXYZ(
        i,
        p.getX(i) + 2 * (1 - t) * Math.sin(0.35 * k),
        t * heights[k],
        (1 - t) * 16 + 2 * Math.sin(0.37 * k) + random() * 0.92,
      )
    }
    geo.computeVertexNormals()
    mesh(side, geo, 0xb7cce2, 0, -1, -57)
  }
  function palm(parent, x, z, h) {
    const trunk = group(parent, x, 0, z)
    trunk.rotation.z = random() * 0.34 - 0.17
    mesh(trunk, new T.CylinderGeometry(0.19, 0.38, h, 8), 0x614328, 0, h * 0.5, 0)
    for (let k = 0; k < 15; k++) {
      const axis = group(trunk, 0, h, 0)
      axis.rotation.y = 2.4 * k
      axis.rotation.x = random() * 0.94 - 0.58
      const scale = 2 + 1.5 * random()
      const geo = new T.PlaneGeometry(1, 1, 2, 13),
        p = geo.attributes.position
      for (let i = 0; i < p.count; i++) {
        const v = p.getY(i) + 0.5
        p.setXYZ(
          i,
          p.getX(i) * Math.sin(PI * v) ** 0.55 * (0.8 + random() * 0.48),
          scale * (0.84 * v - 1.14 * v * v) - Math.abs(p.getX(i)) * 0.43,
          scale * v,
        )
      }
      geo.computeVertexNormals()
      mesh(axis, geo, leaves, 0, 0, 0)
    }
  }
  const leaves = new T.MeshStandardMaterial({ color: 0x586138, side: T.DoubleSide, roughness: 0.9 })
  for (let j = 0; j < 4; j++) {
    const side = group(g)
    side.rotation.y = (j * PI) / 2
    side.translateZ(-12)
    side.scale.x = 5 / 3
    if (ice) peaks(side)
    else
      for (let i = -5; i <= 5; i++) {
        const h = 14 + random() * 21
        const geo = new T.CylinderGeometry(6 + random() * 5, 17, h, 32, 14)
        const p = geo.attributes.position
        for (let n = 0; n < p.count; n++) {
          const angle = Math.atan2(p.getZ(n), p.getX(n)),
            y = p.getY(n)
          const f =
            1 + 0.075 * Math.cos(angle * 11) + 0.046 * Math.sin(2 * y) + 0.023 * Math.sin(angle * 8 + y)
          p.setXYZ(n, p.getX(n) * f, y + 0.34 * Math.sin(angle * 9), p.getZ(n) * f)
        }
        geo.computeVertexNormals()
        const mesa = mesh(side, geo, rock(), i * 12, h * 0.45 - 5, -52 - random() * 12)
        mesa.rotation.z = random() * 0.17 - 0.085
      }
    if (ice) {
      box(side, wall, 0, 1.39, -18.34, 36, 2.78, 0.68)
      box(side, 0xe2f2fa, 0, 2.83, -18.34, 36, 0.13, 0.75)
      for (let i = -16; i <= 16; i += 4) {
        box(side, black, i, 1.44, -17.99, 0.16, 2.88, 0.14)
        box(side, amber, i, 2.45, -17.9, 0.094, 0.38, 0.03)
      }
      for (let i = 0; i < 20; i++) pine(side, random() * 49 - 24, -23 - random() * 14, 6 + random() * 11)
      const base = group(side, j % 2 ? 8 : -8, 0, -22)
      box(base, wall, 0, 3, 0, 11, 6, 7)
      box(base, rust, 0, 4.28, 0, 11.1, 1.85, 7.1)
      box(base, 0xe8edf3, 0, 6.1, 0, 11.55, 0.24, 7.44)
      for (let i = -4; i <= 4; i++) {
        box(base, black, i, 4.64, 3.58, 0.96, 1.36, 0.22)
        if (i % 3 !== 1) box(base, amber, i, 4.64, 3.71, 0.81, 1.05, 0.09)
      }
      if (j % 2 === 0) {
        cyl(base, black, 0, 7, 0, 3, 0.96, 24)
        const dome = new T.IcosahedronGeometry(4.2, 3)
        mesh(base, dome, 0xe3edf7, 0, 7.6, 0)
        const wire = new T.LineSegments(
          new T.WireframeGeometry(dome),
          new T.LineBasicMaterial({ color: 0x405774 }),
        )
        wire.position.set(0, 7.6, 0)
        base.add(wire)
        scene.attach(wire)
        cyl(base, red, 0, 11.99, 0, 0.1, 0.28)
      } else {
        for (let a of [-3, 0, 3]) {
          cyl(base, black, a, 10, 0, 0.13, 9)
          cyl(base, red, a, 14.6, 0, 0.14, 0.31)
        }
      }
      const pole = group(side, j % 2 ? -9 : 9, 0, -18.29)
      cyl(pole, wall, 0, 4.3, 0, 0.14, 8.6)
      box(pole, black, 0, 8, 0, 3.2, 1.2, 0.31)
      for (let i = -1; i <= 1; i++) box(pole, lamp, i, 8, 0.18, 0.84, 0.86, 0.08)
      const world = pole.localToWorld(vec(0, 8, 0.4))
      beacon(world.x, 8, world.z, 0xd4edff, 7)
      const light = new T.PointLight(0xffad5c, 46, 12)
      light.position.copy(base.localToWorld(vec(0, 4, 6)))
      scene.add(light)
    } else {
      box(side, rock(), 0, 1.8, -18.56, 37, 3.6, 1.12)
      for (let i = -15; i <= 15; i += 6) {
        const arch = group(side, i, 0, -18.7)
        for (let side of [-1, 1]) {
          box(arch, rock(), side * 2.6, 3.4, 0, 0.8, 6.8, 1.62)
          box(arch, plaster, side * 2.6, 6.6, 0, 1, 0.37, 1.92)
        }
        for (let k = 0; k < 13; k++) {
          if (i === 3 && k > 2 && k < 11) continue
          const theta = (PI * (k + 0.5)) / 13
          box(
            arch,
            rock(),
            Math.cos(theta) * 2.61,
            6.8 + Math.sin(theta) * 2.61,
            0,
            1.04,
            0.64,
            1.51,
          ).rotation.z = theta
        }
        if (i !== 3 && (j % 2 === 0 || i < 0)) box(arch, plaster, 0, 10, 0, 6, 0.46, 1.6)
        if (i === -9 || i === 15) {
          box(arch, 0x942b16, 2.63, 5.6, 0.93, 1.25, 4.25, 0.06)
          for (let sign of [-1, 1])
            box(arch, 0xdfa758, 2.63 + 0.24 * sign, 5.98, 0.98, 0.61, 0.125, 0.05).rotation.z = sign * 0.59
          box(arch, 0xdfa758, 2.63, 4, 0.98, 1.21, 0.11, 0.05)
        }
      }
      for (let i = 0; i < 6; i++) palm(side, random() * 30 - 15, -20 - random() * 9, 7 + random() * 7)
      const obelisk = group(side, j % 2 ? -12 : 7, 0, -26)
      mesh(obelisk, new T.CylinderGeometry(1.1, 2, 16, 4), rock(), 0, 8, 0).rotation.y = PI / 4
      mesh(obelisk, new T.ConeGeometry(1.17, 2.5, 4), 0xc79637, 0, 17.24, 0).rotation.y = PI / 4
    }
  }
  for (let i = 0; i < K.YARD; i++) {
    const b = K.COVER + i * 5,
      x = s[b],
      z = s[b + 1],
      w = s[b + 2] * 2,
      d = s[b + 3] * 2,
      h = s[b + 4]
    const o = group(g, x, 0, z)
    decal(g, shadow, x, 0.019, z, w + 1.55, d + 1.55, true)
    if (!ice) {
      for (let j = 0; j < 20; j++) {
        const sign = random() > 0.5 ? 1 : -1
        const size = 0.03 + 0.14 * random() ** 3
        const edge = random() > 0.5
        const pebble = mesh(
          o,
          new T.DodecahedronGeometry(size),
          rock(),
          edge ? (w * 0.5 + random() * 0.42) * sign : w * (random() - 0.5),
          0.008,
          edge ? d * (random() - 0.5) : (d * 0.5 + random() * 0.38) * sign,
        )
        pebble.scale.y = 0.62
        pebble.rotation.y = random() * PI
      }
    }
    if (ice) {
      const m = i < 4 ? (i % 2 ? rust : 0x556775) : 0x616c72
      box(o, m, 0, h / 2, 0, w - 0.06, h - 0.06, d - 0.06)
      box(o, 0xe7eff5, 0, h - 0.024, 0, w + 0.07, 0.112, d + 0.07)
      for (let j = 0; j < 4; j++) {
        const face = group(o)
        face.rotation.y = (j * PI) / 2
        const W = j % 2 ? d : w,
          D = j % 2 ? w : d
        for (let x = -W / 2 + 0.15; x < W / 2; x += 0.29)
          box(face, m, x, h / 2, D / 2, 0.071, h - 0.14, 0.076)
        for (let y of [0.12, h - 0.135]) box(face, black, 0, y, D / 2, W, 0.15, 0.11)
        for (let sign of [-1, 1]) box(face, black, sign * (W / 2 - 0.1), h / 2, D / 2, 0.19, h, 0.091)
        if (W > 1.8) decal(face, tags[i % 6], 0, h * 0.56, D / 2 + 0.061, 1.13, 0.5)
        if (W > 3.5)
          for (let k of [-1, 1])
            box(face, amber, k * (W / 2 - 0.28), h * 0.69, D / 2 + 0.065, 0.12, 0.29, 0.04)
      }
    } else {
      const cols = Math.ceil(w / 1.66),
        rows = Math.ceil(h / 0.63),
        depth = Math.ceil(d / 1.66)
      for (let a = 0; a < cols; a++)
        for (let r = 0; r < rows; r++)
          for (let q = 0; q < depth; q++) {
            brick(
              o,
              w * ((a + 0.5) / cols - 0.5),
              (h * (r + 0.5)) / rows,
              d * ((q + 0.5) / depth - 0.5),
              w / cols - 0.012,
              h / rows - 0.008,
              d / depth - 0.012,
            )
          }
      if (i < 5) {
        for (let sign of [-1, 1]) {
          box(o, 0xa44129, 0, h - 0.37, sign * (d / 2 + 0.009), w * 0.68, 0.45, 0.028)
          box(o, 0xe6ae50, 0, h - 0.53, sign * (d / 2 + 0.028), w * 0.68, 0.036, 0.014)
          box(o, 0xa44129, sign * (w / 2 + 0.009), h - 0.37, 0, 0.028, 0.45, d * 0.68)
        }
      }
    }
  }
  batch(g)
}

export function climate(scene, overlay, id) {
  const ice = id === 2
  scene.background = scene.environment = overlay.environment = skies[id]
  scene.backgroundIntensity = ice ? 0.34 : 1.35
  scene.backgroundRotation.y = scene.environmentRotation.y = 1.8
  scene.environmentIntensity = ice ? 0.33 : 0.5
  overlay.environmentIntensity = 0.8
  const geom = new T.BufferGeometry()
  const arr = new Float32Array((ice ? 4800 : 1600) * 3)
  for (let i = 0; i < arr.length; i += 3) {
    arr[i] = 60 * Math.random() - 30
    arr[i + 1] = 16 * Math.random()
    arr[i + 2] = 60 * Math.random() - 30
  }
  geom.setAttribute('position', new T.BufferAttribute(arr, 3))
  const flakes = new T.Points(
    geom,
    new T.PointsMaterial({
      size: ice ? 0.044 : 0.023,
      color: ice ? 0xf0f9ff : 0xffd696,
      opacity: 0.69,
      transparent: true,
      depthWrite: false,
    }),
  )
  flakes.frustumCulled = false
  scene.add(flakes)
  return (dt, motion, eye) => {
    flakes.position.set(eye.x, 0, eye.z)
    flakes.visible = motion
    if (!motion) return
    for (let i = 0; i < arr.length; i += 3) {
      arr[i] += dt * (ice ? 1.05 : 3.1)
      arr[i + 1] -= dt * (ice ? 1.5 + 0.56 * Math.sin(i) : 0.24)
      if (arr[i] > 30) arr[i] -= 60
      if (arr[i + 1] < 0) arr[i + 1] += 16
    }
    geom.attributes.position.needsUpdate = true
  }
}
