import * as T from 'three'
import atlas from '../assets/faces.webp'
const texture = new T.TextureLoader().load(atlas)
texture.colorSpace = T.SRGBColorSpace
texture.anisotropy = 4
const heads = []
// A half-elliptical skull with cross sections for the cheeks, jaw and chin.
// The relief follows the eyes, bridge, nostrils, lips and brow in each UV tile.
export function faceMesh(index) {
  if (heads[index]) return heads[index]
  const geo = new T.BufferGeometry(),
    position = [],
    uv = [],
    indices = [],
    colors = []
  const width = [0.082, 0.078, 0.076, 0.078, 0.079, 0.077, 0.074, 0.07, 0.065, 0.051, 0.027]
  const profiles = [0.107, 0.108, 0.102, 0.1, 0.105, 0.108, 0.11, 0.111, 0.106, 0.105, 0.091]
  const depth = [0.081, 0.083, 0.085, 0.087, 0.087, 0.087, 0.081, 0.073, 0.067, 0.058, 0.044]
  const section = (values, y) => {
    const a = Math.min(9, Math.floor(y * 10))
    return T.MathUtils.lerp(values[a], values[a + 1], y * 10 - a)
  }
  const bump = (d, r) => Math.exp(-(d * d) / (r * r))
  const nx = 52,
    ny = 48
  for (let j = 0; j <= ny; j++) {
    const t = j / ny
    for (let i = 0; i <= nx; i++) {
      const theta = (i / nx - 0.5) * Math.PI
      const x = Math.sin(theta) * section(width, t)
      const ax = Math.abs(x)
      const brow = 0.007 * bump(ax - 0.032, 0.027) * bump(t - 0.155, 0.061)
      const eye = -0.007 * bump(ax - 0.032, 0.017) * bump(t - 0.249, 0.051)
      const cheek = 0.006 * bump(ax - 0.043, 0.023) * bump(t - 0.37, 0.11)
      const bridge = 0.016 * bump(x, 0.011) * bump(t - 0.366, 0.162)
      const nose =
        0.026 * bump(x, 0.014) * bump(t - 0.478, 0.058) +
        0.011 * bump(ax - 0.014, 0.009) * bump(t - 0.507, 0.045)
      const lips =
        bump(x, 0.026) *
        (0.005 * bump(t - 0.67, 0.029) + 0.004 * bump(t - 0.739, 0.022) - 0.004 * bump(t - 0.705, 0.012))
      const chin = 0.004 * bump(x, 0.024) * bump(t - 0.89, 0.069)
      const z =
        section(profiles, t) -
        section(depth, t) * (1 - Math.cos(theta)) +
        brow +
        eye +
        cheek +
        bridge +
        nose +
        lips +
        chin
      const y = 0.224 - 0.17 * t + 0.018 * Math.sin(theta) ** 2 * t * t
      position.push(x, y, z)
      const u = 0.5 + x * 5.83
      uv.push(((index % 2) + u) / 2, 1 - (Math.floor(index / 2) + 0.012 + t * 0.972) / 2)
      const shade = 0.98 - 0.4 * (1 - Math.cos(theta)) - 0.22 * bump(t, 0.077)
      colors.push(shade, shade, shade)
      if (i && j) {
        const b = j * (nx + 1) + i
        indices.push(b - nx - 2, b - 1, b, b - nx - 2, b, b - nx - 1)
      }
    }
  }
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  return (heads[index] = geo)
}
export function faceMaterial() {
  return new T.MeshStandardMaterial({ map: texture, vertexColors: true, roughness: 0.74, metalness: 0 })
}
