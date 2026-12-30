import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
async function open(opts) {
  const page = await browser.newPage(opts)
  page.on('console', (msg) => {
    if (msg.type() === 'error' || /WebGL.*INVALID/.test(msg.text())) errors.push(msg.text().slice(0, 200))
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  await page.goto(pathToFileURL('index.html').href)
  await page.evaluate(() => document.fonts.ready)
  return page
}
try {
  const page = await open({ viewport: { width: 1280, height: 720 } })
  await page.click('#guide')
  assert.equal(await page.textContent('#panel h2'), 'Controls')
  assert.ok(await page.isVisible('#keys'))
  await page.click('#close')
  await page.click('#options')
  assert.equal(await page.textContent('#panel h2'), 'Settings')
  await page.selectOption('#level', '-1')
  await page.click('#close')
  await page.click('#volume')
  await page.reload()
  assert.equal(await page.getAttribute('#volume', 'aria-label'), 'Unmute')
  await page.click('#volume')
  await page.click('#deploy')
  await page.waitForFunction(() => document.pointerLockElement?.id === 'world')
  // Aim at the first scout, then use both mouse buttons simultaneously.
  await page.evaluate(() =>
    window.dispatchEvent(new MouseEvent('mousemove', { movementX: -21, movementY: -29 })),
  )
  await page.mouse.down({ button: 'right' })
  await page.mouse.down()
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('dead-signal.v1')).best >= 100, null, {
    timeout: 5000,
  })
  await page.mouse.up()
  await page.mouse.up({ button: 'right' })
  await page.keyboard.press('Digit2')
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(480)
  await page.keyboard.up('KeyW')
  await page.keyboard.press('KeyP')
  await page.waitForSelector('#menu:not([hidden])')
  assert.equal(await page.textContent('h1'), 'PAUSED')
  await page.click('#deploy')
  await page.waitForFunction(() => document.pointerLockElement?.id === 'world')
  await page.evaluate(() => document.exitPointerLock())
  await page.waitForSelector('#leave')
  await page.click('#leave')
  assert.equal(await page.textContent('h1'), 'DEAD SIGNAL')
  for (const [map, gun] of [
    [1, 3],
    [2, 4],
    [0, 2],
  ]) {
    await page.click('#kit')
    await page.click('[data-slot=map][value="' + map + '"]')
    await page.click('[data-slot=gun][value="' + gun + '"]')
    assert.equal(
      await page.locator('[data-slot=map][aria-pressed=true]').getAttribute('value'),
      String(map),
    )
    assert.equal(
      await page.locator('[data-slot=gun][aria-pressed=true]').getAttribute('value'),
      String(gun),
    )
    await page.click('#launch')
    await page.waitForFunction(() => document.pointerLockElement?.id === 'world')
    await page.mouse.down({ button: 'right' })
    await page.waitForTimeout(310)
    await page.mouse.click(640, 360)
    await page.mouse.up({ button: 'right' })
    await page.waitForTimeout(210)
    await page.keyboard.press('KeyR')
    await page.waitForTimeout(320)
    await page.keyboard.press('KeyQ')
    await page.waitForTimeout(370)
    await page.keyboard.press('KeyP')
    await page.click('#leave')
  }
  await page.reload()
  assert.equal(await page.textContent('#kitName'), 'VX-9')
  await page.close()
  const mobile = await open({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })
  await mobile.tap('#kit')
  await mobile.tap('[data-slot=map][value="1"]')
  await mobile.tap('[data-slot=gun][value="3"]')
  await mobile.tap('#launch')
  // Read the HUD's control centers, ammo counter and radar offset during a two-thumb gesture.
  await mobile.evaluate(() => {
    const hud = document.getElementById('hud').getContext('2d')
    const draw = hud.fillText.bind(hud)
    const translate = hud.translate.bind(hud)
    window.controlsTest = {}
    hud.fillText = (label, x, y, ...rest) => {
      const center = x * hud.getTransform().a
      if (label === 'MOVE') window.controlsTest.MOVE = center
      if (label === 'FIRE') window.controlsTest[center < innerWidth / 2 ? 'FIRE' : 'FIRE2'] = center
      if (label === '05') window.controlsTest.fired = true
      draw(label, x, y, ...rest)
    }
    hud.translate = (x, y) => {
      if (y < 0) window.controlsTest.playerZ = -y
      translate(x, y)
    }
  })
  await mobile.waitForFunction(
    () =>
      window.controlsTest.MOVE > 700 && window.controlsTest.FIRE < 140 && window.controlsTest.FIRE2 > 550,
  )
  const session = await mobile.context().newCDPSession(mobile)
  const touch = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const fire = { id: 1, x: 72, y: 279 }
  const move = { id: 2, x: 772, y: 279 }
  await touch('touchStart', [fire, move])
  await touch('touchMove', [fire, { ...move, y: move.y - 40 }])
  await mobile.waitForFunction(() => window.controlsTest.fired && window.controlsTest.playerZ < 11.8)
  await touch('touchEnd', [])
  await mobile.setViewportSize({ width: 390, height: 844 })
  await mobile.waitForFunction(() => window.controlsTest.MOVE < 390)
  assert.ok(await mobile.isHidden('#rotatePhone'))
  await mobile.touchscreen.tap(350, 127)
  await mobile.tap('#options')
  await mobile.selectOption('#phoneOrientation', 'landscape')
  await mobile.tap('#close')
  await mobile.tap('#deploy')
  await mobile.waitForSelector('#rotatePhone', { state: 'visible' })
  assert.match(await mobile.innerText('#rotatePhone'), /TURN YOUR PHONE/)
  await mobile.setViewportSize({ width: 844, height: 390 })
  await mobile.waitForFunction(() => window.controlsTest.MOVE > 700)
  await mobile.touchscreen.tap(804, 84)
  assert.equal(await mobile.textContent('h1'), 'PAUSED')
  await mobile.tap('#options')
  await mobile.selectOption('#phoneOrientation', 'portrait')
  await mobile.tap('#close')
  await mobile.tap('#deploy')
  await mobile.waitForSelector('#rotatePhone')
  await mobile.setViewportSize({ width: 390, height: 844 })
  await mobile.waitForSelector('#rotatePhone', { state: 'hidden' })
  await mobile.waitForFunction(() => window.controlsTest.MOVE < 390)
  await mobile.reload()
  await mobile.tap('#options')
  assert.equal(await mobile.inputValue('#phoneOrientation'), 'portrait')
  await mobile.tap('#close')
  await mobile.setViewportSize({ width: 844, height: 390 })
  await mobile.tap('#deploy')
  await mobile.tap('#playHere')
  assert.ok(await mobile.isHidden('#rotatePhone'))
  await mobile.close()
  assert.deepEqual(errors, [])
  console.log('Offline loading, controls, preferences, aim + fire, pointer lock, pause and touch passed.')
} finally {
  await browser.close()
}
