// A stop names its physical district (1–4), not the order in which we visit it.
// The two route variants put intervening tasks on different flanks of the site.
const stop = (kind, district, action, amount = 1, upstairs = false) => [
  kind,
  amount,
  district,
  action,
  upstairs,
]
const take = (d, action) => stop('TAKE', d, action)
const roof = (d, action) => stop('ROOF', d, action, 1, true)
const panel = (d) => stop('BREACH', d, 'Shoot the yellow X')
const eye = (d) => stop('EYE_CAM', d, 'Destroy the camera')
const team = (d, action) => stop('TEAM_UP', d, action)
const watch = (d) => stop('SCOPE', d, 'Aim sights at beacon', 2)
const switchAt = (d, action) => stop('USE', d, action, 3)
const retreat = (d) => stop('WITHDRAW', d, 'Everyone back 18 m')
const jobs = [
  [
    'Bonded freight',
    3,
    'cargo crane truck shed',
    (a, b) => [
      stop('LOAD_CASE', 1, 'Pick up sealed case'),
      panel(a),
      stop('DELIVER', b, 'Carry case to customs'),
      team(4, 'Meet ferry crew'),
    ],
  ],
  [
    'Mirror field',
    8,
    'rock shed barrier dish',
    (a, b) => [
      roof(1, 'Read inverter code'),
      stop('KEYPAD', a, 'Shoot switches in order', 3),
      stop('FUSE', b, 'Shoot the overload'),
      team(4, 'Meet at solar array'),
    ],
  ],
  [
    'Silent market',
    1,
    'market house wall tree',
    (a, b) => [
      eye(1),
      stop('SNEAK', a, 'Crouch · avoid alarm', 4),
      roof(b, 'Steal the manifest'),
      stop('GHOST', 4, 'Hide until alarm clears', 3),
    ],
  ],
  [
    'The flashover',
    4,
    'stack tank pipe shed',
    (a, b) => [
      stop('FUSE', 1, 'Shoot pressure valve'),
      switchAt(a, 'Open gas bypass'),
      stop('PLANT', 4, 'Plant thermal charge', 4),
      retreat(4),
    ],
  ],
  [
    'Spillway',
    5,
    'pipe rock tree log',
    (a, b) => [
      switchAt(1, 'Prime the pumps'),
      stop('SPRINT_TO', a, 'Beat the flood to valve'),
      stop('DRAIN', b, 'Keep outlet clear', 8),
      team(4, 'Reach the levee'),
    ],
  ],
  [
    'Lifeline tram',
    7,
    'pine log watch house',
    () => [
      take(1, 'Release rescue tram'),
      stop('ESCORT', 1, 'Stay by the tram', 165),
      team(4, 'Unload at clinic'),
    ],
  ],
  [
    'Night express',
    6,
    'kiosk neon car barrier',
    (a, b) => [
      stop('TRACK', 1, 'Track courier in sights', 1.5),
      stop('TARGET_GUARD', 1, 'Stop the courier'),
      panel(a),
      take(b, 'Recover tickets'),
      team(4, 'Reach departure point'),
    ],
  ],
  [
    'Listening post',
    2,
    'watch dish hangar barrier',
    (a, b) => [
      watch(1),
      stop('KEYPAD', a, 'Tune receiver in order', 3),
      stop('SCOPE', b, 'Sight second beacon', 2),
      roof(4, 'Transmit bearings'),
    ],
  ],
  [
    'Hollow timber',
    5,
    'tree tree log tent',
    (a, b) => [
      stop('HUNT', 1, 'Intercept marked patrol', 3),
      stop('TARGET_GUARD', b, 'Eliminate scout leader'),
      team(4, 'Reach forest hide'),
    ],
  ],
  [
    'Twin locks',
    0,
    'city barrier car tree',
    (a, b) => [
      panel(1),
      stop('DUAL', a, 'Link both pressure pads', 2),
      roof(b, 'Collect bank seals'),
      team(4, 'Meet security detail'),
    ],
  ],
  [
    'Black tide',
    3,
    'crane tank cargo truck',
    (a, b) => [
      eye(1),
      stop('LURE', a, 'Activate ship horn', 2),
      stop('SURVIVE', a, 'Hold off responders', 15),
      take(b, 'Recover ship log'),
      team(4, 'Rendezvous at pier'),
    ],
  ],
  [
    'Bell tower',
    1,
    'arch house market wall',
    (a, b) => [
      stop('SWEEP', 1, 'Clear both sentries', 2),
      roof(1, 'Ring the alarm bell'),
      stop('DEFEND', b, 'Defend the sanctuary', 15, true),
      team(4, 'Guide convoy out'),
    ],
  ],
  [
    'Radio blackout',
    2,
    'watch truck tent hangar',
    (a, b) => [
      stop('BLACKOUT', 1, 'Disable all cameras', 4),
      stop('BREACH', 4, 'Open bunker side door'),
      roof(4, 'Pull recorder'),
    ],
  ],
  [
    'Overdrive',
    4,
    'pipe truck shed stack',
    (a, b) => [
      stop('CHARGE', 1, 'Power the induction coil', 6),
      stop('CHAIN', a, 'Restart grid in time', 3),
      stop('CHAIN', b, 'Power turbine in time', 3),
      stop('FUSE', 4, 'Shoot main breaker'),
    ],
  ],
  [
    'Split signal',
    6,
    'neon kiosk city car',
    (a, b) => [
      stop('CHOICE', 1, 'Choose street or office'),
      stop('BRANCH', a, 'Follow the chosen lead'),
      stop('TAP', b, 'Tap line without firing', 6),
      team(4, 'Meet the informant'),
    ],
  ],
  [
    'Redoubt',
    8,
    'arch rock wall watch',
    (a, b) => [
      panel(1),
      stop('SWEEP', a, 'Clear the garrison', 2),
      stop('PLANT', b, 'Rig the ammunition', 4),
      retreat(b),
      team(4, 'Reach canyon pass'),
    ],
  ],
]
// Shuffle without replacement. Never place two visits to the same biome together.
const trips = new Map()
function itinerary(ep) {
  if (trips.has(ep.id)) return trips.get(ep.id)
  let seed = ep.saveId * 3851 + 107
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const list = jobs.map((_, i) => i)
  do {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      ;[list[i], list[j]] = [list[j], list[i]]
    }
  } while (
    list.some((n, i) => jobs[n][1] === (i ? jobs[list[i - 1]][1] : ep.map)) ||
    jobs[list.at(-1)][1] === ep.map
  )
  trips.set(ep.id, list)
  return list
}
export function operation(ep, stage) {
  if (stage === 0) {
    // The opening route teaches how to read the numbered facilities and caches.
    const goals = ep.goals.slice(0, 3).map(([k, n, d], i) => {
      if (i === 2) return panel(3)
      if (i === 1) return take(2, 'Collect transit pass')
      if (k === 'REACH') return [k, n, d]
      if (k === 'COMMAND') return ['DISABLE', 1, 1]
      return [k, n, d, k === 'SCAN' ? 'Read distress call' : 'Find the safehouse']
    })
    return {
      ...ep,
      stage,
      site: 17,
      biome: ep.map,
      chapter: 'Border crossing',
      goals: [...goals, ['BOARD', 3, 1, 'Board the shuttle']],
    }
  }
  if (stage === 17)
    return { ...ep, stage, site: 18, biome: ep.map, chapter: 'Final approach', goals: ep.goals }
  const site = itinerary(ep)[stage - 1] + 1
  const [chapter, biome, stock, orders] = jobs[site - 1]
  const flank = (ep.saveId + site) % 2
  const goals = orders(2 + flank, 3 - flank)
  // Keep a site's primary mechanic while changing the infiltration or exit.
  // Later episodes in a series use a different support task at each location.
  const pass = ep.index
  if (pass) {
    const alt = (d) =>
      [
        null,
        eye(d),
        panel(d),
        stop('TARGET_GUARD', d, 'Remove the watchman'),
        stop('SWEEP', d, 'Clear the outpost', 2),
      ][pass]
    const recover = (d) =>
      [
        null,
        roof(d, 'Recover orders'),
        stop('SNEAK', d, 'Crouch for the handoff', 4),
        stop('KEYPAD', d, 'Shoot lock sequence', 3),
        stop('DUAL', d, 'Link both pressure pads', 2),
      ][pass]
    const finish = (d) =>
      [
        null,
        stop('GHOST', d, 'Hide from surveillance', 4),
        stop('DEFEND', d, 'Secure the evac roof', 12, true),
        stop('TAP', d, 'Send a silent signal', 6),
        stop('DRAIN', d, 'Clear the landing zone', 7),
      ][pass]
    const n = 2 + flank,
      far = 3 - flank
    switch (site) {
      case 1:
        goals[1] = alt(n)
        break
      case 2:
        goals[2] = alt(far)
        break
      case 3:
        goals[2] = pass === 2 ? take(far, 'Steal the lockbox') : recover(far)
        break
      case 4:
        goals[1] = recover(n)
        break
      case 5:
        goals[3] = pass === 4 ? roof(4, 'Signal the rescue team') : finish(4)
        break
      case 6:
        goals[0] = alt(1)
        break
      case 7:
        goals[3] = recover(far)
        break
      case 8:
        goals[1] = alt(n)
        break
      case 9:
        goals[2] = finish(4)
        break
      case 10:
        goals[0] = alt(1)
        break
      case 11:
        goals[3] = recover(far)
        break
      case 12:
        goals[3] = pass === 2 ? take(4, 'Collect evacuation list') : finish(4)
        break
      case 13:
        goals[1] = pass === 1 ? stop('TAKE', 4, 'Take recorder key') : recover(4)
        break
      case 14:
        goals[3] = alt(4)
        break
      case 15:
        goals[3] = pass === 3 ? roof(4, 'Meet the informant') : finish(4)
        break
      case 16:
        goals[0] = pass === 4 ? watch(1) : alt(1)
        break
    }
  }
  return { ...ep, stage, biome, site, stock, chapter, goals }
}

