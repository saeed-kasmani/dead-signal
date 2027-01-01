import { identity, skyline } from './district-art.js'
import { landmark, tracks, spans } from './landmarks.js'
import * as T from 'three'
import { road, kinds, regions } from './world.js'
import { floor, paint, barrier, wall } from './surfaces.js'
const K = STATE_OFFSETS

// Districts read every playable footprint from Blood. Only roofs, overhead
// crossings and scenery outside the fence are independent of ground collision.
export function corridor(g, s, api, accent) {
  const { box, cyl, rod, vec, decal, label, flat, group } = api
  const id = s[K.MAP_ID]
  const concrete = barrier,
    dark = paint(0x29343a),
    steel = paint(0x75858b),
    yellow = paint(0xe5a731)
  const stripe = paint(0xd8d1bb),
    glass = new T.MeshStandardMaterial({
      color: 0x304851,
      metalness: 0.69,
      roughness: 0.15,
      envMapIntensity: 1.35,
    }),
    tire = 0x171a1b
  const lamp = flat(0xffe5ae),
    red = flat(0xff4b31),
    lit = flat(accent)
  const asphalt = floor.clone()
  asphalt.color.set(id === 2 || id === 7 ? 0x909ca6 : id === 1 || id === 8 ? 0x9a8164 : 0x46494b)
  const paintwork = [0x575e47, 0x786a50, 0x465866, 0x9b5337].map((color) => paint(color))
  const design = identity(s[K.ROUTE])
  const signs = design ? [design.district, ...regions[id].slice(1)] : regions[id]
  const serial = label('DS  708', '#1b2021', '#ede5c8', 128)
  const chevron = label('› › › ›', '#171a1c', '#ffc245', 190)
  function truck(o, coat) {
    box(o, dark, 0, 0.76, 0, 2.36, 0.52, 6.8)
    box(o, coat, 0, 1.82, -1.04, 2.5, 1.8, 4.72)
    for (let z = -3.2; z < 1.3; z += 0.83) box(o, dark, 0, 1.84, z, 2.55, 1.85, 0.053)
    box(o, coat, 0, 1.43, 2.38, 2.45, 0.88, 2.04)
    box(o, glass, 0, 2.1, 2.12, 2.39, 0.7, 1.62)
    box(o, coat, 0, 2.51, 2.1, 2.5, 0.15, 1.75)
    box(o, dark, 0, 1.38, 3.41, 1.27, 0.52, 0.04)
    for (let y = 1.17; y < 1.61; y += 0.1) box(o, steel, 0, y, 3.44, 1.24, 0.026, 0.03)
    box(o, dark, 0, 0.89, 3.41, 2.55, 0.22, 0.15)
    decal(o, serial, 0, 0.93, 3.49, 0.53, 0.18)
    for (const dir of [-1, 1]) {
      for (const z of [-2.55, -1.3, 2.38]) {
        cyl(o, tire, dir * 1.13, 0.55, z, 0.55, 0.36, 14).rotation.z = Math.PI / 2
        cyl(o, steel, dir * 1.32, 0.55, z, 0.29, 0.05, 10).rotation.z = Math.PI / 2
      }
      box(o, lamp, dir * 0.94, 1.38, 3.42, 0.41, 0.24, 0.05)
      box(o, red, dir * 0.94, 0.82, -3.43, 0.31, 0.15, 0.05)
      box(o, coat, dir * 1.19, 2.15, 2.92, 0.09, 0.78, 0.12)
      box(o, dark, dir * 1.36, 2.15, 2.55, 0.18, 0.33, 0.14)
      box(o, steel, dir * 1.25, 2.09, 2.55, 0.25, 0.05, 0.07)
    }
  }
  function depot(o, w, d, h, tint) {
    box(o, wall, 0, h / 2, 0, w, h, d)
    box(o, dark, 0, h, 0, w + 0.32, 0.22, d + 0.32)
    box(o, tint, 0, h - 0.5, 0, w + 0.09, 0.64, d + 0.09)
    box(o, steel, -w * 0.23, h + 0.56, -d * 0.16, w * 0.3, 1.04, 2.24)
    for (const sign of [-1, 1]) {
      const f = group(o, (sign * w) / 2, 0, 0)
      f.rotation.y = (sign * Math.PI) / 2
      box(f, dark, 0, 1.55, 0.02, 3.8, 3.1, 0.14)
      for (let y = 0.18; y < 3; y += 0.24) box(f, steel, 0, y, 0.1, 3.6, 0.17, 0.04)
      box(f, tint, 0, 3.3, 0.34, 4.6, 0.15, 0.96)
      box(f, lamp, 0, 3.19, 0.29, 1.1, 0.06, 0.07)
      for (let u = -d / 2 + 0.41; u < d / 2; u += 3.3) {
        box(f, concrete, u, h / 2, 0.07, 0.24, h, 0.18)
        if (Math.abs(u) > 3) box(f, glass, u - 1.36, 2.15, 0.013, 2.28, 1.26, 0.08)
      }
      for (let y = 4.65; y < h - 0.98; y += 2.22) {
        box(f, glass, 0, y, 0.08, d - 0.5, 1.16, 0.13)
        for (let u = -d / 2 + 0.6; u < d / 2; u += 1.73) box(f, steel, u, y, 0.18, 0.08, 1.19, 0.12)
      }
    }
  }
  function tower(o) {
    for (let j = 0; j < 4; j++) {
      const f = group(o)
      f.rotation.y = (j * Math.PI) / 2
      box(f, steel, -1, 8, 1, 0.17, 16, 0.17)
      for (let h = 0; h < 16; h += 4) {
        rod(f, steel, vec(-1, h, 1), vec(1, h + 4, 1), 0.063)
        rod(f, steel, vec(1, h, 1), vec(-1, h + 4, 1), 0.063)
      }
      box(f, stripe, 0, 14, 1.3, 0.68, 3, 0.21)
    }
    cyl(o, dark, 0, 17, 0, 0.11, 5)
    cyl(o, red, 0, 19.5, 0, 0.15, 0.38)
  }
  const { mesh } = api
  const leaf = new T.DodecahedronGeometry(1, 0)
  const green = [0x193a28, 0x30563a, 0x4d6732, 0x6f813d]
  const natural = [1, 5, 7, 8].includes(id)
  const rock = id === 8 ? 0xa95e3c : id === 5 ? 0x455243 : 0x77818b
  const slate = paint(0x434b51)
  function mass(o, m, x, y, z, w, h, d) {
    const piece = mesh(o, leaf, m, x, y, z)
    piece.scale.set(w, h, d)
    piece.rotation.y = x + z * 3
    return piece
  }
  // Layer irregular sprays of leaves around a shadow-casting canopy.
  // Reuse one cutout per palette across all trees in the district.
  const crown = api.texture(256, 256, (c) => {
    let seed = 137
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 105; i++) {
      const a = rand() * Math.PI * 2,
        r = Math.sqrt(rand()) * 103
      const x = 128 + Math.cos(a) * r,
        y = 128 + Math.sin(a) * r
      const bright = 42 + Math.floor((1 - y / 256) * 31 + rand() * 19)
      for (let j = 0; j < 31; j++) {
        c.fillStyle = 'hsl(' + (74 + Math.floor(rand() * 45)) + ' 22% ' + (bright - rand() * 21) + '%)'
        c.beginPath()
        c.ellipse(
          x + rand() * 34 - 17,
          y + rand() * 34 - 17,
          2 + rand() * 5,
          1 + rand() * 2,
          rand() * 3,
          0,
          Math.PI * 2,
        )
        c.fill()
      }
    }
  })
  const fronds = [0x729352, 0x628659, 0x87a955].map(
    (color) =>
      new T.MeshStandardMaterial({
        map: crown,
        color,
        alphaTest: 0.45,
        roughness: 0.9,
        side: T.DoubleSide,
      }),
  )
  const sheet = new T.PlaneGeometry()
  function tree(o, h, pine, r) {
    mesh(o, new T.CylinderGeometry(0.126, 0.39, h * 0.76, 9), 0x473727, 0, h * 0.38, 0)
    for (let k = 0; k < 4; k++) {
      const a = r + k * 1.57
      rod(o, 0x473727, vec(0, 0.816, 0), vec(Math.sin(a) * 0.69, 0, Math.cos(a) * 0.69), 0.122)
      const bush = mesh(o, sheet, fronds[k % 3], Math.cos(a) * 0.83, 0.34, Math.sin(a) * 0.83)
      bush.scale.set(1.67, 1.08, 1)
      bush.rotation.y = a
    }
    if (pine) {
      for (let k = 0; k < 5; k++) {
        const size = h * (0.26 - k * 0.033)
        mesh(o, new T.ConeGeometry(size * 0.75, h * 0.39, 9), green[k % 2], 0, h * (0.37 + 0.123 * k), 0)
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 + r + k * 1.6
          const limb = mesh(
            o,
            sheet,
            fronds[(i + k) % 3],
            Math.sin(a) * size * 0.61,
            h * (0.253 + 0.123 * k),
            Math.cos(a) * size * 0.61,
          )
          limb.scale.set(size * 1.45, size * 1.24, 1)
          limb.rotation.set(-1.04, a, 0, 'YXZ')
        }
        mesh(o, new T.ConeGeometry(size * 0.66, h * 0.35, 9), 0xcfdfed, 0, h * (0.405 + 0.123 * k), 0)
      }
    } else {
      for (let k = 0; k < 8; k++) {
        const x = Math.cos(k * 2.4 + r) * (1 + (k % 3) * 0.62),
          z = Math.sin(k * 2.4 + r) * (1 + (k % 3) * 0.62)
        const y = h * (0.59 + 0.08 * (k % 4))
        rod(o, 0x594435, vec(0, y * 0.62, 0), vec(x, y, z), 0.12)
        mass(o, green[(k + r) % 4], x, y, z, 1.15, 1.18 + (k % 2) * 0.29, 1.13)
        for (let j = 0; j < 3; j++) {
          const card = mesh(o, sheet, fronds[(r + k) % 3], x, y, z)
          card.scale.set(4.75, 4.25 + (k % 2) * 0.5, 1)
          card.rotation.set((j - 1) * 0.62, j * 1.04 + r + k, k * 0.68)
        }
      }
    }
    for (let k = 0; k < 6; k++)
      mass(
        o,
        pine ? 0xd8e7ec : green[(k + r) % 4],
        Math.sin(k) * 0.73,
        0.14,
        Math.cos(k) * 0.7,
        0.65,
        0.25,
        0.6,
      )
  }
  // Cross sections taper the fenders, windscreen and rear glass. Keep the
  // outer dimensions inside the two by 4.4 metre collision footprint.
  function shell(o, m, sections) {
    const shape = new T.BoxGeometry(2, 1, 2, 1, sections.length - 1, 1)
    const pos = shape.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const [y, x, back, front] = sections[Math.round((pos.getY(i) + 0.5) * (sections.length - 1))]
      pos.setXYZ(i, x * pos.getX(i), y, pos.getZ(i) < 0 ? back : front)
    }
    shape.computeVertexNormals()
    mesh(o, shape, m, 0, 0, 0)
  }
  function vehicle(o, coat, wagon) {
    const rear = wagon ? -1.6 : -1.05
    shell(o, dark, [
      [0.26, 0.81, -2, 2],
      [0.44, 0.986, -2.17, 2.18],
    ])
    shell(o, coat, [
      [0.41, 0.96, -2.15, 2.17],
      [0.78, 0.994, -2.19, 2.18],
      [0.96, 0.91, -2.05, 1.28],
    ])
    shell(o, glass, [
      [0.95, 0.916, -1.87, 1.21],
      [1.42, 0.78, rear, 0.52],
    ])
    shell(o, coat, [
      [1.4, 0.81, rear - 0.05, 0.56],
      [1.49, 0.76, rear + 0.08, 0.44],
    ])
    box(o, dark, 0, 0.64, 2.184, 0.94, 0.25, 0.044)
    for (let i = 0; i < 3; i++) box(o, steel, 0, 0.58 + i * 0.07, 2.209, 0.88, 0.018, 0.02)
    decal(o, serial, 0, 0.466, 2.214, 0.52, 0.14)
    decal(o, serial, 0, 0.607, -2.2, 0.52, 0.14).rotation.y = Math.PI
    for (const side of [-1, 1]) {
      const x = side * 0.98
      for (const z of [-1.38, 1.38]) {
        cyl(o, dark, x * 0.96, 0.403, z, 0.435, 0.135, 18).rotation.z = Math.PI / 2
        cyl(o, tire, x, 0.382, z, 0.382, 0.157, 20).rotation.z = Math.PI / 2
        cyl(o, steel, x * 1.08, 0.382, z, 0.237, 0.035, 14).rotation.z = Math.PI / 2
        cyl(o, dark, x * 1.105, 0.382, z, 0.128, 0.023, 12).rotation.z = Math.PI / 2
      }
      for (const [from, to] of [
        [-1.86, rear],
        [-0.31, -0.31],
        [1.2, 0.51],
      ])
        rod(o, coat, vec(side * 0.916, 0.953, from), vec(side * 0.788, 1.417, to), 0.047)
      box(o, dark, x, 0.61, -0.31, 0.04, 0.55, 0.02)
      for (const z of [0.07, -1.05]) box(o, steel, x, 0.843, z, 0.046, 0.037, 0.22)
      box(o, coat, x * 1.04, 1.027, 0.89, 0.215, 0.112, 0.186)
      box(o, lamp, side * 0.721, 0.751, 2.177, 0.394, 0.113, 0.043)
      box(o, red, side * 0.751, 0.735, -2.181, 0.35, 0.155, 0.045)
      if (wagon) box(o, steel, side * 0.646, 1.512, -0.52, 0.048, 0.045, 1.76)
    }
  }
  const plaster = barrier.clone()
  plaster.color.set(0xeec59d)
  const shutter = paint(0x426b62)
  const lightWindow = new T.MeshStandardMaterial({ color: 0x93836e, emissive: 0x694630, roughness: 0.32 })
  const shops = ['PHARMACY', 'BOOKS', 'CAFE', 'GROCERY'].map((title) =>
    label(title, '#16363b', '#f9e6c7', 118),
  )
  const site = s[K.SITE]
  spans(g, site, api, s, K)
  if (site === 6) tracks(g, api, dark, steel)
  const paths = road(id, s[K.ROUTE], site)
  const roadbed = asphalt.clone()
  if (natural) roadbed.color.set(id === 7 ? 0xbbc8cc : 0x916f4e)
  const width = (natural ? 4.6 : id === 6 ? 12 : 8) * (design ? [1, 0.8, 1.16, 0.95, 1.32][design.ep % 5] : 1)
  for (let i = 1; i < paths.length; i++) {
    const [x, z] = paths[i - 1],
      [u, v] = paths[i],
      len = Math.hypot(x - u, z - v)
    const street = group(g, (x + u) / 2, 0, (z + v) / 2)
    street.rotation.y = Math.atan2(x - u, z - v)
    decal(street, roadbed, 0, 0.009 + i * 0.0005, 0, width, len + 1, true)
    if (site === 7) {
      for (const side of [-1, 1]) {
        box(street, steel, side * 0.84, 0.07, 0, 0.095, 0.11, len)
        box(street, yellow, side * 3.1, 0.021, 0, 0.17, 0.025, len)
      }
      for (let z = -len / 2; z < len / 2; z += 1.36) box(street, dark, 0, 0.043, z, 2.43, 0.062, 0.31)
    } else if (!natural) {
      for (let k = -len / 2 + 2; k < len / 2; k += 5) box(street, stripe, 0, 0.021, k, 0.09, 0.01, 2.05)
      for (const side of [-1, 1]) {
        box(street, yellow, side * (width / 2 - 0.34), 0.021, 0, 0.1, 0.01, len)
        if (id === 6 || id === 0) {
          box(street, concrete, side * (width / 2 + 1.1), 0.016, 0, 2.15, 0.03, len)
          for (let j = -3; j <= 3; j++)
            box(street, stripe, side * width * 0.24, 0.022, j * 0.84 + len * 0.29, width * 0.43, 0.009, 0.48)
        }
      }
    }
  }
  if (id === 0 || id === 6) {
    for (let z of [-60, 0, 60]) decal(g, asphalt, 0, 0.017, z, 72, 7, true)
  }
  const canvas = paint(0x676848),
    tile = id === 7 ? 0xdce6eb : 0x974c32
  const signsMat = signs.map((name) => label(name.toUpperCase(), '#13262e', '#eae5cf', 113))
  const cafe = label(id === 6 ? 'METRO' : 'MARKET', '#15363f', '#7ef6ff', 135)
  const textile = paint(0xb15e39)
  for (let j = 56; j < K.BOXES; j++) {
    const k = K.COVER + j * 5,
      type = kinds[s[K.PROPS + j]]
    if (!type) continue
    const o = group(g, s[k], 0, s[k + 1]),
      w = s[k + 2] * 2,
      d = s[k + 3] * 2,
      h = s[k + 4],
      coat = paintwork[(j + id) % 4]
    const sector = Math.floor((j - 56) / 35)
    if (type === 'landmark') {
      const materials = { dark, steel, yellow, glass, lamp, lit, coat, red, stripe, slate }
      if (design && (sector === 0 || sector === 3)) skyline(o, design, h, api, materials)
      else landmark(o, site, sector, h, api, materials)
      continue
    }
    if (type === 'tree' || type === 'pine') {
      tree(o, h, type === 'pine', j)
      continue
    }
    if (type === 'rock') {
      mass(o, rock, 0, h * 0.35, 0, w * 0.59, h * 0.72, d * 0.56)
      mass(o, id === 8 ? 0xc07d51 : rock, w * 0.28, 0.37, d * 0.33, w * 0.32, h * 0.43, d * 0.38)
      continue
    }
    if (type === 'truck') {
      truck(o, coat)
      continue
    }
    if (type === 'car') {
      if (j % 3 === 0) o.rotation.y = Math.PI
      vehicle(o, coat, j % 2 === 0)
      continue
    }
    if (type === 'city' || type === 'neon' || type === 'house') {
      const village = type === 'house'
      box(o, village ? plaster : wall, 0, h / 2, 0, w, h, d)
      box(o, slate, 0, h, 0, w + 0.4, 0.28, d + 0.32)
      if (village) {
        for (const sign of [-1, 1])
          box(o, tile, 0, h + 0.87, sign * d * 0.27, w + 0.52, 0.2, d * 0.64).rotation.x = sign * 0.44
        box(o, tile, 0, h + 1.7, 0, w + 0.48, 0.24, 0.35)
        for (const side of [-1, 1]) {
          for (let i = 1; i < 10; i++) {
            box(o, 0x894435, 0, h + 1.745 - i * 0.165, side * i * 0.358, w + 0.51, 0.082, 0.12).rotation.x =
              side * 0.44
          }
        }
        box(o, slate, 2, h + 2.45, 0.22, 0.8, 0.15, 0.93)
        box(o, wall, 2, h + 1.3, 0.22, 0.62, 2.25, 0.73)
      } else {
        box(o, steel, -1, h + 0.63, 0, 3.1, 1.2, 2.4)
        if (j % 6 === 0) tower(group(o, 1, h, 0))
      }
      for (let face = 0; face < 4; face++) {
        const f = group(o)
        f.rotation.y = (face * Math.PI) / 2
        const span = face % 2 ? d : w,
          z = (face % 2 ? w : d) / 2 + 0.03
        box(f, coat, 0, 1.66, z, 1.53, 3.28, 0.06)
        box(f, glass, 0, 2.06, z + 0.05, 1.17, 1.53, 0.047)
        box(f, steel, 0.56, 1.29, z + 0.112, 0.045, 0.37, 0.08)
        box(f, concrete, 0, 0.142, z + 0.199, 1.87, 0.28, 0.39)
        box(f, concrete, 0, 0.28, z, span, 0.56, 0.13)
        if (face % 2 === 0) {
          const drain = span * 0.449
          cyl(f, steel, drain, h * 0.5, z + 0.12, 0.065, h, 7)
          for (let t = 1; t < h; t += 3.13) box(f, dark, drain, t, z + 0.12, 0.19, 0.08, 0.19)
        }
        for (let y = 1.97; y < h - 0.45; y += 3.13) {
          for (let q = -1; q <= 1; q++) {
            if (y < 3 && !q) continue
            const x = q * span * 0.318
            box(f, dark, x, y, z, 1.74, 1.64, 0.08)
            box(
              f,
              (j + q + face + Math.floor(y)) % 6 === 0 ? (id === 6 ? lit : lightWindow) : glass,
              x,
              y,
              z + 0.05,
              1.49,
              1.45,
              0.06,
            )
            box(f, steel, x, y, z + 0.11, 0.065, 1.48, 0.06)
            box(f, village ? tile : concrete, x, y - 0.84, z + 0.1, 1.97, 0.14, 0.34)
            box(f, steel, x, y + 0.35, z + 0.116, 1.47, 0.046, 0.065)
            if (village) {
              for (const dir of [-1, 1]) box(f, shutter, x + dir * 1.034, y, z + 0.064, 0.344, 1.58, 0.109)
            } else if (y > 3 && q === 0 && (j + face) % 3 === 1) {
              box(f, concrete, 0, y - 1.03, z + 0.372, 3.29, 0.18, 0.83)
              box(f, dark, 0, y - 0.2, z + 0.77, 3.29, 0.08, 0.09)
              for (let v = -4; v <= 4; v++) box(f, steel, v * 0.39, y - 0.618, z + 0.77, 0.04, 0.826, 0.048)
            }
          }
          if (!village) box(f, steel, 0, y + 1.04, z, span, 0.18, 0.28)
        }
        if (face === 0 || face === 2) {
          box(f, coat, 0, 3.14, z + 0.56, span, 0.18, 1.21)
          decal(
            f,
            village ? signsMat[sector] : id === 6 ? cafe : shops[(j + face) % 4],
            0,
            3.14,
            z + 1.2,
            3.7,
            0.72,
          )
        }
      }
      continue
    }
    if (type === 'market' || type === 'tent') {
      box(o, type === 'tent' ? canvas : 0x926843, 0, h * 0.4, 0, w, h * 0.8, d)
      for (const side of [-1, 1]) {
        box(
          o,
          type === 'tent' ? canvas : textile,
          0,
          h * 0.93,
          side * d * 0.25,
          w + 0.32,
          0.21,
          d * 0.62,
        ).rotation.x = side * 0.34
        for (let n = -2; n <= 2; n++)
          box(o, side < 0 ? coat : stripe, n * w * 0.21, h * 0.54, side * (d / 2 + 0.03), 0.08, h, 0.06)
        decal(o, signsMat[sector], 0, 1.45, side * (d / 2 + 0.1), 2.55, 0.64).rotation.y =
          side < 0 ? Math.PI : 0
      }
      continue
    }
    if (type === 'shed' || type === 'hangar' || type === 'kiosk') {
      depot(o, w, d, h, coat)
      if (type === 'hangar') {
        for (let n = 0; n <= 9; n++) {
          const angle = (n * Math.PI) / 9
          box(
            o,
            canvas,
            Math.cos(angle) * w * 0.47,
            h + Math.sin(angle) * 2,
            0,
            w * 0.19,
            0.28,
            d + 0.4,
          ).rotation.z = angle - Math.PI / 2
        }
      }
      continue
    }
    if (type === 'tank' || type === 'stack') {
      cyl(o, steel, 0, h / 2, 0, w / 2, h, 20)
      for (let i = 0; i < 5; i++)
        cyl(o, i % 2 ? yellow : dark, 0, h * (0.08 + 0.22 * i), 0, w / 2 + 0.04, 0.17, 20)
      for (let i = 0; i < h; i += 0.43) box(o, dark, 0, i, d / 2 + 0.1, 0.62, 0.05, 0.1)
      continue
    }
    if (type === 'log' || type === 'pipe') {
      if (d > w) o.rotation.y = Math.PI / 2
      for (let n = 0; n < (type === 'log' ? 1 : 3); n++)
        cyl(
          o,
          n === 0 && type === 'log' ? 0x664932 : steel,
          0,
          0.44 + n * 0.68,
          0,
          0.47,
          Math.max(w, d),
        ).rotation.z = Math.PI / 2
      continue
    }
    box(
      o,
      type === 'cargo' ? coat : type === 'arch' || type === 'wall' ? 0xc78c68 : concrete,
      0,
      h / 2,
      0,
      w,
      h,
      d,
    )
    if (type === 'cargo') {
      for (let v = 0.12 - d / 2; v < d / 2; v += 0.34) box(o, coat, 0, h / 2, v, w + 0.12, h, 0.1)
      for (let u = 0.12 - w / 2; u < w / 2; u += 0.34) box(o, coat, u, h / 2, 0, 0.1, h, d + 0.12)
      for (const y of [0.1, h - 0.1]) box(o, steel, 0, y, 0, w + 0.16, 0.14, d + 0.16)
      decal(o, serial, 0, 1, d / 2 + 0.12, 1.44, 0.46)
    } else if (type === 'watch' || type === 'crane') {
      box(o, glass, 0, h - 0.95, 0, w + 0.08, 1.32, d + 0.1)
      box(o, dark, 0, h, 0, w + 0.7, 0.33, d + 0.7)
      tower(group(o, 0, h, 0))
      if (type === 'crane') box(o, yellow, 0, h + 12, 0, 24, 1.1, 1.5)
    } else if (type === 'dish') {
      cyl(o, steel, 0, h + 1, 0, 0.44, 2.2)
      mesh(o, new T.SphereGeometry(3, 16, 8, 0, Math.PI * 2, 0, 1.16), stripe, 0, h + 1, 0).rotation.x = 1
    } else if (type === 'arch') {
      for (const dir of [-1, 1]) cyl(o, 0xc69167, dir * 1.35, h + 2, 0, 0.57, 4.2)
      box(o, 0xc98e6a, 0, h + 4.26, 0, 4.5, 0.71, 1.94)
    } else {
      box(o, type === 'wall' ? tile : yellow, 0, h, 0, w + 0.09, 0.12, d + 0.08)
      if (type === 'barrier') decal(o, chevron, 0, 0.71, d * 0.5 + 0.02, Math.min(w, 2.74), 0.42)
    }
  }
}
