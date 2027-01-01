import { graphicsPanel } from './graphics.js'
import { checkpoint, restore, saveRun, clearRun } from './checkpoints.js'
import { phoneOrientation } from './landscape-mode.js'
import { campaign } from './campaign.js'
import { episodes, series, describe, setupEpisode, phase } from './missions.js'
import { gyroscope } from './gyro.js'
import { touchLayout } from './touch.js'
import { rooms } from './rooms.js'
import { slot } from './network.js'
import { infantryReady } from './infantry.js'
import { loadout } from './loadout.js'
import { guns, locations as maps } from './catalog.js'
import { createScene } from './scene.js'
import { hud, pad } from './hud.js'
import { audio } from './sound.js'
import binary from '../assets/arena.wasm'
import art from '../assets/relay.png'
import anton from '@fontsource/anton/files/anton-latin-400-normal.woff2'
import barlow from '@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2'
import plex from '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2'
const $ = (id) => document.getElementById(id)
const K = STATE_OFFSETS
for (let [family, url, weight] of [
  ['Anton', anton, '400'],
  ['Barlow', barlow, '700'],
  ['Plex', plex, '400'],
]) {
  const font = new FontFace(family, 'url(' + url + ')', { weight })
  document.fonts.add(font)
  font.load()
}
$('art').style.backgroundImage = 'url(' + art + ')'
const wasm = new WebAssembly.Instance(new WebAssembly.Module(binary)).exports
const ptr = wasm.blood_alloc(K.STATE_SIZE * 8, 8)
const s = new Float64Array(wasm.memory.buffer, ptr, K.STATE_SIZE)
// A soldier must never be rendered or allowed to fire before the
// skinned mesh and its embedded textures are ready.
$('campaign').disabled = $('deploy').disabled = $('launch').disabled = true
infantryReady
  .then(() => {
    $('campaign').disabled = $('deploy').disabled = $('launch').disabled = false
  })
  .catch((error) => {
    $('error').hidden = false
    $('error').textContent = 'Could not load soldier model. ' + error.message
  })
const canvas = $('world'),
  menu = $('menu'),
  layer = hud($('hud'), s)
let cfg = {
  map: 0,
  gun: 0,
  level: 0,
  fieldKit: 1,
  sens: 100,
  autoSprint: true,
  aimAssist: true,
  assistStrength: 50,
  gyro: false,
  gyroSens: 100,
  adsSpeed: 80,
  fov: 71,
  gain: 55,
  motion: true,
  blood: true,
  invert: false,
  mute: false,
  best: 0,
}
const key = 'dead-signal.v1'
try {
  Object.assign(cfg, JSON.parse(localStorage.getItem(key)))
  if ('autoFire' in cfg) {
    delete cfg.autoFire
    save()
  }
} catch {}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(cfg))
  } catch {}
}
const sound = audio(cfg)
let mode = 'home',
  scene = null,
  yaw = 0,
  pitch = 0,
  prev = 0,
  acc = 0,
  panel = false
let keys = new Set(),
  trigger = false,
  aim = false,
  pressed = false,
  drag = false
const coarse = matchMedia('(pointer:coarse)').matches
const graphics = graphicsPanel(cfg, coarse, save)
const touch = coarse ? touchLayout() : null
const orientation = coarse ? phoneOrientation() : null
const wrongOrientation = () => orientation?.blocked()
function resetInput() {
  keys.clear()
  fingers.clear()
  if (touch) touch.stick = null
  joyX = joyY = 0
  trigger = pressed = aim = drag = false
}
const fingers = new Map()
let lastTilt = -Infinity,
  finishDelay = 0
function aimFriction() {
  return cfg.aimAssist && s[K.ON_TARGET] ? 1 - cfg.assistStrength * 0.007 : 1
}
const gyro = coarse
  ? gyroscope(cfg, save, (dx, dy) => {
      if (mode !== 'live' || seatIndex() || wrongOrientation() || document.hidden || s[K.HP] <= 0 || s[K.END])
        return
      const gain = aimFriction() * (aim ? ((1 - guns[s[K.GUN]].zoom) * cfg.adsSpeed) / 100 : 1)
      yaw += dx * gain
      pitch = Math.min(1.47, Math.max(-1.47, pitch + dy * gain * (cfg.invert ? -1 : 1)))
      lastTilt = performance.now()
    })
  : null
let joyX = 0,
  joyY = 0
