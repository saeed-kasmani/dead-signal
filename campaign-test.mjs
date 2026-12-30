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
  assert.equal(s[K.WAVE], ep.wave)
  assert.equal(s[K.END], 0)
  assert.equal(s[K.TASK_INDEX], 0)
}
// Exercise real weapon damage, wave transitions and enemy spawns. Position
// directly at marked buildings to test hold times separately from navigation.
function shoot() {
  let best = Infinity
  s[K.TRIGGER] = 0
  for (let i = 0; i < K.SLOTS; i++) {
    const a = K.ENEMIES + i * K.STRIDE
    const soldier = s[a + 4] === K.SOLDIER
    if (s[a + 3] <= 0 || (soldier && !s[K.TACTICS + i * K.RECORD + K.VISIBLE])) continue
    const x = s[a] - s[K.PX],
      y = s[a + 1] - s[K.EYE] + (soldier ? 0.17 : 0),
      z = s[a + 2] - s[K.PZ]
    const d = Math.hypot(x, y, z)
    if (d >= best) continue
    best = d
    s.set([x / d, y / d, z / d], K.AIM_X)
    s[K.TRIGGER] = 1
  }
  step()
}
for (const ep of episodes) {
  start(ep)
  for (const [index, [kind, amount, room]] of ep.goals.entries()) {
    assert.equal(s[K.END], 0)
    assert.equal(s[K.TASK_INDEX], index)
    if (room) {
      const m = K.ROOMS + 4 * (room - 1)
      s[K.TRIGGER] = 0
      s[K.PX] = s[m]
      s[K.PZ] = s[m + 1]
      step()
      assert.equal(s[K.INDOORS], 1)
      if (kind === 'HOLD') {
        const progress = s[K.TASK_VALUE]
        assert.ok(progress > 0 && progress < 0.02)
        s[K.PX] = 0
        s[K.PZ] = 12
        for (let i = 0; i < 30; i++) step()
        assert.equal(s[K.TASK_VALUE], progress)
        s[K.PX] = s[m]
        s[K.PZ] = s[m + 1]
        for (let i = 1; i < amount * 60 - 1; i++) step()
        assert.equal(s[K.TASK_INDEX], index)
        step()
      }
    } else {
      for (let i = 0; i < 12000 && !s[K.END] && s[K.TASK_INDEX] === index; i++) shoot()
      if (kind === 'SURVIVE') assert.ok(s[K.ELAPSED] + 0.001 >= amount)
      if (kind === 'COMMAND') {
        assert.equal(s[K.ENEMIES + 4], 3)
        assert.ok(s[K.ENEMIES + 3] <= 0)
        // Clearing all five waves cannot replace the extraction objective.
        for (let i = 0; i < 6000 && s[K.LEFT] > 0 && !s[K.END]; i++) shoot()
        assert.equal(s[K.LEFT], 0)
        const score = s[K.SCORE]
        for (let i = 0; i < 30; i++) step()
        assert.equal(s[K.SCORE], score)
        assert.equal(s[K.WAVE], 5)
      }
    }
    assert.equal(s[K.TASK_INDEX], index + 1, ep.name + ' ' + kind + ' HP ' + s[K.HP])
  }
  assert.equal(s[K.END], 1, ep.name)
  console.log('Completed', ep.name)
}
start(episodes[0])
for (let i = 0; i < 3000 && !s[K.END]; i++) step()
assert.equal(s[K.END], -1)
assert.equal(s[K.TASK_INDEX], 0)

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
  assert.match(await page.innerText('#brief'), /Building 03/)
  await tap('deploy')
  await page.evaluate(() => (state[K.HP] = 0))
  await page.waitForSelector('#menu:not([hidden])')
  assert.match(await page.textContent('#deploy'), /Retry episode/)
  assert.equal(await page.evaluate(() => localStorage.getItem('dead-signal.campaign.v1')), null)
  await tap('deploy')
  for (const [i, room] of [3, 2, 2].entries()) {
    await page.evaluate(
      ({ i, room }) => {
        const m = K.ROOMS + 4 * (room - 1)
        state[K.PX] = state[m]
        state[K.PZ] = state[m + 1]
        if (i === 2) state[K.TASK_VALUE] = 5.95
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
  assert.match(await page.textContent('#campaignTotal'), /^1 \/ 9/)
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
