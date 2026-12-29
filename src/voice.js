// Only opted-in peers in the same channel exchange microphone tracks.
// The lower slot initiates each call. No audio travels over the game channel.
export function voiceChat(announce, cfg) {
  const button = document.getElementById('mic'),
    leave = document.getElementById('hangup'),
    label = document.getElementById('voiceState')
  let client,
    stream,
    muted = false,
    request = 0,
    waiting = false,
    me = -1,
    ids = [],
    scope = 'Room',
    error = ''
  const calls = new Map()
  function paint() {
    button.disabled = waiting
    button.textContent = waiting
      ? 'Connecting…'
      : !stream
        ? 'Join voice'
        : muted
          ? 'Unmute mic'
          : 'Mute mic'
    leave.hidden = !stream
    const connected = [...calls.values()].filter((c) => c.audio.srcObject).length
    label.textContent =
      error ||
      scope +
        ' voice · ' +
        (!stream ? 'Off' : (muted ? 'Muted' : 'Mic live') + ' · ' + (connected + 1) + ' online')
    label.dataset.live = String(!!stream && !muted)
  }
  function drop(id) {
    const entry = calls.get(id)
    if (!entry) return
    calls.delete(id)
    entry.audio.pause()
    entry.audio.srcObject = null
    entry.audio.remove()
    entry.call.close()
    paint()
  }
  function attach(call) {
    const id = call.peer
    const audio = new Audio()
    audio.dataset.voice = 'remote'
    audio.autoplay = true
    audio.muted = cfg.mute
    document.body.append(audio)
    calls.set(id, { call, audio, started: performance.now() })
    const close = () => {
      if (calls.get(id)?.call === call) drop(id)
    }
    call.on('close', close)
    call.on('error', close)
    call.on('stream', (remote) => {
      if (calls.get(id)?.call !== call) return
      audio.srcObject = remote
      audio.play().catch(() => {
        if (audio.srcObject) {
          error = 'Tap to hear voice'
          paint()
        }
      })
      paint()
    })
  }
  function reconcile() {
    for (const [id, entry] of calls) {
      if (!ids.includes(id) || (!entry.audio.srcObject && performance.now() - entry.started > 14000))
        drop(id)
    }
    if (!stream || !client?.open || ids[me] !== client.id) return
    ids.forEach((id, i) => {
      if (!id || i <= me || calls.has(id)) return
      const call = client.call(id, stream)
      if (call) attach(call)
    })
  }
  function bind(peer) {
    client = peer
    peer.on('call', (call) => {
      const index = ids.indexOf(call.peer)
      if (
        peer !== client ||
        !stream ||
        index < 0 ||
        index >= me ||
        ids[me] !== client.id ||
        calls.has(call.peer)
      ) {
        call.close()
        return
      }
      attach(call)
      call.answer(stream)
    })
  }
  function close(notify = true) {
    request++
    waiting = false
    const enabled = !!stream
    stream?.getTracks().forEach((t) => t.stop())
    stream = null
    muted = false
    error = ''
    ids = []
    for (const id of calls.keys()) drop(id)
    if (enabled && notify) announce(false)
    paint()
  }
  function toggle() {
    if (!stream) return
    muted = !muted
    stream.getAudioTracks().forEach((t) => (t.enabled = !muted))
    paint()
  }
  button.onclick = async () => {
    if (stream) return toggle()
    if (waiting) return
    const token = ++request
    waiting = true
    error = ''
    paint()
    try {
      const audio = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: false,
      })
      if (request !== token) {
        audio.getTracks().forEach((t) => t.stop())
        return
      }
      stream = audio
      stream.getAudioTracks()[0].onended = () => {
        if (stream === audio) close()
      }
      announce(true)
    } catch {
      if (request === token) error = 'Mic unavailable · check permission'
    } finally {
      if (request === token) {
        waiting = false
        paint()
      }
    }
  }
  leave.onclick = () => close()
  document.addEventListener('pointerdown', () => {
    for (const { audio } of calls.values())
      if (audio.srcObject && audio.paused)
        audio
          .play()
          .then(() => {
            error = ''
            paint()
          })
          .catch(() => {})
  })
  addEventListener('pagehide', () => close(false))
  return {
    bind,
    close,
    toggle,
    reconcile,
    scope(value) {
      if (scope !== value) {
        close(false)
        scope = value
      }
      paint()
    },
    members(list, index) {
      ids = list
      me = index
      reconcile()
      paint()
    },
    volume() {
      for (const { audio } of calls.values()) audio.muted = cfg.mute
    },
    get enabled() {
      return !!stream
    },
  }
}