function resize() {
  scene?.resize()
  layer.resize()
  const el = $('embers')
  el.width = innerWidth
  el.height = innerHeight
  touch?.resize()
  if (mode === 'live' && coarse) {
    resetInput()
    s[K.JUMP] = s[K.LOAD] = s[K.SELECT] = s[K.TRIGGER] = s[K.ADS] = 0
  }
}
resize()
addEventListener('resize', resize)
function action(id, name, title) {
  $(id).title = title
  $(id).setAttribute('aria-label', title)
  $(id)
    .querySelector('use')
    .setAttribute('href', '#' + name)
}
function volume() {
  action('volume', cfg.mute ? 'muted' : 'sound', cfg.mute ? 'Unmute' : 'Mute')
}
volume()
$('volume').onclick = () => {
  cfg.mute = !cfg.mute
  room.voice.volume()
  volume()
  save()
  sound.start()
  sound.click()
}
$('full').hidden = !document.fullscreenEnabled
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {}
}
document.addEventListener('fullscreenchange', () =>
  action(
    'full',
    document.fullscreenElement ? 'shrink' : 'expand',
    document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen',
  ),
)
for (const id of [
  'sens',
  'level',
  'fieldKit',
  'gain',
  'motion',
  'blood',
  'fov',
  'invert',
  'autoSprint',
  'aimAssist',
  'assistStrength',
  'gyroSens',
  'adsSpeed',
]) {
  const input = $(id),
    check = input.type === 'checkbox'
  if (check) input.checked = cfg[id]
  else input.value = cfg[id]
  function update() {
    cfg[id] = check ? input.checked : Number(input.value)
    if (input.type === 'range') input.nextElementSibling.textContent = cfg[id] + (id === 'fov' ? '°' : '%')
  }
  input.oninput = () => {
    update()
    save()
    if (id === 'fieldKit') kitHint()
    if (id === 'gain') {
      sound.start()
      sound.click()
    }
  }
  update()
}
function kitHint() {
  $('kitTip').textContent = ['', 'Mark threats · 26 m', 'Blind cameras · 18 s', 'Heal & resupply · 9 m'][
    cfg.fieldKit
  ]
}
kitHint()
const controls = coarse
  ? [
      ['Move / sprint', 'Drag / push up'],
      ['Aim / shoot', 'Drag / hold FIRE'],
      ['Zoom / steer', 'Tap / drag ADS'],
      ['Reload / switch', 'LOAD / SWAP'],
      ['Jump / crouch', 'JUMP / DUCK'],
      ['Drive / exit', 'Tap near vehicle'],
      ['Campaign kit', 'KIT'],
      ['Pause', 'II'],
    ]
  : [
      ['Move', 'W A S D'],
      ['Aim / fire', 'Mouse / Left click'],
      ['Zoom', 'Right click'],
      ['Sprint / jump / crouch', 'Shift / Space / C'],
      ['Reload', 'R'],
      ['Weapons', '1–5 / Q / Wheel'],
      ['Keyboard aim / fire', 'Arrows / F'],
      ['Online scores / mute mic', 'Tab / V'],
      ['Drive / exit · brake', 'E / Space'],
      ['Campaign kit', 'G'],
      ['Pause', 'Esc or P'],
    ]
for (const [name, button] of controls) {
  const row = document.createElement('div')
  row.textContent = name
  const k = document.createElement('kbd')
  k.textContent = button
  row.append(k)
  $('keys').append(row)
}
function showPanel(name) {
  panel = !!name
  menu.classList.toggle('sub', panel)
  $('home').hidden = panel
  const kit = name === 'Map & weapons'
  menu.classList.toggle('choosing', kit)
  $('panel').hidden = !panel || kit
  $('loadout').hidden = !kit
  $('keys').hidden = name !== 'Controls'
  $('phoneHelp').hidden = !coarse || name !== 'Controls'
  $('settings').hidden = name !== 'Settings'
  $('graphicsButton').hidden = name !== 'Settings'
  $('panel').scrollTop = 0
  $('phoneAim').hidden = !coarse || name !== 'Settings'
  if (coarse) {
    const assist = $('aimAssist').parentElement
    if (name === 'Settings') $('phoneAim').prepend(assist)
    else if (name === 'Controls') $('autoSprint').parentElement.after(assist)
  }
  $('level').disabled = mode === 'paused'
  document.querySelector('#panel h2').textContent = name
}
loadout(cfg, save)
let episode = null,
  nextSave = 30
