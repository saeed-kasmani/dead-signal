import { layout as K } from './layout.mjs'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const wasm = new WebAssembly.Instance(new WebAssembly.Module(readFileSync('assets/arena.wasm'))).exports
const ptr = wasm.blood_alloc(K.STATE_SIZE * 8, 8)
const s = new Float64Array(wasm.memory.buffer, ptr, K.STATE_SIZE)
function step(init = 0) {
  wasm.step(ptr, s.length, init)
}
function reset(map = 0, gun = 0) {
  s.fill(0)
  s[K.MAP_ID] = map
  s[K.GUN] = gun
  s[K.AIM_Z] = -1
  step(1)
}
reset()
assert.equal(s[K.HP], 100)
assert.equal(s[K.LEFT], 4)
s[K.WALK] = 1
for (let i = 0; i < 150; i++) step()
assert.ok(s[K.PZ] > 2.85 && s[K.PZ] < 3)
s[K.JUMP] = 1
for (let i = 0; i < 40; i++) step()
assert.ok(s[K.PZ] < 2.5)
reset()
for (let i = 0; i < 3600 && !s[K.END]; i++) step()
console.log('Stationary defeat', s[K.ELAPSED])
assert.equal(s[K.END], -1)
for (let map = 0; map < 3; map++) {
  reset(map)
  s[K.TRIGGER] = 1
  for (let frame = 0; frame < 18000 && !s[K.END]; frame++) {
    let best = Infinity
    s[K.TRIGGER] = 0
    for (let i = 0; i < K.SLOTS; i++) {
      let a = K.ENEMIES + i * K.STRIDE
      if (s[a + 3] <= 0) continue
      const soldier = s[a + 4] === K.SOLDIER
      if (soldier && !s[K.TACTICS + i * K.RECORD + K.VISIBLE]) continue
      let x = s[a] - s[K.PX],
        y = s[a + 1] - s[K.EYE] + (soldier ? 0.17 : 0),
        z = s[a + 2] - s[K.PZ]
      let d = Math.hypot(x, y, z)
      if (d >= best) continue
      best = d
      s[K.AIM_X] = x / d
      s[K.AIM_Y] = y / d
      s[K.AIM_Z] = z / d
      s[K.TRIGGER] = 1
    }
    s[K.SELECT] = s[K.STOCK] + s[K.MAG] === 0 ? 2 : 1
    step()
  }
  console.log('Autoplay on map', map, s[K.KILLS], 'kills', s[K.SCORE], 'points')
  assert.equal(s[K.END], 1)
  assert.equal(s[K.KILLS], 30)
}

// Land on top of a low barricade, then walk off its far edge.
reset()
s[K.PZ] = 3.1
s[K.WALK] = 1
s[K.JUMP] = 1
step()
s[K.JUMP] = 0
for (let i = 0; i < 21; i++) step()
s[K.WALK] = 0
for (let i = 0; i < 60; i++) step()
assert.ok(s[K.EYE] > 2.8)
s[K.WALK] = 1
for (let i = 0; i < 60; i++) step()
assert.ok(s[K.PZ] < 0, 'player could not walk off cover')
assert.equal(s[K.EYE], 1.65)

// Obstruction must block both hitscan and incoming bolts.
reset()
s[K.PX] = -7
s[K.PZ] = 9
const a = K.ENEMIES,
  b = K.BOLTS
s[a] = -7
s[a + 1] = 1.65
s[a + 2] = 4
s[K.TRIGGER] = 1
s[b] = -7
s[b + 1] = 1.65
s[b + 2] = 4
s[b + 5] = 11
s[b + 6] = 4
s[b + 7] = 20
step()
assert.equal(s[K.RESULT], 0)
assert.ok(Math.abs(s[K.IMPACT] - 1.7) < 1e-6)
s[K.TRIGGER] = 0
for (let i = 0; i < 30; i++) step()
assert.equal(s[K.HP], 100)
assert.equal(s[b + 6], 0)

