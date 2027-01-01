import * as T from 'three'
import { stories } from './stories.js'
import { paint, wall } from './surfaces.js'

// Rooftop silhouettes and wayfinding colors for each story leg. Keep on
// top of a solid shopfront so the walkable frontage agrees with physics.
const styles = [
  'radio screen clinic 45e6d0',
  'wheel pylon mill f0b745',
  'phone sail dome 68aff3',
  'pylon phone radar c795ff',
  'torch cabin torch ff743c',
  'kiln mirror clinic 88e4c0',
  'fort mill pylon e39b47',
  'school press screen f6d06b',
  'dome fort sail ec8356',
  'fort cabin depot e9c489',
  'radar cabin radio 86d4ff',
  'kiln depot wheel ff7459',
  'radio radar press b4b3ff',
  'derrick dome radar 50d1ed',
  'mirror radar dome b498ff',
  'depot press sail f6b74b',
  'sail cabin mirror 81d5ef',
  'derrick wheel sail e38454',
  'screen school sail 6be1cb',
  'sail radar derrick d6c9ff',
  'kiln school wheel e17f4c',
  'mill tank sail 65e0eb',
  'tank depot kiln e6a078',
  'press fort kiln ff5b35',
  'wheel derrick press 89c5ee',
  'cabin mill radio b3de72',
  'mill depot cabin 42d6a3',
  'cabin radio mill e3c46f',
  'school dome radio a6d597',
  'mirror cabin radar f2a73d',
  'screen school depot 52edc5',
  'depot sail screen 4fa7ff',
  'pylon fort depot f99143',
  'phone dome clock eca6df',
  'clinic pylon depot fa6963',
  'cabin radio clinic ffd797',
  'radar mill radar 94f6e7',
  'tank pylon mirror 71c1fd',
  'fort radar radio bcaaff',
  'derrick depot clinic f47955',
  'fort clock dome e6c071',
  'mirror mill dome ffea9e',
  'mirror kiln school ee9d48',
  'fort pylon wheel e97847',
  'dome screen radio 64d8ec',
]
export function identity(route) {
  if (route < 1000) return null
  const ep = Math.floor((route - 1000) / 18)
  const act = Math.floor(((route - 1000) % 18) / 6)
  const parts = styles[ep].split(' ')
  return { ...stories[ep].acts[act], motif: parts[act], accent: '#' + parts[3], ep, act }
}
export function skyline(o, design, h, api, materials) {
  const { box, cyl, rod, vec, mesh, group, flat, label, decal } = api
  const { dark, steel, glass, lamp } = materials
  const { motif, district, accent } = design
  const trim = paint(accent),
    light = flat(accent)
  const roof = group(o, 0, h, 0)
  box(o, wall, 0, h / 2, 0, 6, h, 5)
  box(o, dark, 0, h, 0, 6.2, 0.24, 5.25)
  for (const side of [-1, 1]) {
    const f = group(o, 0, 0, side * 2.51)
    if (side < 0) f.rotation.y = Math.PI
    for (let y = 1.12; y < h - 1.35; y += 2.1) {
      box(f, glass, 0, y, 0, 5.7, 1.38, 0.06)
      for (let j = -2; j <= 2; j++) box(f, steel, j * 1.12, y, 0.06, 0.07, 1.42, 0.08)
      box(f, trim, 0, y - 0.73, 0.09, 5.86, 0.09, 0.21)
    }
    decal(f, label(district.toUpperCase(), '#101f27', accent, 147), 0, h - 0.8, 0.08, 5.68, 1.17)
    box(f, light, 0, h - 0.14, 0.09, 5.9, 0.046, 0.07)
  }
  const pole = (x, y, z, r, length, m = steel) => cyl(roof, m, x, y, z, r, length, 12)
  const beam = (x, y, z, X, Y, Z, r = 0.08, m = steel) => rod(roof, m, vec(x, y, z), vec(X, Y, Z), r)
  const circle = (x, y, z, r, m) => (pole(x, y, z, r, 0.22, m).rotation.x = Math.PI / 2)
  if (['radio', 'derrick', 'pylon', 'torch'].includes(motif)) {
    const top = motif === 'pylon' ? 14 : motif === 'torch' ? 6 : 10
    for (const side of [-1, 1]) {
      for (const z of [-0.85, 0.85]) {
        beam(side * 1.9, 0, z, side * 0.37, top, z * 0.35, 0.14, dark)
        for (let i = 0; i < 5; i++)
          beam(
            side * (1.9 - 0.306 * i),
            (top * i) / 5,
            z * (1 - 0.13 * i),
            -side * (1.594 - 0.306 * i),
            (top * (i + 1)) / 5,
            z * (0.87 - 0.13 * i),
            0.072,
            trim,
          )
      }
      if (motif === 'pylon')
        for (let i = 0; i < 3; i++) {
          box(roof, dark, 0, top - i * 2.5, 0, 8 + i, 0.24, 0.44)
          pole(side * (3.8 + i * 0.5), top - i * 2.5 - 0.6, 0, 0.23, 1.2, trim)
        }
    }
    box(roof, trim, 0, top, 0, 2, 0.37, 2)
    if (motif === 'torch') {
      pole(0, top + 1, 0, 1.38, 1.7, light)
      pole(0, top + 2, 0, 1.8, 0.3, dark)
    } else if (motif === 'derrick') {
      box(roof, trim, 2, top, 0, 7, 0.51, 1.1)
      beam(5, top, 0, 5, top - 4, 0, 0.07, dark)
      box(roof, dark, 5, top - 4, 0, 0.53, 0.77, 0.53)
    } else if (motif === 'radio') {
      pole(0, top + 2, 0, 0.135, 4)
      for (let i = 0; i < 4; i++) box(roof, steel, 0, top + 1 + i * 0.67, 0, 4 - i * 0.8, 0.09, 0.2)
      pole(0, top + 4, 0, 0.2, 0.32, light)
    }
  } else if (['dome', 'radar', 'mirror'].includes(motif)) {
    pole(0, 1.6, 0, 1.22, 3.2, dark)
    pole(0, 2.85, 0, 2.25, 0.31, trim)
    if (motif === 'dome') {
      mesh(roof, new T.SphereGeometry(3.1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), steel, 0, 3, 0)
      box(roof, dark, 0, 4.5, 1.2, 0.72, 3.25, 3.8)
      beam(0, 5, 1, 0, 8, 4, 0.38, trim)
    } else if (motif === 'radar') {
      const dish = group(roof, 0, 5, 0)
      dish.rotation.x = -0.64
      dish.rotation.y = 0.53
      mesh(dish, new T.CylinderGeometry(3.96, 0.7, 1.35, 24), steel, 0, 0, 0).rotation.x = Math.PI / 2
      cyl(dish, trim, 0, 0, 1.6, 0.16, 3.7).rotation.x = Math.PI / 2
      box(dish, light, 0, 0, 3.4, 0.57, 0.57, 0.5)
    } else {
      const mirror = group(roof, 0, 4.9, 0)
      mirror.rotation.x = -0.47
      for (let j = -2; j <= 2; j++)
        for (let i = -1; i <= 1; i++) {
          box(mirror, steel, j * 1.62, i * 1.42, 0, 1.6, 1.41, 0.26)
          box(mirror, glass, j * 1.62, i * 1.42, 0.15, 1.5, 1.31, 0.09)
        }
    }
  } else if (['wheel', 'clock', 'mill', 'press'].includes(motif)) {
    const wind = motif === 'mill'
    const y = wind ? 7.8 : 4
    pole(0, y * 0.5, 0, 0.87, y)
    circle(0, y, 1, 0.9, dark)
    const spokes = wind ? 4 : 12
    if (motif === 'clock') circle(0, y, 1.4, 3.37, lamp)
    if (!wind) mesh(roof, new T.TorusGeometry(3.42, 0.29, 8, 32), trim, 0, y, 1.5)
    for (let i = 0; i < spokes; i++) {
      const g = group(roof, 0, y, 1.56)
      g.rotation.z = (i * 2 * Math.PI) / spokes + 0.29
      if (motif === 'clock') box(g, dark, 0, 2.78, 0.06, 0.16, 0.61, 0.12)
      else box(g, steel, 0, wind ? 3 : 1.6, 0, 0.14, wind ? 6.2 : 3.2, 0.26)
      if (wind) box(g, trim, 0.48, 4, 0, 0.91, 4, 0.1)
      if (motif === 'press') box(g, dark, 0, 3.74, 0, 0.73, 0.8, 1.54)
    }
    if (motif === 'clock') {
      beam(0, y, 1.7, 1.34, y + 2.14, 1.7, 0.12, dark)
      beam(0, y, 1.7, -1.62, y, 1.7, 0.14, dark)
    }
  } else if (['tank', 'kiln', 'fort'].includes(motif)) {
    if (motif === 'tank') {
      pole(0, 3.6, 0, 2.4, 7, steel)
      for (let i = 0; i <= 4; i++) pole(0, 0.47 + i * 1.6, 0, 2.52, 0.14, trim)
      mesh(roof, new T.ConeGeometry(2.66, 1.41, 20), dark, 0, 7.8, 0)
    } else
      for (const side of [-1, 1]) {
        const y = motif === 'fort' ? 5 : 9 + side * 2
        pole(side * 1.8, y / 2, 0, 1.2, y, wall)
        pole(side * 1.8, y - 0.24, 0, 1.32, 0.43, trim)
        if (motif === 'fort') {
          box(roof, wall, 0, 1.6, 0, 4, 3.2, 2)
          for (let i = -1; i <= 1; i++) box(roof, wall, side * 1.81 + i * 0.84, y + 0.4, 0, 0.53, 0.83, 1.64)
        } else pole(side * 1.8, y - 1.13, 0, 1.22, 0.6, dark)
      }
  } else if (motif === 'sail') {
    pole(0, 6, 0, 0.17, 12, dark)
    for (const side of [-1, 1]) {
      beam(0, 11, 0, side * 5, 0.35, 0)
      for (let i = 0; i < 10; i++) {
        const width = (10 - i) * 0.38
        box(roof, side < 0 ? trim : steel, side * (width / 2 + 0.25), i + 0.6, 0, width, 1.01, 0.17)
      }
    }
  } else if (['school', 'cabin', 'depot'].includes(motif)) {
    const size = motif === 'depot' ? 5.7 : 3.36
    for (const side of [-1, 1]) {
      box(roof, trim, side * size * 0.5, 1.3, 0, size * 1.28, 0.24, 6.1).rotation.z = side * -0.66
      if (motif === 'depot') beam(side * 2.41, 0, 0, side * size, 0, 0, 0.2)
    }
    box(roof, wall, 0, 0.69, 0, 4, 1.44, 5)
    if (motif === 'cabin') box(roof, dark, -1.84, 1.66, 0, 0.73, 3.33, 0.76)
    else if (motif === 'school') {
      pole(0, 3.08, 0, 0.91, 2.4, steel)
      mesh(roof, new T.ConeGeometry(1.23, 2.4, 8), dark, 0, 5.46, 0)
    }
  } else {
    const title = { screen: 'LIVE • 24', clinic: 'MEDICAL', phone: 'TELECOM' }[motif]
    for (const side of [-1, 1]) pole(side * 2, 2, 0, 0.16, 4, dark)
    box(roof, dark, 0, 4.1, 0, 9, 4.2, 0.64)
    decal(roof, label(title, '#152029', accent, 153), 0, 4.1, 0.36, 8.83, 4)
    if (motif === 'clinic') {
      box(roof, light, 0, 8.2, 0, 4, 1, 0.38)
      box(roof, light, 0, 8.2, 0, 1, 4, 0.38)
    } else if (motif === 'phone') for (let i = 0; i < 4; i++) pole(i - 1.5, 7 + i * 0.5, 0, 0.27, 2 + i, trim)
    else for (let i = -4; i <= 4; i++) box(roof, light, i, 1.82, 0, 0.72, 0.14, 0.25)
  }
}