const story = campaign(
  cfg,
  (selected, data) => {
    episode = selected
    play(data)
  },
  (id) => room.hostEpisode(id),
)
$('campaign').onclick = () => story.open()
$('kit').onclick = () => showPanel('Map & weapons')
$('done').onclick = () => showPanel('')
$('launch').onclick = () => {
  showPanel('')
  play()
}
$('guide').onclick = () => showPanel('Controls')
$('options').onclick = () => showPanel('Settings')
$('close').onclick = () => showPanel('')
function storeGame() {
  return episode && !room.guest && saveRun(episode, s, yaw, pitch, room.active ? room.names : null)
}
$('saveRun').onclick = () => {
  $('saveRun').textContent = storeGame() ? 'Game saved ✓' : 'Save failed · Check storage'
}
$('leave').onclick = () => {
  if (room.active) {
    if (episode && !room.guest) storeGame()
    room.leave()
  } else {
    if (
      mode === 'paused' &&
      episode &&
      !storeGame() &&
      $('saveRun').textContent !== 'Save unavailable · Leave again to exit'
    ) {
      $('saveRun').textContent = 'Save unavailable · Leave again to exit'
      return
    }
    screen('home')
  }
}
addEventListener('pagehide', () => {
  if (mode === 'live' || mode === 'paused') storeGame()
})
for (let b of document.querySelectorAll('button'))
  if (b.id !== 'volume')
    b.addEventListener('click', () => {
      sound.start()
      sound.click()
    })
