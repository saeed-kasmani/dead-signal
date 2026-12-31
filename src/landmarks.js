import * as T from 'three'
import { wall, barrier, paint } from './surfaces.js'

export function tracks(g, { box }, dark, steel) {
  for (const x of [30.72, 32.28]) box(g, steel, x, 0.114, 0, 0.12, 0.126, 236)
  for (let z = -117; z < 118; z += 1.75) box(g, dark, 31.5, 0.064, z, 2.55, 0.091, 0.29)
}
const honey = paint(0xbb7330)
const navy = paint(0x355571)
const rust = paint(0xad4523)
const chalk = paint(0xede3ce)
const canopy = paint(0x397565)
const sides = [-1, 1]

// All playable structures use the same reserved 6 × 5 m footprint as the
// collision solver. Booms and antennae project over the surrounding streets.
export function landmark(o, site, sector, h, api, materials) {
  const { box, cyl, rod, vec, mesh, decal, label, group } = api
  const { dark, steel, yellow, glass, lamp, lit, coat, red, slate } = materials
  const block = (m, height = h) => box(o, m, 0, height / 2, 0, 6, height, 5)
  const sign = (text, at, bg = '#152730', ink = '#f0ddac') =>
    decal(o, label(text, bg, ink, 136), 0, at, 2.566, 4.7, 1.08)
  const roof = (m, at = h) => box(o, m, 0, at, 0, 6.42, 0.22, 5.4)
  const ribs = (m, at, h) => {
    for (let j = -2.8; j <= 2.81; j += 0.7) box(o, m, j, at, 2.51, 0.076, h, 0.083)
  }
  const ladder = (x, to) => {
    for (const side of sides) box(o, steel, x + side * 0.32, to / 2, 2.638, 0.065, to, 0.068)
    for (let i = 0.4; i < to; i += 0.44) box(o, dark, x, i, 2.649, 0.69, 0.061, 0.061)
  }
  if (site === 1) {
    // Bonded cargo scales and yellow travelling gantry.
    block(navy)
    ribs(steel, h / 2, h)
    sign('FREIGHT  0' + (sector + 1), 3.8)
    for (const x of [-2.6, 2.6]) box(o, yellow, x, h + 3, 0, 0.52, 6, 0.7)
    box(o, yellow, 0, h + 6, 0, 16, 0.8, 0.9)
    box(o, dark, 0, h + 5.54, 0, 15, 0.12, 0.72)
    for (const x of [4.7, 6.4]) cyl(o, dark, x, h + 3.8, 0, 0.046, 3.43)
    box(o, rust, 5.55, h + 1, 0, 3.1, 2.3, 2.7)
    for (let x = 4.1; x <= 7; x += 0.3) box(o, honey, x, h + 1, 1.36, 0.052, 2.2, 0.07)
  } else if (site === 2) {
    block(wall)
    sign('PV   /   0' + (sector + 1), 1.5)
    cyl(o, steel, 0, 3.73, 0, 0.31, 2.1)
    const f = group(o, 0, 5.1, 0)
    f.rotation.x = -0.55
    f.rotation.y = (sector - 1) * 0.32
    box(f, dark, 0, 0, 0, 8.78, 5.35, 0.21)
    for (let u = -3; u <= 3; u++)
      for (let v = -2; v <= 2; v++) {
        box(f, steel, u * 1.226, v * 1.02, 0.141, 1.2, 1, 0.048)
        box(f, 0x1a375e, u * 1.226, v * 1.02, 0.176, 1.15, 0.949, 0.032)
        box(f, glass, u * 1.226, v * 1.02, 0.199, 0.019, 0.94, 0.024)
      }
  } else if (site === 3) {
    block(0xc08c5f)
    roof(rust)
    for (let j = -3; j <= 3; j++) {
      const cloth = (j + sector) % 2 ? chalk : rust
      box(o, cloth, j * 0.902, h - 0.7, 3.17, 0.906, 0.14, 1.68).rotation.x = 0.28
      box(o, cloth, j * 0.902, h - 1.15, 3.94, 0.906, 0.52, 0.096)
    }
    box(o, canopy, 0, 1.53, 2.53, 4.8, 3.06, 0.11)
    for (let j = 0; j < 12; j++) box(o, dark, 0, 0.26 * j, 2.6, 4.76, 0.025, 0.05)
    for (const x of [-2.63, 2.63]) cyl(o, lamp, x, 2.91, 2.76, 0.18, 0.58)
  } else if (site === 4) {
    block(slate, 3)
    for (const x of [-1.42, 1.42]) {
      cyl(o, rust, x, 7.3, 0, 1.41, 9.5, 18)
      for (let j = 4; j <= 12; j += 2) cyl(o, dark, x, j, 0, 1.476, 0.17, 18)
      cyl(o, red, x, 12.11, 0, 1.21, 0.1, 16)
      for (let j = 0; j < 3; j++)
        mesh(
          o,
          new T.ConeGeometry(0.84 - j * 0.2, 2.4 + j * 0.4, 7),
          j === 1 ? lamp : red,
          x + 0.33 * j,
          12.78,
          0,
        )
    }
    ladder(-2.54, 12.35)
    sign('HOT GAS', 1.8, '#762f25')
  } else if (site === 5) {
    block(barrier)
    roof(steel)
    for (const x of [-1.42, 1.42]) {
      cyl(o, canopy, x, 2.39, 2.74, 1.18, 0.62, 20).rotation.x = Math.PI / 2
      cyl(o, dark, x, 2.39, 3.074, 0.91, 0.06, 20).rotation.x = Math.PI / 2
      for (let i = 0; i < 6; i++)
        box(o, steel, x, 2.39, 3.12, 1.83, 0.061, 0.038).rotation.z = (i * Math.PI) / 6
      cyl(o, canopy, x, h + 0.61, 0, 0.71, 2.28, 14)
    }
    sign('PUMP   0' + (sector + 1), 5.7)
  } else if (site === 6) {
    block(navy)
    box(o, glass, 0, h - 1.83, 0, 6.13, 2.14, 5.1)
    for (const d of sides) {
      box(o, chalk, 0, h + 0.66, d * 1.31, 7.43, 0.31, 3.36).rotation.x = d * 0.48
      box(o, chalk, d * 3.02, 3, 0, 0.18, 6, 4.8)
    }
    sign('MOUNTAIN RESCUE', 4.65, '#a33229', '#fffcf0')
    box(o, chalk, 0, 2.33, 2.55, 1.78, 0.52, 0.083)
    box(o, chalk, 0, 2.33, 2.56, 0.52, 1.78, 0.085)
  } else if (site === 7) {
    block(slate)
    roof(steel)
    box(o, glass, 0, 1.71, 0, 6.09, 2.6, 5.06)
    for (const x of [-2.1, -0.71, 0.71, 2.1]) box(o, dark, x, 1.71, 2.565, 0.098, 2.68, 0.094)
    box(o, lit, 0, 3.97, 0, 6.44, 0.12, 5.45)
    sign('EXPRESS   0' + (sector + 1), 3.44, '#0f242c', '#69fff4')
    for (let j = 0; j < 2; j++) {
      box(o, dark, 0, 5 + j * 1.91, 0, 5.47, 1.84, 0.38)
      decal(
        o,
        label(j ? 'NIGHT LINE' : 'PLATFORM', '#1c2037', j ? '#ff659c' : '#95eaff', 154),
        0,
        5 + j * 1.91,
        0.203,
        5.23,
        1.64,
      )
    }
  } else if (site === 8) {
    block(steel)
    roof(dark)
    ladder(-2.49, 6.51)
    mesh(o, new T.IcosahedronGeometry(3.98, 2), 0xe2edea, 0, h + 3.1, 0)
    cyl(o, dark, 0, h + 0.42, 0, 3, 0.78, 20)
    sign('SIGNAL  ' + (21 + sector), 2)
  } else if (site === 9) {
    block(0x544331)
    for (let i = 0; i < 8; i++) {
      const y = 0.31 + 0.61 * i
      cyl(o, 0x55422b, 0, y, 2.42, 0.308, 6.25, 9).rotation.z = Math.PI / 2
      for (const side of sides) {
        cyl(o, 0x614b2d, side * 2.85, y, 0, 0.32, 5.32, 9).rotation.x = Math.PI / 2
        cyl(o, 0xbc9361, side * 2.85, y, 2.675, 0.277, 0.059, 9).rotation.x = Math.PI / 2
      }
    }
    for (const d of sides) box(o, canopy, d * 1.65, h + 0.84, 0, 4.02, 0.22, 6.28).rotation.z = -d * 0.53
    box(o, glass, 0, 3, 2.77, 3.54, 1.14, 0.11)
  } else if (site === 10) {
    block(wall)
    roof(steel)
    for (let k = -2; k <= 2; k++) cyl(o, chalk, k * 1.32, 3.4, 2.68, 0.26, 6.6, 14)
    sign('RESERVE BANK', 7.35)
    mesh(o, new T.CylinderGeometry(0.18, 4, 2.5, 4), slate, 0, 10.18, 0).rotation.y = 0.785
  } else if (site === 11) {
    block(navy)
    ribs(steel, 2.5, 4.8)
    roof(chalk)
    for (let j = 0; j < 5; j++)
      cyl(o, j % 2 ? chalk : rust, 0, h + 1.15 + j * 2.3, 0, 2.11 - j * 0.182, 2.32, 18)
    cyl(o, dark, 0, h + 11.67, 0, 2.1, 0.32, 18)
    cyl(o, lamp, 0, h + 12.69, 0, 1.24, 1.73, 14)
    mesh(o, new T.ConeGeometry(1.98, 1.52, 12), rust, 0, h + 14.24, 0)
    sign('HARBOR  WATCH', 4)
  } else if (site === 12) {
    block(0xc1946c, h - 3)
    for (const x of [-2.55, 2.55])
      for (const z of [-2.05, 2.05]) box(o, 0xd4ad86, x, h - 1.51, z, 0.91, 3.45, 0.91)
    mesh(o, new T.CylinderGeometry(0.63, 1.22, 1.95, 12), honey, 0, h - 1.52, 0)
    cyl(o, dark, 0, h - 1, 0, 0.132, 2)
    roof(rust)
    mesh(o, new T.ConeGeometry(4.33, 4.61, 4), rust, 0, h + 2.3, 0).rotation.y = 0.785
    cyl(o, chalk, 0, 6.25, 2.556, 1.75, 0.19, 24).rotation.x = Math.PI / 2
    for (let j = 0; j < 12; j++)
      box(
        o,
        dark,
        Math.cos(j * 0.5236) * 1.49,
        6.25 + Math.sin(j * 0.5236) * 1.49,
        2.675,
        0.087,
        0.255,
        0.06,
      ).rotation.z = j * 0.5236 - 1.57
    box(o, dark, 0, 6.9, 2.71, 0.086, 1.34, 0.071)
    box(o, dark, 0.48, 6.25, 2.73, 0.97, 0.091, 0.075)
  } else if (site === 13) {
    block(coat)
    ribs(dark, 2.86, 5)
    roof(steel)
    sign('NO SIGNAL', 4.92)
    for (const x of [-1.31, 1.31]) {
      cyl(o, steel, x, h + 5, 0, 0.139, 10)
      for (let j = 1; j <= 5; j++) {
        box(o, steel, x, h + j * 1.8, 0, 2.32, 0.12, 0.21)
        for (const side of sides) cyl(o, chalk, x + side, h + j * 1.8, 0, 0.13, 1.26)
      }
      cyl(o, red, x, h + 10, 0, 0.13, 0.3)
    }
  } else if (site === 14) {
    block(slate)
    ribs(steel, h / 2, h)
    roof(yellow)
    sign('HIGH VOLTAGE', 3.1)
    for (const x of [-2, 0, 2]) {
      cyl(o, dark, x, h + 2, 0, 0.241, 4.2)
      for (let j = 0; j < 8; j++) cyl(o, canopy, x, h + 0.5 + j * 0.41, 0, 0.6, 0.217, 10)
      cyl(o, lit, x, h + 4, 0, 0.38, 0.24)
    }
    for (const d of sides) rod(o, steel, vec(d * 2, h + 4, 0), vec(0, h + 4.14, 0), 0.044)
  } else if (site === 15) {
    block(glass)
    roof(lit)
    for (let j = 0; j < 4; j++) {
      box(o, dark, 0, j * 2.22 + 1.65, 0, 6.16, 1.87, 5.1)
      decal(
        o,
        label(
          ['ARCADE', 'NORTH', 'FM  92', 'STEREO'][(sector + j) % 4],
          '#251934',
          j % 2 ? '#ff4d85' : '#67fff5',
          174,
        ),
        0,
        j * 2.22 + 1.65,
        2.561,
        5.97,
        1.74,
      )
    }
    for (const d of sides) box(o, lit, d * 3.06, 5, 2.62, 0.12, 10, 0.1)
  } else if (site === 16) {
    block(0xae714a)
    for (let j = 0; j < 8; j++) box(o, 0xbe8863, 0, 0.32 + 0.89 * j, 0, 6.16, 0.71, 5.11)
    for (let i = -1; i <= 1; i++)
      for (const d of sides) box(o, 0xbe8863, i * 2.45, h + 0.39, d * 2.19, 1.11, 1.28, 0.83)
    for (const x of [-1.93, 0, 1.93]) box(o, dark, x, 4.56, 2.59, 0.23, 1.76, 0.084)
  } else if (site === 17) {
    block(steel)
    roof(dark)
    box(o, glass, 0, h - 1.6, 0, 6.08, 1.85, 5.06)
    for (let x = -2.6; x <= 2.65; x += 1.29) box(o, steel, x, h - 1.6, 2.56, 0.09, 1.9, 0.1)
    sign('BORDER    ' + (sector + 1), 1.9)
    box(o, yellow, 0, 0.55, 0, 6.1, 0.94, 5.09)
    cyl(o, steel, 0, 6.7, 0, 0.091, 3.7)
    box(o, rust, 1.1, 7.81, 0, 2.2, 1.14, 0.086)
  } else {
    block(slate)
    roof(rust)
    for (const d of sides) box(o, steel, d * 2.86, h * 0.5, 2.47, 0.29, h, 0.26)
    for (let i = 0; i < 8; i++) box(o, dark, 0, 2 + i * 0.64, 2.562, 4.72, 0.44, 0.33)
    sign('COMMAND', 8.27, '#601c1f', '#fff4dc')
    for (const x of [-1.27, 1.27]) {
      cyl(o, dark, x, h + 2.2, 0, 0.122, 4.4)
      rod(o, steel, vec(-x, h, 0), vec(x, h + 4.3, 0), 0.099)
      cyl(o, red, x, h + 4.3, 0, 0.162, 0.36)
    }
  }
}

