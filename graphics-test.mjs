import { chromium } from 'playwright'
import { layout as K } from './layout.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { preferences } from './src/graphics.js'

assert.deepEqual(
  preferences({ quality: 8, shadows: -1, fps: 1, resolution: 102, adaptive: 'no' }, true),
  preferences(null, true),
)
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const errors = []
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 3,
  })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (msg) => {
    if (msg.type() === 'error' && !msg.text().includes('Failed to load resource')) errors.push(msg.text())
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
    // Observe actual shadow passes without changing renderer behavior.
    window.maps = new Set()
    const gl = WebGL2RenderingContext.prototype
    const viewport = gl.viewport
    gl.viewport = function (x, y, w, h) {
      if (
        w === h &&
        w >= 512 &&
        this.getParameter(this.FRAMEBUFFER_BINDING) &&
        !this.getFramebufferAttachmentParameter(
          this.FRAMEBUFFER,
          this.COLOR_ATTACHMENT0,
          this.FRAMEBUFFER_ATTACHMENT_TEXTURE_CUBE_MAP_FACE,
        )
      )
        maps.add(w)
      return viewport.call(this, x, y, w, h)
    }
  }, K)
  await p.goto(process.env.GAME_URL || pathToFileURL('index.html').href)
  const open = async () => {
    await p.tap('#options')
    await p.tap('#graphicsButton')
  }
  const choose = (i) => p.tap('[data-quality="' + i + '"]')
  const val = (id) => p.inputValue('#' + id)
  const checkFit = async () =>
    assert.ok(
      await p.evaluate(() => {
        const d = document.getElementById('graphics')
        return d.scrollWidth <= d.clientWidth && d.scrollHeight <= d.clientHeight
      }),
    )
  const save = async () => {
    await p.tap('#graphicsSave')
    await p.tap('#close')
  }
  const resume = async () => {
    const then = await p.evaluate(() => {
      maps.clear()
      return state[K.ELAPSED]
    })
    await p.tap('#deploy')
    await p.waitForFunction((t) => state[K.ELAPSED] > t + 0.1, then)
    await p.evaluate(() => {
      state[K.INVULN] = 300
    })
  }
  const pause = async () => {
    await p.keyboard.press('p')
    await open()
  }
  const stats = () =>
    p.evaluate(() => [world.width, world.height, state[K.FRAME_LIMIT], state[K.FIXED_RESOLUTION], ...maps])
  await open()
  assert.equal(await val('resolution'), '60')
  assert.equal(await val('fpsLimit'), '60')
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [390, 844],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height })
    await checkFit()
  }
  await p.selectOption('#fpsLimit', '30')
  for (const [i, res] of [50, 60, 80, 100].entries()) {
    await choose(i)
    assert.equal(await val('resolution'), String(res))
    assert.equal(await val('shadows'), String(i ? i + 1 : 0))
    assert.equal(await p.isChecked('#adaptive'), i !== 3)
    assert.equal(await val('fpsLimit'), '30')
  }
  await choose(0)
  await p.tap('#adaptive')
  await p.fill('#resolution', '70')
  const size = async () => (await p.textContent('#bufferSize')).split(' × ').map(Number)
  const target = await size()
  assert.ok(target[0] * target[1] <= 1920 * 1080 * 0.7 * 0.7)
  await save()
  await p.reload()
  await open()
  assert.equal(await val('resolution'), '70')
  assert.equal(await val('fpsLimit'), '30')
  assert.equal(await p.isChecked('#adaptive'), false)
  await p.tap('#graphicsReset')
  assert.equal(await val('resolution'), '60')
  await p.tap('#graphicsBack')
  await p.tap('#close')
  await resume()
  assert.deepEqual(await stats(), [...target, 30, 1])
  await pause()
  await choose(3)
  await p.selectOption('#fpsLimit', '45')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForFunction(() => parseInt(document.getElementById('bufferSize').textContent) < 1000)
  const portrait = await size()
  await save()
  await resume()
  const ultra = await stats()
  assert.deepEqual(ultra.slice(0, 4), [...portrait, 45, 1])
  assert.ok(ultra.slice(4).includes(2048), JSON.stringify(ultra))
  await pause()
  await p.selectOption('#shadows', '1')
  await p.selectOption('#fpsLimit', '0')
  await save()
  await resume()
  assert.deepEqual(await stats(), [...portrait, 0, 1, 512])
  await pause()
  await p.selectOption('#shadows', '0')
  await save()
  await resume()
  assert.deepEqual(await stats(), [...portrait, 0, 1])
  assert.deepEqual(errors, [])
  console.log(
    'Touch presets, rotation, cancel, persistence, frame limits, pixel dimensions and shadow passes verified.',
  )
} finally {
  await browser.close()
}
