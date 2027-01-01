import { locations } from './catalog.js'
import { identity } from './district-art.js'
import * as T from 'three'
import { wall, floor, paint } from './surfaces.js'
import block from '../assets/rock.webp'
import relief from '../assets/rockN.webp'

const K = STATE_OFFSETS
const pi = Math.PI

// Keep falling rain, snow and dust out of covered space, even when seen
// from outside the building through an open doorway.
export function shelter(weather, s) {
  const bounds = []
  for (let i = 0; i < 4; i++) {
    const b = K.COVER + (K.BOXES + 4 * i) * 5
    bounds.push(new T.Vector4(s[b], s[b + 1], s[b + 2], s[b + 3]))
  }
  weather.material.onBeforeCompile = (shader) => {
    shader.uniforms.roofs = { value: bounds }
    shader.fragmentShader =
      'uniform vec4 roofs[4]; varying vec3 particle;\n' +
      shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `
      if (particle.y < ${s[K.TASK_COUNT] ? 8.84 : 4.65}) {
        for(int i=0;i<4;i++){
          if(all(lessThan(abs(particle.xz-roofs[i].xy),roofs[i].zw))) discard;
        }
      }`,
      )
    shader.vertexShader =
      'varying vec3 particle;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      particle=(modelMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`,
      )
  }
}

function tiled(base, color, rx, ry) {
  const m = base.clone()
  m.color.set(color)
  for (const key of ['map', 'normalMap', 'roughnessMap']) {
    if (!m[key]) continue
    m[key] = m[key].clone()
    m[key].repeat.set(rx, ry)
  }
  return m
}

