import { motorPool, chase } from './vehicles.js'
import { pixelRatio, preferences } from './graphics.js'
import { lighting } from './landmarks.js'
import { security } from './security.js'
import { trail } from './trail.js'
import { landscape } from './landscape.js'
import { locations } from './catalog.js'
import { impacts } from './impacts.js'
import { district, shelter } from './district.js'
import { buildMap, climate } from './maps.js'
import { weapon } from './weapon.js'
import { guns as gunsInfo } from './catalog.js'
const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b)
import { atmosphere, wall, floor, paint, barrier } from './surfaces.js'
import { soldier } from './infantry.js'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const K = STATE_OFFSETS
const PI = Math.PI
const vec = (...args) => new T.Vector3(...args)
const group = (parent, x = 0, y = 0, z = 0) => {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
const matte = (color, props) => new T.MeshStandardMaterial({ color, roughness: 0.84, ...props })
const flat = (color, props) => new T.MeshBasicMaterial({ color, ...props })
const palette = new Map()
function material(m) {
  if (m.isMaterial) return m
  if (!palette.has(m)) palette.set(m, matte(m))
  return palette.get(m)
}
function mesh(g, geo, m, x, y, z) {
  const o = new T.Mesh(geo, material(m))
  g.add(o)
  o.position.set(x, y, z)
  o.castShadow = o.receiveShadow = !o.material.isMeshBasicMaterial
  return o
}
const cube = new T.BoxGeometry()
function box(g, m, x, y, z, w, h, d) {
  const o = mesh(g, cube, m, x, y, z)
  o.scale.set(w, h, d)
  return o
}
function cyl(g, m, x, y, z, r, h, n = 12) {
  return mesh(g, new T.CylinderGeometry(r, r, h, n), m, x, y, z)
}
function rod(g, m, a, b, r) {
  const v = vec().subVectors(b, a),
    c = a.clone().lerp(b, 0.5)
  const o = cyl(g, m, c.x, c.y, c.z, r, v.length(), 7)
  o.quaternion.setFromUnitVectors(vec(0, 1, 0), v.normalize())
  return o
}
// Combine the fixed geometry by material to reduce WebGL submissions.
function batch(g, spatial = false) {
  const bins = new Map()
  g.updateWorldMatrix(true, true)
  const inv = g.matrixWorld.clone().invert()
  g.traverse((obj) => {
    if (!obj.isMesh) return
    let list = bins.get(obj.material)
    if (!list) {
      list = []
      bins.set(obj.material, list)
    }
    list.push(obj.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, obj.matrixWorld)))
  })
  g.clear()
  function combine(list, m) {
    const hasFlat = list.some((part) => !part.index)
    const merged = mergeGeometries(
      hasFlat ? list.map((part) => (part.index ? part.toNonIndexed() : part)) : list,
    )
    mesh(g, merged, m, 0, 0, 0)
    list.forEach((geo) => geo.dispose())
  }
  bins.forEach((list, m) => {
    // Chunk only the costly materials. Small decals still benefit from
    // a single call. Separate blocks let view and shadow frusta cull them.
    if (!spatial || list.reduce((n, geo) => n + (geo.index ?? geo.attributes.position).count, 0) < 12000) {
      combine(list, m)
      return
    }
    const blocks = [[], [], [], []]
    for (const geo of list) {
      geo.computeBoundingBox()
      const b = geo.boundingBox
      blocks[Math.min(3, Math.max(0, Math.floor((b.min.z + b.max.z + 240) / 120)))].push(geo)
    }
    for (const block of blocks) if (block.length) combine(block, m)
  })
}
function texture(w, h, paint) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
function label(text, bg, fg = '#ecebe0', size = 195) {
  return flat(0xffffff, {
    map: texture(512, 256, (c) => {
      if (bg) {
        c.fillStyle = bg
        c.fillRect(0, 0, 512, 256)
      }
      c.font = size + 'px Anton'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = fg
      c.fillText(text, 256, 138, 490)
    }),
    transparent: true,
    depthWrite: false,
  })
}
function decal(g, m, x, y, z, w, h, ground = false) {
  const o = mesh(g, new T.PlaneGeometry(w, h), m, x, y, z)
  if (ground) o.rotation.x = -PI / 2
  return o
}
let soft
function glow(g, x, y, z, color, size, opacity = 0.8) {
  if (!soft)
    soft = texture(128, 128, (c) => {
      const gradient = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      gradient.addColorStop(0, '#fff')
      gradient.addColorStop(0.14, '#ffffff90')
      gradient.addColorStop(0.5, '#ffffff24')
      gradient.addColorStop(1, '#ffffff00')
      c.fillStyle = gradient
      c.fillRect(0, 0, 128, 128)
    })
  const o = new T.Sprite(
    new T.SpriteMaterial({ map: soft, color, opacity, blending: T.AdditiveBlending, depthWrite: false }),
  )
  g.add(o)
  o.position.set(x, y, z)
  o.scale.setScalar(size)
  return o
}
const red = flat(0xff3027),
  lamp = flat(0xfff3d6),
  steel = 0x343f46,
  dark = 0x192127