// Reload conserves rifle rounds and cancels on swap.
reset()
s[K.MAG] = 5
s[K.LOAD] = 1
step()
s[K.LOAD] = 0
for (let i = 0; i < 100; i++) step()
assert.equal(s[K.MAG], 30)
assert.equal(s[K.STOCK], 95)
s[K.MAG] = 6
s[K.LOAD] = 1
step()
s[K.LOAD] = 0
s[K.SELECT] = 2
step()
assert.equal(s[K.RELOAD], 0)
assert.equal(s[K.GUN], 1)
assert.equal(s[K.MAG], 6)

// A consumed supply has a cooldown and caps the player's health.
reset()
s[K.PX] = s[K.SUPPLY]
s[K.PZ] = s[K.SUPPLY + 1]
s[K.HP] = 72
step()
assert.equal(s[K.HP], 100)
s[K.HP] = 82
step()
assert.equal(s[K.HP], 82)
console.log('Movement, cover, inventory, pickups, defeat and victory passed.')

// The first two riflemen take different kinds of cover. Check the actual
// tick-by-tick simulation, including shots fired and later repositioning.
reset()
const first = K.ENEMIES + K.STRIDE
const firstPlan = K.TACTICS + K.RECORD
const secondPlan = firstPlan + K.RECORD
let hidden = false,
  vertical = false,
  returned = false,
  changedPost = false
let rounds = 0,
  previousFlash = 0,
  initialPost = 0
// A guard can now wait out a volley or fake a peek before relocating.
for (let i = 0; i < 750; i++) {
  step()
  const t = firstPlan
  if (!initialPost) initialPost = s[t + K.LAST_POST]
  if (s[t + K.DUCK] > 0.95 && !s[t + K.VISIBLE]) {
    hidden = true
    if (rounds >= 3) returned = true
  }
  if (
    s[secondPlan + K.DUCK] > 0.95 &&
    !s[secondPlan + K.VISIBLE] &&
    s[secondPlan + K.PEEK_X] === s[secondPlan + K.HIDE_X] &&
    s[secondPlan + K.PEEK_Z] === s[secondPlan + K.HIDE_Z]
  )
    vertical = true
  if (s[t + K.TRACER] > previousFlash) {
    assert.equal(s[t + K.VISIBLE], 1)
    assert.equal(s[t + K.DUCK], 0)
    rounds++
  }
  previousFlash = s[t + K.TRACER]
  if (rounds >= 6 && s[t + K.LAST_POST] !== initialPost) changedPost = true
  for (let a = K.ENEMIES; a < K.ENEMIES + K.STRIDE * K.SLOTS; a += K.STRIDE) {
    if (s[a + 4] !== K.SOLDIER) continue
    for (let b = K.COVER; b < K.COVER + K.BOXES * 5; b += 5) {
      assert.ok(Math.abs(s[b] - s[a]) > s[b + 2] + 0.29 || Math.abs(s[b + 1] - s[a + 2]) > s[b + 3] + 0.29)
    }
  }
}
assert.equal(s[first + 4], K.SOLDIER)
assert.ok(hidden && vertical && returned && changedPost)
assert.ok(s[K.HP] < 100)

