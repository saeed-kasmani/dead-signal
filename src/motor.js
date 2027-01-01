const K = STATE_OFFSETS
// Carry seats and only the vehicles that have been used. The rest of the
// fleet is reconstructed by both peers from the same stage seed.
export function fleetState(s) {
  const data = Array.from(s.subarray(K.SEAT, K.SEAT + K.MAX_PLAYERS))
  for (let i = 56; i < K.BOXES; i++) {
    const v = K.FLEET + i * K.ENGINE,
      b = K.COVER + i * 5
    if (s[v + 5]) data.push(i, s[b], s[b + 1], ...s.subarray(v, v + 5))
  }
  return data
}
export function applyFleet(s, data) {
  const n = K.MAX_PLAYERS
  if (
    !(Array.isArray(data) || data instanceof Float32Array) ||
    data.length < n ||
    (data.length - n) % 8 ||
    data.length > n + 8 * (K.BOXES - 56) ||
    !data.every(Number.isFinite)
  )
    return false
  const drivers = Array.from(data.slice(0, n)).filter(Boolean)
  if (new Set(drivers).size !== drivers.length) return false
  const ids = new Set()
  for (let k = n; k < data.length; k += 8) {
    const [i, x, z, dx, dz, speed, steer, travel] = data.slice(k, k + 8)
    if (
      !Number.isInteger(i) ||
      i < 56 ||
      i >= K.BOXES ||
      ids.has(i) ||
      ![K.TRUCK, K.CAR].includes(s[K.PROPS + i])
    )
      return false
    if (
      Math.abs(x) > K.LONG_X ||
      Math.abs(z) > K.LONG_Z ||
      Math.abs(Math.hypot(dx, dz) - 1) > 0.001 ||
      Math.abs(speed) > 20 ||
      Math.abs(steer) > 1 ||
      Math.abs(travel) > 1e7
    )
      return false
    ids.add(i)
  }
  if (drivers.some((id) => !ids.has(id))) return false
  s.set(data.slice(0, n), K.SEAT)
  for (let k = n; k < data.length; k += 8) {
    const [i, x, z, dx, dz, speed, steer, travel] = data.slice(k, k + 8)
    const truck = s[K.PROPS + i] === K.TRUCK
    const w = truck ? 1.25 : 1,
      d = truck ? 3.4 : 2.2
    const height = drivers.includes(i) ? (truck ? 1.52 : 0.82) : truck ? 2.72 : 1.5
    s.set(
      [x, z, Math.abs(dx) * d + Math.abs(dz) * w, Math.abs(dx) * w + Math.abs(dz) * d, height],
      K.COVER + i * 5,
    )
    s.set([dx, dz, speed, steer, travel, 1], K.FLEET + i * K.ENGINE)
  }
  return true
}
