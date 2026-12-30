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
    glass = paint(0x233a47, 0.16, 0.5),
    tire = 0x171a1b
  const lamp = flat(0xffe5ae),
    red = flat(0xff4b31),
    lit = flat(accent)
  const asphalt = floor.clone()
  asphalt.color.set(id === 2 || id === 7 ? 0x909ca6 : id === 1 || id === 8 ? 0x9a8164 : 0x46494b)
  const paintwork = [0x575e47, 0x786a50, 0x465866, 0x9b5337].map((color) => paint(color))
  const signs = ['CHECKPOINT', 'FREIGHT', 'UTILITIES', 'EVAC']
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
  for (let i = 0; i < 4; i++) {
    const z = 90 - i * 60
    const coat = paintwork[(id + i + s[K.ROUTE]) % 4]
    const lane = i === 1 ? 2 : i === 2 ? -3 : 0
    decal(g, asphalt, lane, 0.009, z, 10, 60, true)
    if (i !== 0) decal(g, asphalt, 0, 0.013, z + (i === 1 ? 6 : i === 2 ? -9 : 12), 72, 7, true)
    for (let k = -29; k < 30; k += 5) box(g, stripe, lane, 0.022, z + k, 0.092, 0.008, 2)
    for (const dir of [-1, 1]) {
      box(g, stripe, lane + 4.66 * dir, 0.021, z, 0.095, 0.008, 60)
      for (let k = -25; k <= 25; k += 10) box(g, yellow, lane + 4.37 * dir, 0.022, z + k, 0.14, 0.009, 6)
    }
    const b = 56 + i * 20
    for (let j = 0; j < 20; j++) {
      const a = K.COVER + 5 * (b + j)
      const o = group(g, s[a], 0, s[a + 1])
      const w = s[a + 2] * 2,
        d = s[a + 3] * 2,
        h = s[a + 4]
      if (j < 2) {
        if (j === 1) o.rotation.y = Math.PI
        truck(o, coat)
      } else if (j <= 6 || j === 14) {
        box(o, concrete, 0, h * 0.49, 0, w, h * 0.98, d * 0.74)
        box(o, concrete, 0, 0.18, 0, w, 0.36, d)
        box(o, yellow, 0, h - 0.08, 0, w + 0.035, 0.16, d * 0.78)
        for (let u = 0.25 - w / 2; u < w / 2; u += 0.6) box(o, dark, u, h - 0.08, 0, 0.29, 0.17, d * 0.8)
      } else if (j >= 8 && j <= 11) {
        if (i === 2 && j !== 9) {
          box(o, concrete, 0, h * 0.5, 0, w, h, d)
          for (const dir of [-1, 1]) {
            const r = Math.min(w * 0.45, d * 0.23)
            cyl(o, steel, 0, h + 2, dir * d * 0.24, r, 4.1, 18)
            for (const y of [h + 0.34, h + 2.4, h + 3.93])
              cyl(o, yellow, 0, y, dir * d * 0.24, r + 0.06, 0.14, 18)
          }
        } else if (i === 1 && j !== 9) {
          for (let k = 0; k < 3; k++) {
            box(o, paintwork[(j + k) % 4], 0, ((k + 0.5) * h) / 3, 0, w, h / 3 - 0.04, d)
            for (let y of [0, h / 3 - 0.1]) box(o, dark, 0, (k * h) / 3 + y, 0, w + 0.1, 0.1, d + 0.12)
          }
          for (let u = 0.26 - d / 2; u < d / 2; u += 0.54) box(o, steel, 0, h / 2, u, w + 0.1, h, 0.076)
        } else depot(o, w, d, h, coat)
        if (j === 10 && i !== 1) tower(group(o, 0, h, 0))
      } else if (j === 7) {
        box(o, concrete, 0, h / 2, 0, w, h, d)
        box(o, glass, 0, h * 0.68, 0, w + 0.05, 0.98, d + 0.05)
        box(o, dark, 0, h, 0, w + 0.6, 0.23, d + 0.6)
        for (let side of [-1, 1]) box(o, steel, side * (w / 2 - 0.07), h / 2, 0, 0.14, h, d + 0.1)
        if (i === 0 || i === 3) {
          box(o, dark, 0, h + 3, 0, w * 0.78, 6, d * 0.78)
          box(o, glass, 0, h + 5.1, 0, w * 0.81, 1.42, d * 0.8)
          box(o, steel, 0, h + 6, 0, w + 0.55, 0.25, d + 0.55)
          box(o, lit, 0, h + 5.82, 0, w + 0.5, 0.09, d + 0.5)
        }
      } else if (j === 16 || j === 17) {
        box(o, wall, 0, h / 2, 0, w, h, d)
        box(o, dark, 0, h, 0, w, 0.24, d + 0.15)
        decal(o, chevron, 0, 2.2, d / 2 + 0.02, 2.86, 0.87)
        for (let u = -5; u < 6; u += 2) box(o, concrete, u, h / 2, 0, 0.28, h, d + 0.14)
      } else {
        box(o, coat, 0, h / 2, 0, w, h, d)
        for (let dir of [-1, 1]) box(o, dark, w * 0.38 * dir, h / 2, 0, 0.14, h + 0.04, d + 0.05)
        for (let y of [0.12, h - 0.12]) box(o, steel, 0, y, 0, w + 0.04, 0.13, d + 0.08)
      }
    }
    // Gantry, loading bridge, hot service pipes, then a marked landing pad.
    const entry = group(g, 0, 0, z + 21)
    const title = label('0' + (i + 1) + '   /   ' + signs[i], '#1c333a', '#f9e7bb', 94)
    const left = K.COVER + (b + 8) * 5,
      right = K.COVER + (b + 10) * 5
    const a = s[left],
      c = s[right]
    if (i === 2) {
      for (const dz of [-1, 0, 1]) rod(entry, dz ? steel : coat, vec(a, 8, dz - 3), vec(c, 8, dz - 3), 0.42)
      for (const x of [-4, 4]) {
        for (const side of [-1, 1]) {
          rod(g, steel, vec(x + side * 0.57, 3, z), vec(x + side * 0.57, 7.88, z), 0.39)
          rod(
            g,
            side < 0 ? yellow : coat,
            vec(x + side * 0.57, 7.88, z),
            vec(x + side * 0.57, 7.88, z + 18),
            0.39,
          )
        }
      }
    } else if (i === 1) {
      box(entry, dark, 0, 7.3, -3, 55, 2.65, 4)
      box(entry, glass, 0, 7.5, -3, 55, 1.52, 4.1)
      for (let x = -26; x < 27; x += 2) box(entry, steel, x, 7.45, -3, 0.14, 2.45, 4.18)
    } else if (i === 3) {
      const pad = group(g, 0, 0.032, z + 12)
      cyl(pad, asphalt, 0, 0, 0, 8, 0.009, 48)
      for (let j = 0; j < 40; j++) {
        const p = group(pad)
        p.rotation.y = (j * Math.PI) / 20
        box(p, yellow, 0, 0.01, 6.8, 1.09, 0.01, 0.32)
      }
      for (const dir of [-1, 1]) box(pad, stripe, dir * 1.4, 0.01, 0, 0.63, 0.012, 5.6)
      box(pad, stripe, 0, 0.01, 0, 3, 0.013, 0.6)
    }
    for (let dir of [-1, 1]) box(entry, steel, dir * 26, 5.1, -2, 0.21, 2.52, 0.19)
    for (let h of [5.5, 6.25]) box(entry, steel, 0, h, -2, 54, 0.12, 0.24)
    for (let x = -26; x < 27; x += 2) rod(entry, steel, vec(x, 5.5, -2), vec(x + 1.85, 6.25, -2), 0.045)
    box(entry, dark, 0, 5.92, -1.82, 7.4, 1.63, 0.24)
    decal(entry, title, 0, 5.95, -1.68, 7.26, 1.49)
    box(entry, lit, 0, 5.1, -1.82, 7.4, 0.08, 0.26)
    for (const x of [-11, 11]) box(entry, lamp, x, 5.42, -2, 2.4, 0.09, 0.36)
  }
}
