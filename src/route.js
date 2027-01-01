// A reverse flood from the goal provides every walkable cell with the next
// step. Only a change of target needs a new flood. The collision data and
// 38 cm player radius are the same as the movement simulation.
export function navigatorFor(s, K) {
  const rx = (s[K.TASK_COUNT] ? K.LONG_X : K.LIMIT) * 2,
    rz = (s[K.TASK_COUNT] ? K.LONG_Z : K.LIMIT) * 2,
    n = 2 * rx + 1,
    size = n * (2 * rz + 1)
  const blocked = new Uint8Array(size),
    next = new Int32Array(size),
    queue = new Int32Array(size)
  const xOf = (i) => ((i % n) - rx) * 0.5,
    zOf = (i) => (Math.floor(i / n) - rz) * 0.5
  blocked.fill(1, 0, n)
  blocked.fill(1, size - n)
  for (let row = 0; row < size; row += n) blocked[row] = blocked[row + n - 1] = 1
  // Rasterize each padded footprint once regardless of world size.
  for (let j = 0; j < K.BOXES; j++) {
    // An occupied vehicle can move away, including the one carrying the
    // local player. Rebuild the route when the vehicle is parked again.
    if (j >= 56 && s.subarray(K.SEAT, K.SEAT + 4).includes(j)) continue
    const b = K.COVER + j * 5,
      x = s[b],
      z = s[b + 1],
      w = s[b + 2] + 0.41,
      d = s[b + 3] + 0.41
    for (let v = Math.max(-rz, Math.ceil((z - d) * 2)); v <= Math.min(rz, (z + d) * 2); v++)
      for (let u = Math.max(-rx, Math.ceil((x - w) * 2)); u <= Math.min(rx, (x + w) * 2); u++)
        blocked[(v + rz) * n + u + rx] = 1
  }
  function cell(x, z) {
    const index = Math.round(x * 2) + rx + n * (Math.round(z * 2) + rz)
    if (!blocked[index]) return index
    let best = Infinity,
      pick = -1
    for (let i = 0; i < size; i++)
      if (!blocked[i]) {
        const d = (xOf(i) - x) ** 2 + (zOf(i) - z) ** 2
        if (d < best) {
          best = d
          pick = i
        }
      }
    return pick
  }
  let root = -1
  const offsets = [1, -1, n, -n, n + 1, n - 1, 1 - n, -1 - n]
  function flood(goal) {
    root = goal
    next.fill(-1)
    next[root] = root
    queue[0] = root
    let end = 1
    for (let k = 0; k < end; k++) {
      const p = queue[k]
      for (const move of offsets) {
        const q = p + move
        if (blocked[q] || next[q] !== -1) continue
        if (Math.abs(move) > 1 && Math.abs(move) !== n) {
          const step = Math.sign(move) * n
          if (blocked[p + step] || blocked[q - step]) continue
        }
        next[q] = p
        queue[end++] = q
      }
    }
  }
  return (px, pz, tx, tz) => {
    const goal = cell(tx, tz)
    if (root !== goal) flood(goal)
    let p = cell(px, pz)
    if (next[p] === -1) return []
    const path = []
    while (p !== root) {
      p = next[p]
      path.push([xOf(p), zOf(p)])
    }
    return path
  }
}