// Long silhouettes link the districts. These spans rest on piers outside the
// playable boundary, leaving the cover, stairs and streets underneath clear.
export function spans(g, site, { box, cyl, rod, vec, flat, group, mesh }, s, K) {
  const steel = paint(0x7b838b),
    lights = flat(0xffe6b2),
    blue = flat(0x5aeeff),
    pink = flat(0xf56b8e)
  if ([1, 4, 7, 14].includes(site)) {
    const hall = site === 7
    for (let z = -108; z < 119; z += 24) {
      const truss = group(g, 0, 0, z)
      for (const side of sides) box(truss, navy, side * 36.8, 9, 0, 1.4, 18, 1.8)
      for (const y of [16, 18.6]) box(truss, site === 1 ? honey : navy, 0, y, 0, 74, 0.58, 0.76)
      for (let j = -6; j < 6; j++)
        rod(truss, steel, vec(j * 6, j % 2 ? 16 : 18.6, 0), vec(j * 6 + 6, j % 2 ? 18.6 : 16, 0), 0.16)
      if (hall) {
        for (const side of sides) {
          box(truss, navy, side * 19, 20.2, 0, 38.7, 0.44, 24.06).rotation.z = -side * 0.079
          for (let j = 1; j < 5; j++) {
            const x = side * j * 6
            box(truss, j === 1 ? blue : lights, x, 15.62, 0, 0.22, 0.16, 22)
            box(truss, navy, x, 16.05, 0, 0.41, 0.32, 24)
          }
        }
      }
      if (site === 4)
        for (const y of [15, 14.08]) cyl(truss, rust, 0, y, 0, 0.38, 74, 10).rotation.z = Math.PI / 2
      if (site === 14) {
        for (const x of [-18, -8, 8, 18]) {
          cyl(truss, canopy, x, 14.9, 0, 0.48, 2.23)
          cyl(truss, blue, x, 13.87, 0, 0.54, 0.16)
          box(truss, steel, x, 13.58, 0, 0.09, 0.1, 24)
        }
      }
    }
  }
  if ([3, 12, 15].includes(site)) {
    for (let z = -108; z < 117; z += site === 3 ? 9 : 19) {
      const line = group(g, 0, 0, z)
      for (const side of sides) cyl(line, darkPole, side * 36.6, 7, 0, 0.15, 14)
      for (let i = -9; i < 9; i++) {
        const x = i * 4
        const y = (u) => 11 + 3 * (u / 36) ** 2
        rod(line, darkPole, vec(x, y(x), 0), vec(x + 4, y(x + 4), 0), 0.034)
        if (site === 3) {
          box(
            line,
            [rust, canopy, honey, chalk][(i + 9) % 4],
            x + 2,
            y(x + 2) - 1.15,
            0,
            3.6,
            2.34,
            0.08,
          ).rotation.x = 0.37
        } else {
          cyl(line, site === 12 ? lights : i % 2 ? pink : blue, x, y(x) - 0.53, 0, 0.35, 1.05, 8)
          cyl(line, darkPole, x, y(x) - 1.1, 0, 0.28, 0.1)
        }
      }
    }
  }
  if (site === 2 || site === 16) {
    for (const side of sides)
      for (let j = 0; j < 13; j++) {
        const z = j * 20 - 119
        if (site === 16) {
          const h = 16 + Math.sin(j * 8 + side) * 7
          mesh(g, new T.CylinderGeometry(7, 11, h, 7), 0x9d5539, side * 47, h * 0.5, z)
          mesh(g, new T.CylinderGeometry(5.8, 7.77, 3, 7), 0xc2794c, side * 47, h + 1.18, z)
        } else if (j % 2 === 0) {
          cyl(g, chalk, side * 40, 14, z, 0.67, 28)
          const hub = group(g, side * 40, 28, z)
          hub.rotation.z = j + side
          hub.rotation.y = -side * 0.67
          for (let k = 0; k < 3; k++) {
            const rotor = group(hub)
            rotor.rotation.z = (k * Math.PI * 2) / 3
            mesh(rotor, new T.CylinderGeometry(0.081, 0.83, 12, 5), chalk, 0, 6, 1)
            cyl(rotor, rust, 0, 11, 1, 0.26, 1)
          }
        }
      }
  }
  if (site === 11 || site === 1) {
    for (const side of sides) {
      const ship = group(g, side * 47, 0, side * 15)
      box(ship, navy, 0, 3, 0, 14, 6, 149)
      box(ship, chalk, 0, 9, 50, 12, 8, 24)
      box(ship, darkPole, 0, 11.9, 50, 12.4, 1.11, 25)
      for (let j = 0; j < 14; j++)
        box(ship, [honey, navy, rust, canopy][j % 4], 0, 9, -68 + j * 7, 12, j % 3 ? 6 : 9, 6.89)
    }
  }
  if (site === 17) {
    const bus = group(g, s[K.EXIT_X], 0, -118.3)
    box(bus, canopy, 0, 1.83, 0, 9.1, 2.92, 2.86)
    box(bus, navy, 0, 2.33, 0, 9.19, 1.36, 2.93)
    for (let x = -4.46; x < 4.6; x += 1.49) box(bus, chalk, x, 2.39, 1.47, 0.11, 1.31, 0.09)
    box(bus, darkPole, 0, 1.68, 1.53, 1.51, 2.73, 0.17)
    box(bus, blue, 0, 2.96, 1.64, 1.45, 0.1, 0.06)
    for (const x of [-2.91, 2.91])
      cyl(bus, darkPole, x, 0.61, 1.31, 0.61, 0.46, 16).rotation.x = Math.PI / 2
  }
}
const darkPole = paint(0x282e35)

