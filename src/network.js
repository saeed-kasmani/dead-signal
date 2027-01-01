import { fleetState, applyFleet } from './motor.js'
const K = STATE_OFFSETS
export const slot = (i) => K.PLAYERS + i * K.PLAYER_SIZE
// Send dynamic regions only. Both ends build identical static collision boxes
// and rooms from the map ID. The host alone uses the navigation grid.
const ranges = [
  [K.WAVE, K.KILLS],
  [K.TASK_INDEX, K.TASK_VALUE + 1],
  [K.BREAK_TIME, K.INVULN],
  [K.WINNER, K.WINNER + 1],
  [K.TEAM_SCORE, K.TEAM_SCORE + 2],
  [K.ENEMIES, K.ENEMIES + K.SLOTS * K.STRIDE],
  [K.BOLTS, K.BOLTS + 32 * 8],
  [K.CAMERAS, K.CALLOUTS + 1],
  [K.LOOK, K.LOOK + K.SLOTS * 3],
  [K.RECHARGE, K.MARKS + 3 * K.SLOTS],
  [K.COVER, K.COVER + 20],
  [K.DEADLINE, K.BLAST_Z + 1],
  [K.SUPPLY, K.AVATARS + K.MAX_PLAYERS * K.STRIDE],
  [K.TACTICS, K.TACTICS + K.SLOTS * K.RECORD],
  [K.PLAYERS, slot(K.MAX_PLAYERS)],
]
const size = ranges.reduce((n, [a, b]) => n + b - a, 0)
export function snapshot(s) {
  const cars = fleetState(s)
  const out = new Float32Array(size + cars.length)
  let cursor = 0
  for (const [a, b] of ranges) {
    out.set(s.subarray(a, b), cursor)
    cursor += b - a
  }
  out.set(cars, size)
  return out.buffer
}
export function view(s, id) {
  const p = slot(id)
  for (const [a, b] of [
    [0, K.WAVE],
    [K.KILLS, K.BREAK_TIME],
    [K.INVULN, K.LEVEL],
    [K.LOWER, K.MAP_ID],
    [K.INDOORS, K.ONLINE],
    [K.RESPAWN, K.WINNER],
    [K.SHIELD, K.INVENTORY],
  ]) {
    s.set(s.subarray(p + a, p + b), a)
  }
  s.set(s.subarray(p + K.INVENTORY, p + K.INVENTORY + 11), K.SMG_MAG)
  s[K.SELF] = id
}
export function applyFrame(s, id, buffer) {
  if (buffer.byteLength < (size + K.MAX_PLAYERS) * 4 || buffer.byteLength % 4) return false
  const f = new Float32Array(buffer)
  if (!f.every((v) => Number.isFinite(v) && Math.abs(v) < 1e8)) return false
  let cursor = 0
  for (const [a, b] of ranges) {
    s.set(f.subarray(cursor, cursor + b - a), a)
    cursor += b - a
  }
  if (!applyFleet(s, f.subarray(size))) return false
  view(s, id)
  return (
    Number.isInteger(s[K.TASK_INDEX]) &&
    s[K.TASK_INDEX] >= 0 &&
    s[K.TASK_INDEX] <= s[K.TASK_COUNT] &&
    Number.isInteger(s[K.GUN]) &&
    s[K.GUN] >= 0 &&
    s[K.GUN] < 5 &&
    Array.from({ length: K.SLOTS }, (_, i) => s[K.ENEMIES + i * K.STRIDE + 4]).every(
      (v) => Number.isInteger(v) && v >= 0 && v <= K.SOLDIER,
    )
  )
}
// Data channels carry only controls upstream. Keep short taps until the
// next host tick, even when press and release arrive together.
export function controls(link, buffer) {
  if (buffer.byteLength !== (2 + K.LOWER - K.STRAFE) * 4) return
  const input = new Float32Array(buffer)
  if (!input.every(Number.isFinite)) return
  const at = (k) => input[k - K.STRAFE]
  const length = Math.hypot(at(K.AIM_X), at(K.AIM_Y), at(K.AIM_Z))
  if (Math.abs(length - 1) > 0.002 || Math.abs(at(K.AIM_Y)) > 0.998) return
  for (let k = K.STRAFE; k < K.LOWER; k++) {
    let value = at(k)
    if (k === K.SELECT) value = Number.isInteger(value) && value >= 1 && value <= K.INTERACT ? value : 0
    else if (k >= K.AIM_X && k <= K.AIM_Z) value /= length
    else if (k <= K.WALK) value = Math.min(1, Math.max(-1, value))
    else value = Number(value > 0)
    if (value && [K.JUMP, K.TRIGGER, K.LOAD, K.SELECT].includes(k)) link.taps[k] = value
    input[k - K.STRAFE] = value
  }
  if ([1, 2, 3].includes(input.at(-2))) link.taps[K.GEAR] = input.at(-2)
  link.seq = input.at(-1)
  link.input = input.subarray(0, -2)
  link.lastInput = performance.now()
}
export function feed(s, link) {
  const p = slot(link.id)
  if (!link.input || performance.now() - link.lastInput > 500) {
    s.fill(0, p + K.STRAFE, p + K.AIM_X)
    s[p + K.ADS] = s[p + K.CROUCH] = 0
    link.taps = {}
    return
  }
  s[p + K.GEAR] = link.taps[K.GEAR] || 0
  s[p + K.INPUT_ACK] = link.seq
  s.set(link.input, p + K.STRAFE)
  for (const k of [K.JUMP, K.LOAD, K.SELECT, K.TRIGGER]) {
    s[p + k] = link.taps[k] || (k === K.TRIGGER ? s[p + k] : 0)
  }
  link.taps = {}
}

// The guest predicts only movement. After each authoritative correction,
// replay at most 200 ms of inputs that the host has not yet acknowledged.
export function prediction(s) {
  const history = []
  function sample(seq) {
    const packet = new Float32Array(K.LOWER - K.STRAFE + 2)
    packet.set(s.subarray(K.STRAFE, K.LOWER))
    packet[packet.length - 2] = s[K.GEAR]
    packet[packet.length - 1] = seq
    history.push(packet)
    if (history.length > 12) history.shift()
    return packet.buffer
  }
  function replay(id, predict) {
    const ack = s[slot(id) + K.INPUT_ACK]
    while (history.length && history[0].at(-1) <= ack) history.shift()
    if (!s[K.HP]) {
      history.length = 0
      return
    }
    const current = s.slice(K.STRAFE, K.LOWER)
    for (const input of history) {
      s.set(input.subarray(0, -2), K.STRAFE)
      predict()
    }
    s.set(current, K.STRAFE)
  }
  return {
    sample,
    replay,
    clear() {
      history.length = 0
    },
  }
}
