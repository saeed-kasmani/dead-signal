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
