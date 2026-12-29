import * as T from 'three'
const K = STATE_OFFSETS
const up = new T.Vector3(0, 1, 0)

// One draw call for airborne drops, one for wet marks. A limited ring keeps
// memory and scene complexity fixed during long team matches.
export function impacts(scene, s) {
  const random = Math.random
  const pool = Array.from({ length: 180 }, () => ({
    position: new T.Vector3(),
    velocity: new T.Vector3(),
    life: 0,
  }))
  const drops = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 5),
    new T.MeshStandardMaterial({ color: 0x941519, roughness: 0.36 }),
    pool.length,
  )
  const splash = new T.CircleGeometry(1, 32)
  const outline = splash.attributes.position
  for (let i = 1; i < outline.count; i++) {
    const a = ((i - 1) * Math.PI) / 16
    const radius = 1 + 0.113 * Math.sin(3 * a) + 0.087 * Math.cos(7 * a) + 0.051 * Math.sin(13 * a)
    outline.setXY(i, radius * Math.cos(a), radius * Math.sin(a))
  }
  const stains = new T.InstancedMesh(
    splash,
    new T.MeshStandardMaterial({
      color: 0x520609,
      roughness: 0.48,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    560,
  )
  const marks = Array.from({ length: stains.instanceMatrix.count }, () => ({
    position: new T.Vector3(),
    life: 0,
  }))
  for (const mesh of [drops, stains]) {
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    mesh.count = 0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh)
  }
  const pose = new T.Object3D(),
    axis = new T.Vector3()
  let head = 0,
    last = 0,
    clock = 0
  function hit(p) {
    const target = s[p + K.TARGET]
    if (!s[p + K.RESULT] || s[target + 4] !== K.SOLDIER) return
    const kill = s[p + K.RESULT] === 3
    const dx = s[p + K.AIM_X],
      dy = s[p + K.AIM_Y],
      dz = s[p + K.AIM_Z]
    const range = s[p + K.IMPACT]
    const height = T.MathUtils.clamp(s[p + K.EYE] + dy * range, 0.09, s[target + 1] + 0.23)
    for (let i = 0; i < (kill ? 26 : 16); i++) {
      const drop = pool[head++ % pool.length]
      const speed = (i % 4 === 0 ? -1 : 1) * (0.45 + random() * 2.7)
      drop.position.set(s[target] - 0.16 * dx, height, s[target + 2] - 0.16 * dz)
      drop.velocity.set(
        dx * speed + (random() - 0.5) * 2,
        dy * speed + random() * 2.2 - 0.55,
        dz * speed + (random() - 0.5) * 2,
      )
      drop.radius = 0.004 + random() ** 2 * 0.017
      drop.life = 1.3
      if (kill && i < 4) {
        drop.velocity.multiplyScalar(0.17)
        drop.radius = 0.035 + random() * 0.024
      }
    }
  }
  function mark(drop, y) {
    // A main ellipse, irregular edge lobes and separate satellite spots.
    const dir = Math.atan2(drop.velocity.x, drop.velocity.z)
    for (let j = 0; j < 5; j++) {
      const m = marks[last++ % marks.length]
      const r = drop.radius
      m.position.copy(drop.position)
      m.position.y = y + 0.008 + random() * 0.002
      if (j > 0) {
        const d = (j === 4 ? 5 : 1.45) * r
        m.position.x += d * (random() - 0.5) * 2
        m.position.z += d * (random() - 0.5) * 2
      }
      m.life = 14 + random() * 5
      m.age = 0
      m.angle = dir + random() * 0.38
      m.r = r * (j === 0 ? 1.48 : 0.22 + 0.62 * random())
      m.stretch = 1 + random() * 0.9
    }
  }
  function update(dt, enabled) {
    const reset = !enabled || clock > s[K.ELAPSED]
    clock = s[K.ELAPSED]
    let n = 0
    for (const d of pool) {
      if (reset) d.life = 0
      if (d.life <= 0) continue
      d.life -= dt
      const v = d.velocity,
        x = d.position
      const oldY = x.y
      v.y -= dt * 9.81
      x.addScaledVector(v, dt)
      let surface = 0
      for (let i = 0; i < K.BOXES; i++) {
        const b = K.COVER + i * 5
        if (Math.abs(x.x - s[b]) < s[b + 2] && Math.abs(x.z - s[b + 1]) < s[b + 3])
          surface = Math.max(surface, s[b + 4])
      }
      if (x.y <= surface) {
        if (oldY >= surface) mark(d, surface)
        d.life = 0
        continue
      }
      pose.position.copy(x)
      pose.quaternion.setFromUnitVectors(up, axis.copy(v).normalize())
      pose.scale.set(d.radius, d.radius * (1 + v.length() * 0.68), d.radius)
      pose.updateMatrix()
      drops.setMatrixAt(n++, pose.matrix)
    }
    drops.count = n
    drops.instanceMatrix.needsUpdate = !!n
    n = 0
    for (const m of marks) {
      if (reset) m.life = 0
      if (m.life <= 0) continue
      m.life = Math.max(0, m.life - dt)
      m.age += dt
      const r = m.r * Math.min(m.life, 1) * (0.36 + 0.64 * (1 - Math.exp(-m.age / (m.r * 5 + 0.025))))
      pose.position.copy(m.position)
      pose.rotation.set(-Math.PI / 2, m.angle, 0, 'YXZ')
      pose.scale.set(r, r * m.stretch, 1)
      pose.updateMatrix()
      stains.setMatrixAt(n++, pose.matrix)
    }
    stains.count = n
    stains.instanceMatrix.needsUpdate = !!n
  }
  return { hit, update }
}