export function lighting(scene, sun, skyLight, site) {
  const grades = [
    null,
    [0x84acc8, 0xfff7de, 1.23],
    [0xf4bd79, 0xffdd9d, 1.3],
    [0x8d6d8e, 0xff9b6a, 0.37],
    [0x833826, 0xff713b, 0.75],
    [0x527f92, 0xaeedfd, 0.79],
    [0x92bddd, 0xffedc1, 1.63],
    [0x18314b, 0x9ac2ff, 0.38],
    [0x647fa3, 0xd9eeff, 1.11],
    [0x728557, 0xffe789, 1.3],
    [0xa4b6bf, 0xffd899, 1.16],
    [0x455471, 0x98b4ff, 0.24],
    [0xf4ca96, 0xffe195, 1.24],
    [0x5b7795, 0x87abff, 0.39],
    [0x537479, 0x80dcf9, 1.7],
    [0x593870, 0xff73ce, 1.5],
    [0xd47e5d, 0xff964c, 0.68],
    [0xa6b5bd, 0xffe7c8, 1],
    [0x773b4c, 0xff946c, 0.46],
  ]
  if (!grades[site]) return
  const [fog, light, gain] = grades[site]
  scene.fog.color.lerp(new T.Color(fog), 0.72)
  scene.backgroundIntensity *= gain
  sun.color.lerp(new T.Color(light), 0.8)
  skyLight.color.lerp(new T.Color(fog), 0.32)
  sun.intensity *= Math.min(1.23, 0.42 + 0.58 * gain)
}