function screen(next) {
  if (graphics.open) graphics.close()
  if (touch?.dialog.open) touch.dialog.close()
  if ($('itinerary').open) $('itinerary').close()
  if (story.dialog.open) story.dialog.close()
  if (next === 'home') episode = null
  $('drive').hidden = true
  sound.engine(0)
  sound.weather(false)
  mode = next
  showPanel('')
  resetInput()
  if (next === 'home') orientation?.release()
  if (document.pointerLockElement) document.exitPointerLock()
  menu.hidden = false
  const home = mode === 'home',
    pause = mode === 'paused'
  menu.classList.toggle('played', !home)
  $('saveRun').hidden = !(episode && pause && (!s[K.ONLINE] || !room.guest))
  $('saveRun').textContent = 'Save game'
  $('leave').hidden = home
  $('campaign').hidden = $('kit').hidden = $('multiplayer').hidden = !home
  menu.classList.toggle('mission', !!episode)
  const site = maps[episode?.biome ?? episode?.map ?? cfg.map]
  $('siteName').textContent = site.name.toUpperCase()
  $('siteNo').textContent = site.sector
  document.querySelector('#home .eyebrow').textContent = episode
    ? series[episode.map].name.toUpperCase() + ' / EP 0' + (episode.index + 1)
    : 'TACTICAL FPS'
  $('leave').lastChild.textContent =
    pause && room.active ? (room.guest ? 'Leave room' : 'Close room') : 'Main menu'
  document.querySelector('h1').innerHTML = home
    ? 'DEAD <b>SIGNAL</b>'
    : pause
      ? 'PAUSED'
      : mode === 'won'
        ? 'AREA <b>CLEAR</b>'
        : 'SIGNAL <b>LOST</b>'
  $('brief').textContent = home
    ? 'Follow the route, complete your mission and extract.'
    : pause
      ? 'Wave ' + s[K.WAVE] + ' of 5   /   ' + s[K.LEFT] + ' hostiles left'
      : 'Wave ' +
        s[K.WAVE] +
        '   /   ' +
        s[K.KILLS] +
        ' kills   /   ' +
        Math.round((100 * s[K.HITS]) / Math.max(1, s[K.SHOTS])) +
        '% accuracy   /   ' +
        s[K.SCORE] +
        ' pts'
  $('deploy').querySelector('span').textContent = home ? 'Survival' : pause ? 'Resume' : 'Play again'
  if (episode && !room.active) {
    const won = mode === 'won'
    if (won) clearRun(episode.id, false)
    const last = episode.index === series[episode.map].episodes.length - 1
    const info = won ? story.complete(episode) : describe(episode.goals[s[K.TASK_INDEX]], s[K.TASK_VALUE])
    if (!pause)
      document.querySelector('h1').innerHTML = won
        ? (last ? 'SERIES' : 'EPISODE') + ' <b>CLEAR</b>'
        : 'MISSION <b>FAILED</b>'
    $('brief').textContent =
      won && episode.ending
        ? episode.ending + '  ' + info
        : (episode.district ?? episode.chapter) +
          '  /  ' +
          (episode.stage + 1) +
          ' of ' +
          K.STAGES +
          '  /  ' +
          info +
          (pause && episode.dispatch ? '  ' + episode.dispatch + '  ' + episode.report : '')
    $('deploy').querySelector('span').textContent = pause
      ? 'Resume'
      : won
        ? last
          ? episode.map < series.length - 1
            ? 'Next series'
            : 'Campaign'
          : 'Next episode'
        : checkpoint(episode.id)
          ? 'Load checkpoint'
          : 'Retry episode'
    $('leave').lastChild.textContent = 'Main menu'
  }
  if (pause && room.active) {
    document.querySelector('h1').textContent = 'ONLINE'
    $('brief').textContent =
      episode && episode.goals[s[K.TASK_INDEX]]
        ? episode.name +
          ' / ' +
          describe(episode.goals[s[K.TASK_INDEX]], s[K.TASK_VALUE]) +
          (episode.dispatch ? '  ' + episode.dispatch + '  ' + episode.report : '')
        : 'Match in progress. Resume to take control.'
  }
  $('best').textContent = pad(cfg.best, 6)
}
screen('home')
const room = rooms(
  s,
  cfg,
  save,
  infantryReady,
  story,
  (id, mission) => {
    s[K.AI_SEED] = Math.floor(Math.random() * 2147483646) + 1
    wasm.step(ptr, s.length, 1)
    episode = mission
    room.prepare()
    yaw = Math.atan2(s[slot(s[K.SELF]) + K.AIM_X], -s[slot(s[K.SELF]) + K.AIM_Z])
    pitch = Math.asin(Math.max(-1, Math.min(1, s[slot(id) + K.AIM_Y])))
    layer.wave()
    play()
  },
  () => screen('home'),
)
function pause() {
  if (mode !== 'live' || finishDelay) return
  s[K.JUMP] = s[K.SELECT] = s[K.LOAD] = s[K.ADS] = s[K.TRIGGER] = 0
  room.showBoard(false)
  screen('paused')
}
function lock() {
  if (coarse || !canvas.requestPointerLock || document.pointerLockElement) return
  try {
    canvas.requestPointerLock()?.catch(() => {})
  } catch {}
}
$('turnMenu').onclick = () => pause()
function play(data = null, carry = null) {
  orientation?.request()
  $('error').hidden = true
  if (mode !== 'paused' && !room.active) {
    s.fill(0)
    s[K.AIM_Z] = -1
    s[K.LEVEL] = cfg.level
    s[K.MAP_ID] = cfg.map
    s[K.GUN] = cfg.gun
    if (episode) setupEpisode(s, K, episode)
    s[K.AI_SEED] = Math.floor(Math.random() * 2147483646) + 1
    wasm.step(ptr, s.length, 1)
    yaw = pitch = 0
    if (data) {
      restore(s, data)
      yaw = data.yaw
      pitch = data.pitch
    }
    if (carry) {
      for (const field of [K.GUN, K.KILLS, K.SCORE, K.SHOTS, K.HITS, K.LEVEL]) s[field] = carry[field]
    }
    nextSave = s[K.ELAPSED] + 30
    layer.wave()
  }
  try {
    if (
      scene &&
      (scene.hasCars !== !!s[K.PROPS + 196] ||
        scene.campaign !== !!s[K.TASK_COUNT] ||
        scene.map !== s[K.MAP_ID] ||
        scene.route !== s[K.ROUTE])
    ) {
      scene.dispose()
      scene = null
    }
    // Reset local frame history only. Keep gameplay and network state.
    s.fill(0, K.FRAME_TIME, K.FIXED_RESOLUTION + 1)
    s[K.FRAME_LIMIT] = cfg.graphics.fps
    s[K.FIXED_RESOLUTION] = Number(!cfg.graphics.adaptive)
    scene ??= createScene(canvas, s, cfg.graphics)
    scene.draw(0.25, yaw, pitch, cfg)
    if (episode && !room.active && !data && mode !== 'paused' && scene.routeInfo) {
      const point = scene.routeInfo
      yaw = Math.atan2(point.x - s[K.PX], s[K.PZ] - point.z)
      writeAim()
    }
  } catch (e) {
    if (mode === 'home') episode = null
    $('error').textContent = 'Could not start 3D rendering. Enable WebGL 2 in your browser. ' + e.message
    $('error').hidden = false
    if (room.active) room.fail('Could not render the match. Check WebGL 2 support.')
    console.error(e)
    return
  }
  lock()
  document.activeElement?.blur()
  room.showBoard(false)
  finishDelay = 0
  lastTilt = -Infinity
  gyro?.reset()
  orbit = freeLook = 0
  mode = 'live'
  sound.weather(true, s[K.INDOORS])
  menu.hidden = true
  acc = 0
  prev = performance.now()
}
$('deploy').onclick = () => {
  if (episode && mode === 'won') {
    const id = episode.id + 1
    const next = story.available(id) ? id : undefined
    screen('home')
    story.open(next)
  } else if (episode && mode === 'lost') {
    const data = checkpoint(episode.id)
    if (data) episode = phase(episode, data.stage, data.legacy)
    play(data)
  } else play()
}
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement) pause()
})
addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (mode === 'live' || mode === 'paused') storeGame()
    pause()
  }
})
addEventListener('keydown', (e) => {
  if ($('rooms').open || story.dialog.open || touch?.dialog.open || graphics.open) return
  if (room.active && mode === 'live' && e.code === 'Tab') {
    e.preventDefault()
    room.showBoard(true)
    return
  }
  if (room.active && e.code === 'KeyV' && !e.repeat && !e.metaKey && !e.ctrlKey) {
    room.voice.toggle()
    return
  }
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (panel) showPanel('')
    else if (mode === 'live') pause()
    else if (e.code === 'KeyP' && mode === 'paused' && !e.repeat) play()
    return
  }
  if (mode !== 'live') {
    if (e.code === 'Enter' && !panel && !e.repeat && document.activeElement === document.body)
      $(mode === 'home' ? 'campaign' : 'deploy').click()
    return
  }
  if (e.altKey || e.metaKey || e.ctrlKey) return
  e.preventDefault()
  keys.add(e.code)
  if (e.repeat) return
  if (e.code === 'KeyE') s[K.SELECT] = K.INTERACT
  if (e.code === 'KeyG' && episode) s[K.GEAR] = cfg.fieldKit
  if (e.code === 'KeyR') s[K.LOAD] = 1
  if (e.code === 'Space') s[K.JUMP] = 1
  if (/^Digit[1-5]$/.test(e.code)) s[K.SELECT] = +e.code.slice(-1)
  if (e.code === 'KeyQ') s[K.SELECT] = ((s[K.GUN] + 1) % guns.length) + 1
  if (e.code === 'KeyF') pressed = true
})
addEventListener('keyup', (e) => {
  if (e.code === 'Tab') room.showBoard(false)
  keys.delete(e.code)
})
canvas.addEventListener('wheel', (e) => {
  if (mode === 'live') s[K.SELECT] = ((s[K.GUN] + (e.deltaY < 0 ? guns.length - 1 : 1)) % guns.length) + 1
})
canvas.oncontextmenu = (e) => e.preventDefault()
const driveButton = $('drive')
driveButton.onclick = () => {
  if (mode === 'live') s[K.SELECT] = K.INTERACT
}
const seatIndex = () => s[K.SEAT + s[K.SELF]]
let freeLook = 0,
  orbit = 0
