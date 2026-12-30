import { destination, navigatorFor } from './src/route.js'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { layout as K } from './layout.mjs'
import { episodes, setupEpisode, series } from './src/missions.js'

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
for (const ep of episodes) {
  start(ep)
  const pathTo = navigatorFor(s, K)
  for (const x of [-2.4, -0.8, 0, 0.8, 2.4]) checkFree(x, s[K.PZ])
  for (let i = 0; i < 4; i++) checkFree(s[K.SUPPLY + i * 3], s[K.SUPPLY + i * 3 + 1])
  assert.ok(s[K.PZ] - s[K.EXIT_Z] >= 220)
  assert.equal(ep.goals.length, 4)
  assert.ok(ep.guards >= 16 && ep.guards <= 24)
  const patrols = []
  for (let i = 0; i < K.SLOTS; i++) {
    const a = K.ENEMIES + i * K.STRIDE
    if (s[a + 4] !== K.SOLDIER) continue
    checkFree(s[a], s[a + 2])
    for (const [x, z] of patrols) assert.ok(Math.hypot(s[a] - x, s[a + 2] - z) > 0.9)
    patrols.push([s[a], s[a + 2], a])
  }
  assert.equal(patrols.length, ep.guards)
  for (let tick = 0; tick < 70; tick++) step()
  assert.ok(patrols.filter(([x, z, a]) => Math.hypot(s[a] - x, s[a + 2] - z) > 0.25).length >= 6)
  s[K.SHIELD] = 1000
  const initial = s[K.LEFT]
  for (const [index, [kind, amount]] of ep.goals.entries()) {
    assert.equal(s[K.END], 0)
    assert.equal(s[K.TASK_INDEX], index)
    const [x, z] = destination(s, K)
    assert.ok(s[K.PZ] - z > 17, ep.name + ' destination out of order')
    const path = pathTo(s[K.PX], s[K.PZ], x, z)
    assert.ok(
      path.length || Math.hypot(s[K.PX] - x, s[K.PZ] - z) <= 3,
      'Unreachable ' + ep.name + ' ' + kind,
    )
    // Walk the suggested path through the same collision solver as gameplay.
    for (const [u, v] of path) {
      checkFree(u, v)
      for (let i = 0; i < 14; i++) {
        const dx = u - s[K.PX],
          dz = v - s[K.PZ],
          d = Math.hypot(dx, dz)
        if (d < 0.001) break
        s[K.AIM_X] = dx / d
        s[K.AIM_Z] = dz / d
        s[K.WALK] = Math.min(1, d / (5.9 * K.DT))
        step(2)
      }
      assert.ok(Math.hypot(u - s[K.PX], v - s[K.PZ]) < 0.01, ep.name + ' route blocked')
    }
    s[K.WALK] = 0
    if (kind === 'COMMAND') {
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
        const progress = s[K.TASK_VALUE]
        assert.ok(progress > 0 && progress < 0.02)
        s[K.PX] = 0
        s[K.PZ] = K.START_Z
        for (let i = 0; i < 12; i++) step()
        assert.equal(s[K.TASK_VALUE], progress)
        s[K.PX] = x
        s[K.PZ] = z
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
// Guard teams respond to a nearby breach without pulling in distant posts.
start(episodes[0])
s[K.PZ] = 102
s[K.SHIELD] = 60
let fired = false,
  ducked = false
for (let i = 0; i < 600; i++) {
  step()
  for (let j = 0; j < episodes[0].guards; j++) {
    const t = K.TACTICS + j * K.RECORD
    if (j % 4 === 0) {
      fired ||= s[t + K.TRACER] > 0
      ducked ||= s[t + K.DUCK] > 0.9
    } else assert.equal(s[t + K.PHASE], 0)
  }
}
assert.ok(fired && ducked)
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
      Math.abs(s[ally + K.PZ] - (90 - 60 * (stage - 1))) < 6,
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
s.fill(0, K.ENEMIES, K.BOLTS)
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
  await page.tap('[data-episode="1"]')
  assert.ok(await page.isDisabled('#startEpisode'))
  await page.tap('[data-series="1"]')
  await tap('startEpisode')
  await page.waitForFunction(() => state[K.MAP_ID] === 1 && state[K.ELAPSED] > 0.1)
  await page.keyboard.press('p')
  assert.match(await page.innerText('#brief'), /building 03/i)
  await tap('deploy')
  await page.evaluate(() => (state[K.HP] = 0))
  await page.waitForFunction(() => document.querySelector('#deploy').textContent.includes('Retry episode'))
  assert.equal(await page.evaluate(() => localStorage.getItem('dead-signal.campaign.v1')), null)
  await tap('deploy')
  for (const [i, room] of [3, -1, 2, 0].entries()) {
    await page.evaluate(
      ({ i, room }) => {
        const m = room === -1 ? K.SUPPLY + 3 : room ? K.ROOMS + 4 * (room - 1) : K.EXIT_X
        state[K.PX] = state[m]
        state[K.PZ] = state[m + 1]
        if (i === 1 || i === 2) state[K.TASK_VALUE] = state[K.TASKS + 3 * i + 1] - 0.05
      },
      { i, room },
    )
    await page.waitForFunction((i) => state[K.TASK_INDEX] > i, i)
  }
  await page.waitForSelector('#menu:not([hidden])')
  assert.match(await page.textContent('#deploy'), /Next episode/)
  await tap('deploy')
  assert.equal(await page.getAttribute('[data-episode="4"]', 'aria-pressed'), 'true')
  await page.reload()
  await tap('campaign')
  assert.match(await page.textContent('#campaignTotal'), /^1 \/ 33/)
  await page.tap('[data-series="1"]')
  assert.equal(await page.isDisabled('#startEpisode'), false)
  await page.tap('[data-episode="3"]')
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
