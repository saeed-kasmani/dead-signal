// A reverse flood from the goal provides every walkable cell with the next
// step. Only a change of target needs a new flood. The collision data and
// 38 cm player radius are the same as the movement simulation.
export function navigatorFor(s, K) {
  const n = 121,
    size = n * n
  const blocked = new Uint8Array(size),
    next = new Int32Array(size),
    queue = new Int32Array(size)
  const xOf = (i) => ((i % n) - 60) * 0.5,
    zOf = (i) => (Math.floor(i / n) - 60) * 0.5
  for (let i = 0; i < size; i++) {
    const x = xOf(i),
      z = zOf(i)
    if (Math.abs(x) >= 30 || Math.abs(z) >= 30) {
      blocked[i] = 1
      continue
    }
    for (let j = 0; j < K.BOXES; j++) {
      const b = K.COVER + j * 5
      if (Math.abs(x - s[b]) < s[b + 2] + 0.41 && Math.abs(z - s[b + 1]) < s[b + 3] + 0.41) {
        blocked[i] = 1
        break
      }
    }
  }
  function cell(x, z) {
    const index = Math.round(x * 2) + 60 + n * (Math.round(z * 2) + 60)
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