// Crouching behind the center barrier intercepts incoming shots. Standing
// in the same position leaves the player exposed to the same trajectory.
for (const duck of [0, 1]) {
  reset()
  s[K.PZ] = 3.1
  s[K.CROUCH] = duck
  for (let i = 0; i < 16; i++) step()
  assert.ok(Math.abs(s[K.EYE] - (duck ? 0.93 : 1.65)) < 0.001)
  s[b] = 0
  s[b + 1] = 1.53
  s[b + 2] = 0.5
  s[b + 5] = 38
  s[b + 4] = ((s[K.EYE] - 0.08 - 1.53) * 38) / 2.6
  s[b + 6] = 5
  s[b + 7] = 8
  s[K.ROUND_KIND] = 1
  for (let i = 0; i < 6; i++) step()
  assert.equal(s[K.HP], duck ? 100 : 92)
  s[K.CROUCH] = 0
  for (let i = 0; i < 16; i++) step()
  assert.ok(Math.abs(s[K.EYE] - 1.65) < 0.001)
}
// A shot at a raised head clears the barricade. A hidden helmet stays protected.
for (const crouched of [true, false]) {
  reset()
  for (let i = 0; i < 3; i++) step()
  s[first] = 0
  s[first + 2] = 0.96
  s[first + 1] = crouched ? 0.77 : 1.53
  const slope = (s[first + 1] + 0.17 - s[K.EYE]) / (s[K.PZ] - s[first + 2])
  s[K.AIM_Z] = -1 / Math.hypot(1, slope)
  s[K.AIM_Y] = -s[K.AIM_Z] * slope
  s[K.TRIGGER] = 1
  step()
  assert.equal(s[K.RESULT], crouched ? 0 : 3)
}
console.log('Infantry routes, bursts, repositioning, crouching and head hits passed.')

// A body hit interrupts the current volley and sends the soldier back.
reset()
for (let frame = 0; frame < 240 && s[firstPlan + K.PHASE] !== 4; frame++) step()
assert.equal(s[firstPlan + K.PHASE], 4)
const aimX = s[first] - s[K.PX],
  aimZ = s[first + 2] - s[K.PZ],
  aimY = 1.25 - s[K.EYE]
const distance = Math.hypot(aimX, aimY, aimZ)
s[K.AIM_X] = aimX / distance
s[K.AIM_Y] = aimY / distance
s[K.AIM_Z] = aimZ / distance
s[K.TRIGGER] = 1
step()
assert.equal(s[K.TARGET], first)
assert.equal(s[first + 3], 48)
assert.equal(s[firstPlan + K.PHASE], 5)
assert.equal(s[firstPlan + K.BURST], 0)

// Each starting loadout must shoot, respect its fire interval, reload
// a single spent round and transfer control to the next gun.
for (let map = 0; map < 3; map++) {
  for (const [id, slot] of [K.MAG, K.SIDE, K.SMG_MAG, K.PUMP_MAG, K.DMR_MAG].entries()) {
    reset(map, id)
    const stock = [K.STOCK, null, K.SMG_AMMO, K.PUMP_AMMO, K.DMR_AMMO][id]
    const initial = s[stock],
      capacity = [30, 12, 40, 6, 10][id]
    assert.equal(s[slot], capacity)
    assert.equal(s[K.GUN], id)
    s[K.TRIGGER] = 1
    step()
    assert.equal(s[K.SHOTS], 1)
    assert.equal(s[slot], capacity - 1)
    assert.equal(s[K.COOLDOWN], [0.098, 0.23, 0.065, 0.78, 0.49][id])
    step()
    assert.equal(s[K.SHOTS], 1)
    s[K.TRIGGER] = 0
    s[K.LOAD] = 1
    step()
    assert.equal(s[K.RELOAD], [1.55, 1.12, 1.38, 2.25, 1.89][id])
    s[K.LOAD] = 0
    for (let i = 0; i < 140; i++) step()
    assert.equal(s[slot], capacity)
    if (stock) assert.equal(s[stock], initial - 1)
    s[K.SELECT] = ((id + 1) % 5) + 1
    step()
    assert.equal(s[K.GUN], (id + 1) % 5)
  }
}
console.log('All 15 map and weapon combinations passed.')