function drivingUI() {
  const seat = seatIndex(),
    near = seat || s[K.NEARBY + s[K.SELF]]
  driveButton.hidden = !near || s[K.HP] <= 0 || wrongOrientation()
  if (!driveButton.hidden) {
    const name = s[K.PROPS + near] === K.TRUCK ? 'truck' : 'car'
    const title = (coarse ? '' : 'E  /  ') + (seat ? 'Exit ' : 'Drive ') + name
    if (title !== driveButton.lastElementChild.textContent) driveButton.lastElementChild.textContent = title
  }
  const v = K.FLEET + seat * K.ENGINE
  sound.engine(seat ? s[K.PROPS + seat] : 0, s[v + 2], s[K.WALK])
}
function look(dx, dy) {
  if (seatIndex()) {
    if (dx || dy) {
      freeLook = 0.94
      orbit += dx * cfg.sens * 0.000024
      orbit = Math.atan2(Math.sin(orbit), Math.cos(orbit))
      pitch = Math.max(-0.6, Math.min(0.15, pitch - dy * 0.002))
    }
    return
  }
  let speed = cfg.sens * 0.000021 * (aim ? 1 - guns[s[K.GUN]].zoom * 1.08 : 1)
  yaw += dx * speed
  pitch = Math.min(1.47, Math.max(-1.47, pitch + dy * speed * (cfg.invert ? 1 : -1)))
}
addEventListener('mousemove', (e) => {
  if (mode === 'live' && (document.pointerLockElement || drag)) look(e.movementX, e.movementY)
})
canvas.onpointerdown = (e) => {
  if (mode !== 'live') return
  if (e.pointerType === 'touch' && touch) {
    const x = e.clientX,
      y = e.clientY
    const button = touch.hit(x, y, !!episode)
    const r = button.r
    let type = button.action ?? button.label
    if (seatIndex() && !['MOVE', 'FIRE', 'II'].includes(type)) type = 'LOOK'
    if (type === 'MOVE' && touch.stick) type = 'LOOK'
    const finger = { x, y, type, r, travel: Math.max(20, (r * 5) / 6), dx: 0, dy: 0 }
    fingers.set(e.pointerId, finger)
    if (type === 'MOVE') touch.stick = finger
    if (type === 'FIRE') trigger = pressed = true
    if (type === 'KIT' && episode) s[K.GEAR] = cfg.fieldKit
    if (type === 'LOAD') s[K.LOAD] = 1
    if (type === 'DUCK') {
      if (keys.has('KeyC')) keys.delete('KeyC')
      else keys.add('KeyC')
    }
    if (type === 'JUMP') {
      keys.delete('KeyC')
      s[K.JUMP] = 1
    }
    if (type === 'ADS') aim = !aim
    if (type === 'SWAP') s[K.SELECT] = ((s[K.GUN] + 1) % guns.length) + 1
    if (type === 'II') pause()
    return
  }
}
// Mouse button chords (aim + fire) send a mousedown for each button,
// but only the first button generates a pointerdown.
canvas.addEventListener('mousedown', (e) => {
  if (mode !== 'live' || e.sourceCapabilities?.firesTouchEvents || coarse) return
  if (!document.pointerLockElement) {
    drag = true
    lock()
  }
  if (e.button === 0) trigger = pressed = true
  if (e.button === 2) aim = true
})
canvas.onpointermove = (e) => {
  const f = fingers.get(e.pointerId)
  if (!f) return
  const dx = e.clientX - f.x,
    dy = e.clientY - f.y
  if (f.type === 'MOVE') {
    const length = Math.hypot(dx, dy)
    const power = Math.min(1, Math.max(0, (length - 4) / (f.travel - 4)))
    joyX = f.dx = (power * dx) / Math.max(1, length)
    joyY = -(f.dy = (power * dy) / Math.max(1, length))
  }
  if (f.type === 'LOOK' || f.type === 'FIRE' || f.type === 'ADS') {
    const gain = 2.4 * (aim ? cfg.adsSpeed / 100 : 1) * aimFriction()
    // Long swipes turn quickly, short movements keep fine aim.
    const flick = aim ? 1 : 1 + Math.min(0.65, Math.max(0, Math.abs(dx) - 4) * 0.036)
    look(dx * gain * flick, dy * gain * 0.8)
    f.x = e.clientX
    f.y = e.clientY
  }
}
function up(e) {
  const f = fingers.get(e.pointerId)
  if (f) {
    fingers.delete(e.pointerId)
    if (f.type === 'FIRE') trigger = Array.from(fingers.values()).some((other) => other.type === 'FIRE')
    if (f.type === 'MOVE') {
      joyX = joyY = 0
      touch.stick = null
    }
  }
}
addEventListener('mouseup', (e) => {
  if (coarse) return
  if (e.button === 0) trigger = false
  if (e.button === 2) aim = false
  drag = e.buttons !== 0
})
addEventListener('pointerup', up)
addEventListener('pointercancel', up)
let distanceWalked = 0,
  foot = 0.18
