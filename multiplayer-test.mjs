import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
const server = createServer((req, res) => {
  res.setHeader('Content-Type', 'text/html')
  res.end(readFileSync('index.html'))
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const url = process.env.GAME_URL || 'http://127.0.0.1:' + server.address().port + '/'
const browser = await chromium.launch({
  channel: 'chrome',
  args: [
    '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
  ],
})
const pages = [],
  errors = []
async function open(url) {
  const page = await browser.newPage({ viewport: { width: 900, height: 550 } })
  pages.push(page)
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 160))
  })
  // Read the strings painted on the actual game HUD.
  await page.addInitScript(() => {
    const ctx = CanvasRenderingContext2D.prototype
    const draw = ctx.fillText
    window.hudText = new Set()
    ctx.fillText = function (text, ...args) {
      if (this.canvas.id === 'hud') window.hudText.add(String(text))
      return draw.call(this, text, ...args)
    }
  })
  await page.goto(url)
  return page
}
const saw = (page, t) => page.waitForFunction((t) => window.hudText.has(t), t, { timeout: 45000 })
async function shot(page, name) {
  if (process.env.SHOTS) await page.screenshot({ path: '.tools/' + name + '.jpg' })
}
try {
  const host = await open(url)
  await shot(host, 'menump')
  await host.click('#multiplayer')
  await host.fill('#callsign', 'Alpha')
  await host.click('#connect')
  await host.waitForSelector('#invite')
  const link = await host.inputValue('#invite')
  assert.ok(link.startsWith(url + '#room='))
  const guest = await open(link)
  await guest.fill('#callsign', 'Bravo')
  await guest.click('#connect')
  await guest.waitForSelector('#roster div')
  await host.waitForSelector('#startMatch:enabled')
  await shot(host, 'lobby')
  console.log('Two independent browsers joined via invite')
  await host.click('#startMatch')
  await Promise.all([saw(host, 'BRAVO'), saw(guest, 'ALPHA')])
  await guest.keyboard.down('f')
  await saw(host, 'RESPAWNING IN 3')
  await guest.keyboard.up('f')
  await saw(guest, '1 K')
  await shot(host, 'dead')
  await shot(guest, 'vs')
  console.log('Versus hit, respawn countdown and score synchronized')
  await guest.keyboard.press('p')
  await guest.click('#leave')
  await host.waitForSelector('#rooms[open]')
  await host.selectOption('#rules', '2')
  await host.selectOption('#arena', '2')
  await guest.goto(link)
  await guest.click('#connect')
  await host.waitForSelector('#startMatch:enabled')
  await guest.waitForFunction(() =>
    document.querySelector('#objective').textContent.includes('Frost Array'),
  )
  if (process.env.FULL_ROOM) {
    for (const name of ['Charlie', 'Delta', 'Echo']) {
      const extra = await open(link)
      await extra.fill('#callsign', name)
      await extra.click('#connect')
      if (name === 'Echo') {
        await extra.waitForFunction(() =>
          document.querySelector('#roomStatus').textContent.includes('full'),
        )
        await extra.click('#backRoom')
      } else await extra.waitForSelector('#roster div')
    }
    console.log('Four slots occupied and fifth player rejected')
  }
  await host.click('#startMatch')
  if (process.env.FULL_ROOM)
    await Promise.all(pages.slice(0, 4).map((page, i) => saw(page, i === 3 ? 'CHARLIE' : 'DELTA')))
  await Promise.all([saw(guest, 'WAVE  01 / 05'), saw(host, 'WAVE  01 / 05')])
  await guest.keyboard.press('3')
  await saw(guest, 'VX-9')
  await guest.keyboard.down('w')
  await saw(host, 'Bravo')
  await guest.keyboard.up('w')
  await shot(guest, 'team')
  console.log('Co-op wave and guest weapon change passed')
  await host.keyboard.press('p')
  await host.click('#leave')
  await guest.waitForFunction(() =>
    document.getElementById('roomStatus').textContent.includes('disconnected'),
  )
  assert.deepEqual(errors, [])
  console.log('Room shutdown passed')
} catch (e) {
  for (const p of pages) {
    console.log(
      await p.evaluate(() => [
        document.querySelector('#roomStatus').textContent,
        document.querySelector('#brief').textContent,
        Array.from(window.hudText).slice(-35),
      ]),
    )
    await shot(p, 'debug' + pages.indexOf(p))
  }
  throw e
} finally {
  await browser.close()
  server.close()
}
