import { corridor } from './corridor.js'
import * as T from 'three'
import { floor, paint, barrier } from './surfaces.js'
import { winter, dust, stonework } from './maps.js'
const K = STATE_OFFSETS
const pi = Math.PI

// Shared geometry helpers batch static detail by material. Keep large scenery
// beyond the perimeter. Inside the playable space the Blood boxes set sizes.
export function landscape(scene, s, sun, hemi, api) {
  const { box, cyl, mesh, rod, vec, group, flat, glow, decal, batch, label } = api
  const id = s[K.MAP_ID],
    route = s[K.ROUTE]
  const long = !!s[K.TASK_COUNT]
  const dock = id === 3,
    forge = id === 4,
    jungle = id === 5,
    city = id === 6,
    ridge = id === 7 || id === 2,
    mesa = id === 8 || id === 1
  const g = group(scene)
  let seed = 1 + 127 * id + route
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const pick = (items) => items[Math.floor(rand() * items.length)]
  const [fog, sunlight, ambient, intensity, accent] = [
    [0x98aeba, 0xffeada, 0xcadff6, 2.31, 0x83eeff],
    [0xf1b578, 0xffd997, 0xffedd2, 3.05, 0xffb537],
    [0x667e9b, 0xc3daff, 0xd5ebff, 2.35, 0xff9e45],
    [0x91b6c8, 0xffedca, 0xb9e2ff, 2.2, 0xffad37],
    [0x6b372e, 0xff8744, 0xd7b7a2, 2.1, 0xff531a],
    [0x709181, 0xffefa2, 0xd8f6da, 3.3, 0xbbec55],
    [0x303555, 0x89affe, 0xb5c6ff, 1.05, 0x4aecff],
    [0xaabbd1, 0xfff5e4, 0xbfe1ff, 2.05, 0xffad3b],
    [0xe6976a, 0xffcb86, 0xf6d8aa, 3.4, 0xffb537],
  ][id]
  scene.fog = new T.FogExp2(fog, jungle ? 0.031 : city ? 0.017 : 0.021)
  hemi.color.set(ambient)
  hemi.groundColor.set(city ? 0x884d83 : jungle ? 0x50713a : forge ? 0xa04c2e : 0x9e9792)
  hemi.intensity = city ? 1.3 : 1.08
  sun.color.set(sunlight)
  sun.intensity = intensity
  sun.position.set(route % 2 ? 18 : -18, 10 + (route % 4) * 4, -11)
  const deck = floor.clone()
  deck.color.set(jungle ? 0x677156 : city ? 0x424d67 : forge ? 0x686059 : 0x82919a)
  const ground = ridge ? winter : mesa ? dust : id === 0 ? floor : deck
  if (long) {
    for (const z of [-90, -30, 30, 90]) decal(g, ground, 0, 0, z, 76, 60, true)
    corridor(g, s, api, accent)
  } else decal(g, ground, 0, 0, 0, 64, 64, true)
  const iron = paint(0x263642),
    steel = paint(0x819099),
    orange = paint(forge ? 0x983a21 : 0xd57723)
  const light = flat(accent),
    pink = flat(0xff438f),
    white = flat(0xdefbff)
  const coatings = [0x8a3626, 0x275476, 0x596764, 0xc69036].map((c) => paint(c))
  const leaves = [0x254832, 0x45743b, 0x6f943b, 0x304b23]
  const rock = new T.DodecahedronGeometry(1)
  function boulder(parent, x, y, z, w, h, d, m) {
    const o = mesh(parent, rock, m, x, y, z)
    o.scale.set(w, h, d)
    o.rotation.y = rand() * pi
    return o
  }
  function palm(parent, x, y, z, h) {
    const o = group(parent, x, y, z)
    const tilt = rand() * 0.24 - 0.12
    rod(o, 0x594738, vec(0, 0, 0), vec(h * tilt, h, 0), h * 0.034)
    for (let i = 0; i < 11; i++) {
      const f = group(o, h * tilt, h, 0)
      f.rotation.y = i * 2.4
      f.rotation.z = rand() * 0.8 - 0.17
      const m = pick(leaves)
      for (let j = 0; j < 4; j++) {
        const leaf = mesh(f, rock, m, (j + 0.6) * h * 0.109, -j * j * 0.016 * h, 0)
        leaf.scale.set(0.088 * h, 0.013 * h, (4 - j) * 0.019 * h)
        leaf.rotation.z = -j * 0.23
      }
    }
  }
  const yardLabel = label(
    ['RELAY', 'RESTRICTED', 'ICE', 'CARGO', 'CAUTION', 'BIO', 'TRANSIT', 'NORTH', 'VI'][id],
    '#11202a',
    '#f3dfa9',
    130,
  )
  for (let i = 0; i < (long ? 0 : K.YARD); i++) {
    const a = K.COVER + i * 5,
      h = s[a + 4],
      w = 2 * Math.max(s[a + 2], s[a + 3]),
      d = 2 * Math.min(s[a + 2], s[a + 3])
    const o = group(g, s[a], 0, s[a + 1])
    if (s[a + 3] > s[a + 2]) o.rotation.y = pi / 2
    if (mesa || ridge || jungle) {
      const base = mesa ? pick(stonework) : ridge ? steel : barrier
      box(o, base, 0, h * 0.5, 0, w, h, d)
      if (mesa) {
        for (let j = 0.2; j < h; j += 0.52) box(o, pick(stonework), 0, j, 0, w + 0.13, 0.12, d + 0.13)
        for (let x of [-1, 1]) box(o, stonework[1], x * (w / 2 - 0.14), h / 2, 0, 0.36, h, d + 0.19)
        box(o, stonework[2], 0, h - 0.06, 0, w + 0.36, 0.2, d + 0.35)
      } else if (ridge) {
        box(o, 0xeaf5ff, 0, h - 0.04, 0, w + 0.13, 0.16, d + 0.12)
        for (let x = -w / 2 + 0.23; x < w / 2; x += 1.35) box(o, iron, x, h / 2, 0, 0.09, h, d + 0.04)
        box(o, orange, 0, h * 0.65, 0, w + 0.1, 0.25, d + 0.1)
        for (let j = 0; j < 7; j++)
          boulder(o, w * (rand() - 0.5), 0.02, d * 0.5, 0.55, rand() * 0.38, 0.4, 0xdce8f2)
      } else {
        box(o, 0x31432f, 0, h - 0.1, 0, w + 0.1, 0.22, d + 0.12)
        for (let j = 0; j < 20; j++)
          boulder(
            o,
            (rand() - 0.5) * w,
            h,
            (rand() - 0.5) * d,
            0.45,
            0.12 + rand() * 0.22,
            0.42,
            pick(leaves),
          )
        for (let j = 0; j < 8; j++)
          cyl(o, pick(leaves), (rand() - 0.5) * w, h * 0.78, d * 0.505, 0.045, rand() * h * 0.7, 5)
      }
    } else {
      box(o, dock ? coatings[i % 4] : iron, 0, h * 0.5, 0, w, h, d)
      for (let y of [0.1, h - 0.1]) box(o, steel, 0, y, 0, w + 0.1, 0.13, d + 0.08)
      for (let x = -w / 2 + 0.12; x < w / 2; x += dock ? 0.29 : 0.74)
        box(o, dock ? coatings[i % 4] : steel, x, h * 0.5, 0, 0.075, h, d + 0.09)
      if (city && i < 4) {
        box(o, paint(0x234963), 0, h * 0.63, 0, w + 0.03, 1.1, d + 0.12)
        for (let x = -w / 2 + 0.14; x < w / 2; x += 1.5) box(o, iron, x, h * 0.5, 0, 0.095, h, d + 0.14)
      }
      if (!dock)
        for (let y of [0.26, h - 0.21])
          box(o, city && i % 2 ? pink : light, 0, y, 0, w + 0.15, 0.078, d + 0.15)
      if (forge) for (let j = 0; j < 5; j++) box(o, light, 0, 0.5 + j * 0.15, 0, w * 0.61, 0.066, d + 0.12)
    }
    if (w > 3 && !mesa)
      for (let side of [-1, 1]) {
        const tag = decal(o, yardLabel, 0, h * 0.56, side * (d / 2 + 0.09), 1.23, 0.43)
        tag.rotation.y = side < 0 ? pi : 0
      }
  }
  // Four distinct approaches to the perimeter.
  const perimeter = long
    ? [
        [0, 0, -90],
        [2, 0, 90],
        ...[-90, -30, 30, 90].flatMap((z) => [
          [1, -6, z],
          [3, 6, z],
        ]),
      ]
    : [0, 1, 2, 3].map((side) => [side, 0, 0])
  for (const [side, x0, z0] of perimeter) {
    const rim = group(g, x0, 0, z0)
    rim.rotation.y = (side * pi) / 2
    box(rim, mesa ? stonework[3] : barrier, 0, 0.7, -30.55, long && side % 2 === 0 ? 74 : 62, 1.4, 1)
    if (!mesa && !jungle)
      for (let x = -29; x <= 29; x += 4) {
        box(rim, iron, x, 1.6, -30.7, 0.12, 3.2, 0.12)
        for (let y of [1.85, 2.6, 3.1]) box(rim, steel, x + 2, y, -30.7, 4, 0.045, 0.045)
      }
    if (ridge || mesa || jungle)
      for (let j = 0; j < 14; j++) {
        const h = 8 + rand() * 26,
          x = rand() * 106 - 53
        if (ridge) {
          // Layer broken, snow-covered ridgelines behind the receiving dishes.
          const peak = new T.CylinderGeometry(1.4, 18, h, 13, 7, true)
          const p = peak.attributes.position
          const tilt = rand() * 0.48 - 0.24
          for (let k = 0; k < p.count; k++) {
            const a = p.getX(k),
              b = p.getY(k),
              c = p.getZ(k)
            const rough = Math.sin(a * 2.67 + b * 0.8) * Math.cos(c * 1.4 + a)
            p.setXYZ(k, a + b * tilt + rough * 1.4, b + rough * 2.1, c + rough * 2.1)
          }
          peak.computeVertexNormals()
          mesh(rim, peak, j % 3 === 0 ? 0x687a95 : 0xc2cfde, x, h / 2 - 3, -56 - rand() * 22)
        } else {
          const tint = mesa ? 0xac6045 : 0x3c5b46
          boulder(rim, x, 2, -57 - rand() * 9, 15, h, 15, tint)
          if (mesa)
            for (let k = 0; k < 3; k++)
              box(rim, k === 1 ? 0x9c5339 : tint, x, 3 + k * h * 0.24, -53, 12 - k, h * 0.25, 12 - k)
        }
      }
    if (jungle) {
      for (let j = 0; j < 19; j++) {
        const x = rand() * 64 - 32
        palm(rim, x, 0, -32 - rand() * 8, 7 + rand() * 10)
        boulder(rim, x, 2, -35, 5, 5, 4, pick(leaves))
      }
      for (let i = -3; i <= 3; i++) {
        const hoop = group(rim, i * 5, 0, long ? -44 : -34)
        mesh(hoop, new T.TorusGeometry(11, 0.18, 6, 20, pi), steel, 0, 0, 0).rotation.y = pi / 2
      }
    }
    if (id === 0) {
      for (let x = -26; x < 32; x += 12) {
        const h = 9 + rand() * 19
        box(rim, steel, x, h / 2, -42, 11.8, h, 12)
        box(rim, iron, x, h, -42, 12, 0.34, 12.35)
        for (let y = 3; y < h - 1; y += 2.6) {
          box(rim, iron, x, y, -35.96, 11.3, 1.29, 0.12)
          for (let j = -4; j <= 4; j += 2)
            if (rand() < 0.28) box(rim, rand() < 0.5 ? white : light, x + j, y, -35.88, 1.62, 0.93, 0.08)
        }
      }
    }
    if (city)
      for (let i = 0; i < 12; i++) {
        const x = i * 7 - 38,
          h = 14 + rand() * 42,
          z = -38 - rand() * 20
        box(rim, iron, x, h / 2, z, 6, h, 6)
        const neon = i % 2 ? light : pink
        box(rim, neon, x - 2.95, h / 2, z, 0.12, h, 6.1)
        for (let y = 4; y < h - 1; y += 1.8) {
          if (rand() < 0.25) continue
          box(rim, rand() < 0.3 ? neon : white, x, y, z + 3.02, 4.9, 0.24, 0.07)
        }
      }
    if (dock) {
      const crane = group(rim, side % 2 ? -14 : 12, 0, -35)
      for (const dir of [-1, 1]) {
        rod(crane, orange, vec(dir * 5, 0, 0), vec(dir * 1.4, 19, 0), 0.6)
        rod(crane, iron, vec(0, 24, 0), vec(dir * 16, 16, 0), 0.105)
        box(crane, orange, dir * 1.4, 20, 0, 0.5, 10, 0.7)
      }
      box(crane, orange, 0, 16, 0, 45, 1.4, 2)
      box(crane, steel, 5, 14.6, 0, 3, 2, 2.8)
      for (let x of [-15, -11]) cyl(crane, iron, x, 12, 0, 0.045, 8)
      box(crane, pick(coatings), -13, 7, 0, 6, 2.2, 2.4)
      for (let i = 0; i < 26; i++)
        box(rim, pick(coatings), (i % 9) * 7 - 28, 1 + Math.floor(i / 9) * 2, -41, 6.9, 1.96, 3)
    }
    if (forge)
      for (let x = -24; x < 26; x += 10) {
        const h = 13 + rand() * 18
        cyl(rim, iron, x, h / 2, -37, 2.3, h, 16)
        for (let y = 2; y < h; y += 2) cyl(rim, orange, x, y, -37, 2.45, 0.3, 16)
        cyl(rim, light, x, h - 0.5, -37, 2.48, 0.34)
        for (let i = 0; i < 3; i++) box(rim, i === 1 ? light : orange, x, 5 + i * 0.6, -31, 11, 0.44, 0.42)
      }
    if (ridge) {
      for (let x of [-15, 15]) {
        const tower = group(rim, x, 0, -34)
        cyl(tower, iron, 0, 5, 0, 0.85, 10)
        const dish = group(tower, 0, 10, 0)
        dish.rotation.z = -0.7
        mesh(
          dish,
          new T.SphereGeometry(6, 24, 10, 0, 2 * pi, pi * 0.64, pi * 0.36),
          0xe6e4de,
          0,
          4.7,
          0,
        ).material.side = T.DoubleSide
        for (let k of [-1, 1]) rod(dish, iron, vec(k * 5, 2, 0), vec(0, 6, 0), 0.075)
        cyl(dish, orange, 0, 6, 0, 0.49, 1)
      }
    }
    if (mesa)
      for (let x of [-14, 14]) {
        for (let dir of [-1, 1]) {
          cyl(rim, stonework[0], x + dir * 5, 6, -33, 1.24, 12, 9)
          box(rim, stonework[2], x + dir * 5, 11.7, -33, 3.5, 0.85, 3.5)
        }
        box(rim, stonework[3], x, 12.7, -33, 14, 1.4, 3.3)
        box(rim, stonework[0], x, 13.6, -33, 15, 0.58, 3.7)
      }
  }
  if (!long && (dock || city || forge)) {
    for (let x of [-13, 13]) {
      for (let z = -28; z < 30; z += 3) box(g, light, x, 0.013, z, 0.06, 0.014, 1.8)
      if (city || forge) {
        const line = group(g, x, 0, 0)
        box(line, iron, 0, 11, 0, 4.4, 1.2, 68)
        for (let sign of [-1, 1]) box(line, city ? pink : light, sign * 2.22, 11, 0, 0.08, 0.18, 68)
        for (let z of [-31, 31]) box(line, iron, 0, 5.5, z, 1.5, 11, 1.5)
      }
    }
  }
  if (city || forge) {
    for (let x of [-6, 6]) {
      const lamp = new T.PointLight(city && x < 0 ? 0xff247f : accent, 95, 15)
      lamp.position.set(x, 4, 2)
      scene.add(lamp)
      glow(scene, x, 4, 2, lamp.color, 1.1, 0.45)
    }
  }
  batch(g, long)
}
