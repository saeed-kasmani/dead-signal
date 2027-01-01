import { destination, guideFor } from './src/route.js'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { layout as K } from './layout.mjs'
import { episodes, setupEpisode, series, phase } from './src/missions.js'

const wasm = new WebAssembly.Instance(new WebAssembly.Module(readFileSync('assets/arena.wasm'))).exports
const ptr = wasm.blood_alloc(K.STATE_SIZE * 8, 8)
const s = new Float64Array(wasm.memory.buffer, ptr, K.STATE_SIZE)
function step(init = 0) {
  wasm.step(ptr, s.length, init)
}
function start(ep) {
  s.fill(0)
  s[K.AIM_Z] = -1
  setupEpisode(s, K, ep)
  step(1)
  assert.equal(s[K.WAVE], 0)
  assert.equal(s[K.TO_SPAWN], 0)
  assert.equal(s[K.END], 0)
  assert.equal(s[K.TASK_INDEX], 0)
}
function checkFree(x, z) {
  for (let i = 0; i < K.BOXES; i++) {
    const b = K.COVER + 5 * i
    assert.ok(
      Math.abs(x - s[b]) >= s[b + 2] + 0.38 || Math.abs(z - s[b + 1]) >= s[b + 3] + 0.38,
      'Blocked by ' + i + ' at ' + x + ',' + z + ' map ' + s[K.MAP_ID],
    )
  }
}
// Exercise the real movement, ADS checks, timers and switch hits. Guards
// are removed to isolate navigation. Reinstate targets for search objectives.
function verifyOrder(ep, index, pathTo) {
  const [kind, amount, d] = ep.goals[index]
  const m = K.POINTS + 6 * index
  const pos = () => [s[K.PX], s[K.PZ]]
  const move = ([x, z, high = false]) => {
    const path = pathTo(...pos(), x, z, high)
    for (const [u, v] of path) {
      for (let j = 0; j < 18; j++) {
        const dx = u - s[K.PX],
          dz = v - s[K.PZ],
          r = Math.hypot(dx, dz)
        if (r < 0.001) break
        s[K.AIM_X] = dx / r
        s[K.AIM_Z] = dz / r
        s[K.WALK] = Math.min(1, r / ((s[K.CARRIER] ? 4.5 : 5.9) * K.DT))
        step(2)
        routeSeconds[ep.id] += K.DT
      }
      assert.ok(
        Math.hypot(u - s[0], v - s[1]) < 0.01,
        JSON.stringify([ep.name, ep.chapter, kind, 'blocked', pos(), [u, v]]),
      )
    }
    s[K.WALK] = 0
    assert.ok(
      Math.hypot(x - s[0], z - s[1]) < 0.8,
      JSON.stringify([ep.name, ep.chapter, kind, 'unreachable', pos(), [x, z]]),
    )
    assert.equal(s[K.EYE] > K.DECK, high)
  }
  const aim = (x, y, z) => {
    const dx = x - s[0],
      dy = y - s[K.EYE],
      dz = z - s[1]
    const len = Math.hypot(dx, dy, dz)
    s[K.AIM_X] = dx / len
    s[K.AIM_Y] = dy / len
    s[K.AIM_Z] = dz / len
  }
  const tick = (n = 1) => {
    for (let j = 0; j < n && s[K.TASK_INDEX] === index; j++) step()
  }
  const shoot = (x, y, z) => {
    aim(x, y, z)
    s[K.COOLDOWN] = 0
    s[K.TRIGGER] = 1
    step()
    s[K.TRIGGER] = 0
  }
  const targets = { SWEEP: [0, 4], HUNT: [8, 12, 16], TARGET_GUARD: [0], TRACK: [0] }[kind]
  if (targets) {
    for (const offset of targets) {
      const slot = offset + d - 1,
        a = K.ENEMIES + slot * K.STRIDE,
        p = K.POSTS + slot * K.POST_SIZE
      s.set([s[p], 1.53 + s[p + 15], s[p + 1], 72, K.SOLDIER, 0, 0.35, 0, 72], a)
    }
    for (const offset of targets) {
      const a = K.ENEMIES + (offset + d - 1) * K.STRIDE
      const point = destination(s, K)
      move(point)
      if (kind === 'TRACK') {
        s[K.PZ] += 1.2
        s[K.ADS] = 1
        for (let j = 0; j < 150 && s[K.TASK_INDEX] === index; j++) {
          aim(s[a], s[a + 1], s[a + 2])
          step()
        }
        s[K.ADS] = 0
      } else {
        step()
        assert.equal(s[K.TASK_INDEX], index)
        s[a + 3] = 0
        step()
      }
    }
  } else if (kind === 'BLACKOUT' || kind === 'EYE_CAM') {
    for (let j = 0; j < amount; j++) {
      const point = destination(s, K)
      move(point)
      shoot(point[0], 3.58, point[1] - 1)
    }
  } else {
    move(destination(s, K))
    switch (kind) {
      case 'BREACH':
        for (let j = 0; j < 4 && s[K.TASK_INDEX] === index; j++) shoot(s[m] - 1.5, 1.65, s[m + 1])
        break
      case 'ESCORT':
        s[K.PX] = 20
        tick(50)
        assert.equal(s[K.TASK_VALUE], 0)
        s[K.PX] = 30
        for (let j = 0; j < 3000 && s[K.TASK_INDEX] === index; j++) {
          s[K.PZ] = 85 - s[K.TASK_VALUE]
          step()
        }
        break
      case 'DUAL':
        step()
        assert.equal(s[K.TASK_VALUE], 1)
        move(destination(s, K))
        step()
        break
      case 'SCOPE':
        tick(4)
        assert.equal(s[K.TASK_VALUE], 0)
        aim(s[m], 3.2, s[m + 1])
        s[K.ADS] = 1
        tick(130)
        s[K.ADS] = 0
        break
      case 'KEYPAD':
        for (const n of String(s[K.CODE])) {
          shoot(s[m] + (Number(n) - 2) * 1.25, 1.65, s[m + 1])
          tick(18)
        }
        break
      case 'CHOICE':
        if (ep.id % 2) move([s[m + 4], s[m + 5]])
        step()
        break
      case 'BRANCH':
        if (s[K.CHOICE_ID] === 2) {
          step()
          break
        }
      case 'FUSE':
        shoot(s[m], 1.65, s[m + 1])
        break
      case 'SNEAK':
        tick(6)
        assert.equal(s[K.TASK_VALUE], 0)
        s[K.CROUCH] = 1
        tick(amount * 60 + 1)
        s[K.CROUCH] = 0
        s[K.LOWER] = 0
        s[K.EYE] = 1.65
        break
      default:
        tick(amount * 60 + 1)
    }
  }
  s[K.AIM_Y] = 0
  s[K.AIM_X] = 0
  s[K.AIM_Z] = -1
}
const unique = new Set(),
  titles = new Set(),
  districts = new Set(),
  arcs = new Set(),
  endings = new Set()
