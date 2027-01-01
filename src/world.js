// District names, road centerlines, facility setbacks and each map's street furniture.
// The episode seed is shared by host, guests, previews and offline play.
export const regions = [
  ['Civic Square', 'Old Exchange', 'Broadcast Row', 'Riverfront'],
  ['Olive Grove', 'Market Steps', 'Bell Court', 'Village Gate'],
  ['North Gate', 'Barracks', 'Radar Station', 'Flight Line'],
  ['Breakwater', 'Customs', 'Container Quay', 'Ferry Dock'],
  ['Tank Farm', 'Furnaces', 'Pump House', 'Rail Depot'],
  ['Trailhead', 'Rainforest', 'Field Camp', 'Clearing'],
  ['East Arcade', 'Midtown', 'Station Plaza', 'West Terminal'],
  ['Pine Pass', 'Ski Village', 'Observatory', 'Summit Camp'],
  ['Red Wash', 'Old Town', 'Temple Ruins', 'Vault Road'],
]
const plans = [
  [[0, 0, 10, 10, -8], [17, -13, 21, -19], 'city city car city barrier truck tree'],
  [[0, 14, -12, -3, 14], [-14, 19, 13, -17], 'house house tree wall market market car'],
  [[0, -9, -9, 9, 9], [18, 12, -17, -14], 'hangar watch barrier truck tent wall barrier'],
  [[0, 17, 17, -14, -14], [-19, -9, 16, 9], 'cargo cargo cargo truck crane barrier shed'],
  [[0, -15, 8, 18, 2], [17, 14, -13, -15], 'tank tank stack shed pipe truck barrier'],
  [[0, 18, -17, 14, -12], [-17, 12, -14, 18], 'tree tree rock tree tree tent tree log tree'],
  [[0, 0, -16, -16, 2], [-17, 15, 10, 21], 'city car neon city car kiosk city'],
  [[0, -17, 14, 0, -18], [14, -15, 20, 12], 'pine house pine rock pine dish pine log'],
  [[0, 13, -19, -8, 18], [-16, 18, 15, -18], 'rock wall arch rock wall house market rock'],
]
export const kinds = [
  '',
  'city',
  'house',
  'car',
  'tree',
  'wall',
  'market',
  'hangar',
  'watch',
  'barrier',
  'truck',
  'tent',
  'cargo',
  'crane',
  'shed',
  'tank',
  'stack',
  'pipe',
  'rock',
  'log',
  'neon',
  'kiosk',
  'pine',
  'dish',
  'arch',
  'landmark',
]
const sizes = {
  city: [4, 5, 16],
  house: [3.6, 3.2, 4],
  car: [1, 2.2, 1.5],
  tree: [0.39, 0.39, 7],
  wall: [3, 0.46, 2.5],
  market: [2.3, 1.35, 2.7],
  hangar: [5.8, 5.6, 5],
  watch: [2, 2, 7.8],
  barrier: [1.9, 0.55, 1.15],
  truck: [1.25, 3.4, 2.72],
  tent: [3, 3.5, 2.85],
  cargo: [1.35, 5, 2.65],
  crane: [2.4, 2.5, 6],
  shed: [4.5, 4.2, 5],
  tank: [3, 3, 7],
  stack: [1.7, 1.7, 11],
  pipe: [4.2, 0.85, 2.2],
  rock: [2.4, 2.5, 3.5],
  log: [2.2, 0.49, 0.94],
  neon: [3.8, 4.2, 10],
  kiosk: [1.8, 2.6, 3.1],
  pine: [0.38, 0.38, 9],
  dish: [2, 2, 4.2],
  arch: [2.2, 2, 5],
}
export function road(map, index, site = 0) {
  const knots = plans[map][0]
  const points = knots.map((x, i) => [
    i === 0
      ? 0
      : (index % 2 ? -1 : 1) * x +
        (index >= 2 ? (i % 2 ? 5 : -5) : 0) +
        (index >= 4 ? Math.round(5 * Math.sin(index + i)) : 0),
    120 - i * 60,
  ])
  if (map === 1 || map === 5 || map >= 7) {
    for (let i = 3; i >= 0; i--)
      points.splice(i + 1, 0, [
        (points[i][0] + points[i + 1][0]) / 2 + (i % 2 === index % 2 ? 6 : -6),
        90 - 60 * i,
      ])
  }
  if (site) {
    const width = site === 6 ? 14 : 21
    for (let i = 1; i < points.length; i++) {
      const x = points[i][0]
      const bend =
        site % 4 === 1
          ? i % 2
            ? 11
            : -10
          : site % 4 === 2
            ? Math.sin(i * 1.6) * 16
            : site % 4 === 3
              ? 12
              : 0
      const profile = Math.floor((index - 1000) / 18) % 5
      const center =
        index < 1000
          ? x * 0.61 + bend
          : [
              x * 0.75 + bend * 0.6,
              Math.sin(i * 1.55 + site) * 19,
              x * 0.29 + bend * 0.32,
              (i % 2 ? 15 : -15) + bend * 0.36,
              x * 0.4 + Math.sin(i * 0.95 + site) * 13,
            ][profile]
      points[i][0] = Math.round(Math.max(-width, Math.min(width, center)))
    }
  }
  return points
}
function order(goals, scan) {
  const ids = [0, 1, 2, 3]
  goals.forEach(([kind, , num], i) => {
    if (scan ? kind !== 'SCAN' : !['REACH', 'HOLD'].includes(kind)) return
    const j = ids.indexOf(num - 1)
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  })
  return ids
}
// Each record has a bottom and a top, including the stair treads, the floor
// around the stairwell, the window openings and upstairs firing positions.
function upper(s, K, i, x, z) {
  let count = 0
  const block = (u, v, w, d, lo, hi) =>
    s.set([x + u, z + v, w, d, lo, hi], K.UPPER + 6 * (K.UPPER_COUNT * i + count++))
  block(1.4, 0, 5.8, 5.2, 4.25, 4.5)
  for (const side of [-1, 1]) block(-5.8, side * 4.1, 1.4, 1.1, 4.25, 4.5)
  for (let k = 0; k < 20; k++) block(-5.6, 2.85 - k * 0.3, 1.2, 0.15, 0, (k + 1) * 0.225)
  for (const side of [-1, 1]) {
    block(side * 7, 0, 0.2, 4.8, 4.35, 8.55)
    block(0, side * 5, 7.2, 0.2, 4.35, 5.36)
    block(0, side * 5, 7.2, 0.2, 7.1, 8.55)
    for (const u of [-6.45, 0, 6.45]) block(u, side * 5, 0.75, 0.2, 5.36, 7.1)
  }
  block(2, 1.9, 1.7, 0.44, 4.5, 5.62)
  block(4.65, -1.25, 0.52, 1.55, 4.5, 6.64)
  block(-4.4, 0, 0.065, 3, 0, 5.38)
  block(-2.6, -1, 1, 0.45, 4.5, 5.58)
  block(5.7, 3.85, 1, 0.65, 4.5, 5.2)
  if (count !== K.UPPER_COUNT) throw Error('Invalid second floor')
}
export function prepareWorld(s, K, ep) {
  const { goals, site } = ep,
    map = s[K.MAP_ID],
    index = s[K.ROUTE]
  let seed = 7193 + map * 7717 + index * 113
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const rooms = order(goals, false),
    caches = order(goals, true)
  const [, sites, inventory] = plans[map],
    props = (ep.stock ? ep.stock + ' ' + inventory : inventory).split(' '),
    path = road(map, index, site)
  const lane = (z) => {
    const j = path.findIndex(([, v]) => v <= z)
    if (j <= 0) return 0
    const [a, b] = path[j - 1],
      [c, d] = path[j]
    return a + ((c - a) * (b - z)) / (b - d)
  }
  s[K.EXIT_X] = path.at(-1)[0]
  s[K.EXIT_Z] = -113
  for (let i = 0; i < K.BOXES; i++) s.set([500, 500, 0, 0, 0], K.COVER + i * 5)
  const blocked = [
    [0, 115, 5, 3],
    [s[K.EXIT_X], -113, 5, 4],
  ]
  if (site === 6) blocked.push([31.5, 0, 1.7, 118])
  const open = (x, z, w, d, gap = 1.2) =>
    Math.abs(x) + w < 35 &&
    Math.abs(z) + d < 118 &&
    !blocked.some(([u, v, a, b]) => Math.abs(x - u) < w + a + gap && Math.abs(z - v) < d + b + gap)
  const post = (i, x, z, tx = x, tz = z, level = 0) => {
    const p = K.POSTS + K.POST_SIZE * i
    s.set([x, z, tx, tz, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, level], p)
  }
  const drone = Number(goals[0][0] === 'COMMAND')
  for (let i = 0; i < 4; i++) {
    const z = 90 - i * 60
    const offset = sites[(i + Math.floor(index / 2)) % 4]
    const x = site
      ? Math.sign(offset) * (index % 2 ? -1 : 1) * (12 + ((site * 3 + index + i * 5) % 9))
      : offset * (index % 2 ? -1 : 1)
    const v = z + Math.round(random() * 16 - 8)
    const u = Math.round(-Math.sign(x) * (6 + random() * 14))
    const w = z + Math.round(random() * 14 - 7)
    const m = rooms[i],
      cache = caches[i]
    s.set([x, v, 1, 0], K.ROOMS + 4 * m)
    s.set([u, w, 0], K.SUPPLY + 3 * cache)
    s.set([x - 5.6, v, 1.25, 3, 0], K.COVER + 5 * (48 + m))
    upper(s, K, m, x, v)
    blocked.push([x, v, 8.2, 6.3], [u, w, 2.2, 2.2])
    // Mast beside the approach lane. Keep the first part of its view open.
    const cz = z + 10,
      cx = Math.round(lane(cz)) + (lane(cz) > 0 ? -4 : 4)
    let mx = cx
    for (let j = 0; j < 50 && !open(mx, cz, 0.3, 0.3); j++) mx = Math.round(random() * 54 - 27)
    const cam = K.CAMERAS + i * K.CAMERA_SIZE
    s.set([mx, cz, 1, 0, 0, 0, 0, 0, 0, 0, cache, m], cam)
    blocked.push([mx, cz + 3, 0.6, 3.6])
    s.set([mx, cz, 0.12, 0.12, 3.16], K.COVER + 5 * (52 + i))
    const add = (j, type, x, z, a, b, h) => {
      const k = 56 + i * 35 + j
      // Leave a departure lane beside each starting vehicle. Keep the
      // original reservations so later seeded scenery and patrols stay put.
      if (z + b > 102 && Math.abs(x) - a < 6.2) {
        blocked.push([x, z, a, b])
        return
      }
      s.set([x, z, a, b, h], K.COVER + k * 5)
      s[K.PROPS + k] = kinds.indexOf(type)
      blocked.push([x, z, a, b])
    }
    if (site) {
      const heights = [0, 6, 2.8, 5, 12, 7, 9, 4, 6, 5, 9, 6, 12, 6, 8, 10, 7, 5, 10]
      // Reserve a collision footprint for each site's signature structures.
      const sign = index >= 1000 && index % 2 ? -1 : 1
      for (const ox of [7 * sign, -7 * sign, 16, -16, 24, -24, 0]) {
        const landmarkZ = z + (i === 0 ? -16 : 17)
        if (!open(ox, landmarkZ, 3, 2.5, 0.45)) continue
        add(0, 'landmark', ox, landmarkZ, 3, 2.5, heights[site])
        break
      }
    }
    for (let j = site ? 1 : 0; j < 35; j++) {
      let type = props[(j + i + index) % props.length]
      if (j < 2) type = map === 5 || map === 7 ? 'log' : map === 1 || map === 8 ? 'wall' : 'barrier'
      else if (ep.stock && j < 10) type = ep.stock.split(' ')[(i + j) % 4]
      else if (j >= 22 && map !== 5 && map !== 7)
        type = ['tree', 'barrier', 'car', 'cargo', 'barrier', 'tree', 'kiosk', 'pine', 'rock'][map]
      let [a, b, h] = sizes[type]
      if (type === 'city' || type === 'pine' || type === 'tree' || type === 'rock')
        h *= 0.71 + random() * 0.84
      if (type === 'cargo' && j % 3 === 0) h *= 2
      if (['cargo', 'wall', 'log', 'barrier', 'pipe'].includes(type) && random() < 0.5) [a, b] = [b, a]
      for (let attempt = 0; attempt < 65; attempt++) {
        const oz = Math.round(z + random() * 54 - 27)
        const ox = Math.round(j < 2 ? lane(oz) + (j ? 2 : -2) : random() * 64 - 32)
        const spacing = type === 'pine' || type === 'tree' ? 2.2 : 1.35
        if (!open(ox, oz, a, b, spacing) || Math.abs(oz - z) + b > 29) continue
        if (j >= 2 && Math.abs(ox - lane(oz)) < a + 2.3) continue
        add(j, type, ox, oz, a, b, h)
        break
      }
    }
    const base = drone + i
    post(base, x, v + 1.9)
    post(base + 4, x + 2.6, v - 2.8, x - 0.9, v - 2.8, K.DECK)
    const placed = []
    for (let n = 2; n < 11; n++) {
      const slot = n < 9 ? base + n * 4 : drone + 36 + 2 * i + n - 9
      if (n < 9 && slot >= drone + ep.guards) continue
      for (let tries = 0; tries < 500; tries++) {
        const pz = Math.round(
          z + (n >= 9 ? -14 - random() * 10 : n === 2 ? 7 + random() * 6 : random() * 34 - 17),
        )
        const px = Math.round(n === 2 && tries < 15 ? lane(pz) + random() * 8 - 4 : random() * 52 - 26)
        if (!open(px, pz, 0.44, 0.44, 0.15) || placed.some(([a, b]) => Math.hypot(a - px, b - pz) < 3))
          continue
        placed.push([px, pz])
        let tx = px,
          tz = pz
        for (const [dx, dz] of [
          [6, 0],
          [-6, 0],
          [0, 6],
          [0, -6],
          [3, 0],
          [-3, 0],
        ]) {
          if (!open(px + dx / 2, pz + dz / 2, Math.abs(dx / 2) + 0.5, Math.abs(dz / 2) + 0.5, 0.1)) continue
          tx += dx
          tz += dz
          break
        }
        post(slot, px, pz, tx, tz)
        break
      }
    }
  }
}
