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
  await mobile.touchscreen.tap(804, 84)
  assert.equal(await mobile.textContent('h1'), 'PAUSED')
  await mobile.close()
  assert.deepEqual(errors, [])
  console.log('Offline loading, controls, preferences, aim + fire, pointer lock, pause and touch passed.')
} finally {
  await browser.close()
}