const routeSeconds = episodes.map(() => 0)
for (const base of episodes)
  for (let stage = 0; stage < K.STAGES; stage++) {
    const ep = phase(base, stage)
    start(ep)
    const pathTo = guideFor(s, K)
    for (const x of [-2.4, -0.8, 0, 0.8, 2.4]) checkFree(x, s[K.PZ])
    for (let i = 0; i < 4; i++) checkFree(s[K.SUPPLY + i * 3], s[K.SUPPLY + i * 3 + 1])
    assert.ok(s[K.PZ] - s[K.EXIT_Z] >= 220)
    assert.ok(ep.goals.length >= 3 && ep.goals.length <= 5)
    assert.ok(s.every(Number.isFinite))
    const chain = ep.goals.map((g) => g[0]).join('/')
    assert.ok(!unique.has(chain), chain)
    unique.add(chain)
    assert.ok(!titles.has(ep.chapter), ep.chapter)
    titles.add(ep.chapter)
    districts.add(ep.district)
    arcs.add(ep.dispatch)
    endings.add(ep.ending)
    assert.ok(ep.goals.some((g) => g[3] === ep.chapter))
    assert.equal(ep.goals.at(-1)[0] === 'EXTRACT', stage === 17)
    if (!stage) {
      const trip = Array.from({ length: K.STAGES }, (_, i) => phase(base, i))
      assert.equal(new Set(trip.map((p) => p.district)).size, 3)
      for (let i = 0; i < 18; i += 6) assert.equal(new Set(trip.slice(i, i + 6).map((p) => p.site)).size, 6)
      assert.ok(trip.every((p) => p.report && p.goals.every((g) => Number.isFinite(K[g[0]]))))
      assert.equal(new Set(trip.map((p) => p.goals.map((g) => g[0]).join('/'))).size, 18)
      assert.equal(trip.flatMap((p) => p.goals).length, 72)
    }
    assert.ok(ep.guards >= 28 && ep.guards <= 36)
    const patrols = []
    for (let i = 0; i < K.SLOTS; i++) {
      const a = K.ENEMIES + i * K.STRIDE
      if (s[a + 4] !== K.SOLDIER) continue
      if (!s[K.LOOK + i * 3 + 2]) checkFree(s[a], s[a + 2])
      for (const [x, z] of patrols) assert.ok(Math.hypot(s[a] - x, s[a + 2] - z) > 0.9)
      patrols.push([s[a], s[a + 2], a])
    }
    assert.equal(patrols.length, ep.guards)
    if (stage === 0) for (let tick = 0; tick < 70; tick++) step()
    if (stage === 0)
      assert.ok(patrols.filter(([x, z, a]) => Math.hypot(s[a] - x, s[a + 2] - z) > 0.25).length >= 6)
    s[K.SHIELD] = 1000
    // Isolate movement and objective clocks from combat during long path tests.
    s.fill(0, K.ENEMIES + K.STRIDE * Number(ep.goals[0][0] === 'COMMAND'), K.ENEMIES + K.STRIDE * K.SLOTS)
    for (let j = 0; j < 4; j++) s[K.CAMERAS + j * K.CAMERA_SIZE + 6] = 999
    const initial = s[K.LEFT]
    for (const [index, [kind, amount]] of ep.goals.entries()) {
      assert.equal(s[K.END], 0)
      assert.equal(s[K.TASK_INDEX], index)
      let [x, z] = destination(s, K)
      if (kind === 'OFFICER') {
        const p = K.POSTS + index * K.POST_SIZE
        x = s[p]
        z = s[p + 1]
        s.set([x, 1.53, z, 72, K.SOLDIER, 0, 0.35, 0, 72], K.ENEMIES + index * K.STRIDE)
      }
      if (kind === 'COMMAND') {
        x = s[K.CAMERAS]
        z = s[K.CAMERAS + 1] + 1
      }
      if (K[kind] >= K.TAKE) {
        verifyOrder(ep, index, pathTo)
        assert.equal(s[K.TASK_INDEX], index + 1, ep.name + ' / ' + ep.chapter + ' / ' + kind)
        continue
      }
      assert.ok(s[K.PZ] - z >= 2, ep.name + ' destination out of order')
      const path = pathTo(s[K.PX], s[K.PZ], x, z, !!ep.goals[index][4])
      assert.ok(
        path.length || Math.hypot(s[K.PX] - x, s[K.PZ] - z) <= 3,
        'Unreachable ' + ep.name + ' ' + kind,
      )
      // Walk the suggested path through the same collision solver as gameplay.
      for (const [u, v] of path) {
        for (let i = 0; i < 14; i++) {
          const dx = u - s[K.PX],
            dz = v - s[K.PZ],
            d = Math.hypot(dx, dz)
          if (d < 0.001) break
          s[K.AIM_X] = dx / d
          s[K.AIM_Z] = dz / d
          s[K.WALK] = Math.min(1, d / (5.9 * K.DT))
          routeSeconds[ep.id] += K.DT
          step(2)
        }
        assert.ok(Math.hypot(u - s[K.PX], v - s[K.PZ]) < 0.01, ep.name + ' route blocked')
      }
      s[K.WALK] = 0
      assert.ok(Math.abs(s[K.EYE] - 1.65 - (ep.goals[index][4] ? K.DECK : 0)) < 0.02)
      if (kind === 'OFFICER' || kind === 'DISABLE') {
        step()
        assert.equal(s[K.TASK_INDEX], index)
        if (kind === 'DISABLE') s[K.CAMERAS + index * K.CAMERA_SIZE + 2] = 0
        else s[K.ENEMIES + index * K.STRIDE + 3] = 0
        step()
      } else if (kind === 'COMMAND') {
        assert.equal(s[K.ENEMIES + 4], 3)
        // Confirm the drone objective waits for its destruction.
        step()
        assert.equal(s[K.TASK_INDEX], index)
        s[K.ENEMIES + 3] = 0
        step()
      } else {
        checkFree(x, z)
        s[K.TRIGGER] = 0
        s[K.PX] = x
        s[K.PZ] = z
        step()
        if (kind === 'HOLD' || kind === 'SCAN') {
          routeSeconds[ep.id] += amount
          const progress = s[K.TASK_VALUE]
          assert.ok(progress > 0 && progress < 0.02)
          const eye = s[K.EYE]
          s[K.PX] = 0
          s[K.PZ] = K.START_Z
          for (let i = 0; i < 12; i++) step()
          assert.equal(s[K.TASK_VALUE], progress)
          s[K.PX] = x
          s[K.PZ] = z
          s[K.EYE] = eye
          s[K.VY] = 0
          for (let i = 1; i < amount * 60 - 1; i++) step()
          assert.equal(s[K.TASK_INDEX], index)
          step()
        }
      }
      assert.equal(s[K.TASK_INDEX], index + 1, ep.name + ' ' + kind + ' HP ' + s[K.HP])
    }
    assert.equal(s[K.END], 1, ep.name)
    assert.equal(s[K.WAVE], 0)
    assert.equal(s[K.LEFT], initial)
  }
