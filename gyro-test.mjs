import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    window.requests = 0
    window.permission = 'granted'
    DeviceMotionEvent.requestPermission = async () => {
      window.requests++
      return window.permission
    }
    Object.defineProperty(screen.orientation, 'angle', { get: () => window.orientationForTest ?? 0 })
    // Read the actual view direction from the player-relative radar.
    const proto = CanvasRenderingContext2D.prototype
    const rotate = proto.rotate,
      translate = proto.translate
    proto.translate = function (x, y) {
      if (this.canvas.id === 'hud') this.radar = x === 89 && y === 89
      return translate.call(this, x, y)
    }
    proto.rotate = function (angle) {
      if (this.radar) {
        window.heading = -angle
        window.draws = (window.draws || 0) + 1
      }
      return rotate.call(this, angle)
    }
    let time = 0
    window.tilt = (orientation = 0, beta = 0, gamma = -30) => {
      window.orientationForTest = orientation
      for (let i = 0; i < 11; i++) {
        const event = new DeviceMotionEvent('devicemotion', {
          rotationRate: { alpha: 0, beta, gamma },
          interval: 16,
        })
        Object.defineProperty(event, 'timeStamp', { value: (time += 16) })
        window.dispatchEvent(event)
      }
    }
  })
  await page.goto(process.env.GAME_URL || pathToFileURL('index.html').href)
  const tap = (id) => page.tap('#' + id)
  const next = async () => {
    const last = await page.evaluate(() => window.draws || 0)
    await page.waitForFunction((last) => window.draws > last, last)
    return page.evaluate(() => window.heading)
  }
  await tap('options')
  assert.equal(await page.isChecked('#gyro'), false)
  assert.equal(await page.evaluate(() => window.requests), 0)
  await page.evaluate(() => (window.permission = 'denied'))
  await tap('gyro')
  await page.waitForFunction(() => document.querySelector('#gyroStatus').textContent.includes('blocked'))
  assert.equal(await page.isChecked('#gyro'), false)
  await page.evaluate(() => (window.permission = 'granted'))
  await tap('gyro')
  await page.locator('#gyroSens').fill('150')
  await page.locator('#assistStrength').fill('75')
  await tap('aimAssist')
  await page.reload()
  await tap('options')
  assert.equal(await page.isChecked('#gyro'), true)
  assert.equal(await page.inputValue('#gyroSens'), '150')
  assert.equal(await page.inputValue('#assistStrength'), '75')
  assert.equal(await page.isChecked('#aimAssist'), false)
  await tap('close')
  await tap('guide')
  assert.equal(await page.isChecked('#aimAssist'), false)
  await tap('autoFire')
  await tap('close')
  await tap('deploy')
  assert.equal(await next(), 0)
  await page.evaluate(() => window.tilt())
  const yaw = await next()
  assert.ok(Math.abs(yaw - ((29.55 * 0.16 * Math.PI) / 180) * 1.5) < 0.001)
  await page.evaluate(() => window.tilt(90, 30, 0))
  assert.ok(Math.abs(await next()) < 0.001)
  await page.keyboard.press('p')
  await page.evaluate(() => window.tilt())
  await tap('options')
  await page.locator('#gyroSens').fill('75')
  await tap('close')
  await tap('deploy')
  assert.ok(Math.abs(await next()) < 0.001)
  await page.evaluate(() => window.tilt(270, 30, 0))
  assert.ok(Math.abs((await next()) - yaw / 2) < 0.001)
  await page.keyboard.press('p')
  await tap('options')
  await tap('gyro')
  await tap('close')
  await tap('deploy')
  const still = await next()
  await page.evaluate(() => window.tilt())
  assert.equal(await next(), still)
  assert.deepEqual(errors, [])
  console.log('Motion permission, saved settings, rotation, pause, sensitivity and disabling passed.')
} finally {
  await browser.close()
}