function tower(g, x, z, h) {
  const base = group(g, x, 0, z)
  for (let i = 0; i < 4; i++) {
    let beam = group(base)
    beam.rotation.y = (i * PI) / 2
    for (let j = 0; j < h; j += 3) {
      const w = 1.65 - j / h,
        top = w - 3 / h
      rod(beam, steel, vec(w, j, w), vec(top, j + 3, top), 0.1)
      rod(beam, steel, vec(-w, j, w), vec(w, j, w), 0.06)
      rod(beam, steel, vec(-w, j, w), vec(top, j + 3, top), 0.054)
      rod(beam, steel, vec(w, j, w), vec(-top, j + 3, top), 0.054)
    }
    cyl(beam, 0x9ca4a4, 0.64, h, 0.64, 0.065, 6)
    if (i < 3) {
      const y = h - 3 - i * 3
      cyl(beam, 0xb1b4b3, 0, y, 1.6, 1.1, 0.46, 18).rotation.x = 1.3
      box(beam, dark, 0, y, 1, 0.32, 0.32, 1.4)
    }
  }
  cyl(base, dark, 0, h, 0, 0.12, 11)
  cyl(base, red, 0, h + 5.6, 0, 0.22, 0.42)
  glow(base, 0, h + 5.6, 0, 0xff1708, 5)
  for (let i = 1; i <= 3; i++) {
    box(base, red, 0, h - 5 * i, 1.3, 1, 0.2, 0.15)
    glow(base, 0, h - 5 * i, 1.5, 0xff0800, 3)
  }
}
function arena(scene, s) {
  const g = group(scene)
  const shadow = flat(0x000000, {
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    map: texture(128, 128, (c) => {
      c.filter = 'blur(8px)'
      c.fillRect(15, 15, 98, 98)
    }),
  })
  decal(g, floor, 0, 0, 0, 62, 62, true)
  const yellow = paint(0xdf992e)
  const oxide = paint(0xa83b28),
    blue = paint(0x486884),
    olive = paint(0x647064),
    rail = paint(0x3b474f)
  const seal = paint(0x1c242a)
  const dirt = flat(0x0c1519, {
    transparent: true,
    depthWrite: false,
    map: texture(512, 256, (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, 0, h)
      grad.addColorStop(0, '#ffffff66')
      grad.addColorStop(0.11, '#ffffff05')
      grad.addColorStop(0.42, '#ffffff05')
      grad.addColorStop(1, '#ffffffe6')
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 510; i++) {
        c.fillStyle = '#ffffff11'
        c.fillRect(Math.random() * w, 0, Math.random() * 5, Math.random() ** 3 * h)
      }
    }),
  })
  const stripe = matte(0xffffff, {
    map: texture(512, 64, (c) => {
      c.fillStyle = '#dfaa45'
      c.fillRect(0, 0, 512, 64)
      c.fillStyle = '#21252a'
      c.transform(1, 0, -0.7, 1, 0, 0)
      for (let i = 0; i < 600; i += 64) c.fillRect(i, 0, 32, 64)
    }),
  })
  const spill = flat(0xffdbaf, {
    blending: T.AdditiveBlending,
    transparent: true,
    opacity: 0.53,
    depthWrite: false,
    map: texture(256, 256, (c) => {
      for (let y = 0; y < 256; y++) {
        const w = 48 + y * 0.45
        const v = c.createLinearGradient(128 - w, 0, 128 + w, 0)
        v.addColorStop(0, '#ffffff00')
        v.addColorStop(0.2, '#ffffff9a')
        v.addColorStop(0.5, '#ffffffff')
        v.addColorStop(0.8, '#ffffff9a')
        v.addColorStop(1, '#ffffff00')
        c.globalAlpha = (1 - y / 256) ** 2
        c.fillStyle = v
        c.fillRect(0, y, 256, 1)
      }
    }),
  })
  const grate = matte(0x909398, {
    map: texture(1024, 64, (c, w, h) => {
      c.fillStyle = '#4e5455'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#0a1116'
      for (let i = 4; i < w; i += 16) c.fillRect(i, 5, 10, 54)
      c.fillStyle = '#88898a'
      c.fillRect(0, 31, w, 3)
    }),
  })
  const warning = label('DANGER', '#a42825', '#fff', 120)
  const sign = label('RELAY   //   07', '#23292f', '#e5e9e3', 82)
  const id = label('07', null, '#d4d4cc')
  for (let i = 0; i < 4; i++) {
    const side = group(g)
    side.rotation.y = (i * PI) / 2
    side.translateZ(-12)
    side.scale.x = 5 / 3
    for (let z of [-15.4, -9.5]) {
      for (let x of [-10, -5, 0, 5, 10]) decal(side, grate, x, 0.016, z, 4.97, 0.29, true)
    }
    decal(side, dirt, 0, 2.8, -17.992, 36, 5.6)
    box(side, wall, 0, 2.8, -18.55, 37, 5.6, 1.1)
    box(side, steel, 0, 5.7, -18.4, 37, 0.28, 1.5)
    box(side, steel, 0, 0.44, -17.99, 36, 0.88, 0.08)
    box(side, oxide, 0, 1.04, -17.99, 36, 0.21, 0.06)
    for (let j = -16; j <= 16; j += 4) {
      box(side, steel, j, 6.27, -18, 0.06, 1.2, 0.06)
      box(side, steel, j, 2.8, -18, 0.28, 5.6, 0.26)
      if (j % 8 === 0) {
        box(side, dark, j, 5, -17.72, 1.9, 0.32, 0.6)
        box(side, lamp, j, 4.92, -17.39, 1.65, 0.14, 0.08)
        glow(side, j, 4.9, -17.28, 0xffe3c5, 3.8, 0.75)
        decal(side, spill, j, 2.76, -17.68, 4.1, 4.2)
      }
    }
    for (let y of [6.25, 6.78]) box(side, steel, 0, y, -18, 36, 0.055, 0.055)
    box(side, dark, 0, 2.23, -17.93, 6.8, 4.46, 0.26)
    for (let j = 0; j < 15; j++) box(side, steel, 0, 0.13 + j * 0.253, -17.79, 5.94, 0.233, 0.1)
    box(side, stripe, 0, 3.96, -17.74, 6, 0.21, 0.1)
    for (let x of [-3.2, 3.2]) {
      box(side, red, x, 2.6, -17.765, 0.075, 2.8, 0.1)
      glow(side, x, 3.98, -17.58, 0xff2911, 2.7)
    }
    decal(side, sign, 0, 4.6, -17.5, 3.5, 1.32)
    decal(side, warning, -2.18, 2.25, -17.7, 1.18, 0.48)
    for (let x of [-10, 10]) {
      box(side, oxide, x, 3.34, -17.94, 3.7, 4.6, 0.08)
      decal(side, id, x, 3.45, -17.883, 5.4, 3.1)
    }
    for (let x of [-13, 13]) {
      const h = x === 13 ? 10 : 8
      box(side, wall, x, h / 2, -22, 10, h, 7)
      box(side, dark, x, h - 1.35, -18.41, 9, 1.38, 0.4)
      for (let j = -4; j <= 4; j++) {
        box(side, steel, x + j, h - 1.35, -18.16, 0.09, 1.42, 0.19)
        if (j % 3 === 1 && j < 4) box(side, lamp, x + j + 0.5, h - 1.1, -18.15, 0.92, 0.28, 0.08)
      }
      box(side, steel, x, h, -21.5, 10.8, 0.4, 7.6)
      for (let r = 0; r < 3; r++) cyl(side, steel, x + r, h + 1, -21, 0.1, 2 + r * 1.5)
      for (let j = -4; j <= 4; j += 2) box(side, steel, x + j, h + 0.71, -18.25, 0.042, 1, 0.042)
      for (let y of [0.66, 1.16]) box(side, steel, x, h + y, -18.25, 8, 0.035, 0.035)
      for (let k of [-1, 1]) {
        const stack = group(side, x + k * 2.8, h + 0.14, -22.8)
        cyl(stack, rail, 0, 0.69, 0, 0.38, 1.4)
        cyl(stack, seal, 0, 1.31, 0, 0.49, 0.13)
        cyl(stack, rail, 0, 1.56, 0, 0.43, 0.06)
      }
      box(side, red, x - 3, h + 0.4, -18.4, 0.24, 0.42, 0.26)
      glow(side, x - 3, h + 0.6, -18.4, 0xff1500, 3)
    }
    for (let j = 0; j < 2; j++) {
      const points = []
      for (let k = -16; k <= 16; k += 2) points.push(vec(k, 7.8 + k * k * 0.015 + j * 0.62, -18.5 + j))
      mesh(side, new T.TubeGeometry(new T.CatmullRomCurve3(points), 18, 0.042, 5), dark, 0, 0, 0)
    }
    for (let j of [-15, 15]) {
      const pipe = group(side, j, 0, -17.88)
      for (let k of [0, 0.32]) {
        cyl(pipe, rail, k, 2.8, 0, 0.126, 5.56)
        for (const y of [1.6, 3.4, 4.82]) cyl(pipe, seal, k, y, 0, 0.166, 0.084)
      }
    }
    // Layered ridges in the fog beyond the compound.
    for (let ridge = 0; ridge < 2; ridge++) {
      const segments = 320
      const land = new T.PlaneGeometry(160, 1, segments, 1)
      const verts = land.attributes.position
      for (let j = 0; j <= segments; j++) {
        const a = j * 0.042 + i * 23 + ridge * 7
        const h =
          16 +
          ridge * 6 +
          Math.sin(a) * 5 +
          Math.cos(a * 1.7) * 3 +
          Math.cos(a * 5) * 1.5 +
          Math.random() * 1.7
        verts.setY(j, h)
        verts.setY(j + segments + 1, -2)
      }
      mesh(side, land, ridge ? 0x576777 : 0x405160, 0, 0, -46 - ridge * 20)
    }
    box(side, yellow, 0, 0.006, -15.9, 31.8, 0.01, 0.08)
    for (let j = -6; j <= 6; j++) box(side, 0xa5a59b, j * 2, 0.005, -13.6, 1, 0.01, 0.11)
    box(side, yellow, 0, 0.006, -5.15, 10, 0.01, 0.07)
  }
  tower(g, 2, -38, 30)
  tower(g, -43, 6, 21)
  for (let i = 0; i < K.YARD; i++) {
    const b = K.COVER + i * 5,
      x = s[b],
      z = s[b + 1],
      w = s[b + 2] * 2,
      d = s[b + 3] * 2,
      h = s[b + 4]
    const o = group(g, x, 0, z)
    decal(g, shadow, x, 0.025, z, w * 1.34 + 1, d * 1.34 + 1, true)
    if (i < 4) {
      const m = i === 0 || i === 3 ? oxide : blue
      if (d > w) o.rotation.y = PI / 2
      box(o, m, 0, 1.3, 0, 6.1, 2.5, 2.45)
      for (let j of [-1, 1]) {
        let face = group(o)
        if (j === 1) face.rotation.y = PI
        for (let k = -14; k <= 14; k++) box(face, m, k * 0.199, 1.3, 1.24, 0.102, 2.45, 0.09)
        for (let y of [0.1, 2.5]) box(face, steel, 0, y, 1.24, 6.2, 0.18, 0.14)
        for (let l of [-1, 1]) box(face, steel, 3 * l, 1.3, 1.23, 0.18, 2.6, 0.18)
        for (let l of [-0.93, -0.25, 0.25, 0.93]) box(face, 0x818989, 3.07, 1.29, l, 0.06, 2.5, 0.063)
        decal(face, dirt, 0, 1.3, 1.287, 6, 2.48)
        for (let u of [-1, 1]) {
          for (let v of [0.27, 1.32, 2.32]) {
            box(face, rail, 3.09, v, u * 0.89, 0.055, 0.105, 0.32)
            box(face, rail, 3.09, v, u * 1.16, 0.09, 0.127, 0.086)
          }
          box(face, seal, 3.065, 1.3, 0, 0.036, 2.5, 0.031)
          box(face, rail, 3.103, 1.15, u * 0.533, 0.042, 0.067, 0.36)
          box(face, seal, 3.125, 1.15, u * 0.566, 0.038, 0.041, 0.22)
          box(face, rail, 3.085, 1.34, u * 0.576, 0.043, 0.081, 0.27)
          for (let k of [0.13, 2.48]) box(face, rail, u * 3.01, k, 1.28, 0.21, 0.23, 0.134)
        }
        decal(face, sign, -1.65, 1.8, 1.3, 2.1, 0.83)
        decal(face, warning, 2.2, 2, 1.3, 0.88, 0.35)
      }
    } else if (i < 8) {
      box(o, olive, 0, h / 2, 0, w - 0.08, h - 0.04, d - 0.08)
      for (let j = 0; j < 4; j++) {
        const f = group(o)
        f.rotation.y = (j * PI) / 2
        for (let u of [-1, 1]) box(f, dark, u * w * 0.34, h / 2, d / 2, 0.13, h, 0.065)
        for (let y of [0.1, h - 0.1]) box(f, steel, 0, y, d / 2, w, 0.15, 0.08)
        decal(f, dirt, 0, h / 2, d / 2 - 0.038, w - 0.08, h - 0.08)
        for (let u of [-1, 1]) {
          for (let y of [0.19, h - 0.19]) {
            box(f, seal, u * w * 0.34, y, d / 2 + 0.044, 0.19, 0.175, 0.043)
            box(f, rail, u * w * 0.34, y, d / 2 + 0.074, 0.12, 0.103, 0.034)
          }
        }
        if (i === 4 || i === 7) decal(f, warning, 0, h * 0.62, d / 2, 0.85, 0.36)
      }
    } else {
      box(o, barrier, 0, 0.6, 0, w, 1.2, 1)
      box(o, stripe, 0, 0.93, 0, w + 0.02, 0.23, 1.02)
      box(o, rail, 0, 0.105, 0, w + 0.05, 0.21, 1.04)
      for (let k of [-1, 1]) {
        const face = group(o)
        if (k < 0) face.rotation.y = PI
        decal(face, dirt, 0, 0.6, 0.515, w, 1.2)
        for (let u of [-1, 1]) {
          box(face, seal, u * 1.22, 0.36, 0.502, 0.28, 0.12, 0.018)
          box(face, rail, u * 1.22, 0.315, 0.508, 0.3, 0.035, 0.028)
          box(face, rail, u * 1.48, 1.185, 0, 0.095, 0.09, 0.37)
          box(face, lamp, u * 1.67, 0.72, 0.523, 0.139, 0.052, 0.035)
        }
      }
    }
  }
  const lights = []
  g.traverse((child) => {
    if (child.isSprite) lights.push(child)
  })
  for (const light of lights) scene.attach(light)
  batch(g)
}

