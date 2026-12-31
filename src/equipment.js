import * as T from 'three'
const K = STATE_OFFSETS

// Reuse a single set of interactive props per scene. A stage transition
// disposes them with the scene, including their materials and label textures.
export function equipment(scene, s, { group, box, cyl, mesh, flat, label, decal, glow, burst, vec }) {
  if (!s[K.SITE] || s[K.SITE] > 17) return () => {}
  const props = [],
    metal = 0x273741,
    edge = 0x9aadb6,
    yellow = 0xe6a72e
  const on = flat(0x49f4d0),
    warn = flat(0xff5026)
  const make = () => {
    const o = group(scene)
    props.push(o)
    return o
  }
  const array = make()
  for (let i = 0; i < 3; i++) {
    const node = group(array, (i - 1) * 1.25, 0, 0)
    box(node, metal, 0, 0.8, 0, 0.13, 1.6, 0.16)
    box(node, 0x172727, 0, 1.65, 0, 0.98, 1.05, 0.17)
    const plate = label(String(i + 1), '#aa2813', '#fff5d6', 214)
    for (const d of [-1, 1])
      decal(node, plate, 0, 1.65, d * 0.095, 0.9, 0.94).rotation.y = d < 0 ? Math.PI : 0
  }
  const valve = make()
  cyl(valve, edge, 0, 0.56, 0, 0.22, 1.12)
  cyl(valve, warn, 0, 1.65, 0, 0.4, 1.04, 12)
  for (const y of [1.14, 1.63, 2.17]) cyl(valve, metal, 0, y, 0, 0.447, 0.094)
  glow(valve, 0, 1.7, 0, 0xff451a, 2.5)
  const beacon = make()
  cyl(beacon, metal, 0, 1.56, 0, 0.082, 3.12)
  mesh(beacon, new T.SphereGeometry(0.42, 12, 8), on, 0, 3.2, 0)
  glow(beacon, 0, 3.2, 0, 0x44ffce, 3)
  const parcel = make()
  box(parcel, yellow, 0, 0.34, 0, 0.95, 0.57, 0.5)
  for (const x of [-0.31, 0.31]) box(parcel, metal, x, 0.352, 0, 0.084, 0.61, 0.53)
  box(parcel, metal, 0, 0.68, 0, 0.31, 0.12, 0.083)
  box(parcel, on, 0, 0.45, 0.26, 0.17, 0.071, 0.018)
  const pad = make(),
    office = make()
  for (const [o, id] of [
    [pad, 'A'],
    [office, 'B'],
  ]) {
    cyl(o, metal, 0, 0.04, 0, 1.29, 0.077, 16)
    cyl(o, on, 0, 0.08, 0, 1.19, 0.036, 16)
    cyl(o, metal, 0, 0.1, 0, 1, 0.031, 16)
    decal(o, label(id, '#1c2d38', '#8dffe9', 210), 0, 0.13, 0, 1.3, 1.3, true)
  }
  const bomb = make()
  for (let i = -1; i <= 1; i++) cyl(bomb, 0x94341d, i * 0.22, 0.41, 0, 0.112, 0.81)
  box(bomb, metal, 0, 0.45, 0.1, 0.76, 0.38, 0.18)
  box(bomb, warn, 0, 0.49, 0.2, 0.44, 0.14, 0.024)
  const tram = make()
  if (s[K.SITE] === 6) {
    box(tram, metal, 0, 0.51, 0, 2.2, 0.46, 4.4)
    box(tram, 0xe1e6dd, 0, 1.33, 0, 2.14, 1.35, 4.14)
    box(tram, 0x1e3a4c, 0, 2.23, 0, 2.1, 1, 4.02)
    box(tram, yellow, 0, 2.82, 0, 2.24, 0.22, 4.24)
    for (const side of [-1, 1]) {
      box(tram, 0xa12c21, side * 1.08, 1.52, 0, 0.038, 0.24, 4.19)
      box(tram, 0xa12c21, side * 1.08, 1.47, 0, 0.043, 0.93, 0.267)
      for (const z of [-1.95, -0.68, 0.68, 1.95]) box(tram, edge, side * 1.05, 2.26, z, 0.089, 1.03, 0.12)
      for (const z of [-1.36, 1.36])
        cyl(tram, metal, side * 0.79, 0.36, z, 0.35, 0.26).rotation.z = Math.PI / 2
      box(tram, on, 0, 1.12, side * 2.09, 1.7, 0.18, 0.04)
    }
  }
  let exploded = !!s[K.BLAST_Z]
  return (target, kind) => {
    for (const prop of props) prop.visible = false
    if (!exploded && s[K.BLAST_Z]) {
      exploded = true
      burst(vec(s[K.BLAST_X], 1, s[K.BLAST_Z]), true)
    }
    if (!target) return
    const m = K.POINTS + 6 * s[K.TASK_INDEX],
      x = s[m],
      z = s[m + 1]
    function show(o, u = x, v = z) {
      o.visible = true
      o.position.set(u, 0, v)
    }
    if (kind === K.KEYPAD) show(array)
    if (kind === K.FUSE || (kind === K.BRANCH && s[K.CHOICE_ID] === 1)) show(valve)
    if (kind === K.SCOPE) show(beacon)
    if (kind === K.LOAD_CASE || kind === K.TAKE) show(parcel)
    if (s[K.SITE] === 1 && kind === K.DELIVER && !s[K.CARRIER]) show(parcel, s[K.CASE_X], s[K.CASE_Z])
    if (kind === K.DUAL || kind === K.CHOICE) {
      if (!s[K.PAD_A]) show(pad)
      if (!s[K.PAD_B]) show(office, s[m + 4], s[m + 5])
    }
    if (kind === K.PLANT || (kind === K.WITHDRAW && !exploded)) show(bomb)
    if (s[K.SITE] === 6)
      show(tram, 31.5, 85 - (kind === K.ESCORT ? s[K.TASK_VALUE] : kind === K.TEAM_UP ? 165 : 0))
  }
}