// Spread and cover must be evaluated for each pellet. A large drone in
// the open takes all nine pellets but still contributes only one hit.
for (const protectedByWall of [false, true]) {
  reset(0, 3)
  s[K.PX] = -7
  s[K.PZ] = protectedByWall ? 9 : 4
  s[a] = -7
  s[a + 1] = s[K.EYE]
  s[a + 2] = s[K.PZ] - 5
  s[a + 3] = 740
  s[a + 6] = 1.68
  s[K.TRIGGER] = 1
  step()
  assert.equal(s[K.SHOTS], 1)
  assert.equal(s[K.HITS], protectedByWall ? 0 : 1)
  assert.equal(s[a + 3], protectedByWall ? 740 : 740 - 9 * 17 * 1.75)
}
console.log('Shotgun damage, accuracy and obstruction passed.')
// Exercise the real simulation in every building, including rotated layouts.
for (let map = 0; map < 3; map++) {
  for (let room = 0; room < 4; room++) {
    reset(map)
    const m = K.ROOMS + room * 4
    const [cx, cz, u, v] = s.slice(m, m + 4)
    function place(x, z) {
      s[K.PX] = cx + u * x + v * z
      s[K.PZ] = cz - v * x + u * z
      s[K.AIM_X] = -v
      s[K.AIM_Z] = -u
    }
    const along = () => (s[K.PX] - cx) * v + (s[K.PZ] - cz) * u
    place(0, 6.3)
    s[K.WALK] = 1
    for (let f = 0; f < 65; f++) step()
    assert.equal(s[K.INDOORS], 1)
    for (let f = 0; f < 65; f++) step()
    assert.equal(s[K.INDOORS], 0)
    assert.ok(along() < -5.6, 'blocked entrance or exit')
    reset(map)
    place(3, 6.3)
    s[K.WALK] = 1
    s[K.TRIGGER] = 1
    step()
    assert.ok(Math.abs(s[K.IMPACT] - 1.002) < 0.003)
    s[K.TRIGGER] = 0
    for (let f = 0; f < 28; f++) step()
    assert.ok(along() > 5.55)
    reset(map)
    place(0, 0)
    s[K.AIM_Y] = 0.999999
    s[K.AIM_Z] = -0.001
    s[K.AIM_X] = 0
    s[K.TRIGGER] = 1
    step()
    assert.ok(Math.abs(s[K.IMPACT] - 2.7) < 0.001, 'roof must stop fire')
    reset(map)
    place(-4.5, -2.8)
    let entered = 0,
      fire = 0,
      hidden = 0
    for (let f = 0; f < 1200; f++) {
      s[K.HP] = 100
      step()
      for (let i = 1; i < K.SLOTS; i++) {
        const a = K.ENEMIES + i * K.STRIDE,
          t = K.TACTICS + i * K.RECORD
        if (s[a + 4] !== K.SOLDIER) continue
        const dx = s[a] - cx,
          dz = s[a + 2] - cz
        if (Math.abs(dx * u - dz * v) < 6.76 && Math.abs(dx * v + dz * u) < 4.78) {
          entered++
          if (s[t + K.TRACER] > 0) fire++
          if (s[t + K.DUCK] > 0.95) hidden++
        }
        for (let b = K.COVER; b < K.COVER + K.BOXES * 5; b += 5)
          assert.ok(
            Math.abs(s[b] - s[a]) > s[b + 2] + 0.285 || Math.abs(s[b + 1] - s[a + 2]) > s[b + 3] + 0.285,
            'soldier crossed solid cover',
          )
      }
    }
    assert.ok(entered && fire && hidden, 'No interior engagement in map ' + map + ' room ' + room)
  }
}
console.log('All 12 buildings passed movement, obstruction, indoor cover and return fire tests.')

// Drive all controllers through the same host tick used in the browser.
const host = K.PLAYERS,
  guest = host + K.PLAYER_SIZE