function drone(scene, type) {
  const g = group(scene),
    o = group(g)
  const shell = [0x596269, 0xaa332b, 0x887049, 0x86282b][type]
  const body = mesh(o, new T.SphereGeometry(0.53, 10, 7), steel, 0, 0, 0)
  body.scale.set(1.15, 0.76, 1)
  box(o, shell, 0, 0.23, -0.03, 0.84, 0.24, 0.82)
  box(o, dark, 0, 0, 0.4, 0.87, 0.28, 0.22)
  box(o, red, 0, 0, 0.526, 0.58, 0.105, 0.03)
  cyl(o, dark, 0, -0.3, 0.3, 0.14, 0.5).rotation.x = PI / 2
  cyl(o, red, 0, -0.3, 0.555, 0.088, 0.014).rotation.x = PI / 2
  const rotors = []
  for (let u of [-1, 1]) {
    box(o, shell, u * 0.52, -0.025, 0, 0.2, 0.38, 0.72).rotation.z = u * 0.23
    box(o, red, u * 0.55, 0.06, 0.39, 0.155, 0.08, 0.055)
    for (let v of [-1, 1]) {
      const x = u * (type === 1 ? 0.76 : 0.95),
        z = v * 0.56
      rod(o, steel, vec(u * 0.29, 0, v * 0.2), vec(x, 0.14, z), 0.085)
      cyl(o, dark, x, 0.16, z, 0.13, 0.31)
      cyl(o, red, x, 0.23, z, 0.14, 0.04)
      if (type >= 2) {
        mesh(o, new T.TorusGeometry(0.43, 0.047, 5, 18), shell, x, 0.32, z).rotation.x = PI / 2
        box(o, dark, u * 0.64, -0.21, z * 0.8, 0.2, 0.17, 0.54)
      }
      cyl(o, flat(0x121518, { transparent: true, opacity: 0.28 }), x, 0.32, z, 0.415, 0.01, 16)
      rotors.push(box(g, steel, x, 0.33, z, 0.84, 0.02, 0.052))
    }
  }
  batch(o)
  const eye = glow(g, 0, 0, 0.61, 0xff1000, 1.8)
  return { g, eye, rotors, type }
}
export function createScene(canvas, s, initial) {
  const mobile = matchMedia('(pointer:coarse)').matches
  let graphics = initial ?? preferences(null, mobile)
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: !mobile,
    alpha: false,
    powerPreference: 'default',
  })
  renderer.autoClear = false
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 1.12
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(72, 1, 0.055, 220)
  camera.rotation.order = 'YXZ'
  scene.background = new T.Color(0xcbd7df)
  scene.fog = new T.FogExp2(0x98aeba, 0.024)
  const hemi = new T.HemisphereLight(0xcadff6, 0x718090, 1.05)
  scene.add(hemi)
  const bounce = new T.DirectionalLight(0xc1d9fa, 0.56)
  scene.add(bounce, bounce.target)
  const sun = new T.DirectionalLight(0xffeada, 2.31)
  sun.position.set(-15, 19, -16)
  Object.assign(sun.shadow.camera, { left: -43, right: 43, top: 40, bottom: -40, near: 0.3, far: 136 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.028
  sun.shadow.bias = -0.00009
  scene.add(sun)

  const vignette = texture(512, 512, (c) => {
    const v = c.createRadialGradient(256, 256, 100, 256, 256, 342)
    v.addColorStop(0, '#03091400')
    v.addColorStop(0.72, '#07101819')
    v.addColorStop(1, '#03091077')
    c.fillStyle = v
    c.fillRect(0, 0, 512, 512)
  })
  const frame = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  decal(frame, flat(0xffffff, { map: vignette, transparent: true, depthTest: false }), 0, 0, -0.1, 2, 2)
  const map = s[K.MAP_ID]
  const theme = locations[map].theme ?? map
  const route = s[K.ROUTE]
  const campaign = !!s[K.TASK_COUNT]
  if (!map && !campaign) arena(scene, s)
  else
    (campaign || map >= 3 ? landscape : buildMap)(scene, s, sun, hemi, {
      group,
      box,
      mesh,
      cyl,
      rod,
      flat,
      vec,
      glow,
      decal,
      batch,
      label,
      texture,
    })
  sun.position.setLength(66)
  const sunlight = sun.position.clone()
  scene.add(sun.target)
  const buildings = district(scene, s, { group, box, mesh, flat, glow, decal, batch, label, texture, cyl })
  scene.fog.density *= 0.66
  const items = []
  for (let i = 0; i < 4; i++) {
    const b = K.SUPPLY + i * 3
    const g = group(scene, s[b], 0.62, s[b + 1])
    const m = flat(i % 2 ? 0xffbc51 : 0x70ffd0)
    box(g, dark, 0, 0, 0, 0.92, 0.6, 0.55)
    box(g, m, 0, 0.225, 0, 0.94, 0.05, 0.57)
    for (let j of [-1, 1]) {
      if (i % 2) {
        for (let k = -1; k <= 1; k++) box(g, m, k * 0.115, -0.024, j * 0.29, 0.065, 0.27, 0.02)
      } else {
        box(g, m, 0, -0.036, j * 0.29, 0.11, 0.33, 0.02)
        box(g, m, 0, -0.036, j * 0.29, 0.33, 0.11, 0.02)
      }
    }
    glow(g, 0, 0.3, 0, m.color, 2.3, 0.44)
    items.push(g)
  }
  const fleet = motorPool(scene, s, { mesh, group, box, cyl, rod, vec, batch, flat, decal, label, texture })
  const hasCars = !!s[K.PROPS + 196]
  const shots = Array.from({ length: 32 }, () => {
    const g = group(scene)
    box(g, flat(0xffde97), 0, 0, 0, 0.047, 0.047, 0.44)
    glow(g, 0, 0, 0.18, 0xff460a, 0.82)
    return g
  })
  const rounds = Array.from({ length: 32 }, () => {
    const beam = group(scene)
    box(beam, flat(0xffda99), 0, 0, 0, 0.017, 0.017, 1.15)
    glow(beam, 0, 0, 0.56, 0xff9428, 0.24)
    return beam
  })
  const enemies = [],
    teammates = [],
    rivals = []
  const blood = impacts(scene, s)
  const sparks = []
  const sparkMaterial = flat(0xffbf52)
  const hot = flat(0xff5421)
  for (let i = 0; i < 92; i++) {
    const o = box(scene, i % 2 ? hot : sparkMaterial, 0, 0, 0, 0.033, 0.033, 0.18)
    o.visible = false
    sparks.push({ o, v: vec(), life: 0 })
  }
  const explosions = Array.from({ length: 6 }, () => {
    const o = glow(scene, 0, 0, 0, 0xff7c1e, 1)
    o.visible = false
    return { o, life: 0 }
  })
  let next = 0,
    lastBlast = 0
  function burst(pos, kill) {
    if (kill) {
      const a = explosions[lastBlast++ % explosions.length]
      a.o.position.copy(pos)
      a.o.visible = true
      a.life = 0.34
    }
    for (let i = 0; i < (kill ? 30 : 6); i++) {
      const a = sparks[next++ % sparks.length]
      a.o.position.copy(pos)
      a.o.visible = true
      a.v.set(Math.random() - 0.5, Math.random() - 0.28, Math.random() - 0.5).multiplyScalar(kill ? 12 : 5)
      a.o.lookAt(a.v.clone().add(pos))
      a.life = Math.random() * (kill ? 0.46 : 0.17) + 0.08
    }
  }
  const overlay = new T.Scene(),
    lens = new T.PerspectiveCamera(62, 1, 0.018, 8)
  const weather = theme ? climate(scene, overlay, theme) : atmosphere(scene, overlay, campaign)
  if (map >= 3) {
    scene.backgroundIntensity = [0.84, 0.28, 0.93, 0.09, 0.59, 1.25][map - 3]
    scene.backgroundRotation.y = route * 1.57 + 0.8
  }
  if (campaign) {
    lighting(scene, sun, hemi, s[K.SITE])
    const mood = s[K.CONDITION]
    if (mood) {
      const tint = new T.Color(
        [0, 0xb5c8d2, 0xf2a76b, 0x696598, 0x536a8c, 0x84dacd, 0x91a6d2, 0xe75f4a, 0xffd991][mood],
      )
      scene.fog.color.lerp(tint, 0.43)
      hemi.color.lerp(tint, 0.26)
      sun.color.lerp(tint, 0.31)
      scene.backgroundIntensity *= [1, 0.78, 0.94, 0.67, 0.42, 1.08, 0.89, 0.76, 1.15][mood]
      if (mood === 1) scene.fog.density = Math.max(0.036, scene.fog.density * 1.9)
    }
  }
  scene.traverse((o) => {
    if (o.isPoints || (o.isLineSegments && o.material.transparent)) shelter(o, s)
  })
  const blast = new T.PointLight(0xff9a54, 0, 5)
  scene.add(blast)
  const muzzleLight = new T.PointLight(0xffbc61, 0, 3.4)
  scene.add(muzzleLight)
  const handsFill = new T.HemisphereLight(0xe9f3ff, 0xbbc4d2, 1.5)
  overlay.add(handsFill)
  const key = new T.DirectionalLight(0xffefda, 2.2)
  key.position.set(-4, 4, -3)
  Object.assign(key.shadow.camera, {
    left: -0.97,
    right: 0.97,
    top: 0.97,
    bottom: -0.97,
    near: 0.04,
    far: 6,
  })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.00072
  key.shadow.bias = -0.000064
  key.target.position.set(0, -0.16, -0.81)
  overlay.add(key, key.target)
  const rim = new T.DirectionalLight(0xaad2ff, 1.32)
  rim.position.set(3, 2, -4)
  overlay.add(rim)
  const softbox = new T.DirectionalLight(0xffe9ce, 1.36)
  softbox.position.set(-0.38, 0.67, 1)
  overlay.add(softbox)
  const firelight = new T.PointLight(0xff7933, 0, 1.8)
  overlay.add(firelight)
  const guns = gunsInfo.map((_, i) => weapon(overlay, i, { glow, label }))
  const brass = matte(0xb78943, { roughness: 0.31, metalness: 0.78 })
  const hull = matte(0x902817)
  let pumpEject = false
  const shells = Array.from({ length: 7 }, () => {
    const mesh = cyl(overlay, brass, 0, 0, 0, 0.009, 0.038)
    cyl(mesh, brass, 0, -0.016, 0, 0.0096, 0.008)
    mesh.visible = false
    return { mesh, v: vec(), spin: 0 }
  })
  let shell = 0
  let zoom = 0,
    age = 1,
    lastYaw = 0,
    lastPitch = 0,
    driftX = 0,
    driftY = 0,
    stride = 0,
    sprint = 0,
    landing = 0,
    wasAir = false,
    switching = 0,
    gun = s[K.GUN]
  let resolution = 1
  function resize() {
    resolution = s[K.FRAME_SCALE] || 1
    renderer.setDrawingBufferSize(innerWidth, innerHeight, pixelRatio(graphics, mobile, resolution))
    lens.aspect = camera.aspect = innerWidth / innerHeight
    lens.fov = lens.aspect < 1 ? 79 : 62
    lens.updateProjectionMatrix()
  }
  function eject(id) {
    const casing = shells[shell++ % shells.length]
    const weapon = guns[id].o
    weapon.updateMatrix()
    casing.mesh.position.set(0.092, 0.028, -0.362).applyMatrix4(weapon.matrix)
    casing.mesh.visible = true
    casing.mesh.material = id === 3 ? hull : brass
    const radius = id === 3 ? 1.74 : 1
    casing.mesh.scale.set(radius, [1, 0.63, 0.69, 1.57, 1.29][id], radius)
    casing.v.set(1.35 + Math.random() * 0.42, 1.25 + Math.random() * 0.4, 0.25)
    casing.spin = 18 + Math.random() * 23
  }
  function fire() {
    age = 0
    pumpEject = s[K.GUN] === 3
    if (!pumpEject) eject(s[K.GUN])
    const p = vec(s[K.AIM_X], s[K.AIM_Y], s[K.AIM_Z]).multiplyScalar(s[K.IMPACT])
    p.add(vec(s[K.PX], s[K.EYE], s[K.PZ]))
    if (s[K.RESULT] && s[s[K.TARGET] + 4] === K.SOLDIER) return
    if (s[K.RESULT] === 3) {
      const b = s[K.TARGET]
      p.set(s[b], s[b + 1], s[b + 2])
    }
    if (s[K.IMPACT] < 84) burst(p, s[K.RESULT] === 3)
  }
  const cameras = campaign ? security(scene, s, { group, box, cyl, flat, glow }) : null
  let guide, routeInfo
  for (const light of [key, sun, buildings.roofLight]) light.shadow.autoUpdate = false
  let lastWorld = -1,
    lastGun = -1,
    lastRoom = -1,
    roomY = -1,
    roomX = Infinity,
    lastDoors = -1
  let shadowHz, detailRange
  function configure() {
    const { quality, shadows } = graphics
    detailRange = [12, 21, 32, 52][quality]
    shadowHz = (mobile ? [0, 10, 15, 20, 30] : [0, 12, 20, 30, 60])[shadows]
    // A slight sky blur lets Three reuse the lighting environment instead
    // of allocating and rendering six additional full-size sky faces.
    scene.backgroundBlurriness = mobile || quality < 2 ? 0.015 : 0
    renderer.shadowMap.enabled = !!shadows
    const sizes = mobile ? [0, 512, 1024, 1536, 2048] : [0, 512, 1024, 2048, 4096]
    const setShadow = (light, size) => {
      const sh = light.shadow
      size = Math.min(size, renderer.capabilities.maxTextureSize)
      if (sh.map && (size !== sh.map.width || !size)) {
        sh.map.dispose()
        sh.map = null
      }
      light.castShadow = !!size
      if (size) sh.mapSize.set(size, size)
      sh.needsUpdate = !!size
    }
    setShadow(sun, sizes[shadows])
    setShadow(buildings.roofLight, [0, 0, 512, 768, 1024][shadows])
    setShadow(key, (mobile ? [0, 0, 0, 0, 512] : [0, 0, 0, 512, 1024])[shadows])
    lastDoors = -1
    scene.traverse((obj) => {
      if (obj.isReflector) obj.visible = quality >= 2
      if (obj.isPoints || (obj.isLineSegments && obj.material.transparent)) {
        const step = obj.isPoints ? 1 : 2
        const count = obj.geometry.attributes.position.count
        obj.geometry.setDrawRange(0, step * Math.floor((count * [0.2, 0.55, 0.85, 1][quality]) / step))
      }
    })
    resize()
  }
  function updateShadows(now, swapped) {
    if (!shadowHz) return
    const room = buildings.roofLight
    const doors = s[K.BOARDS] + s[K.BOARDS + 1] + s[K.BOARDS + 2] + s[K.BOARDS + 3]
    const refresh = now < lastWorld || doors !== lastDoors
    if (refresh || now - lastWorld + 1e-6 >= 1 / shadowHz) {
      sun.shadow.needsUpdate = true
      lastWorld = now
    }
    // Three still draws shadow casters for a zero-intensity spot light
    // unless its shadow map is explicitly cached.
    if (
      !room.shadow.map ||
      (room.intensity > 0 &&
        (refresh ||
          room.position.x !== roomX ||
          room.position.y !== roomY ||
          now - lastRoom + 1e-6 >= 1 / shadowHz))
    ) {
      room.shadow.needsUpdate = true
      roomX = room.position.x
      roomY = room.position.y
      lastRoom = now
    }
    if (key.castShadow && (swapped || refresh || now - lastGun + 1e-6 >= 1 / 30)) {
      key.shadow.needsUpdate = true
      lastGun = now
    }
    lastDoors = doors
  }
  function draw(dt, yaw, pitch, cfg) {
    if (cfg.graphics && cfg.graphics !== graphics) {
      graphics = cfg.graphics
      configure()
    }
    if (s[K.TASK_COUNT] && !cfg.preview)
      guide ??= trail(scene, s, { box, group, flat, decal, label, glow, cyl, mesh, burst, vec })
    routeInfo = guide?.()
    cameras?.()
    const time = s[K.ELAPSED]
    camera.position.set(s[K.PX], s[K.EYE], s[K.PZ])
    camera.rotation.set(pitch, -yaw, 0, 'YXZ')
    const seat = s[K.SEAT + s[K.SELF]]
    if (seat) chase(camera, s, seat, yaw, pitch)
    fleet(camera, detailRange)
    if (campaign) {
      sun.target.position.set(Math.round(s[K.PX]), 0, Math.round(s[K.PZ]))
      sun.position.copy(sunlight).add(sun.target.position)
    }
    weather(dt, cfg.motion, camera.position)
    const interior = buildings.update(camera)
    bounce.position.copy(camera.position)
    bounce.position.y += 5
    bounce.target.position.copy(camera.position).add(camera.getWorldDirection(vec()).multiplyScalar(6))
    bounce.intensity = 0.76 - 0.46 * interior
    handsFill.intensity = 1.48 - 0.88 * interior
    key.color.copy(sun.color).lerp(buildings.roofLight.color, interior)
    key.position
      .copy(sunlight)
      .normalize()
      .applyQuaternion(camera.quaternion.clone().invert())
      .lerp(vec(0, 1, 0.1), interior)
    key.position.setLength(2.78).add(key.target.position)
    key.intensity = 2.35 - 0.52 * interior
    rim.intensity = 1.38 - interior
    softbox.intensity = 1.34 - 0.58 * interior
    overlay.environmentIntensity = 0.81 - 0.55 * interior
    const aiming = s[K.ADS] && !s[K.RELOAD]
    zoom = T.MathUtils.damp(zoom, aiming ? 1 : 0, 21, dt)
    camera.fov = (cfg.fov + Math.max(0, 1 - camera.aspect) * 32) * (1 - gunsInfo[s[K.GUN]].zoom * zoom)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    muzzleLight.intensity = 0
    for (const team of [teammates, rivals]) for (const d of team) if (d) d.g.visible = false
    if (s[K.ONLINE])
      for (let i = 0; i < K.MAX_PLAYERS; i++) {
        const p = K.PLAYERS + i * K.PLAYER_SIZE
        if (i === s[K.SELF] || !s[p + K.ACTIVE] || s[K.SEAT + i]) continue
        const ally =
          s[K.ONLINE] === 2 ||
          (s[K.ONLINE] === 3 && s[p + K.TEAM] === s[K.PLAYERS + s[K.SELF] * K.PLAYER_SIZE + K.TEAM])
        const d = ((ally ? teammates : rivals)[i] ??= soldier(scene, theme, glow, ally))
        const a = K.AVATARS + i * K.STRIDE
        const t = K.POSES + i * K.RECORD
        s[t + K.DUCK] = s[p + K.LOWER] / 0.72
        s[t + K.MOVING] = s[p + K.INVENTORY + K.PACE - K.SMG_MAG]
        s[t + K.TRACER] = s[p + K.SHOTS] > (d.shots || 0) ? 0.09 : Math.max(0, s[t + K.TRACER] - dt)
        d.shots = s[p + K.SHOTS]
        d.pose(s, a, i, dt, p, detailRange)
      }
    for (let i = 0; i < K.SLOTS; i++) {
      const a = K.ENEMIES + i * K.STRIDE
      let d = enemies[i]
      if (campaign && Math.hypot(s[a] - s[K.PX], s[a + 2] - s[K.PZ]) > 80) {
        if (d) d.g.visible = false
        continue
      }
      if (s[a + 3] <= 0) {
        if (d?.pose && d.g.visible && s[a + 4] === K.SOLDIER && s[a + 8] > 0 && time > 0.1)
          d.pose(s, a, i, dt, 0, detailRange)
        else if (d) d.g.visible = false
        continue
      }
      if (!d || d.type !== s[a + 4]) {
        if (d) d.g.visible = false
        d =
          enemies[i] =
          models[i][s[a + 4]] ??=
            s[a + 4] === K.SOLDIER ? soldier(scene, theme, glow) : drone(scene, s[a + 4])
      }
      if (d.pose) {
        d.pose(s, a, i, dt, 0, detailRange)
        const flash = s[K.TACTICS + i * K.RECORD + K.TRACER]
        if (flash > 0) {
          const ahead = camera.position.clone().sub(d.g.position)
          ahead.y = 0
          ahead.normalize()
          muzzleLight.position.copy(d.g.position).add(ahead)
          muzzleLight.position.y = s[a + 1] + 0.21
          muzzleLight.intensity = flash * 85
        }
        continue
      }
      const g = d.g
      g.visible = true
      g.position.set(s[a], s[a + 1], s[a + 2])
      g.scale.setScalar(s[a + 6])
      g.lookAt(camera.position)
      g.rotateZ(0.07 * Math.sin(time * 3 + i))
      const charge = s[a + 5] < 0.68
      d.eye.scale.setScalar(s[a + 9] > 0 ? 3.4 : charge ? 3 + Math.sin(time * 24) * 0.55 : 1.65)
      d.eye.material.color.set(s[a + 9] > 0 ? 0xffffff : charge ? 0xff5612 : 0xff0900)
      for (let o of d.rotors) o.rotation.y = time * 63
    }
    shots.forEach((o, i) => {
      const b = K.BOLTS + i * 8
      const rifle = s[K.ROUND_KIND + i] === 1
      const tracer = rounds[i]
      tracer.visible = rifle && s[b + 6] > 0
      if (tracer.visible) {
        tracer.position.set(s[b], s[b + 1], s[b + 2])
        tracer.quaternion.setFromUnitVectors(vec(0, 0, 1), vec(s[b + 3], s[b + 4], s[b + 5]).normalize())
      }
      o.visible = !rifle && s[b + 6] > 0
      if (o.visible) {
        o.position.set(s[b], s[b + 1], s[b + 2])
        o.quaternion.setFromUnitVectors(vec(0, 0, 1), vec(s[b + 3], s[b + 4], s[b + 5]).normalize())
      }
    })
    items.forEach((o, i) => {
      o.visible = s[K.SUPPLY + i * 3 + 2] === 0
      o.rotation.y = time * 1.4
      o.position.y = 0.68 + Math.sin(time * 2) * 0.11
    })
    explosions.forEach((a) => {
      if (a.life <= 0) return
      a.life = Math.max(0, a.life - dt)
      a.o.visible = a.life > 0
      a.o.material.opacity = a.life * 4
      a.o.scale.setScalar(7 - a.life * 10)
    })
    blood.update(dt, cfg.blood !== false)
    sparks.forEach((a) => {
      if (!a.o.visible) return
      a.life -= dt
      a.v.y -= dt * 10
      a.o.position.addScaledVector(a.v, dt)
      a.o.visible = a.life > 0 && a.o.position.y > 0
    })
    if (pumpEject && age >= 0.265) {
      if (s[K.GUN] === 3) eject(3)
      pumpEject = false
    }
    for (const { mesh, v, spin } of shells) {
      if (!mesh.visible) continue
      mesh.position.addScaledVector(v, dt)
      v.y -= dt * 9.81
      mesh.rotation.z += dt * spin
      mesh.rotation.x += dt * spin * 0.81
      if (mesh.position.y < -0.7) mesh.visible = false
    }
    const damp = T.MathUtils.damp
    const motion = cfg.motion && !cfg.preview
    const desired = s[K.GUN]
    const swapped = gun !== desired
    switching = damp(switching, swapped ? 1 : 0, swapped ? 17 : 20, dt)
    if (swapped && (switching > 0.82 || s[K.COOLDOWN] <= 0.18 || !motion)) {
      gun = desired
      age = 1
      switching = motion ? 1 : 0
    }
    guns.forEach((obj, i) => (obj.o.visible = i === gun && !cfg.preview))
    const selected = guns[gun],
      o = selected.o
    const load = s[K.RELOAD] ? 1 - s[K.RELOAD] / s[K.RELOAD_LENGTH] : 0
    const reload = smooth(load, 0, 0.27) * (1 - smooth(load, 0.73, 1))
    const pumping = gun === 3 ? Math.sin(PI * smooth(age, 0.12, 0.55)) : 0
    const recoil = Math.exp(-age * 23)
    selected.mechanics(load, age, recoil)
    const settle = age < 0.4 ? 0.13 * Math.sin(24 * age) * Math.exp(-age * 8) : 0
    const snap = motion ? (recoil - settle) * gunsInfo[gun].kick : 0
    const dtSafe = Math.max(0.001, dt)
    const sway = motion ? 1 - 0.88 * zoom : 0
    const turn = (now, prev) => T.MathUtils.clamp((prev - now) / dtSafe, -4.5, 4.5)
    driftX = damp(driftX, turn(yaw, lastYaw) * 0.008, 12, dt)
    driftY = damp(driftY, turn(pitch, lastPitch) * 0.008, 12, dt)
    lastYaw = yaw
    lastPitch = pitch
    const air = s[K.VY] !== 0
    if (!air && wasAir) landing = 0.038
    landing = damp(landing, 0, 11, dt)
    wasAir = air
    stride = damp(stride, air ? 0 : Math.min(1, s[K.PACE] / 5.9), 12, dt)
    sprint = damp(sprint, s[K.PACE] > 6.2 && !aiming && age > 0.18 && !load ? 1 : 0, 12, dt)
    const beat = (s[K.TRAVEL] * PI) / 1.76
    const horizontal = Math.sin(beat) * stride * 0.016
    const vertical = Math.cos(beat * 2) * stride * 0.012 + Math.sin(time * 1.93) * 0.003
    const low = gun === 1 ? 0.244 : gun === 3 ? 0.259 : 0.292
    const depth = gun === 1 ? -0.099 : gun === 4 ? -0.21 : -0.168
    const shift = Math.min(1, lens.aspect * 1.17)
    o.position.set(
      0.242 * shift * (1 - zoom) + sway * (horizontal + driftX - 0.05 * sprint) - 0.027 * reload,
      -low +
        zoom * (low - selected.sight) +
        sway * (vertical - driftY - 0.068 * sprint - landing - 0.004 * s[K.VY]) +
        0.019 * snap -
        0.296 * switching +
        0.019 * reload,
      depth + 0.074 * zoom + 0.053 * snap + 0.088 * reload + 0.065 * sprint * sway,
    )
    o.rotation.set(
      0.081 * (1 - zoom) +
        0.089 * snap +
        0.27 * reload -
        0.46 * switching +
        sway * (vertical - 0.19 * sprint - 0.004 * s[K.VY] - 0.12 * pumping),
      0.163 * (1 - zoom) + sway * (horizontal + 0.42 * sprint - driftX) + 0.53 * reload,
      sway * (horizontal * 1.7 + 0.036 * s[K.STRAFE] + 0.21 * sprint) - 1.14 * reload + 0.024 * snap,
    )
    if (gun === 4 && zoom > 0.83) o.visible = false
    o.updateMatrix()
    firelight.position.set(0, 0.095, selected.end).applyMatrix4(o.matrix)
    firelight.intensity = recoil * 2.1
    blast.position.copy(camera.position).addScaledVector(camera.getWorldDirection(vec()), 0.28)
    blast.intensity = recoil * (interior * 10 + 3) * (gun === 3 ? 1.6 : 1)
    age += dt
    if (Math.abs(resolution - (s[K.FRAME_SCALE] || 1)) > 0.001) resize()
    updateShadows(time, swapped)
    renderer.clear()
    renderer.render(scene, camera)
    renderer.clearDepth()
    if (!seat) renderer.render(overlay, lens)
    renderer.render(frame, ortho)
    return camera
  }
  const models = Array.from({ length: K.SLOTS }, () => [])
  configure()
  function dispose() {
    const shapes = new Set(),
      paints = new Set()
    for (const world of [scene, overlay, frame])
      world.traverse((obj) => {
        if (obj.isInstancedMesh) obj.dispose()
        if (obj.isSkinnedMesh) obj.skeleton.dispose()
        if (obj.geometry) shapes.add(obj.geometry)
        if (obj.material) paints.add(obj.material)
        if (obj.isReflector) obj.dispose()
      })
    sun.shadow.dispose()
    key.shadow.dispose()
    buildings.roofLight.shadow.dispose()
    for (const geo of shapes) geo.dispose()
    for (const mat of paints) {
      if (mat.map?.isCanvasTexture) mat.map.dispose()
      mat.dispose()
    }
    renderer.resetState()
    const gl = renderer.getContext()
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    renderer.dispose()
  }
  return {
    hasCars,
    resize,
    draw,
    fire,
    map,
    route,
    campaign,
    get routeInfo() {
      return routeInfo
    },
    dispose,
    hit: blood.hit,
  }
}