// Shared world references used by the host, guests, the HUD and route planner.
export function placeOrders(s, K, ep) {
  if (!ep.site || ep.site === 18) return
  ep.goals.forEach(([kind, , d, , high], i) => {
    if (kind === 'BOARD') {
      s.set([s[K.EXIT_X], s[K.EXIT_Z]], K.POINTS + i * 6)
      return
    }
    const c = K.CAMERAS + (d - 1) * K.CAMERA_SIZE
    const b = K.ROOMS + s[c + 11] * 4,
      n = K.SUPPLY + s[c + 10] * 3
    const home = ['ROOF', 'BREACH', 'SWEEP', 'DELIVER', 'SNEAK', 'DEFEND'].includes(kind)
    const m = home ? b : n
    const x = kind === 'BREACH' ? 8.5 : 0
    s.set([s[m] + x, s[m + 1], s[c + 11], Number(!!high), s[b], s[b + 1]], K.POINTS + i * 6)
  })
  const codes = [123, 132, 213, 231, 312, 321]
  s[K.CODE] = codes[(ep.saveId + ep.stage) % 6]
}
export function instruction(goal, s, K) {
  const [kind, amount, , label] = goal
  const value = s[K.TASK_VALUE]
  if (kind === 'KEYPAD') return 'Shoot ' + String(s[K.CODE]).slice(Math.floor(value)).split('').join(' → ')
  if (kind === 'ESCORT') return 'Stay within 9 m · ' + Math.ceil(amount - value) + ' m'
  if (kind === 'BRANCH')
    return s[K.CHOICE_ID] === 1 ? 'Street lead · Shoot fuse' : 'Office lead · Search 2F'
  if (kind === 'CHOICE') return 'Choose A outside or B inside'
  if (kind === 'DUAL')
    return (
      'Link pads · ' +
      (s[K.PAD_A] > 0 ? 'Office' : 'Street') +
      ' ' +
      (s[K.PAD_A] || s[K.PAD_B] ? Math.ceil(Math.max(s[K.PAD_A], s[K.PAD_B])) + 's' : '')
    )
  if (kind === 'WITHDRAW') return s[K.BLAST_Z] ? 'Charge detonated' : 'Squad fall back 18 m'
  if (kind === 'SPRINT_TO' || kind === 'CHAIN') return label + ' · ' + Math.ceil(s[K.DEADLINE]) + 's'
  if (['HUNT', 'BLACKOUT', 'SWEEP'].includes(kind)) return label + ' · ' + Math.round(value) + '/' + amount
  if (kind === 'DELIVER' && s[K.CARRIER] === 0) return 'Recover dropped case'
  if (kind === 'DELIVER' && s[K.SELF] + 1 !== s[K.CARRIER]) return 'Cover the case carrier'
  if (kind === 'DRAIN') return 'Keep 6 m clear · ' + Math.ceil(amount - value) + 's'
  if (kind === 'BOARD') return 'Board shuttle · ' + Math.ceil(amount - value) + 's'
  if (['SNEAK', 'GHOST'].includes(kind) && s[K.ALARM])
    return 'Break sight · wait ' + Math.ceil(s[K.ALARM]) + 's'
  return label + (amount > 1 ? ' · ' + Math.ceil(amount - value) + 's' : '')
}
