import { squadStage, clearRun, checkpoint, restoreSquad } from './checkpoints.js'
import { episodes, series, describe, setupEpisode, phase } from './missions.js'
import { voiceChat } from './voice.js'
import { scoreboard, teamNames } from './scoreboard.js'
import { Peer } from 'peerjs'
import { guns, maps, locations } from './catalog.js'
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
const prefix = 'dead-signal-25-'
const code = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) => v.toString(16).padStart(2, '0')).join('')

export function rooms(s, cfg, save, ready, story, begin, home) {
  const panel = $('rooms')
  const links = new Set()
  const motion = prediction(s)
  const board = scoreboard(s)
  let teams = Array(K.MAX_PLAYERS).fill(0)
  const capacity = () => (mode === 3 ? K.MAX_PLAYERS : 4)
  const voice = voiceChat((enabled) => {
    if (me) send(links.values().next().value?.c, { type: 'voice', enabled })
    else routeVoice()
  }, cfg)
  function routeVoice() {
    const members = Array(K.MAX_PLAYERS).fill(null)
    if (voice.enabled) members[0] = peer.id
    for (const l of links) if (l.id > 0 && l.voice) members[l.id] = l.c.peer
    const channel = (id) => members.map((member, i) => (mode !== 3 || teams[i] === teams[id] ? member : null))
    voice.members(channel(0), 0)
    for (const l of links) if (l.id > 0) send(l.c, { type: 'channel', members: channel(l.id) })
  }
  function assignTeams() {
    const counts = [0, 0]
    teams = names.map((name, i) => {
      if (!name || mode !== 3) return 0
      const team = counts[0] <= counts[1] ? 0 : 1
      counts[team]++
      return team
    })
    for (const l of links)
      if (l.id > 0 && l.team !== teams[l.id]) {
        l.voice = false
        l.team = teams[l.id]
      }
  }
  function showBoard(visible) {
    if (!active) return
    board.show(visible)
    if (visible) board.render(names, me)
  }
  $('showScores').onclick = () => showBoard(!board.visible)
  function matchUI(playing) {
    $('showScores').hidden = !playing
    if (playing) {
      document.body.append($('voice'))
      $('showScores').textContent = matchMedia('(pointer:coarse)').matches ? 'Scores' : 'Tab / Scores'
    } else $('voiceDock').append($('voice'))
  }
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
    level,
    savedStage = 0,
    legacy = false,
    resuming = false,
    episodeId = -1,
    playingEpisode = null
  function episodeOptions(preferred) {
    $('roomEpisode').replaceChildren()
    series.forEach((group, index) => {
      const list = document.createElement('optgroup')
      list.label = group.name + ' · ' + locations[index].name
      episodes.forEach((ep, id) => {
        if (ep.map !== index) return
        const option = new Option('0' + (ep.index + 1) + ' · ' + ep.name, id)
        option.disabled = !story.available(id)
        list.append(option)
      })
      $('roomEpisode').append(list)
    })
    $('roomEpisode').value = episodes[preferred] && story.available(preferred) ? preferred : 0
  }
  const status = (msg) => ($('roomStatus').textContent = msg)
  const send = (c, data) => {
    if (c?.open) c.send(typeof data === 'string' || data instanceof ArrayBuffer ? data : JSON.stringify(data))
  }
  const broadcast = (msg) => {
    for (const l of links) if (l.id > 0) send(l.c, msg)
  }
  const players = () => names.filter(Boolean).length
  const description = () =>
    episodeId >= 0
      ? 'Campaign · 2–4 players · ' +
        phase(episodes[episodeId], savedStage, legacy).chapter +
        ' · ' +
        (phase(episodes[episodeId], savedStage, legacy).district ??
          locations[phase(episodes[episodeId], savedStage, legacy).biome ?? map].name) +
        ' / ' +
        episodes[episodeId].name +
        ' · ' +
        ['Recruit', 'Standard', 'Veteran'][level + 1] +
        (resuming ? ' · Saved game · Stage ' : ' · Stage ') +
        (savedStage + 1) +
        ' of ' +
        K.STAGES +
        ' · ' +
        phase(episodes[episodeId], savedStage, legacy)
          .goals.map((g) => describe(g))
          .join(' → ')
      : mode === 3
        ? 'Team deathmatch · 2–8 players · First team to ' + K.TEAM_GOAL + ' kills wins.'
        : mode === 1
          ? 'Free for all · 2–4 players · First to ' + K.GOAL + ' kills wins.'
          : 'Co-op · 2–4 players · Survive five waves together. Friendly fire is off.'
  for (const [id, items] of [
    ['arena', maps],
    ['roomGun', guns],
  ])
    items.forEach(({ name }, i) => $(id).add(new Option(name, i)))
  for (const option of $('fieldKit').options) $('roomKit').add(option.cloneNode(true))
  $('roomKit').onchange = () => {
    $('fieldKit').value = $('roomKit').value
    $('fieldKit').dispatchEvent(new Event('input'))
  }
  function rules() {
    const choice = +$('rules').value
    const next = choice === 4 ? 2 : choice
    if (connected && next !== 3 && names.slice(4).some(Boolean)) {
      $('rules').value = episodeId >= 0 ? 4 : mode
      status('Slots 5–8 must be empty to switch to a four-player mode.')
      return
    }
    if (connected && next !== mode) {
      voice.close(false)
      for (const l of links) l.voice = false
      board.reset()
    }
    mode = next
    episodeId = choice === 4 ? +$('roomEpisode').value : -1
    $('roomMap').hidden = episodeId >= 0
    $('missionPicker').hidden = episodeId < 0
    $('roomKit').value = cfg.fieldKit
    $('roomKitPicker').hidden = episodeId < 0 || !!invite
    map = episodeId >= 0 ? episodes[episodeId].map : +$('arena').value
    level = cfg.level
    savedStage = episodeId >= 0 ? squadStage(episodeId) : 0
    resuming = episodeId >= 0 && checkpoint(episodeId, true)?.stage === savedStage
    legacy = resuming && (checkpoint(episodeId, true)?.legacy ?? false)
    $('objective').textContent = description()
    if (connected) sync()
  }
  $('roomEpisode').onchange = $('arena').onchange = $('rules').onchange = rules
  function setup(msg = '', preferred = episodeId) {
    episodeOptions(preferred)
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
    $('roomKitPicker').hidden = episodeId < 0
    voice.scope(mode === 3 ? teamNames[teams[me]] : 'Room')
    $('lobby').hidden = false
    $('hostRules').hidden = $('share').hidden = $('startMatch').hidden = !!me
    $('setup').hidden = $('connect').hidden = true
    $('startMatch').disabled = players() < 2
    $('backRoom').textContent = me ? 'Leave room' : 'Close room'
    $('objective').textContent =
      (me && episodeId < 0
        ? maps[map].name +
          ' / ' +
          (mode === 3 ? teamNames[teams[me]] : mode === 1 ? 'Versus' : 'Co-op') +
          ' · '
        : '') + description()
    $('roster').replaceChildren()
    $('roster').classList.toggle('squads', mode === 3)
    for (let i = 0; i < capacity(); i++) {
      const row = document.createElement('div'),
        tag = document.createElement('span')
      row.textContent = names[i] || 'Open slot'
      if (i === me) row.className = 'local'
      if (names[i] && mode === 3) row.dataset.team = teams[i]
      tag.textContent = names[i]
        ? [
            mode === 3 ? teamNames[teams[i]] : '',
            i === me ? 'YOU' : '',
            i === 0 ? 'HOST' : '',
            guns[gunsById[i]].name,
          ]
            .filter(Boolean)
            .join(' / ')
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
    if (!active) assignTeams()
    for (const l of links)
      if (l.id > 0)
        send(l.c, {
          type: 'room',
          id: l.id,
          names,
          gunsById,
          teams,
          mode,
          map,
          level,
          episodeId,
          legacy,
          savedStage,
          resuming,
          msg,
        })
    if (!active) lobby(msg)
    routeVoice()
  }
  function stop() {
    connected = active = false
    matchUI(false)
    voice.close(false)
    board.reset()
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
    matchUI(false)
    board.final(names, me)
    home()
    lobby(message)
  }
  function launch(stage = 0, resume = false, old = false) {
    legacy = old
    resuming = resume
    ticks = 0
    motion.clear()
    pending = null
    active = true
    board.reset()
    matchUI(true)
    panel.close()
    s.fill(0)
    s[K.ONLINE] = mode
    s[K.MAP_ID] = map
    s[K.LEVEL] = level
    savedStage = stage
    playingEpisode = episodes[episodeId] ? phase(episodes[episodeId], stage, legacy) : null
    if (playingEpisode) setupEpisode(s, K, playingEpisode)
    for (const l of links) {
      l.input = null
      l.taps = {}
    }
    const lanes = [0, 0]
    for (let i = 0; i < capacity(); i++)
      if (names[i]) {
        const p = slot(i)
        s[p + K.ACTIVE] = 1
        s[p + K.GUN] = gunsById[i]
        s[p + K.TEAM] = teams[i]
        s[p + K.LANE] = lanes[teams[i]]++
        const yaw =
          mode === 3 ? teams[i] * Math.PI : mode === 2 ? 0 : [0, Math.PI, Math.PI / 2, -Math.PI / 2][i]
        s[p + K.AIM_X] = Math.sin(yaw)
        s[p + K.AIM_Z] = -Math.cos(yaw)
      }
    begin(me, playingEpisode)
  }
  $('startMatch').onclick = () => {
    if (me || !connected || players() < 2 || active) return
    sync()
    if (episodeId >= 0 && !story.available(episodeId))
      return status('Finish the previous series or episode first.')
    const stage = episodeId >= 0 ? squadStage(episodeId) : 0
    const resume = episodeId >= 0 && checkpoint(episodeId, true)?.stage === stage
    legacy = resume && (checkpoint(episodeId, true)?.legacy ?? false)
    broadcast({ type: 'start', stage, resume, legacy })
    launch(stage, resume, legacy)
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
      if (l.id > 0 && m.type === 'voice' && l.voice !== !!m.enabled) {
        l.voice = !!m.enabled
        routeVoice()
        return
      }
      if (l.id !== undefined || m.type !== 'join') return
      const i = names.indexOf(null)
      if (active || i < 1 || i >= capacity()) {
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
    if (m.type === 'channel' && connected) {
      if (
        Array.isArray(m.members) &&
        m.members.length === K.MAX_PLAYERS &&
        m.members.every((id) => id === null || (typeof id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(id)))
      ) {
        voice.members(m.members, me)
      }
      return
    }
    if (m.type === 'stop' && active) {
      finish('Opposing team disconnected.')
      return
    }
    if (m.type === 'room') {
      if (
        !valid(m.id, K.MAX_PLAYERS) ||
        !m.id ||
        ![1, 2, 3].includes(m.mode) ||
        !Array.isArray(m.teams) ||
        m.teams.length !== K.MAX_PLAYERS ||
        !m.teams.every((n) => valid(n, 2)) ||
        (m.mode !== 3 && Array.isArray(m.names) && m.names.slice(4).some(Boolean)) ||
        !(m.episodeId === -1
          ? valid(m.map, maps.length)
          : m.mode === 2 && valid(m.episodeId, episodes.length) && episodes[m.episodeId].map === m.map) ||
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
      if (mode !== m.mode) {
        voice.close(false)
        board.reset()
      }
      teams = m.teams
      mode = m.mode
      episodeId = m.episodeId
      map = m.map
      resuming = m.resuming === true
      legacy = m.legacy === 22 ? 22 : m.legacy === true
      savedStage = valid(m.savedStage, K.STAGES) ? m.savedStage : 0
      level = m.level
      gunsById = m.gunsById
      if (!active) lobby(typeof m.msg === 'string' ? m.msg : '')
    } else if (m.type === 'start' && connected) {
      if (active && playingEpisode && pending && applyFrame(s, me, pending) && s[K.END] === 1)
        story.complete(playingEpisode)
      if (!valid(m.stage, K.STAGES)) return fail('Incompatible stage')
      launch(m.stage, m.resume === true, m.legacy === 22 ? 22 : m.legacy === true)
    }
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
      if (active && (players() < 2 || (mode === 3 && !names.some((name, i) => name && teams[i] === 1)))) {
        broadcast({ type: 'stop' })
        finish(msg)
      }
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
    voice.bind(client)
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
        names = Array(K.MAX_PLAYERS).fill(null)
        gunsById = Array(K.MAX_PLAYERS).fill(0)
        names[0] = cfg.callsign || 'Host'
        gunsById[0] = +$('roomGun').value
        assignTeams()
        const base =
          location.protocol === 'file:'
            ? 'https://saeed-kasmani.github.io/dead-signal/'
            : location.href.split('#')[0]
        $('invite').value = base + '#room=' + token
        lobby()
      }
      heartbeat = setInterval(() => {
        voice.reconcile()
        for (const l of links) {
          if (performance.now() - l.last > 20000 || (l.id === undefined && performance.now() - l.last > 7000))
            l.drop()
          else send(l.c, { type: 'ping' })
        }
      }, 2000)
    })
    client.on('connection', (c) => {
      if (peer !== client || me || links.size >= K.MAX_PLAYERS + 2) {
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
      if (playingEpisode && s[K.END] === 1 && s[K.STAGE] + 1 < K.STAGES) {
        const stage = playingEpisode.stage + 1
        squadStage(episodeId, stage)
        broadcast({ type: 'start', stage })
        launch(stage)
        return false
      }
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
        (ticks % 2 === 0 || s[K.GEAR] || s[K.JUMP] || s[K.SELECT] || s[K.LOAD] || s[K.TRIGGER]) &&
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
    if (board.visible) board.render(names, me)
    return true
  }
  return {
    hostEpisode(id) {
      if (!story.available(id)) return
      $('rules').value = '4'
      setup('', id)
    },
    tick,
    showBoard,
    voice,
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
      if (playingEpisode) {
        const won = s[K.END] === 1
        if (won && !me) clearRun(episodeId, true)
        resuming = !won && checkpoint(episodeId, true)?.stage === savedStage
        const credit = won ? story.complete(playingEpisode) : 'Retry with your squad.'
        const summary =
          (won && playingEpisode.ending
            ? playingEpisode.ending + ' '
            : playingEpisode.name + (won ? ' cleared. ' : ' · Squad down. ')) + credit
        finish(summary)
        if (!me) {
          const next = episodeId + 1
          if (won && story.available(next)) episodeId = next
          savedStage = squadStage(episodeId)
          resuming = checkpoint(episodeId, true)?.stage === savedStage
          legacy = resuming && (checkpoint(episodeId, true)?.legacy ?? false)
          episodeOptions(episodeId)
          map = episodes[episodeId].map
          sync(summary)
        }
        return
      }
      const winner = names[s[K.WINNER]]
      finish(
        mode === 3
          ? teamNames[s[K.WINNER]] + ' wins · Atlas ' + s[K.TEAM_SCORE] + ' / Viper ' + s[K.TEAM_SCORE + 1]
          : mode === 1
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
      if (!me) sync($('roomStatus').textContent)
    },
    prepare() {
      if (!me && resuming && playingEpisode) {
        const data = checkpoint(episodeId, true)
        if (data && data.stage === savedStage) restoreSquad(s, data, names)
      }
      view(s, me)
    },
  }
}