function match(mode, map = 0, count = 2) {
  s.fill(0)
  s[K.ONLINE] = mode
  s[K.MAP_ID] = map
  for (let i = 0; i < count; i++) {
    const p = host + i * K.PLAYER_SIZE
    s[p + K.ACTIVE] = 1
    if (mode === 3) {
      s[p + K.TEAM] = i % 2
      s[p + K.LANE] = Math.floor(i / 2)
    }
    s[p + K.AIM_Z] = (i === 1 && mode === 1) || (mode === 3 && i % 2) ? 1 : -1
  }
  step(1)
}
for (let map = 0; map < 3; map++) {
  match(1, map, 4)
  for (let id = 0; id < 4; id++) {
    const p = host + id * K.PLAYER_SIZE
    for (let i = 0; i < K.BOXES; i++) {
      const b = K.COVER + i * 5
      assert.ok(Math.abs(s[p] - s[b]) >= s[b + 2] + 0.38 || Math.abs(s[p + 1] - s[b + 1]) >= s[b + 3] + 0.38)
    }
  }
}
match(1)
assert.equal(s[K.LEFT], 0)
s[K.TRIGGER] = 1
step()
assert.equal(s[guest + K.HP], 100)
s[K.TRIGGER] = 0
for (let i = 0; i < 125; i++) step()
s[guest + K.TRIGGER] = 1
for (let i = 0; i < 10; i++) step()
assert.equal(s[K.HP], 0)
assert.equal(s[guest + K.KILLS], 1)
assert.equal(s[K.KILLS], 0)
s[guest + K.TRIGGER] = 0
for (let i = 0; i < 181; i++) step()
assert.equal(s[K.HP], 100)
assert.ok(s[K.SHIELD] > 0)
s[host + K.SHIELD] = 0
s[host + K.KILLS] = K.GOAL - 1
s[K.TRIGGER] = 1
for (let i = 0; i < 10; i++) step()
assert.equal(s[K.END], 1)
assert.equal(s[K.WINNER], 0)
match(1, 1)
s[guest + K.SHIELD] = 0
s[K.TRIGGER] = 1
for (let i = 0; i < 30; i++) step()
assert.equal(s[guest + K.HP], 100, 'Sunfall cover blocks PvP fire')
match(2)
s[guest + K.PX] = s[host + K.PX]
s[guest + K.PZ] = 10
s[guest + K.SHIELD] = 0
s[K.TRIGGER] = 1
step()
assert.equal(s[guest + K.HP], 100, 'no friendly fire')
s.set([s[guest], 1, 10, 0, 0, 0, 1, 100], K.BOLTS)
step()
assert.equal(s[guest + K.HP], 0)
assert.equal(s[K.HP], 100)
assert.equal(s[K.END], 0)
s[guest + K.RESPAWN] = K.DT
step()
assert.equal(s[guest + K.HP], 100)
s[host + K.HP] = s[guest + K.HP] = 0
step()
assert.equal(s[K.END], -1)
console.log('Room spawns, PvP, respawn, cover, friendly fire and team defeat passed.')
match(2)
const clock = s[K.ELAPSED]
s[K.WALK] = 1
const z = s[K.PZ]
step(2)
assert.ok(s[K.PZ] < z)
assert.equal(s[K.ELAPSED], clock, 'prediction leaves world clock alone')
assert.equal(s[host + K.PZ], z, 'prediction leaves host position alone')
match(2)
s[K.WAVE] = 5
s[K.LEFT] = 1
s[K.TO_SPAWN] = 0
s[guest + K.PX] = 0
s[guest + K.PZ] = 9
s[guest + K.TRIGGER] = 1
s.set([0, 1.65, 6, 1, 0, 3, 0.86, 1, 1, 0], K.ENEMIES)
step()
assert.equal(s[guest + K.KILLS], 1)
assert.equal(s[host + K.KILLS], 0)
assert.equal(s[K.END], 1, 'guest can win for the team')
assert.equal(s[K.SCORE], 365)
console.log('Local movement prediction and shared co-op victory passed.')