export function destination(s, K) {
  if (s[K.TASK_INDEX] >= s[K.TASK_COUNT]) return null
  const task = K.TASKS + 3 * s[K.TASK_INDEX],
    kind = s[task],
    num = s[task + 2] - 1
  if (kind >= K.TAKE) {
    const m = K.POINTS + s[K.TASK_INDEX] * 6
    const x = s[m],
      z = s[m + 1]
    if (kind === K.EYE_CAM || kind === K.BLACKOUT) {
      let c = K.CAMERAS + num * K.CAMERA_SIZE
      if (kind === K.BLACKOUT)
        for (let j = 0; j < 4; j++) {
          c = K.CAMERAS + j * K.CAMERA_SIZE
          if (s[c + 2]) break
        }
      return [s[c], s[c + 1] + 1, false, 3.58]
    }
    if ([K.HUNT, K.SWEEP, K.TARGET_GUARD, K.TRACK].includes(kind)) {
      const group = kind === K.HUNT ? [8, 12, 16] : kind === K.SWEEP ? [0, 4] : [0]
      for (const offset of group) {
        const a = K.ENEMIES + (num + offset) * K.STRIDE
        if (s[a + 3] > 0) return [s[a], s[a + 2], s[a + 1] > K.DECK, s[a + 1]]
      }
    }
    if (kind === K.ESCORT) return [30, 85 - s[K.TASK_VALUE], false, 2.1]
    if (kind === K.DELIVER && !s[K.CARRIER]) return [s[K.CASE_X], s[K.CASE_Z]]
    if (kind === K.DUAL && s[K.PAD_A] > 0) return [s[m + 4], s[m + 5]]
    if (kind === K.BRANCH && s[K.CHOICE_ID] === 2) return [s[m + 4], s[m + 5], true]
    if (kind === K.WITHDRAW) {
      const c = K.CAMERAS + num * K.CAMERA_SIZE
      const b = K.ROOMS + s[c + 11] * 4
      return [s[b], s[b + 1]]
    }
    if (kind === K.BREACH) return [x, z, false, 1.6]
    if (kind === K.FUSE || kind === K.KEYPAD || kind === K.BRANCH || kind === K.SCOPE)
      return [x, z + 2.15, false, kind === K.SCOPE ? 3.2 : 1.65]
    return [x, z, !!s[m + 3]]
  }
  if (kind === K.DISABLE) {
    const b = K.CAMERAS + K.CAMERA_SIZE * s[K.TASK_INDEX]
    return [s[b], s[b + 1] + 1]
  }
  if (kind === K.OFFICER) {
    const a = K.ENEMIES + s[K.TASK_INDEX] * K.STRIDE
    return [s[a], s[a + 2]]
  }
  const point =
    kind === K.SCAN
      ? K.SUPPLY + num * 3
      : kind === K.EXTRACT
        ? K.EXIT_X
        : kind === K.COMMAND
          ? K.ENEMIES
          : K.ROOMS + num * 4
  return [s[point], s[point + (kind === K.COMMAND ? 2 : 1)]]
}

// Connect ground and upstairs navigation through the two landings. Use
// real tread heights for the trail and the same collision slabs as gunfire.
export function guideFor(s, K) {
  const ground = navigatorFor(s, K)
  const upper = s.slice()
  let total = 0
  const staircases = []
  for (let i = 0; i < 4; i++) {
    const m = K.ROOMS + 4 * i
    staircases.push([s[m] - 5.5, s[m + 1]])
    upper.set([s[m] - 5.6, s[m + 1], 1.25, 3, 1], K.COVER + 5 * total++)
    for (let j = 23; j < K.UPPER_COUNT; j++) {
      const b = K.UPPER + 6 * (K.UPPER_COUNT * i + j)
      if (s[b + 4] > K.DECK + 0.3) continue
      upper.set(s.subarray(b, b + 5), K.COVER + 5 * total++)
    }
  }
  const high = navigatorFor(upper, { ...K, BOXES: total })
  const top = (x, z, u, v) => high(x, z, u, v).map(([a, b]) => [a, b, K.DECK])
  const near = (x, z) => staircases.find(([u, v]) => Math.abs(x - u - 5.5) < 7.2 && Math.abs(z - v) < 5.2)
  return (x, z, u, v, goalHigh = false) => {
    const start = near(x, z),
      finish = goalHigh ? near(u, v) : null
    const above = start && s[K.EYE] + s[K.LOWER] > K.DECK + 1.36
    const onSteps = start && Math.abs(x - start[0]) < 1.14 && Math.abs(z - start[1]) <= 3.12
    const path = []
    function flight([cx, cz], up, mid) {
      const steps = []
      for (let j = 0; j <= 16; j++) {
        const p = 4 - j * 0.5
        if (mid && (up ? cz + p >= z : cz + p <= z)) continue
        steps.push([cx, cz + p, Math.min(K.DECK, Math.max(0, (3 - p) * 0.75))])
      }
      path.push(...(up ? steps : steps.reverse()))
      x = cx
      z = cz + (up ? -4 : 4)
    }
    if (above && start === finish && !onSteps) return top(x, z, u, v)
    if (start && (onSteps || above)) {
      if (!onSteps) path.push(...top(x, z, start[0], start[1] - 4))
      const up = start === finish
      flight(start, up, onSteps)
      if (up) return path.concat(top(x, z, u, v))
    }
    if (finish) {
      path.push(...ground(x, z, finish[0], finish[1] + 4))
      flight(finish, true, false)
      return path.concat(top(x, z, u, v))
    }
    return path.concat(ground(x, z, u, v))
  }
}
