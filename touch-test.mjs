import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const landscape = { width: 844, height: 390 }
  const page = await browser.newPage({ viewport: landscape, isMobile: true, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const tap = (id) => page.tap('#' + id)
  const pad = (name) => page.locator('[data-pad="' + name + '"]')
  await page.goto(process.env.GAME_URL || pathToFileURL('index.html').href)
  // Migrate a previous player's preferences while keeping aim assist active.
  await page.evaluate(() =>
    localStorage.setItem('dead-signal.v1', JSON.stringify({ autoFire: true, adsSpeed: 65 })),
  )
  await page.reload()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('dead-signal.v1')))
  assert.ok(!('autoFire' in saved))
  assert.equal(saved.adsSpeed, 65)
  await tap('guide')
  assert.equal(await page.locator('#autoFire').count(), 0)
  for (const id of ['aimAssist', 'autoSprint']) assert.ok(await page.isChecked('#' + id))
  await tap('editTouch')
  assert.equal(await page.locator('#padTargets button').count(), 11)
  await touch('touchStart', { x: 72, y: 279, id: 1 })
  await touch('touchMove', { x: 170, y: 182, id: 1 })
  await touch('touchEnd')
  await page.locator('#padSize').fill('104')
  await touch('touchStart', { id: 1, x: 644, y: 279 })
  await touch('touchMove', { id: 1, x: 526, y: 246 })
  await touch('touchEnd')
  assert.equal(await page.inputValue('#padChoice'), 'FIRE2')
  await page.locator('#padSize').fill('92')
  await tap('padSave')
  await page.reload()
  await tap('guide')
  assert.equal(await page.inputValue('#adsSpeed'), '65')
  await tap('editTouch')
  const fire = await pad('FIRE').boundingBox()
  const fire2 = await pad('FIRE2').boundingBox()
  assert.deepEqual(fire2, { x: 480, y: 200, width: 92, height: 92 })
  assert.deepEqual(fire, { x: 118, y: 130, width: 104, height: 104 })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(() => document.querySelector('#padMode').textContent === 'portrait')
  assert.equal((await pad('FIRE').boundingBox()).width, 60)
  assert.equal((await pad('FIRE2').boundingBox()).width, 54)
  await tap('padFlip')
  assert.ok((await pad('FIRE2').boundingBox()).x < 100)
  assert.ok((await pad('MOVE').boundingBox()).x < 100)
  await tap('padSave')
  await page.setViewportSize(landscape)
  await tap('editTouch')
  await page.waitForFunction(() => document.querySelector('#padMode').textContent === 'landscape')
  await tap('padReset')
  assert.equal((await pad('FIRE').boundingBox()).width, 60)
  await tap('padCancel')
  await tap('close')
  await tap('deploy')
  await page.evaluate(() => {
    const hud = document.querySelector('#hud').getContext('2d')
    const draw = hud.fillText.bind(hud)
    window.messages = new Set()
    window.ammo = 30
    hud.fillText = (label, ...args) => {
      if (/^([12][0-9]|30)$/.test(label) && hud.font.includes('47px')) window.ammo = Number(label)
      window.messages.add(String(label))
      draw(label, ...args)
    }
  })
  await page.waitForFunction(() => window.messages.has('FIRE'))
  // Hold a look gesture until the reticle turns red on an enemy.
  await touch('touchStart', { id: 1, x: 360, y: 170 })
  await touch('touchMove', { id: 1, x: 352, y: 154 })
  await page.waitForFunction(
    () => {
      const hud = document.getElementById('hud')
      const [r, g, b] = hud.getContext('2d').getImageData(hud.width / 2, hud.height / 2, 1, 1).data
      return r > 240 && g < 90 && b < 90
    },
    null,
    { timeout: 7000 },
  )
  await page.waitForTimeout(400)
  assert.equal(
    await page.evaluate(
      () => window.messages.has('30') && !Array.from(window.messages).some((x) => /^2[0-9]$/.test(x)),
    ),
    true,
    'aiming must leave the magazine full',
  )
  await touch('touchEnd')
  const right = { id: 2, x: 526, y: 246 },
    left = { id: 1, x: 170, y: 182 }
  await touch('touchStart', right)
  await page.waitForFunction(() => window.ammo < 30)
  await touch('touchStart', right, left)
  await touch('touchEnd', right)
  const partial = await page.evaluate(() => window.ammo)
  await page.waitForFunction((before) => window.ammo < before, partial)
  await touch('touchEnd')
  await page.waitForTimeout(170)
  const released = await page.evaluate(() => window.ammo)
  await page.waitForTimeout(200)
  assert.equal(await page.evaluate(() => window.ammo), released)
  await touch('touchStart', { id: 1, x: 170, y: 182 }, { id: 2, x: 767, y: 243 })
  await touch('touchMove', { id: 1, x: 170, y: 182 }, { id: 2, x: 767, y: 195 })
  await page.waitForFunction((before) => window.messages.has('SPRINT') && window.ammo < before, released)
  await touch('touchEnd')
  await page.touchscreen.tap(804, 84)
  await tap('options')
  await tap('editTouch')
  assert.deepEqual(await pad('FIRE').boundingBox(), fire)
  assert.deepEqual(await pad('FIRE2').boundingBox(), fire2)
  await tap('padReset')
  await tap('padSave')
  await page.reload()
  await tap('guide')
  await tap('editTouch')
  assert.equal((await pad('FIRE').boundingBox()).width, 60)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(() => document.querySelector('#padMode').textContent === 'portrait')
  assert.ok((await pad('MOVE').boundingBox()).x < 100)
  assert.deepEqual(errors, [])
  console.log(
    'Touch layout, preference migration, dual manual fire, rotation, reset, cancel and sprint passed.',
  )
} finally {
  await browser.close()
}
