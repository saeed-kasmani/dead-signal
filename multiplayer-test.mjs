import { layout as K } from './layout.mjs'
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
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
  ],
})
const pages = [],
  errors = []
const mobile = !!process.env.MOBILE
async function open(url) {
  const page = await browser.newPage({
    viewport: { width: 900, height: 550 },
    isMobile: mobile,
    hasTouch: mobile,
  })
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
    const media = navigator.mediaDevices
    const getAudio = media.getUserMedia.bind(media)
    media.getUserMedia = async (constraints) => {
      const stream = await getAudio(constraints)
      window.testMicTrack = stream.getAudioTracks()[0]
      return stream
    }
    const ctx = CanvasRenderingContext2D.prototype
    const draw = ctx.fillText
    const rotate = ctx.rotate,
      translate = ctx.translate
    ctx.translate = function (x, y) {
      if (this.canvas.id === 'hud') this.radar = x === 89 && y === 89
      return translate.call(this, x, y)
    }
    ctx.rotate = function (angle) {
      if (this.radar) window.yawError = Math.abs(Math.PI - Math.abs(angle))
      return rotate.call(this, angle)
    }
    window.hudText = new Set()
    ctx.fillText = function (text, ...args) {
      if (this.canvas.id === 'hud') window.hudText.add(String(text))
      return draw.call(this, text, ...args)
    }
  })
  if (process.env.CAMPAIGN)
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
  await page.goto(url)
  return page
}
const saw = (page, t) => page.waitForFunction((t) => window.hudText.has(t), t, { timeout: 45000 })
async function shot(page, name) {
  if (process.env.SHOTS) await page.screenshot({ path: '.tools/' + name + '.jpg' })
}
async function checkPhoneAim(guest) {
  // Nudge the guest off the host by ~3 degrees, keeping a finger down.
  const input = await guest.context().newCDPSession(guest)
  const touch = (type, x) =>
    input.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: x ? [{ x, y: 245, id: 1 }] : [],
    })
  await touch('touchStart', 370)
  await touch('touchMove', 379)
  await guest.waitForFunction(() => window.yawError > 0.02)
  await guest.waitForFunction(() => window.yawError < 0.009)
  await guest.waitForTimeout(800)
  assert.equal(await guest.evaluate(() => window.hudText.has('PLAYER DOWN')), false)
  await touch('touchEnd')
  console.log('Touch aim corrected a near miss against the opposing player without auto-firing.')
}
async function classic() {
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
  if (mobile) await checkPhoneAim(guest)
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
  await guest.waitForFunction(() => document.querySelector('#objective').textContent.includes('Frost Array'))
  if (process.env.FULL_ROOM) {
    for (const name of ['Charlie', 'Delta', 'Echo']) {
      const extra = await open(link)
      await extra.fill('#callsign', name)
      await extra.click('#connect')
      if (name === 'Echo') {
        await extra.waitForFunction(() => document.querySelector('#roomStatus').textContent.includes('full'))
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
}
async function deathmatch() {
  const host = await open(url)
  await host.click('#multiplayer')
  await host.fill('#callsign', 'Alpha')
  await host.selectOption('#rules', '3')
  await host.click('#connect')
  await host.waitForSelector('#invite')
  const link = await host.inputValue('#invite')
  const roster = ['Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel', 'India']
  for (const name of roster) {
    const p = await open(link)
    await p.fill('#callsign', name)
    await p.click('#connect')
    if (name === 'India') {
      await p.waitForFunction(() => document.getElementById('roomStatus').textContent.includes('full'))
      await p.click('#backRoom')
    } else await p.waitForSelector('#roster div')
  }
  const players = pages.slice(0, 8)
  for (const team of [0, 1]) assert.equal(await host.locator('#roster [data-team="' + team + '"]').count(), 4)
  console.log('Eight players, balanced teams and ninth player refused')
  const [, opponent, ally] = players
  for (const p of [host, opponent, ally]) {
    assert.equal(await p.evaluate(() => !!window.testMicTrack), false)
    await p.click('#mic')
    await p.waitForFunction(() => window.testMicTrack?.enabled)
  }
  const remoteAudio = (page) =>
    page.waitForFunction(
      () =>
        Array.from(document.querySelectorAll('audio[data-voice]')).some(
          (el) => el.currentTime > 0 && el.srcObject?.active,
        ),
      null,
      { timeout: 22000 },
    )
  await Promise.all([remoteAudio(host), remoteAudio(ally)])
  assert.equal(await opponent.locator('audio[data-voice]').count(), 0)
  await ally.click('#mic')
  assert.equal(await ally.evaluate(() => window.testMicTrack.enabled), false)
  await ally.click('#mic')
  await shot(host, 'tdm-room')
  console.log('Fake microphones, bidirectional team audio, isolation and mute passed')
  await host.click('#startMatch')
  await Promise.all(players.map((page, i) => saw(page, i % 2 ? 'YOU   /   VIPER' : 'YOU   /   ATLAS')))
  if (mobile) await checkPhoneAim(opponent)
  await opponent.keyboard.down('f')
  await saw(host, 'RESPAWNING IN 3')
  await opponent.keyboard.up('f')
  await host.keyboard.press('v')
  assert.equal(await host.evaluate(() => window.testMicTrack.enabled), false)
  await Promise.all(
    players.map(async (p) => {
      await p.keyboard.down('Tab')
      await p.waitForFunction(
        () =>
          document.querySelectorAll('#scores tbody tr').length === 8 &&
          document.querySelector('#scores [data-team="1"] tbody td:nth-child(2)').textContent === '1',
      )
      assert.equal(
        await p
          .locator('#scores [data-team="0"] tbody tr')
          .filter({ hasText: 'Alpha' })
          .locator('td:nth-child(3)')
          .textContent(),
        '1',
      )
      assert.equal(
        await p.locator('#scores [data-team="1"] tbody td:nth-child(4)').first().textContent(),
        '0',
      )
    }),
  )
  await shot(host, 'tdm-board')
  await Promise.all(players.map((p) => p.keyboard.up('Tab')))
  await shot(ally, 'tdm-game')
  console.log('Eight synchronized scoreboards and in-match mic mute passed')
  await host.keyboard.press('p')
  await host.click('#leave')
  await ally.waitForFunction(() => window.testMicTrack.readyState === 'ended')
  assert.equal(await host.evaluate(() => window.testMicTrack.readyState), 'ended')
  assert.deepEqual(errors, [])
  console.log('Microphones released after closing the room')
}
async function cooperativeCampaign() {
  const host = await open(url)
  await host.evaluate(() =>
    localStorage.setItem(
      'dead-signal.campaign.v1',
      JSON.stringify([0, 1, 2, 3, 4, 5, 6, 7, 8, 33, 34, 35, 36, 37, 38]),
    ),
  )
  await host.reload()
  await host.click('#campaign')
  await host.click('[data-series="3"]')
  await host.click('#hostEpisode')
  assert.equal(await host.inputValue('#rules'), '4')
  assert.equal(await host.inputValue('#roomEpisode'), '15')
  await host.click('#connect')
  await host.waitForSelector('#invite')
  const guest = await open(await host.inputValue('#invite'))
  await guest.click('#connect')
  await host.waitForSelector('#startMatch:enabled')
  await guest.waitForFunction(() =>
    document.querySelector('#objective').textContent.includes('Customs Check'),
  )
  await guest.selectOption('#roomKit', '2')
  await shot(host, 'campaign-host')
  await host.click('#startMatch')
  const squad = [host, guest]
  await Promise.all(squad.map((p) => saw(p, 'EP 01  /  CUSTOMS CHECK')))
  // Guest drives the car from the insertion point. The host sees the same
  // seat and moved collider, and cannot take the car from the driver.
  await host.evaluate(() => {
    const car = K.COVER + 5 * 196
    for (let i = 0; i < 2; i++) {
      const p = K.PLAYERS + i * K.PLAYER_SIZE
      state[p] = state[car] + (i ? 1.82 : -1.82)
      state[p + 1] = state[car + 1]
      state[p + K.SHIELD] = 25
    }
  })
  await guest.waitForFunction(() => state[K.NEARBY + 1] === 196)
  await guest.keyboard.press('e')
  await Promise.all(squad.map((p) => p.waitForFunction(() => state[K.SEAT + 1] === 196)))
  await host.keyboard.press('e')
  await guest.keyboard.down('w')
  await Promise.all(squad.map((p) => p.waitForFunction(() => state[K.COVER + 5 * 196 + 1] < 110)))
  await guest.keyboard.up('w')
  await guest.keyboard.press('e')
  await Promise.all(squad.map((p) => p.waitForFunction(() => state[K.SEAT + 1] === 0 && state[K.SEAT] === 0)))
  console.log('Guest driving, exclusive seats and synchronized parking passed')
  await guest.keyboard.press('g')
  await Promise.all(squad.map((p) => p.waitForFunction(() => state[K.RECHARGE + 1] > 28)))
  await shot(guest, 'campaign-guest')
  const step = async (index) =>
    Promise.all(squad.map((p) => p.waitForFunction((index) => state[K.TASK_INDEX] === index, index)))
  // Move individual characters to the objectives on the authoritative host.
  // Use real timers and snapshots and let the simulation decide victory.
  const move = (player, target) =>
    host.evaluate(
      ({ player, target }) => {
        const p = K.PLAYERS + player * K.PLAYER_SIZE
        state[p] = state[target]
        state[p + 1] = state[target + 1]
        state[p + K.SHIELD] = 20
      },
      { player, target },
    )
  await move(1, K.POINTS)
  await guest.waitForFunction(() => state[K.TASK_VALUE] > 0.3)
  await step(1)
  await move(0, K.POINTS + 6)
  await step(2)
  await host.evaluate(() => (state[K.CAMERAS + 2 * K.CAMERA_SIZE + 2] = 0))
  await step(3)
  await move(0, K.POINTS + 18)
  await host.waitForTimeout(400)
  assert.equal(await host.evaluate(() => state[K.END]), 0)
  await move(1, K.POINTS + 18)
  await Promise.all(
    squad.map((p) => p.waitForFunction(() => state[K.STAGE] === 1 && state[K.TASK_INDEX] === 0)),
  )
  assert.equal(await host.evaluate(() => localStorage.getItem('dead-signal.squad.v21.15')), '1')
  // Save with the guest at the wheel, then restore the same seat.
  await host.evaluate(() => {
    const p = K.PLAYERS + K.PLAYER_SIZE
    state[p] = state[K.COVER + 197 * 5] - 1.95
    state[p + 1] = state[K.COVER + 197 * 5 + 1]
  })
  await guest.waitForFunction(() => state[K.NEARBY + 1] === 197)
  await guest.keyboard.press('e')
  await Promise.all(squad.map((p) => p.waitForFunction(() => state[K.SEAT + 1] === 197)))
  // Save a specific room state, lose the stage and reload it in the lobby.
  await host.evaluate(() => {
    state[K.CAMERAS + 2] = 0
    state[K.RECHARGE + 1] = 27
    state[K.PLAYERS + K.MAG] = 19
    state[K.PLAYERS + K.PLAYER_SIZE + K.MAG] = 21
  })
  await host.keyboard.press('p')
  await host.click('#saveRun')
  assert.match(await host.textContent('#saveRun'), /saved/i)
  await host.click('#deploy')
  await host.evaluate(() => {
    for (let i = 0; i < 2; i++) state[K.PLAYERS + i * K.PLAYER_SIZE + K.HP] = 0
  })
  await Promise.all(squad.map((p) => p.waitForSelector('#rooms[open]')))
  await host.click('#startMatch')
  await Promise.all(
    squad.map((p, i) =>
      p.waitForFunction(
        (m) =>
          state[K.STAGE] === 1 &&
          state[K.SEAT + 1] === 197 &&
          state[K.MAG] === m &&
          state[K.RECHARGE + 1] > 15 &&
          state[K.HP] > 0 &&
          state[K.CAMERAS + 2] === 0,
        i ? 21 : 19,
      ),
    ),
  )
  await guest.keyboard.press('e')
  await Promise.all(squad.map((p) => p.waitForFunction(() => state[K.SEAT + 1] === 0)))
  console.log('Squad save restored the guest driver')
  // The customs bay allows one teammate on each pressure plate.
  await host.evaluate(() => {
    state[K.TASK_INDEX] = 1
    state[K.TASK_VALUE] = 0
  })
  await move(0, K.POINTS + 6)
  await Promise.all(squad.map((p) => p.waitForFunction(() => state[K.PAD_A] > 0)))
  await move(1, K.POINTS + 10)
  await step(2)
  // Simulate completing the intervening stages, then extract as a team.
  await host.evaluate(() => {
    state[K.STAGE] = K.STAGES - 1
    state[K.TASK_INDEX] = 3
    state[K.TASKS + 9] = K.TEAM_UP
    state[K.POINTS + 21] = 0
  })
  await move(0, K.POINTS + 18)
  await move(1, K.POINTS + 18)
  for (const p of squad) {
    await p.waitForSelector('#rooms[open]')
    await p.waitForFunction(() =>
      JSON.parse(localStorage.getItem('dead-signal.campaign.v1') || '[]').includes(9),
    )
    assert.match(await p.innerText('#objective'), /Blind Channel/)
  }
  assert.equal(await host.inputValue('#roomEpisode'), '16')
  await host.click('#startMatch')
  await Promise.all(squad.map((p) => saw(p, 'EP 02  /  BLIND CHANNEL')))
  await host.evaluate(() => {
    for (let i = 0; i < 2; i++) state[K.PLAYERS + i * K.PLAYER_SIZE + K.HP] = 0
  })
  for (const p of squad) {
    await p.waitForSelector('#rooms[open]')
    assert.deepEqual(
      await p.evaluate(() => JSON.parse(localStorage.getItem('dead-signal.campaign.v1'))),
      p === host ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 33, 34, 35, 36, 37, 38, 9] : [9],
    )
  }
  await host.click('#backRoom')
  for (const p of squad) {
    await p.goto(url)
    await p.reload()
    await p.click('#campaign')
    if (p === guest) {
      assert.ok(await p.isDisabled('[data-series="3"]'))
      continue
    }
    await p.click('[data-series="3"]')
    assert.equal(await p.getAttribute('[data-episode="16"]', 'aria-pressed'), 'true')
  }
  assert.deepEqual(errors, [])
  console.log(
    'Shared objectives, guest interaction, team extraction, saved credit, next mission and defeat passed.',
  )
}
try {
  if (process.env.CAMPAIGN) await cooperativeCampaign()
  else if (process.env.TDM) await deathmatch()
  else await classic()
} catch (e) {
  for (const p of pages.slice(0, 3)) {
    console.log(
      await p.evaluate(() => [
        document.querySelector('#roomStatus').textContent,
        document.querySelector('#brief').textContent,
        document.querySelector('#voiceState').textContent,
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