const player = (i) => host + i * K.PLAYER_SIZE
for (let map = 0; map < 3; map++) {
  match(3, map, 8)
  assert.equal(s[K.WAVE], 0)
  const positions = new Set()
  for (let i = 0; i < 8; i++) {
    const p = player(i)
    const x = s[p + K.PX],
      z = s[p + K.PZ]
    positions.add(x + ' ' + z)
    for (let j = 0; j < K.BOXES; j++) {
      const b = K.COVER + 5 * j
      assert.ok(
        Math.abs(x - s[b]) >= s[b + 2] + 0.38 || Math.abs(z - s[b + 1]) >= s[b + 3] + 0.38,
        'spawn clear',
      )
    }
  }
  assert.equal(positions.size, 8)
}
function setupAssist() {
  match(3, 0, 8)
  // Two allies line up with an enemy and shoot past one another.
  s[player(6) + K.PX] = 0
  s[player(6) + K.PZ] = 10
  s[player(6) + K.SHIELD] = s[guest + K.SHIELD] = 0
  s[K.TRIGGER] = 1
  step()
  assert.equal(s[player(6) + K.HP], 100)
  assert.equal(s[guest + K.HP], 10)
  s[K.TRIGGER] = 0
  s[player(6) + K.TRIGGER] = 1
}
setupAssist()
s[K.TEAM_SCORE] = K.TEAM_GOAL - 1
step()
assert.equal(s[K.END], 1)
assert.equal(s[K.WINNER], 0)
assert.equal(s[K.TEAM_SCORE], K.TEAM_GOAL)
assert.equal(s[host + K.ASSISTS], 1)
assert.equal(s[guest + K.DEATHS], 1)
assert.equal(s[player(6) + K.KILLS], 1)
assert.equal(s[player(6) + K.ASSISTS], 0)
setupAssist()
s[K.ELAPSED] += 9
step()
assert.equal(s[host + K.ASSISTS], 0)
s[player(6) + K.TRIGGER] = 0
for (let tick = 0; tick < 185; tick++) step()
assert.equal(s[guest + K.HP], 100)
assert.equal(s[guest + K.DEATHS], 1)
assert.equal(s[K.TEAM_SCORE], 1)
console.log('Eight spawns per map, team damage protection, K/D/A, assist expiry and victory passed.')

// Touch targeting uses the same visibility and hit volumes as a real shot.
reset()
s.fill(0, K.ENEMIES, K.ENEMIES + K.SLOTS * K.STRIDE)
s.set([0, 1.53, 6, 72, K.SOLDIER, 0, 0.35, 1, 72, 0], K.ENEMIES)
const beforeSight = s.slice()
step(3)
assert.equal(s[K.ON_TARGET], K.ENEMIES)
s[K.ON_TARGET] = 0
assert.deepEqual(s, beforeSight, 'a sight query cannot fire or advance time')
s[K.ENEMIES] = 0.47
step(3)
assert.equal(s[K.ON_TARGET], 0)
assert.ok(s[K.GUIDE_X] > 0, 'nearby visible soldier guides aim')
s[K.PX] = -7.5
s[K.ENEMIES] = -7.5
s[K.ENEMIES + 2] = 1
step(3)
assert.equal(s[K.ON_TARGET], 0)
assert.equal(s[K.GUIDE_Z], 0, 'no aim assist through a container')
for (const mode of [1, 3]) {
  match(mode)
  step()
  const enemy = K.AVATARS + K.STRIDE
  function noAssist(reason) {
    step(3)
    assert.equal(s[K.ON_TARGET], 0, reason)
    assert.equal(s[K.GUIDE_Z], 0, reason)
  }
  noAssist('spawn protection')
  s[guest + K.SHIELD] = 0
  step(3)
  assert.equal(s[K.ON_TARGET], enemy)
  s[enemy] = 1
  step(3)
  assert.ok(s[K.GUIDE_X] > 0 && !s[K.ON_TARGET], 'guide a near miss')
  if (mode === 3) {
    s[guest + K.TEAM] = 0
    noAssist('teammate')
    s[guest + K.TEAM] = 1
  }
  s[guest + K.ACTIVE] = 0
  noAssist('disconnected')
  s[guest + K.ACTIVE] = 1
  s[guest + K.HP] = 0
  noAssist('dead')
  s[guest + K.HP] = 100
  s[K.SELF] = 1
  noAssist('own avatar')
  s[host + K.SHIELD] = 0
  s[K.PZ] = s[enemy + 2]
  s[K.AIM_Z] = 1
  step(3)
  assert.equal(s[K.ON_TARGET], K.AVATARS, 'guest can assist against host')
  s[K.PX] = s[K.AVATARS] = -7.5
  s[K.PZ] = 1
  noAssist('avatar behind cover')
}
console.log('Touch sight probe, multiplayer host and guest guidance, cover and target exclusions passed.')

