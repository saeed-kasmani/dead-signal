import { Peer } from 'peerjs'
import { guns, maps } from './catalog.js'
import { prediction, snapshot, view, applyFrame, slot, controls, feed } from './network.js'
const K = STATE_OFFSETS
const $ = (id) => document.getElementById(id)
const clean = (name) =>
  typeof name === 'string'
    ? name
        .replace(/[^\p{L}\p{N} _-]/gu, '')
        .trim()
        .slice(0, 16)
    : ''
const valid = (n, count) => Number.isInteger(n) && n >= 0 && n < count
const prefix = 'dead-signal-14-'
const code = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) => v.toString(16).padStart(2, '0')).join('')

export function rooms(s, cfg, save, ready, begin, home) {
  const panel = $('rooms')
  const links = new Set()
  const motion = prediction(s)
  let peer,
    invite,
    timeout,
    heartbeat,
    pending,
    me = 0,
    active = false,
    connected = false,
    ticks = 0
  let names = [],
    gunsById = [],
    mode,
    map,
    level
  const status = (msg) => ($('roomStatus').textContent = msg)
  const send = (c, data) => {
    if (c?.open)
      c.send(typeof data === 'string' || data instanceof ArrayBuffer ? data : JSON.stringify(data))
  }
  const broadcast = (msg) => {
    for (const l of links) if (l.id > 0) send(l.c, msg)
  }
  const players = () => names.filter(Boolean).length
  const description = () =>
    mode === 1
      ? 'Free for all. First to ' + K.GOAL + ' kills wins.'
      : 'Survive five waves together. Friendly fire is off.'
  for (const [id, items] of [
    ['arena', maps],
    ['roomGun', guns],
  ])
    items.forEach(({ name }, i) => $(id).add(new Option(name, i)))
  function rules() {
    mode = +$('rules').value
    map = +$('arena').value
    level = cfg.level
    $('objective').textContent = description()
    if (connected) sync()
  }
  $('arena').onchange = $('rules').onchange = rules
  function setup(msg = '') {
    $('roomTitle').textContent = invite ? 'ROOM INVITE' : 'MULTIPLAYER'
    $('setup').hidden = false
    $('hostRules').hidden = !!invite
    $('connect').hidden = false
    $('connect').disabled = false
    $('connect').textContent = invite ? 'Join room' : 'Create room'
    $('startMatch').hidden = $('lobby').hidden = true
    $('backRoom').textContent = 'Back'
    $('callsign').value = cfg.callsign || ''
    $('roomGun').value = cfg.gun
    $('arena').value = cfg.map
    rules()
    if (invite) $('objective').textContent = 'Join your friend’s lobby. The host chooses the map and mode.'
    status(msg)
    if (!panel.open) panel.showModal()
  }
  function lobby(msg = '') {
    connected = true
    clearTimeout(timeout)
    $('roomTitle').textContent = 'ROOM LOBBY'
    $('lobby').hidden = false
    $('hostRules').hidden = $('share').hidden = $('startMatch').hidden = !!me
    $('setup').hidden = $('connect').hidden = true
    $('startMatch').disabled = players() < 2
    $('backRoom').textContent = me ? 'Leave room' : 'Close room'
    $('objective').textContent =
      (me ? maps[map].name + ' / ' + (mode === 1 ? 'Versus' : 'Co-op') + ' · ' : '') + description()
    $('roster').replaceChildren()
    for (let i = 0; i < K.MAX_PLAYERS; i++) {
      const row = document.createElement('div'),
        tag = document.createElement('span')
      row.textContent = names[i] || 'Open slot'
      if (i === me) row.className = 'local'
      tag.textContent = names[i]
        ? [i === me ? 'YOU' : '', i === 0 ? 'HOST' : '', guns[gunsById[i]].name].filter(Boolean).join(' / ')
        : '—'
      row.append(tag)
      $('roster').append(row)
    }
    status(
      msg ||
        (me
          ? 'Waiting for the host to start.'
          : players() < 2
            ? 'Copy the link and invite a friend.'
            : 'Ready to start.'),
    )
    if (!panel.open) panel.showModal()
  }
  function sync(msg = '') {
    for (const l of links)
      if (l.id > 0) send(l.c, { type: 'room', id: l.id, names, gunsById, mode, map, level, msg })
    if (!active) lobby(msg)
  }
  function stop() {
    connected = active = false
    clearTimeout(timeout)
    clearInterval(heartbeat)
    const old = peer
    peer = null
    links.clear()
    old?.destroy()
    me = ticks = 0
    pending = null
    names = []
    gunsById = []
    panel.close()
    home()
  }
  function fail(message) {
    stop()
    setup(message)
  }
  function leave() {
    stop()
    invite = null
    if (location.hash.startsWith('#room='))
      history.replaceState(null, '', location.pathname + location.search)
  }
  $('backRoom').onclick = leave
  panel.oncancel = (e) => {
    e.preventDefault()
    leave()
  }
  $('multiplayer').onclick = () => setup()
  $('copy').onclick = async () => {
    const field = $('invite')
    field.select()
    try {
      await navigator.clipboard.writeText(field.value)
      status('Link copied. Send it to your friends.')
    } catch {
      status(document.execCommand('copy') ? 'Link copied.' : 'Link selected. Copy it to share.')
    }
  }
  function openInvite() {
    const match = /^#room=([a-f0-9]{32})$/.exec(location.hash)
    if (!match || peer) return
    invite = match[1]
    home()
    setup()
  }
  openInvite()
  addEventListener('hashchange', openInvite)
  addEventListener('pagehide', () => peer?.destroy())
  function finish(message) {
    if (!active) return
    active = false
    pending = null
    home()
    lobby(message)
  }
  function launch() {
    ticks = 0
    motion.clear()
    pending = null
    active = true
    panel.close()
    s.fill(0)
    s[K.ONLINE] = mode
    s[K.MAP_ID] = map
    s[K.LEVEL] = level
    for (const l of links) {
      l.input = null
      l.taps = {}
    }
    for (let i = 0; i < K.MAX_PLAYERS; i++)
      if (names[i]) {
        const p = slot(i)
        s[p + K.ACTIVE] = 1
        s[p + K.GUN] = gunsById[i]
        const yaw = mode === 2 ? 0 : [0, Math.PI, Math.PI / 2, -Math.PI / 2][i]
        s[p + K.AIM_X] = Math.sin(yaw)
        s[p + K.AIM_Z] = -Math.cos(yaw)
      }
    begin(me)
  }
  $('startMatch').onclick = () => {
    if (me || !connected || players() < 2 || active) return
    broadcast({ type: 'start' })
    launch()
  }
  function receive(l, data) {
    l.last = performance.now()
    if (data instanceof ArrayBuffer) {
      if (active && l.id !== undefined) {
        if (me) pending = data
        else controls(l, data)
      }
      return
    }
    if (typeof data !== 'string' || data.length > 1600) return
    let m
    try {
      m = JSON.parse(data)
    } catch {
      return
    }
    if (!m || typeof m !== 'object') return
    if (m.type === 'ping') return
    if (!me) {
      if (l.id !== undefined || m.type !== 'join') return
      const i = names.indexOf(null)
      if (active || i < 1) {
        send(l.c, { type: 'error', busy: active })
        setTimeout(() => l.c.close(), 500)
        return
      }
      l.id = i
      names[i] = clean(m.name) || 'Player ' + (i + 1)
      gunsById[i] = valid(m.gun, guns.length) ? m.gun : 0
      sync()
      return
    }
    if (m.type === 'error')
      return fail(m.busy ? 'Match in progress. Try again after the round.' : 'This room is full.')
    if (m.type === 'room') {
      if (
        !valid(m.id, K.MAX_PLAYERS) ||
        !m.id ||
        ![1, 2].includes(m.mode) ||
        !valid(m.map, maps.length) ||
        ![-1, 0, 1].includes(m.level) ||
        !Array.isArray(m.names) ||
        m.names.length !== K.MAX_PLAYERS ||
        !Array.isArray(m.gunsById) ||
        m.gunsById.length !== K.MAX_PLAYERS ||
        !m.gunsById.every((n) => valid(n, guns.length))
      )
        return fail('Incompatible room. Refresh the game.')
      me = m.id
      names = m.names.map(clean)
      mode = m.mode
      map = m.map
      level = m.level
      gunsById = m.gunsById
      if (!active) lobby(typeof m.msg === 'string' ? m.msg : '')
    } else if (m.type === 'start' && connected) launch()
  }
  function attach(c) {
    const l = { c, id: me ? 0 : undefined, last: performance.now(), taps: {} }
    links.add(l)
    const lost = () => {
      if (!links.delete(l)) return
      if (me) return fail('Host disconnected. Ask for a new link or retry.')
      if (l.id === undefined) return
      const msg = names[l.id] + ' left the room.'
      names[l.id] = null
      s[slot(l.id) + K.ACTIVE] = 0
      if (active && players() < 2) finish(msg)
      sync(msg)
    }
    c.on('open', () => {
      if (me) send(c, { type: 'join', name: cfg.callsign, gun: +$('roomGun').value })
    })
    c.on('data', (data) => {
      if (links.has(l)) receive(l, data)
    })
    c.on('error', lost)
    c.on('close', lost)
    l.drop = () => {
      lost()
      c.close()
    }
  }
  $('connect').onclick = async () => {
    $('connect').disabled = true
    status('Connecting…')
    cfg.callsign = clean($('callsign').value)
    save()
    await ready
    if (!panel.open || peer) return
    me = invite ? 1 : 0
    const token = invite || code()
    const id = prefix + token
    let client
    try {
      client = peer = new Peer(me ? undefined : id, { secure: true })
    } catch {
      return fail('WebRTC unavailable. Try another browser.')
    }
    timeout = setTimeout(() => fail('Could not connect. Check the link and try another network.'), 22000)
    client.on('open', () => {
      if (peer !== client) return
      if (connected) {
        if (!active && !me) lobby()
        return
      }
      if (me) {
        attach(client.connect(id, { serialization: 'raw', reliable: true }))
      } else {
        names = [cfg.callsign || 'Host', null, null, null]
        gunsById = [+$('roomGun').value, 0, 0, 0]
        const base =
          location.protocol === 'file:'
            ? 'https://saeed-kasmani.github.io/dead-signal/'
            : location.href.split('#')[0]
        $('invite').value = base + '#room=' + token
        lobby()
      }
      heartbeat = setInterval(() => {
        for (const l of links) {
          if (
            performance.now() - l.last > 20000 ||
            (l.id === undefined && performance.now() - l.last > 7000)
          )
            l.drop()
          else send(l.c, { type: 'ping' })
        }
      }, 2000)
    })
    client.on('connection', (c) => {
      if (peer !== client || me || links.size >= 8) {
        c.close()
        return
      }
      attach(c)
    })
    client.on('error', (e) => {
      if (peer !== client || (connected && !me && e.type === 'webrtc')) return
      if (!connected || client.destroyed)
        fail(
          e.type === 'peer-unavailable'
            ? 'Room unavailable. Check that the host is online.'
            : 'Connection failed. Check your network and retry.',
        )
    })
    client.on('disconnected', () => {
      if (peer === client && !client.destroyed && connected && !me) {
        status('Reconnecting to the room service…')
        try {
          client.reconnect()
        } catch {}
      }
    })
  }
  function tick(advance, predict) {
    if (!active) return
    ticks++
    if (!me) {
      for (const l of links) if (l.id > 0) feed(s, l)
      advance()
      if (ticks % 3 === 0 || s[K.END]) {
        const frame = snapshot(s)
        for (const l of links)
          if (l.id > 0 && (s[K.END] || l.c.dataChannel?.bufferedAmount < 65536)) send(l.c, frame)
      }
    } else {
      const link = links.values().next().value
      const packet = motion.sample(ticks)
      if (
        link &&
        (ticks % 2 === 0 || s[K.JUMP] || s[K.SELECT] || s[K.LOAD] || s[K.TRIGGER]) &&
        link.c.dataChannel?.bufferedAmount < 8192
      )
        send(link.c, packet)
      if (!pending) {
        predict()
        return false
      }
      const buffer = pending
      pending = null
      if (!applyFrame(s, me, buffer)) {
        fail('Incompatible match data. Refresh the game.')
        return false
      }
      motion.replay(me, predict)
    }
    return true
  }
  return {
    tick,
    leave,
    fail,
    get names() {
      return names
    },
    get active() {
      return active
    },
    get guest() {
      return me !== 0
    },
    result() {
      const winner = names[s[K.WINNER]]
      finish(
        mode === 1
          ? (winner || 'Player') +
              ' won · ' +
              names
                .map((name, i) => (name ? name + ' ' + s[slot(i) + K.KILLS] : ''))
                .filter(Boolean)
                .join(' / ')
          : (s[K.END] === 1 ? 'Area clear' : 'Squad down') +
              ' · Wave ' +
              s[K.WAVE] +
              ' / 5 · ' +
              s[K.SCORE] +
              ' points',
      )
    },
    prepare() {
      view(s, me)
    },
  }
}