console.log(
  'Scripted movement baseline with combat disabled (minutes)',
  Math.round(Math.min(...routeSeconds) / 60),
  Math.round(Math.max(...routeSeconds) / 60),
)
assert.equal(districts.size, 135)
assert.equal(arcs.size, 135)
assert.equal(endings.size, 45)
console.log(episodes.length * K.STAGES + ' playable stage layouts and distinct objective sequences verified')
// A timeout must re-arm the course. Neither the clock nor an active alarm
// should count as a completed task or discard the episode.
const sample = (site) =>
  Array.from({ length: 18 }, (_, i) => phase(episodes[0], i, 22)).find((ep) => ep.site === site)
for (const site of [5, 14]) {
  start(sample(site))
  s[K.TASK_INDEX] = 1
  s[K.DEADLINE] = K.DT
  step()
  assert.equal(s[K.TASK_INDEX], 0)
  assert.equal(s[K.END], 0)
}
start(sample(3))
s[K.TASK_INDEX] = 1
s[K.PX] = s[K.POINTS + 6]
s[K.PZ] = s[K.POINTS + 7]
s[K.CROUCH] = 1
s[K.ALARM] = 4
step()
assert.equal(s[K.TASK_VALUE], 0)
// A downed carrier leaves the case where another player can recover it.
s.fill(0)
setupEpisode(s, K, sample(1))
s[K.ONLINE] = 2
const host = K.PLAYERS,
  guest = host + K.PLAYER_SIZE
