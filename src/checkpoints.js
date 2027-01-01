// Keep checkpoints local. Save dynamic state only. Static colliders, room
// IDs and scenery are rebuilt from the episode and stage on every restore.
import { fleetState, applyFleet } from './motor.js'
const key = (id) => 'dead-signal.operation.v21.' + id
const squad = (id) => 'dead-signal.squad.v21.' + id
const roomKey = (id) => squad(id) + '.save'
const K = STATE_OFFSETS
const ranges = [
  [0, K.LEVEL + 1],
  [K.LOWER, K.ONLINE],
  [K.ENEMIES, K.ENEMIES + K.SLOTS * K.STRIDE],
  [K.SUPPLY, K.SUPPLY + 12],
  [K.ROUND_KIND, K.ROUND_KIND + 32],
  [K.SMG_MAG, K.SHOT_SCORE + 1],
  [K.TASK_INDEX, K.TASK_VALUE + 1],
  [K.BOLTS, K.BOLTS + 256],
  [K.TACTICS, K.TACTICS + K.SLOTS * K.RECORD],
  [K.POSTS, K.POSTS + K.SLOTS * K.POST_SIZE],
  [K.CAMERAS, K.CALLOUTS + 1],
  [K.LOOK, K.LOOK + K.SLOTS * 3],
  [K.RECHARGE, K.MARKS + 3 * K.SLOTS],
  [K.COVER, K.COVER + 20],
  [K.DEADLINE, K.BLAST_Z + 1],
]
export function checkpoint(id, online = false) {
  try {
    const data = JSON.parse(localStorage.getItem(online ? roomKey(id) : key(id)))
    if (
      !data ||
      !Number.isInteger(data.stage) ||
      data.stage < 0 ||
      data.stage >= K.STAGES ||
      !Number.isFinite(data.yaw) ||
      !Number.isFinite(data.pitch)
    )
      return null
    if (data.rows?.length === ranges.length - 1 && !data.version) {
      data.legacy = true
      data.rows.push(Array(K.BLAST_Z + 1 - K.DEADLINE).fill(0))
    }
    if (!ranges.every(([a, b], i) => data.rows[i]?.length === b - a && data.rows[i].every(Number.isFinite)))
      return null
    if (data.version === 22 && !data.legacy) data.legacy = 22
    if (
      data.decisions &&
      (data.decisions.length !== K.AI_SEED - K.MIND + 1 ||
        !Array.isArray(data.decisions) ||
        !data.decisions.every((v) => Number.isFinite(v) && Math.abs(v) <= 2147483647))
    )
      return null
    const head = data.rows[0]
    if (
      head[K.END] ||
      head[K.HP] <= 0 ||
      ![-1, 0, 1].includes(head[K.LEVEL]) ||
      head[K.GUN] < 0 ||
      head[K.GUN] > 4 ||
      !Number.isInteger(head[K.GUN])
    )
      return null
    if (
      online &&
      (!Array.isArray(data.team) ||
        data.team.length > 4 ||
        !data.team.every(
          (row) =>
            row === null ||
            (typeof row.name === 'string' &&
              Array.isArray(row.fields) &&
              row.fields.length === K.PLAYER_SIZE &&
              row.fields.every(Number.isFinite)),
        ))
    )
      return null
    return data
  } catch {
    return null
  }
}
export function saveRun(ep, s, yaw, pitch, names = null) {
  if (!ep || !!s[K.ONLINE] !== !!names || s[K.HP] <= 0 || s[K.END]) return false
  try {
    const data = {
      version: 25,
      legacy: ep.legacy ?? !ep.site,
      stage: ep.stage,
      yaw,
      pitch,
      vehicles: fleetState(s),
      decisions: Array.from(s.subarray(K.MIND, K.AI_SEED + 1)),
      rows: ranges.map(([a, b]) => Array.from(s.subarray(a, b))),
    }
    if (names) {
      data.team = names.slice(0, 4).map((name, i) => {
        if (!name) return null
        const p = K.PLAYERS + i * K.PLAYER_SIZE
        return { name, fields: Array.from(s.subarray(p, p + K.PLAYER_SIZE)) }
      })
      localStorage.setItem(roomKey(ep.id), JSON.stringify(data))
      return true
    }
    localStorage.setItem(key(ep.id), JSON.stringify(data))
    localStorage.setItem('dead-signal.last.v21', String(ep.id))
    return true
  } catch {
    return false
  }
}
export function restore(s, data) {
  ranges.forEach(([a], i) => s.set(data.rows[i], a))
  if (data.vehicles) applyFleet(s, data.vehicles)
  if (data.decisions) s.set(data.decisions, K.MIND)
  s[K.RESULT] = s[K.PICKUP] = 0
}
export function clearRun(id, online) {
  try {
    if (online) localStorage.removeItem(roomKey(id))
    localStorage.removeItem(online ? squad(id) : key(id))
  } catch {}
}
export function squadStage(id, value) {
  try {
    if (value !== undefined) {
      localStorage.setItem(squad(id), String(value))
      localStorage.removeItem(roomKey(id))
    }
    const n = Number(localStorage.getItem(squad(id)))
    return Number.isInteger(n) && n >= 0 && n < K.STAGES ? n : 0
  } catch {
    return 0
  }
}

// Reuse the current lobby membership. Old player slots can be in a different
// order. Only copy gameplay state for the host and matching call signs.
export function restoreSquad(s, data, names) {
  const level = s[K.LEVEL]
  restore(s, data)
  s[K.LEVEL] = level
  const carrier = s[K.CARRIER]
  s[K.CARRIER] = 0
  const roster = data.team.slice()
  const seats = s.slice(K.SEAT, K.SEAT + K.MAX_PLAYERS)
  s.fill(0, K.SEAT, K.SEAT + K.MAX_PLAYERS)
  for (const i of seats)
    if (i) {
      s[K.COVER + 5 * i + 4] = s[K.PROPS + i] === K.TRUCK ? 2.72 : 1.5
      s[K.FLEET + i * K.ENGINE + 2] = 0
    }
  const charges = s.slice(K.RECHARGE, K.RECHARGE + K.MAX_PLAYERS)
  s.fill(0, K.RECHARGE, K.RECHARGE + K.MAX_PLAYERS)
  for (let i = 0; i < 4; i++) {
    if (!names[i]) continue
    const match = i === 0 ? 0 : roster.findIndex((row) => row?.name === names[i])
    const row = roster[match]
    if (!row || row.fields[K.HP] <= 0) continue
    const p = K.PLAYERS + K.PLAYER_SIZE * i,
      old = row.fields
    if (carrier === match + 1) s[K.CARRIER] = i + 1
    roster[match] = null
    const car = seats[match]
    if (car) {
      s[K.SEAT + i] = car
      s[K.COVER + 5 * car + 4] = s[K.PROPS + car] === K.TRUCK ? 1.52 : 0.82
    }
    s[K.RECHARGE + i] = charges[match]
    for (const [start, end] of [
      [0, K.WAVE],
      [K.KILLS, K.BREAK_TIME],
      [K.INVULN, K.PICKUP],
      [K.AIM_X, K.ADS],
      [K.LOWER, K.MAP_ID],
      [K.SHIELD, K.INPUT_ACK],
      [K.DEATHS, K.LANE],
    ]) {
      s.set(old.slice(start, end), p + start)
    }
    s[p + K.SHIELD] = 2
  }
}