const remoteShots = new Uint32Array(K.MAX_PLAYERS)
function writeAim() {
  s[K.AIM_X] = Math.sin(yaw) * Math.cos(pitch)
  s[K.AIM_Y] = Math.sin(pitch)
  s[K.AIM_Z] = -Math.cos(yaw) * Math.cos(pitch)
}
function touchSight() {
  s[K.ON_TARGET] = 0
  if (mode !== 'live' || !cfg.aimAssist) return
  wasm.step(ptr, s.length, 3)
  if ((fingers.size || performance.now() - lastTilt < 180) && (s[K.GUIDE_X] || s[K.GUIDE_Z])) {
    const turn = Math.atan2(s[K.GUIDE_X], -s[K.GUIDE_Z]) - yaw
    const weight = ((aim ? 0.13 : 0.09) * cfg.assistStrength) / 50
    yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * weight
    pitch += (Math.asin(s[K.GUIDE_Y]) - pitch) * weight
    writeAim()
  }
}
function finishMatch() {
  if (room.active) room.result()
  else screen(s[K.END] === 1 ? 'won' : 'lost')
}
function step() {
  // Keep drawing the last lethal impact without advancing the finished match.
  if (finishDelay > 0) {
    finishDelay = Math.max(0, finishDelay - K.DT)
    if (!finishDelay) finishMatch()
    return
  }
  const held = (key) => Number(keys.has(key))
  look(13 * (held('ArrowRight') - held('ArrowLeft')), 10 * (held('ArrowDown') - held('ArrowUp')))
  writeAim()
  const driving = seatIndex()
  if (touch && !driving) touchSight()
  s[K.STRAFE] = held('KeyD') - held('KeyA') + joyX
  s[K.WALK] = held('KeyW') - held('KeyS') + joyY
  s[K.CROUCH] = held('KeyC')
  s[K.SPRINT] =
    held('ShiftLeft') || held('ShiftRight') || Number(cfg.autoSprint && joyY > 0.86 && !aim && !s[K.CROUCH])
  s[K.TRIGGER] = Number(trigger || pressed || keys.has('KeyF'))
  s[K.ADS] = +aim
  if (driving) {
    s[K.TRIGGER] = Number(!!s[K.TRIGGER] || held('Space'))
    s[K.CROUCH] = s[K.SPRINT] = s[K.ADS] = s[K.GEAR] = 0
  }
  const oldX = s[K.PX],
    oldZ = s[K.PZ]
  const shelter = s[K.INDOORS]
  const alert = s[K.ALARM],
    disabled = episode && [0, 1, 2, 3].map((i) => s[K.CAMERAS + i * K.CAMERA_SIZE + 2])
  const cooldown = s[K.RECHARGE + s[K.SELF]],
    panels = episode && Array.from(s.subarray(K.BOARDS, K.BOARDS + 4))
  const task = s[K.TASK_INDEX],
    detonated = s[K.BLAST_Z],
    prior = s[K.TASK_VALUE]
  const shots = s[K.SHOTS],
    hp = s[K.HP],
    wave = s[K.WAVE],
    reload = s[K.RELOAD]
  const advance = () => wasm.step(ptr, s.length, 0)
  const changed = room.active ? room.tick(advance, () => wasm.step(ptr, s.length, 2)) : (advance(), true)
  const seated = seatIndex()
  if (driving !== seated) {
    aim = trigger = pressed = false
    keys.delete('KeyC')
    pitch = orbit = freeLook = 0
    sound.door()
  }
  if (seated) {
    const v = K.FLEET + seated * K.ENGINE
    freeLook -= K.DT
    if (freeLook <= 0) {
      orbit *= 0.91
      pitch *= 0.91
    }
    yaw = Math.atan2(s[v], -s[v + 1]) + orbit
    writeAim()
    if (driving && s[K.SELECT] === K.INTERACT && !room.guest) layer.message('EXIT BLOCKED · MOVE VEHICLE')
  }
  pressed = false
  s[K.GEAR] = s[K.JUMP] = s[K.SELECT] = s[K.LOAD] = 0
  if (!changed) return
  if (episode) {
    const kind = episode.goals[task]?.[0]
    if (!detonated && s[K.BLAST_Z]) sound.detonate()
    if (task < s[K.TASK_INDEX]) {
      if (kind === 'LURE') sound.foghorn()
      if (s[K.SITE] === 12 && kind === 'ROOF') sound.bell()
    } else if (task === s[K.TASK_INDEX] && kind === 'KEYPAD' && s[K.TASK_VALUE] !== prior) {
      if (!s[K.TASK_VALUE]) layer.message('WRONG SWITCH · RESET')
      sound.click()
    }
  }
  if (episode && !room.active) {
    if (s[K.END] === 1 && episode.stage + 1 < K.STAGES) {
      const carry = s.slice(0, K.LEVEL + 1)
      episode = phase(episode, episode.stage + 1)
      resetInput()
      play(null, carry)
      layer.message(
        storeGame()
          ? 'STAGE SAVED  /  ' + episode.chapter.toUpperCase()
          : 'STAGE ' + (episode.stage + 1) + '  /  SAVE UNAVAILABLE',
      )
      return
    }
    if (!s[K.END] && (task !== s[K.TASK_INDEX] || s[K.ELAPSED] >= nextSave)) {
      if (s[K.HP] >= 35 || !checkpoint(episode.id)) storeGame()
      nextSave = s[K.ELAPSED] + 30
    }
  }
  if (episode && room.active && !room.guest && !s[K.END] && task !== s[K.TASK_INDEX] && s[K.HP] > 35)
    storeGame()
  if (episode && cooldown === 0 && s[K.RECHARGE + s[K.SELF]] > 0) {
    layer.message(['', 'SCAN SENT', 'JAMMER ON', 'SQUAD RESUPPLIED'][cfg.fieldKit])
    sound.pickup()
  }
  if (panels?.some((hp, i) => hp > 0 && !s[K.BOARDS + i])) {
    layer.message('SIDE ENTRY OPEN')
    sound.breach()
  }
  if (episode && !alert && s[K.ALARM]) sound.alarm()
  if (disabled?.some((hp, i) => hp > 0 && !s[K.CAMERAS + i * K.CAMERA_SIZE + 2]))
    layer.message('CAMERA DISABLED')
  if (room.active && mode !== 'live' && s[K.END]) {
    room.result()
    return
  }
  if (mode !== 'live') return
  let splash = false
  if (room.active) {
    for (let i = 0; i < K.MAX_PLAYERS; i++) {
      const p = slot(i)
      if (s[p + K.ACTIVE] && i !== s[K.SELF] && s[p + K.SHOTS] > remoteShots[i]) {
        const dx = s[p] - s[K.PX],
          dz = s[K.PZ] - s[p + K.PZ]
        if (cfg.blood && scene.hit(p)) splash = true
        sound.rifle(Math.sin(Math.atan2(dx, dz) - yaw), Math.hypot(dx, dz))
      }
      remoteShots[i] = s[p + K.SHOTS]
    }
  }
  if (shelter !== s[K.INDOORS]) sound.weather(true, s[K.INDOORS])
  if (!driving && !seated && s[K.VY] === 0) {
    distanceWalked += Math.hypot(s[K.PX] - oldX, s[K.PZ] - oldZ)
    if (distanceWalked > 1.76) {
      distanceWalked = 0
      foot = -foot
      sound.footfall(s[K.CROUCH] ? 0.24 : s[K.SPRINT] ? 0.86 : 0.55, foot)
    }
  }
  if (wave !== s[K.WAVE]) layer.wave()
  if (episode && task !== s[K.TASK_INDEX] && !s[K.END])
    layer.message(task > s[K.TASK_INDEX] ? 'TIME OUT · REARM' : 'OBJECTIVE COMPLETE')
  if (shots !== s[K.SHOTS]) {
    if (cfg.blood && scene.hit(0)) splash = true
    scene.fire()
    layer.shot()
    sound.shot(s[K.GUN], s[K.RESULT], s[s[K.TARGET] + 4] === K.SOLDIER)
  }
  if (!reload && s[K.RELOAD]) sound.reload(s[K.RELOAD_LENGTH])
  if (hp > s[K.HP]) sound.hurt()
  if (s[K.PICKUP]) {
    sound.pickup()
    layer.message(s[K.PICKUP] === 1 ? 'HEALTH RESTORED' : 'AMMO REFILL')
  }
  for (let i = 0; i < 32; i++) {
    const a = K.BOLTS + i * 8
    if (s[a + 6] > 4.98) {
      const dx = s[a] - s[K.PX],
        dz = s[K.PZ] - s[a + 2]
      const pan = Math.sin(Math.atan2(dx, dz) - yaw)
      if (s[K.ROUND_KIND + i]) sound.rifle(pan, Math.hypot(dx, dz))
      else sound.bolt(pan)
    }
  }
  if (!room.active && s[K.SCORE] > cfg.best) {
    cfg.best = s[K.SCORE]
    save()
  }
  if (s[K.END]) {
    if (splash) finishDelay = 0.45
    else finishMatch()
  }
}
const particles = Array.from({ length: 52 }, () => [Math.random(), Math.random(), Math.random()])
function embers(t) {
  const el = $('embers'),
    c = el.getContext('2d'),
    w = el.width,
    h = el.height
  c.clearRect(0, 0, w, h)
  for (const [a, b, r] of particles) {
    const x = ((a + t * 0.000025 * r) % 1) * w,
      y = h * (1 - ((b + t * 0.000041 * r) % 1) * 0.76)
    c.fillStyle = 'rgba(255,61,29,' + ((0.15 + 0.55 * r) * y) / h + ')'
    c.beginPath()
    c.ellipse(x, y, r * 3 + 0.5, 0.75, -0.65, 0, Math.PI * 2)
    c.fill()
  }
}
function simulating() {
  return (mode === 'live' && (!wrongOrientation() || room.active)) || (mode === 'paused' && room.active)
}
function frame(now) {
  requestAnimationFrame(frame)
  if (!simulating()) {
    if (mode === 'live') {
      prev = now
      return
    }
    if (now - prev > 40) {
      embers(now)
      prev = now
    }
    return
  }
  const elapsed = Math.max(0, (now - prev) / 1000)
  prev = now
  acc += Math.min(0.1, elapsed)
  while (acc >= K.DT && simulating()) {
    acc -= K.DT
    step()
  }
  if (mode !== 'live') return
  s[K.FRAME_TIME] = elapsed
  wasm.step(ptr, s.length, 4)
  const dt = s[K.DRAW_DT]
  if (!dt) return
  drivingUI()
  const camera = scene.draw(dt, yaw, pitch, cfg)
  layer.draw(
    dt,
    camera,
    yaw,
    touch,
    room.names,
    !coarse && !document.pointerLockElement && !drag,
    episode,
    scene.routeInfo,
    cfg.fieldKit,
  )
}
requestAnimationFrame(frame)