// Different runs must vary, but replaying a seed must reproduce the exact
// sequence. Verify cover choices, shot cadence and feints across runs.
function encounter(seed) {
  s.fill(0)
  s[K.AI_SEED] = seed
  s[K.AIM_Z] = -1
  step(1)
  const shots = [],
    posts = []
  let feints = 0,
    prev = 0
  for (let i = 0; i < 840; i++) {
    s[K.HP] = 100
    step()
    const t = firstPlan
    if (s[t + K.PHASE] === 6) feints++
    const cover = s[t + K.LAST_POST]
    if (cover && posts.at(-1) !== cover) posts.push(cover)
    if (s[t + K.TRACER] > prev) {
      shots.push(i)
      assert.equal(s[t + K.VISIBLE], 1)
      assert.equal(s[t + K.DUCK], 0)
    }
    prev = s[t + K.TRACER]
    for (let j = 0; j < K.BOXES; j++) {
      const b = K.COVER + 5 * j
      assert.ok(
        Math.abs(s[first] - s[b]) > s[b + 2] + 0.28 || Math.abs(s[first + 2] - s[b + 1]) > s[b + 3] + 0.28,
      )
    }
  }
  return { shots, posts, feints }
}
const samples = Array.from({ length: 12 }, (_, i) => encounter(78937 * (i + 1)))
assert.deepEqual(encounter(78937), samples[0])
assert.ok(new Set(samples.map((e) => e.shots.join())).size >= 10)
assert.ok(new Set(samples.map((e) => e.posts.join())).size >= 2)
assert.ok(samples.some((e) => e.feints > 0))
assert.ok(samples.every((e) => e.shots.length > 0))
const saved = s.slice(0, K.FRAME_TIME)
function frames(dt, n) {
  for (let i = 0; i < n; i++) {
    s[K.FRAME_TIME] = dt
    step(4)
  }
}
frames(1 / 60, 160)
assert.equal(s[K.FRAME_SCALE], 1)
frames(1 / 28, 300)
assert.equal(s[K.FRAME_SCALE], 0.7)
frames(1 / 60, 1800)
assert.equal(s[K.FRAME_SCALE], 1)
assert.deepEqual(s.slice(0, K.FRAME_TIME), saved)
console.log('Seeded enemy tactics, legal movement, timed bursts and isolated render scaling passed.')

for (const hz of [60, 90, 120, 144]) {
  for (const limit of [30, 40, 45, 60, 90, 120, 0]) {
    s.fill(0, K.FRAME_TIME)
    s[K.FRAME_LIMIT] = limit
    let draws = 0,
      total = 0
    for (let i = 0; i < hz * 4; i++) {
      frames(1 / hz, 1)
      if (s[K.DRAW_DT] > 0) draws++
      total += s[K.DRAW_DT]
    }
    assert.ok(
      Math.abs(draws - 4 * Math.min(limit || hz, hz)) <= 1,
      `${draws} draws at ${hz} Hz with ${limit} FPS limit`,
    )
    assert.ok(Math.abs(4 - total) < 0.04)
    assert.equal(s[K.FRAME_SCALE], 1)
  }
}
s.fill(0, K.FRAME_TIME)
s[K.FRAME_LIMIT] = 30
s[K.FIXED_RESOLUTION] = 1
frames(1 / 20, 200)
assert.equal(s[K.FRAME_SCALE], 1)
s[K.FIXED_RESOLUTION] = 0
frames(1 / 20, 200)
assert.equal(s[K.FRAME_SCALE], 0.7)
assert.deepEqual(s.slice(0, K.FRAME_TIME), saved)
console.log('Frame limits, fixed and adaptive resolution passed across 60–144 Hz.')
