import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { layout as K } from './layout.mjs'
import { episodes, phase, setupEpisode } from './src/missions.js'
const wasm = new WebAssembly.Instance(new WebAssembly.Module(readFileSync('assets/arena.wasm'))).exports
const ptr = wasm.blood_alloc(K.STATE_SIZE * 8, 8)
const s = new Float64Array(wasm.memory.buffer, ptr, K.STATE_SIZE)
const step = (n = 0) => wasm.step(ptr, s.length, n)
const tick = (n) => {
  for (let i = 0; i < n; i++) step()
}
function start(ep, map = 0) {
  s.fill(0)
  s[K.MAP_ID] = map
  s[K.AIM_Z] = -1
  if (ep) setupEpisode(s, K, ep)
  step(1)
  assert.equal(s[K.PROPS + 196], K.CAR)
  assert.equal(s[K.PROPS + 197], K.TRUCK)
}
for (let map = 0; map < 9; map++) start(null, map)
for (const ep of episodes) for (let j = 0; j < K.STAGES; j++) start(phase(ep, j))
console.log('Starter car and truck verified on every campaign stage and survival map.')
const interact = () => {
  s[K.SELECT] = K.INTERACT
  step()
  s[K.SELECT] = 0
}
const speeds = []
for (const id of [196, 197]) {
  start(phase(episodes[0], 0))
  const b = K.COVER + id * 5,
    v = K.FLEET + id * K.ENGINE
  interact()
  assert.equal(s[K.SEAT], 0)
  s[K.PX] = s[b] + 1.93
  s[K.PZ] = s[b + 1]
  interact()
  assert.equal(s[K.SEAT], id)
  s[K.WALK] = 1
  tick(55)
  assert.ok(s[v + 2] > 3)
  speeds.push(s[v + 2])
  s[K.STRAFE] = 1
  tick(15)
  assert.ok(s[v] > 0 && s[b] === s[K.PX] && s[b + 1] === s[K.PZ])
  assert.ok(Math.abs(Math.hypot(s[v], s[v + 1]) - 1) < 1e-7)
  s[K.TRIGGER] = 1
  tick(25)
  assert.equal(s[K.SHOTS], 0)
  assert.equal(s[v + 2], 0)
  s[K.TRIGGER] = s[K.STRAFE] = 0
  s[K.WALK] = -1
  tick(20)
  assert.ok(s[v + 2] < 0)
  // Put a wall in the path. The car must stop before its bumper crosses it.
  s[K.WALK] = 0
  tick(35)
  const wall = K.COVER + 5 * 58
  const limit = s[b + 1] - s[b + 3] - 1.5
  s.set([s[b], limit - 0.2, 4, 0.2, 3.5], wall)
  s[K.WALK] = 1
  tick(91)
  assert.equal(s[v + 2], 0)
  assert.ok(s[b + 1] - s[b + 3] >= limit)
  s[K.WALK] = 0
  s.set([s[b] - s[b + 2] - 0.78, s[b + 1], 0.2, 0.2, 2.5], wall)
  interact()
  assert.equal(s[K.SEAT], 0)
  assert.ok(s[K.PX] > s[b] + s[b + 2])
  assert.equal(s[K.EYE], 1.65)
}
assert.ok(speeds[0] > speeds[1])
console.log('Acceleration, steering, braking, reverse, wall clearance and alternate exit passed.')

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errors.push(m.text())
  })
  await p.addInitScript((K) => {
    window.K = K
    window.Float64Array = new Proxy(Float64Array, {
      construct(target, args) {
        const a = new target(...args)
        if (args.length === 3 && args[2] === K.STATE_SIZE) window.state = a
        return a
      },
    })
  }, K)
  await p.goto(process.env.GAME_URL || pathToFileURL('index.html').href)
  const cdp = await p.context().newCDPSession(p)
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const tap = (id) => p.tap('#' + id)
  await tap('campaign')
  await tap('startEpisode')
  await p.waitForFunction(() => state[K.ELAPSED] > 0.15)
  await p.evaluate(() => (state[K.SHIELD] = 150))
  // Drive the joystick toward the starter car from the campaign spawn.
  await touch('touchStart', { x: 772, y: 279, id: 1 })
  await touch('touchMove', { x: 763, y: 233, id: 1 })
  await p.waitForFunction(() => state[K.NEARBY] === 196)
  await touch('touchEnd')
  await tap('drive')
  await p.waitForFunction(() => state[K.SEAT] === 196)
  await touch('touchStart', { x: 772, y: 279, id: 1 })
  await touch('touchMove', { x: 782, y: 225, id: 1 })
  await p.waitForFunction(() => state[K.FLEET + 196 * K.ENGINE + 2] > 3)
  await touch('touchStart', { x: 782, y: 225, id: 1 }, { x: 72, y: 279, id: 2 })
  await p.waitForFunction(() => state[K.FLEET + 196 * K.ENGINE + 2] === 0)
  await touch('touchEnd')
  const parked = await p.evaluate(() => [state[K.PX], state[K.PZ]])
  assert.ok(parked[1] < 111.45)
  assert.equal(await p.evaluate(() => state[K.SHOTS]), 0)
  await p.keyboard.press('p')
  await tap('saveRun')
  await p.reload()
  await tap('campaign')
  await tap('startEpisode')
  await p.waitForFunction(() => state[K.SEAT] === 196)
  assert.deepEqual(await p.evaluate(() => [state[K.PX], state[K.PZ]]), parked)
  await p.setViewportSize({ width: 390, height: 844 })
  await tap('drive')
  await p.waitForFunction(() => !state[K.SEAT])
  await p.evaluate(() => {
    const b = K.COVER + 5 * 197
    state[K.PX] = state[b] - 2
    state[K.PZ] = state[b + 1]
  })
  await p.waitForFunction(() => state[K.NEARBY] === 197)
  await tap('drive')
  await p.waitForFunction(() => state[K.SEAT] === 197)
  await touch('touchStart', { x: 334, y: 696, id: 1 })
  await touch('touchMove', { x: 334, y: 750, id: 1 })
  await p.waitForFunction(() => state[K.FLEET + 197 * K.ENGINE + 2] < -1)
  await touch('touchEnd')
  await tap('drive')
  await p.waitForFunction(() => !state[K.SEAT])
  await p.touchscreen.tap(56, 696)
  await p.waitForFunction(() => state[K.SHOTS] > 0)
  assert.deepEqual(errors, [])
  console.log(
    'Phone entry, touch driving, braking, save and reload, truck reverse, exit and manual fire passed.',
  )
} finally {
  await browser.close()
}