export function district(scene, s, api) {
  const { group, box, mesh, flat, glow, decal, batch, label, texture, cyl } = api
  const location = locations[s[K.MAP_ID]]
  const id = location.theme ?? s[K.MAP_ID],
    desert = id === 1,
    ice = id === 2
  const design = identity(s[K.ROUTE])
  const site = group(scene)
  const panels = tiled(wall, [0xb2bfbe, 0xffe5b8, 0xafbfcb][id], 1.7, 1.1)
  if (desert) {
    const loader = new T.TextureLoader()
    panels.map = loader.load(block)
    panels.map.colorSpace = T.SRGBColorSpace
    panels.normalMap = loader.load(relief)
    for (const t of [panels.map, panels.normalMap]) {
      t.wrapT = t.wrapS = T.RepeatWrapping
      t.repeat.set(1.6, 1.3)
    }
  }
  if (design) panels.color.lerp(new T.Color(design.accent), 0.18)
  const deck = tiled(floor, desert ? 0xb39677 : 0x899299, 3, 2)
  deck.metalness = 0.08
  const trim = paint(desert ? 0x61432c : 0x344350),
    iron = paint(0x1c2226)
  const steel = paint(0x798385),
    dark = paint(0x313a3b)
  const paintwork = paint([0xa43823, 0x853721, 0xc95922][id])
  const brass = paint(0xcb9642),
    shutter = paint(0x53635c)
  const bulb = flat(desert ? 0xffe0a8 : 0xeeffff),
    green = flat(0x74ffbf),
    amber = flat(0xffab42)
  const semidark = flat(0x080707, {
    transparent: true,
    opacity: 0.64,
    depthWrite: false,
    map: texture(128, 128, (c) => {
      c.filter = 'blur(10px)'
      c.fillRect(12, 12, 104, 104)
    }),
  })
  const grime = flat(0x171613, {
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
    map: texture(256, 128, (c) => {
      const a = c.createLinearGradient(0, 0, 0, 128)
      a.addColorStop(0, '#0000')
      a.addColorStop(0.84, '#0005')
      a.addColorStop(1, '#000f')
      c.fillStyle = a
      c.fillRect(0, 0, 256, 128)
      for (let i = 0; i < 900; i++)
        c.fillRect(Math.random() * 256, Math.random() * 130, Math.random() * 2, Math.random() * 26)
    }),
  })
  const exit = label('EXIT  ›', '#16604b', '#edfff1', 148)
  const warning = label('⚡   480 V', '#ad812c', '#141819', 93)
  const serial = label('SH   •   7248', null, '#bac4b4', 94)
  const caution = label('CAUTION', '#97572e', '#fff4cc', 88)
  const display = flat(0xbcf3ff, {
    map: texture(512, 256, (c) => {
      c.fillStyle = '#122129'
      c.fillRect(0, 0, 512, 256)
      c.fillStyle = '#62d9d1'
      c.font = 'bold 22px monospace'
      c.fillText('SYS   /   UPLINK      044', 16, 32)
      for (let i = 0; i < 28; i++) c.fillRect(18 + i * 10, 200, 6, -24 - Math.random() * 115)
      for (let i = 0; i < 12; i++) c.fillRect(332, 58 + i * 13, Math.random() * 134, 4)
      c.fillStyle = '#ecc369'
      c.fillRect(18, 220, 446, 9)
    }),
  })
  const names =
    location.rooms?.map((name) => name.toUpperCase()) ??
    [
      ['CONTROL', 'WORKSHOP', 'TRANSIT', 'POWER'],
      ['ARCHIVE', 'CISTERN', 'DEPOT', 'BAZAAR'],
      ['WEATHER', 'GARAGE', 'RESEARCH', 'UPLINK'],
    ][id]
  const rooms = []
  const roofLight = new T.SpotLight(0xfff4db, 0, 12, 1.27, 0.62, 1.55)
  roofLight.castShadow = true
  const shadowSize = matchMedia('(pointer:coarse)').matches ? 512 : 768
  roofLight.shadow.mapSize.set(shadowSize, shadowSize)
  roofLight.shadow.camera.near = 0.18
  roofLight.shadow.bias = -0.00045
  roofLight.shadow.normalBias = 0.014
  scene.add(roofLight, roofLight.target)
  const fill = new T.PointLight(0x9adfff, 0, 6)
  scene.add(fill)
  function crates(o, w, h, d) {
    box(o, shutter, 0, h / 2, 0, w, h, d)
    for (let i = 0; i < 4; i++) {
      const f = group(o)
      f.rotation.y = (i * pi) / 2
      const W = i % 2 ? d : w,
        D = i % 2 ? w : d
      for (let j of [-1, 1]) {
        box(f, iron, j * (W / 2 - 0.1), h / 2, D / 2, 0.135, h, 0.06)
        box(f, steel, j * (W / 2 - 0.1), h * 0.8, D / 2 + 0.04, 0.09, 0.14, 0.026)
      }
      for (let y of [0.09, h - 0.09]) box(f, dark, 0, y, D / 2, W, 0.12, 0.08)
      for (let y = 0.32; y < h - 0.18; y += 0.27) box(f, trim, 0, y, D / 2, W - 0.35, 0.042, 0.035)
      if (W > 2) decal(f, serial, 0.53, h * 0.63, D / 2 + 0.04, 0.65, 0.24)
    }
  }
  for (let i = 0; i < 4; i++) {
    const m = K.ROOMS + i * 4
    const o = group(site, s[m], 0, s[m + 1])
    o.rotation.y = Math.atan2(s[m + 3], s[m + 2])
    rooms.push(o)
    const number = label('0' + (i + 1), null, '#ece2c5', 225)
    const title = label(
      design && i % 2 === 0 ? design.district.toUpperCase() : names[i],
      '#1b292b',
      '#efe6d0',
      133,
    )
    const sign = (i + s[K.MAP_ID]) % 2 === 0 ? 1 : -1
    const warm = desert || i % 2 === 1
    const hue = warm ? 0xffbe75 : 0xc7e8ff
    // Door jambs, upper slabs and interior objects read from the simulation.
    for (let j = 0; j < 13; j++) {
      const ix = j < 9 ? K.YARD + i * 9 + j : K.BOXES + i * 4 + j - 9
      const b = K.COVER + ix * 5
      const x = (s[b] - s[m]) * s[m + 2] - (s[b + 1] - s[m + 1]) * s[m + 3]
      const z = (s[b] - s[m]) * s[m + 3] + (s[b + 1] - s[m + 1]) * s[m + 2]
      const w = s[b + (s[m + 3] ? 3 : 2)] * 2,
        d = s[b + (s[m + 3] ? 2 : 3)] * 2
      const bottom = j === 9 ? (s[K.TASK_COUNT] ? 8.55 : 4.35) : j > 9 ? 3.4 : 0
      const h = s[b + 4] - bottom
      if (j === 7 || j === 8) {
        const unit = group(o, x, 0, z)
        decal(unit, semidark, 0, 0.053, 0, w + 1.22, d + 1.08, true)
        if (j === 7 && i === 1) {
          // Two enclosed pump housings, low enough to shoot over.
          box(unit, iron, 0, 0.54, 0, w, 1.04, d - 0.02)
          box(unit, steel, 0, 1.08, 0, w, 0.105, d)
          for (let a of [-1, 1]) {
            const f = group(unit)
            f.rotation.y = a < 0 ? pi : 0
            for (let n of [-1, 0, 1]) {
              const u = n * 1.07
              cyl(f, trim, u, 0.54, d / 2, 0.437, 0.066, 26).rotation.x = pi / 2
              cyl(f, iron, u, 0.54, d / 2 + 0.033, 0.37, 0.024, 26).rotation.x = pi / 2
              for (let k = -5; k <= 5; k++)
                box(f, steel, u, 0.54 + k * 0.062, d / 2 + 0.05, 0.72 - 0.01 * k * k, 0.013, 0.018)
            }
          }
        } else if (j === 7) {
          crates(unit, w, h, d)
          box(unit, trim, 0, h - 0.024, 0, w + 0.09, 0.064, d + 0.08)
          for (const k of [-1, 0, 1]) {
            box(unit, iron, k * 0.96, h + 0.009, 0.02, 0.81, 0.022, 0.52)
            decal(unit, display, k * 0.96, h + 0.022, 0.02, 0.73, 0.4, true)
          }
        } else if (i === 2) {
          for (let r = 0; r < 2; r++)
            for (let q of [-1, 1]) {
              const bin = group(unit, q * w * 0.25, (r * h) / 2, 0)
              crates(bin, w * 0.49, h * 0.495, d)
              box(bin, brass, 0, h * 0.24, 0, 0.06, h * 0.48, d + 0.076)
            }
        } else {
          box(unit, iron, 0, h / 2, 0, w, h, d)
          for (const k of [-1, 1]) {
            const f = group(unit)
            f.rotation.y = k < 0 ? pi : 0
            for (let a of [-1, 0, 1]) {
              const u = a * 0.99
              box(f, trim, u, 1.15, 0.614, 0.93, 2.19, 0.062)
              for (let y of [0.3, 0.45, 1.85, 2])
                for (let n = 0; n < 5; n++) box(f, iron, u, y + n * 0.022, 0.651, 0.69, 0.013, 0.014)
              box(f, steel, u + 0.355, 1.12, 0.668, 0.03, 0.26, 0.061)
              for (let n = 0; n < 6; n++)
                box(f, n === 3 ? amber : green, u - 0.29 + n * 0.055, 0.72, 0.657, 0.022, 0.022, 0.02)
              if (a === 0) decal(f, display, u, 1.33, 0.659, 0.67, 0.43)
              else if (a === -1) decal(f, caution, u, 1.62, 0.659, 0.45, 0.15)
            }
          }
        }
        continue
      }
      box(o, j === 9 ? trim : panels, x, bottom + h / 2, z, w, h, d)
      if (j < 7) {
        box(o, trim, x, 0.28, z, w + 0.035, 0.56, d + 0.036)
        box(o, paintwork, x, 0.68, z, w + 0.045, 0.115, d + 0.044)
        box(o, trim, x, 4.18, z, w + 0.082, 0.2, d + 0.082)
        decal(o, semidark, x, 0.052, z, w + 1.5, d + 1.5, true)
      }
    }
    decal(o, deck, 0, 0.04, 0, 14.25, 10.22, true)
    for (let z = -4; z <= 4; z += 2) box(o, iron, 0, 0.042, z, 13.78, 0.003, 0.011)
    for (let x = -6; x <= 6; x += 2) box(o, iron, x, 0.042, 0, 0.011, 0.003, 9.92)
    for (let k of [-1, 1]) {
      const f = group(o)
      f.rotation.y = k < 0 ? pi : 0
      for (let t of [-1, 1]) {
        box(f, trim, t * 1.5, 1.71, 5, 0.15, 3.42, 0.53)
        box(f, brass, t * 1.5, 1.23, 5, 0.159, 0.55, 0.55)
        box(f, trim, t * 6.99, 2.19, 5, 0.33, 4.38, 0.55)
        decal(f, grime, t * 4.32, 1, 5.23, 5.65, 2)
        decal(f, grime, -t * 4.32, 1, -4.77, 5.65, 2)
        for (let q of [0, 0.13]) cyl(f, steel, t * (6.32 + q), 2.1, 5.25, 0.044, 4.2, 10)
      }
      box(f, iron, 0, 3.39, 5, 3.3, 0.16, 0.64)
      box(f, paintwork, 0, 3.93, 5.22, 14.36, 0.74, 0.055)
      decal(f, title, 0, 3.91, 5.26, 3.6, 0.7)
      decal(f, exit, 0, 3.87, -4.78, 1.3, 0.48)
      box(f, dark, -3.07, 2.15, 5.22, 2.05, 2.65, 0.084)
      decal(f, number, -3.07, 2.23, 5.27, 2.34, 2.06)
      box(f, iron, 0, 3.43, 5.51, 3.68, 0.1, 1.07)
      box(f, bulb, 0, 3.362, 5.76, 2.14, 0.043, 0.126)
      glow(f, 0, 3.28, 5.79, hue, 2.75, 0.44)
      box(f, steel, 3.14, 2.02, 5.26, 1.42, 1.23, 0.11)
      for (let j = 0; j < 10; j++)
        box(f, iron, 3.14, 1.52 + j * 0.11, 5.36, 1.32, 0.055, 0.14).rotation.x = 0.28
      box(f, iron, 0, 4.84, 5.14, 14.62, 0.36, 0.23)
      box(f, ice ? 0xe0ecfa : steel, 0, 5.04, 5.14, 14.74, 0.07, 0.32)
      for (const x of [-5.9, -4.8, -3.7, -2.6, 2.6, 3.7, 4.8, 5.9]) {
        box(f, trim, x, 4.17, -4.72, 0.12, 0.29, 0.14)
      }
    }
    for (let z of [-1.26, 1.26]) box(o, trim, 7, 1.7, z, 0.52, 3.4, 0.13)
    box(o, trim, 7, 3.4, 0, 0.55, 0.17, 2.69)
    if (!s[K.TASK_COUNT]) for (let x of [-6, -3, 0, 3, 6]) box(o, dark, x, 4.13, 0, 0.16, 0.39, 9.7)
    if (!s[K.TASK_COUNT])
      for (let z of [-3.65, -3.3, 3.56]) {
        for (let y of [3.62, 3.84])
          cyl(o, y > 3.7 ? steel : paintwork, 0, y, z, 0.082, 13.62).rotation.z = pi / 2
        for (let x of [-5.5, -2.6, 2.6, 5.5]) box(o, iron, x, 3.94, z, 0.08, 0.89, 0.23)
      }
    for (let x of s[K.TASK_COUNT] ? [0, 4.75] : [-4.75, 0, 4.75]) {
      box(o, trim, x, 3.86, 0, 0.56, 0.13, 2.8)
      for (let k of [-1, 1]) box(o, warm ? amber : bulb, x + 0.142 * k, 3.776, 0, 0.091, 0.051, 2.64)
      glow(o, x, 3.65, 0, hue, 3.15, 0.47)
    }
    // Side wall conduits and recessed equipment.
    for (let z of [-3.7, -3.5, 2.9, 3.1]) cyl(o, steel, -6.73, 2.1, z, 0.054, 4.2)
    for (let z of [-2.42, -1.24, 1.24, 2.42]) {
      box(o, dark, -6.71, 1.66, z, 0.17, 1.92, 1.08)
      for (let y = 0; y < 12; y++) box(o, iron, -6.61, 0.85 + y * 0.059, z, 0.04, 0.033, 0.87)
      box(o, green, -6.6, 2.4, z, 0.04, 0.039, 0.72)
      if (i === 0 || i === 2) decal(o, display, -6.596, 1.77, z, 0.99, 0.69).rotation.y = pi / 2
      else if (z < 0) decal(o, warning, -6.596, 1.97, z, 0.71, 0.29).rotation.y = pi / 2
    }
    for (let side of [-1, 1]) {
      const inside = group(o)
      inside.rotation.y = side === 1 ? 0 : pi
      decal(inside, number, 4.67, 2.34, -4.75, 2.27, 1.77)
      decal(inside, title, -3.66, 2.64, -4.75, 2.6, 0.63)
      for (let x of [-1.25, 1.25]) {
        box(inside, brass, x, 0.047, -3.46, 0.062, 0.003, 2.54)
      }
      for (let n = 0; n < 7; n++)
        box(inside, brass, 2.23 + n * 0.43, 0.047, -3.91, 0.2, 0.005, 0.44).rotation.y = -0.5
    }
    if (s[K.TASK_COUNT]) {
      for (let j = 0; j < K.UPPER_COUNT; j++) {
        const b = K.UPPER + 6 * (i * K.UPPER_COUNT + j)
        const u = s[b] - s[m],
          v = s[b + 1] - s[m + 1],
          lo = s[b + 4],
          hi = s[b + 5]
        const stair = j >= 3 && j < 23
        const material = j < 3 ? deck : stair ? trim : j >= 35 ? iron : panels
        if (j !== 37) box(o, material, u, (lo + hi) * 0.5, v, s[b + 2] * 2, hi - lo, s[b + 3] * 2)
        if (stair) {
          box(o, steel, u, hi + 0.006, v, 2.38, 0.024, 0.29)
          box(o, brass, u, hi + 0.021, v + 0.12, 2.37, 0.016, 0.042)
          if (j % 3 === 0) box(o, iron, -4.39, hi + 0.44, v, 0.067, 0.9, 0.067)
        }
      }
      box(o, brass, -4.39, 3.23, 0, 0.09, 0.09, 7.5).rotation.x = 0.6435
      for (let k = 0; k < 6; k++) box(o, iron, -4.4, 4.94, k - 2.5, 0.06, 0.94, 0.06)
      box(o, brass, -4.4, 5.4, 0, 0.1, 0.1, 6.06)
      decal(o, label('↑  2F', '#133d46', '#b9fff1', 174), -5.58, 6.65, -4.77, 2.12, 0.98)
      decal(o, label('STAIRS  ‹', '#133d46', '#b9fff1', 128), -3.05, 2.23, -4.78, 2.53, 0.69)
      for (const side of [-1, 1]) {
        const f = group(o)
        if (side < 0) f.rotation.y = pi
        for (let y of [5.35, 7.13, 8.46]) box(f, trim, 0, y, 5, 14.58, 0.125, 0.64)
        for (let u of [-5.62, -0.82, 0.82, 5.62]) box(f, steel, u, 6.22, 5, 0.13, 1.83, 0.53)
        box(f, paintwork, 0, 7.86, 5.2, 14.5, 0.64, 0.09)
        decal(f, title, 0, 7.86, 5.27, 3.42, 0.64)
        box(f, trim, 2.55, 8.21, 0, 0.67, 0.14, 3.65)
        box(f, bulb, 2.55, 8.12, 0, 0.42, 0.06, 3.55)
      }
      for (const x of [1, 2.5]) {
        box(o, trim, x, 5.92, 1.92, 0.92, 0.62, 0.12)
        decal(o, display, x, 5.92, 2, 0.78, 0.48)
      }
      for (let y of [5, 5.33, 5.66, 5.99, 6.32]) box(o, steel, 4.1, y, -1.25, 0.08, 0.08, 2.82)
      if ([1, 7, 8].includes(s[K.MAP_ID])) {
        for (const dir of [-1, 1])
          box(o, ice ? 0xe0ebef : 0xa15336, 0, 9.66, dir * 2.77, 15.15, 0.21, 5.95).rotation.x = dir * 0.3
      } else {
        box(o, trim, 3, 9.24, -2, 3.4, 0.9, 2.04)
        cyl(o, steel, 5.7, 10.8, -2, 0.061, 4.7)
        cyl(o, amber, 5.7, 13.21, -2, 0.08, 0.19)
      }
      continue
    }
    for (let z of [-4.7, 4.7]) box(o, trim, -7, 4.87, z, 0.24, 0.38, 1)
    if (i === 1 || i === 3) {
      const tank = group(o, -3, 4.66, -1.7)
      cyl(tank, steel, 0, 0.91, 0, 1.38, 1.83, 24)
      for (let y of [0.13, 0.91, 1.79]) cyl(tank, iron, 0, y, 0, 1.405, 0.063, 24)
      cyl(tank, trim, 0, 1.93, 0, 0.49, 0.21)
      for (let k of [-1, 1]) cyl(tank, paintwork, k * 1.26, 1.03, 0.87, 0.111, 2.12)
    } else
      for (let a = 0; a < 3; a++) {
        box(o, steel, -4.5 + a * 1.55, 5.19, -2, 1.42, 1.09, 1.62)
        for (let n = 0; n < 8; n++) box(o, iron, -4.5 + a * 1.55, 4.83 + 0.1 * n, -1.17, 1.28, 0.052, 0.038)
      }
    cyl(o, steel, 5.7, 6.74, -2, 0.061, 4.7)
    cyl(o, amber, 5.7, 9.12, -2, 0.08, 0.18)
    glow(o, 5.7, 9.21, -2, 0xff6911, 1.55)
    for (let q = 0; q < 2; q++) {
      const b = K.COVER + (48 + i * 2 + q) * 5
      const crate = group(site, s[b], 0, s[b + 1])
      crates(crate, 2 * s[b + 2], s[b + 4], 2 * s[b + 3])
      decal(crate, semidark, 0, 0.018, 0, 2 * s[b + 2] + 1.8, 2 * s[b + 3] + 1.8, true)
    }
  }
  batch(site, !!s[K.TASK_COUNT])
  return {
    roofLight,
    update(camera) {
      let nearest = 0,
        d = Infinity,
        blend = 0
      for (let i = 0; i < 4; i++) {
        const b = K.COVER + (K.BOXES + 4 * i) * 5
        const dx = Math.abs(camera.position.x - s[b]),
          dz = Math.abs(camera.position.z - s[b + 1])
        const outside = Math.max(dx - s[b + 2], dz - s[b + 3])
        if (outside < d) {
          nearest = i
          d = outside
        }
        blend = Math.max(blend, 1 - T.MathUtils.smoothstep(outside, -0.9, 0.3))
      }
      const at = rooms[nearest].position
      const strength = 1 - T.MathUtils.smoothstep(d, 3, 16)
      roofLight.position.copy(at)
      const rise = s[K.TASK_COUNT] && camera.position.y > 4.3 ? K.DECK : 0
      roofLight.position.y = 3.69 + rise
      roofLight.target.position.copy(at)
      roofLight.color.set(desert || nearest % 2 ? 0xffc78f : 0xd8ebff)
      roofLight.intensity = 52 * strength
      fill.position.copy(at)
      fill.position.y = 2.68 + rise
      fill.position.x += s[K.ROOMS + nearest * 4 + 2] * 3
      fill.position.z -= s[K.ROOMS + nearest * 4 + 3] * 3
      fill.intensity = 11 * strength
      return blend
    },
  }
}