for (const p of [host, guest]) {
  s[p + K.ACTIVE] = 1
  s[p + K.AIM_Z] = -1
}
s[K.AIM_Z] = -1
step(1)
s[host] = s[K.POINTS]
s[host + 1] = s[K.POINTS + 1]
step()
assert.equal(s[K.CARRIER], 1)
s[host + K.HP] = 0
s[host + K.RESPAWN] = 5
step()
assert.equal(s[K.CARRIER], 0)
s[guest] = s[K.CASE_X]
s[guest + 1] = s[K.CASE_Z]
step()
assert.equal(s[K.CARRIER], 2)
console.log('Timed retries, alarm denial and squad case recovery passed')
function approach(level) {
  start(episodes[0])
  s[K.LEVEL] = level
  s[K.PX] = s[K.CAMERAS]
  s[K.PZ] = s[K.CAMERAS + 1] + 4
  s[K.ELAPSED] = 0.8
  s[K.SHIELD] = 60
}
approach(0)
s[K.GEAR] = 1
step()
assert.ok(s[K.RECHARGE] > 27 && s.slice(K.MARKS, K.MARKS + 3 * K.SLOTS).some((v, i) => i % 3 === 0 && v > 6))
s[K.GEAR] = 2
step()
assert.equal(s[K.CAMERAS + 9], 0)
approach(0)
s[K.GEAR] = 2
for (let tick = 0; tick < 180; tick++) step()
assert.ok(s[K.CAMERAS + 9] > 14 && !s[K.ALARM])
approach(0)
s[K.HP] = 40
s[K.STOCK] = 0
s[K.GEAR] = 3
step()
assert.equal(s[K.HP], 78)
assert.equal(s[K.STOCK], 30)
start(episodes[0])
const doorX = s[K.COVER]
s[K.PX] = doorX + 1.5
s[K.PZ] = s[K.COVER + 1]
s[K.AIM_X] = -1
s[K.AIM_Z] = 0
s[K.WALK] = 1
for (let tick = 0; tick < 35; tick++) step(2)
assert.ok(s[K.PX] > doorX)
s[K.TRIGGER] = 1
s[K.SHIELD] = 60
for (let tick = 0; tick < 45; tick++) step()
assert.equal(s[K.BOARDS], 0)
assert.ok(s[K.PX] < doorX)
console.log('Pulse, jammer, supply, recharge and breakable entrances passed')
let previous = 1000
for (const level of [-1, 0, 1]) {
  approach(level)
  let ticks = 0
  while (!s[K.ALARM] && ticks++ < 300) step()
  assert.ok(ticks < previous && s[K.ALARM] > 0, 'camera reaction time ' + ticks)
  previous = ticks
  assert.equal(s[K.LEFT], episodes[0].guards + 2)
  const distances = () =>
    [36, 37].map((i) => Math.hypot(s[K.ENEMIES + 10 * i] - s[0], s[K.ENEMIES + 10 * i + 2] - s[1]))
  const before = distances()
  let fired = false,
    ducked = false
  for (let tick = 0; tick < 450; tick++) {
    step()
    for (let i = 0; i < K.SLOTS; i++) {
      const t = K.TACTICS + i * K.RECORD
      if (s[t + K.TRACER]) fired = true
      if (s[t + K.DUCK] > 0.9) ducked = true
    }
  }
  assert.ok(distances().some((d, i) => d < before[i] - 2))
  assert.ok(fired && ducked)
  assert.equal(s[K.CALLOUTS], 1)
}
approach(0)
const length = Math.hypot(4, 3.58 - 1.65)
s[K.AIM_Y] = (3.58 - 1.65) / length
s[K.AIM_Z] = -4 / length
s[K.TRIGGER] = 1
step()
assert.equal(s[K.CAMERAS + 2], 0)
s[K.TRIGGER] = 0
for (let tick = 0; tick < 160; tick++) step()
assert.equal(s[K.ALARM], 0)
// Downed squad members rejoin at the last completed district.
for (const ep of episodes) {
  for (let stage = 1; stage <= 3; stage++) {
    s.fill(0)
    setupEpisode(s, K, ep)
    s[K.ONLINE] = 2
    const ally = K.PLAYERS + K.PLAYER_SIZE
    s[K.AIM_Z] = s[K.PLAYERS + K.AIM_Z] = s[ally + K.AIM_Z] = -1
    s[K.PLAYERS + K.ACTIVE] = s[ally + K.ACTIVE] = 1
    step(1)
    s[K.TASK_INDEX] = stage
    s[ally + K.HP] = 0
    s[ally + K.RESPAWN] = K.DT
    step()
    assert.equal(s[ally + K.HP], 100)
    assert.ok(
      Math.abs(s[ally + K.PZ] - (90 - 60 * (stage - 1))) < 10,
      [ep.name, stage, s[ally + K.PZ], s[ally + K.PX], s[K.TASK_INDEX], s[K.TASK_COUNT]].join(','),
    )
    checkFree(s[ally + K.PX], s[ally + K.PZ])
  }
}
console.log(episodes.length + ' campaign routes, patrols, objectives, respawns and extractions passed.')
start(episodes[0])
s[K.HP] = 0
step()
assert.equal(s[K.END], -1)
assert.equal(s[K.TASK_INDEX], 0)
start(episodes[0])
s[K.LEFT] = 0
s.fill(0, K.ENEMIES, K.ENEMIES + K.SLOTS * K.STRIDE)
for (let i = 0; i < 900; i++) step()
assert.equal(s[K.END], 0)
assert.equal(s[K.TO_SPAWN], 0)
assert.equal(s[K.LEFT], 0)
assert.equal(s[K.WAVE], 0)
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const tap = (id) => page.tap('#' + id)
  // Capture the game's simulation buffer for deterministic playtest fixtures.
  await page.addInitScript((K) => {
    window.K = K
    window.Float64Array = new Proxy(Float64Array, {
      construct(target, args) {
        const buffer = new target(...args)
        if (args[2] === K.STATE_SIZE) window.state = buffer
        return buffer
      },
    })
  }, K)
  await page.goto(process.env.GAME_URL || pathToFileURL('index.html').href)
  await tap('campaign')
  assert.equal(await page.locator('[data-series]').count(), series.length)
  await tap('phaseStatus')
  assert.equal(await page.locator('#tripStops li').count(), 18)
  assert.equal(await page.locator('.actHead').count(), 3)
  assert.match(await page.locator('.actHead').first().innerText(), /Ada/)
  assert.match(await page.locator('.actHead').last().innerText(), /hospital/)
  assert.equal(new Set(await page.locator('#tripStops h3').allTextContents()).size, 18)
  await tap('closeTrip')
  await page.tap('[data-episode="1"]')
  assert.match(await page.innerText('#seriesGoal'), /utility crew/)
  assert.ok(await page.isDisabled('#startEpisode'))
  assert.ok(await page.isDisabled('#hostEpisode'))
  assert.ok(await page.isDisabled('[data-series="1"]'))
  assert.equal(await page.locator('[data-episode]').count(), 5)
  for (const ids of [
    [0, 1, 2, 33],
    [0, 1, 2, 33, 34],
  ]) {
    await page.evaluate((ids) => localStorage.setItem('dead-signal.campaign.v1', JSON.stringify(ids)), ids)
    await page.reload()
    await tap('campaign')
    assert.equal(await page.isDisabled('[data-series="1"]'), ids.length < 5)
    assert.ok(await page.isDisabled('[data-series="2"]'))
  }
  await page.tap('[data-series="1"]')
  await page.selectOption('#missionLevel', '1')
  await tap('startEpisode')
  await page.waitForFunction(() => state[K.MAP_ID] === 1 && state[K.ELAPSED] > 0.1)
  await page.keyboard.press('p')
  assert.match(await page.innerText('#brief'), /yellow X/i)
  await tap('deploy')
  await page.evaluate(() => (state[K.HP] = 0))
  await page.waitForFunction(() => document.querySelector('#deploy').textContent.includes('Retry episode'))
  assert.equal(await page.evaluate(() => localStorage.getItem('dead-signal.campaign.v1')), '[0,1,2,33,34]')
  await tap('deploy')
  for (let i = 0; i < 4; i++) {
    await page.evaluate((i) => {
      const m = K.POINTS + i * 6
      state[K.PX] = state[m]
      state[K.PZ] = state[m + 1]
      if (!i) state[K.BOARDS + state[m + 2]] = 0
      if (i >= 2) state[K.TASK_VALUE] = state[K.TASKS + 3 * i + 1]
    }, i)
    if (i < 3) await page.waitForFunction((i) => state[K.TASK_INDEX] > i, i)
    else await page.waitForFunction(() => state[K.STAGE] === 1)
  }
  await page.evaluate(() => {
    state[K.PX] = state[K.ROOMS]
    state[K.PZ] = state[K.ROOMS + 1]
    state[K.EYE] = K.DECK + 1.65
    state[K.CAMERAS + 2] = 0
    state[K.BOARDS] = 0
    state.set([500, 500, 0, 0, 0], K.COVER)
    state[K.MAG] = 17
    state[K.ENEMIES + 3] = 0
    state[K.HP] = 84
  })
  await page.keyboard.press('p')
  await tap('saveRun')
  assert.match(await page.innerText('#saveRun'), /saved/i)
  await page.reload()
  await tap('campaign')
  assert.match(await page.innerText('#startEpisode'), /Continue/i)
  await tap('startEpisode')
  await page.waitForFunction(() => state[K.STAGE] === 1)
  assert.deepEqual(
    await page.evaluate(() => [
      state[K.PX] - state[K.ROOMS],
      state[K.PZ] - state[K.ROOMS + 1],
      state[K.EYE],
      state[K.CAMERAS + 2],
      state[K.ENEMIES + 3],
      state[K.MAG],
      state[K.HP],
      state[K.BOARDS],
      state[K.COVER],
      state[K.LEVEL],
    ]),
    [0, 0, 6.15, 0, 0, 17, 84, 0, 500, 1],
  )
  // Move to each actual final objective, exercise the transition and
  // verify that credit only arrives after the eighteenth stage.
  for (let stage = 1; stage < K.STAGES; stage++) {
    await page.waitForFunction((i) => state[K.STAGE] === i && state[K.ELAPSED] > 0.1, stage)
    assert.equal(await page.evaluate(() => localStorage.getItem('dead-signal.campaign.v1')), '[0,1,2,33,34]')
    await page.evaluate(() => {
      const last = state[K.TASK_COUNT] - 1
      const task = K.TASKS + 3 * last,
        m = K.POINTS + 6 * last
      const kind = state[task]
      state[K.TASK_INDEX] = last
      const point = [K.EXTRACT, K.WITHDRAW].includes(kind) ? K.EXIT_X : m
      state[K.PX] = state[point]
      state[K.PZ] = state[point + 1]
      state[K.EYE] = 1.65 + (state[m + 3] ? K.DECK : 0)
      state[K.VY] = 0
      state[K.TASK_VALUE] = state[task + 1]
      state[K.CROUCH] = 1
      if (kind === K.DUAL) state[K.PAD_B] = 12
      if (kind === K.BREACH) state[K.BOARDS + state[m + 2]] = 0
      if (kind === K.WITHDRAW) state[K.BLAST_Z] = 1
      for (let i = 0; i < K.SLOTS; i++) state[K.ENEMIES + i * K.STRIDE + 3] = 0
      state[K.ALARM] = 0
      for (let i = 0; i < 4; i++) state[K.CAMERAS + i * K.CAMERA_SIZE + 2] = 0
      state[K.SHIELD] = 10
    })
  }
  await page.waitForSelector('#menu:not([hidden])')
  assert.match(await page.textContent('#brief'), /cipher is genuine/)
  assert.match(await page.textContent('#deploy'), /Next episode/)
  await tap('deploy')
  assert.equal(await page.getAttribute('[data-episode="6"]', 'aria-pressed'), 'true')
  await page.reload()
  await tap('campaign')
  assert.match(await page.textContent('#campaignTotal'), /^6 \/ 45/)
  await page.tap('[data-series="1"]')
  assert.equal(await page.isDisabled('#startEpisode'), false)
  await page.tap('[data-episode="5"]')
  assert.match(await page.textContent('#startEpisode'), /Replay/)
  await tap('exitBriefing')
  await tap('deploy')
  assert.equal(await page.evaluate(() => state[K.TASK_COUNT]), 0)
  assert.equal(await page.evaluate(() => state[K.MAP_ID]), 0)
  assert.deepEqual(errors, [])
  console.log('Campaign menu, locks, failure, resume, retry, unlock, save, replay and survival passed.')
} finally {
  await browser.close()
}
