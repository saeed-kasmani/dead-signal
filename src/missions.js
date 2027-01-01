import { assignment } from './assignments.js'
import { operation } from './operations.js'
import { prepareWorld } from './world.js'
// Objectives are stored in campaign order so existing saves retain their IDs.
const reach = (room) => ['REACH', 1, room]
const hold = (room, seconds, action) => ['HOLD', seconds, room, action]
const scan = (node, action = 'Scan node', seconds = 3) => ['SCAN', seconds, node, action]
const boss = ['COMMAND', 1]
const exit = (gate) => ['EXTRACT', 1, gate]
const mission = (name, guards, ...goals) => ({ name, guards, goals })
export const series = [
  {
    name: 'Dead Air',
    goal: 'Restore the relay and trace the source of the jamming.',
    episodes: [
      mission('First Contact', 16, hold(3, 3, 'Get access key'), hold(2, 4, 'Link relay'), exit(2)),
      mission('Power Cycle', 18, scan(1, 'Trace power'), hold(1, 5, 'Restart grid'), exit(4)),
      mission('Trace Route', 20, scan(3, 'Intercept call'), hold(4, 6, 'Trace source'), exit(1)),
    ],
  },
  {
    name: 'Dust Trail',
    goal: 'Follow the courier’s route and secure the stolen cipher.',
    episodes: [
      mission('Dead Drop', 16, reach(3), hold(2, 6, 'Collect cipher'), exit(2)),
      mission('Ambush', 20, scan(2, 'Find courier'), hold(4, 5, 'Recover radio'), exit(3)),
      mission('Cipher Run', 22, hold(1, 6, 'Decode files'), scan(4, 'Send data'), exit(3)),
    ],
  },
  {
    name: 'Whiteout',
    goal: 'Disable the array and destroy the command drone.',
    episodes: [
      mission('Cold Front', 18, scan(2, 'Check sensors'), hold(3, 5, 'Restore heat'), exit(4)),
      mission(
        'Chain Reaction',
        20,
        hold(2, 4, 'Cut power'),
        hold(4, 4, 'Cut backup'),
        hold(1, 5, 'Shut array'),
        exit(1),
      ),
      mission('Final Signal', 22, boss, hold(3, 5, 'Erase records'), exit(3)),
    ],
  },
  {
    name: 'Black Tide',
    goal: 'Track the missing cargo through the dockyards and secure the manifest.',
    episodes: [
      mission('Customs Check', 16, scan(1, 'Scan cargo'), hold(1, 4, 'Copy manifest'), exit(1)),
      mission('Blind Channel', 18, reach(4), scan(2, 'Tag shipment'), exit(3)),
      mission(
        'Ship to Shore',
        20,
        hold(4, 5, 'Board crane'),
        scan(3, 'Track vessel'),
        scan(4, 'Signal ship'),
        exit(2),
      ),
      mission('Last Ferry', 22, scan(1, 'Find terminal'), hold(2, 6, 'Lower ramp'), exit(4)),
    ],
  },
  {
    name: 'Flashpoint',
    goal: 'Cool the furnaces and stop the runaway production line.',
    episodes: [
      mission('Red Shift', 18, reach(2), hold(3, 5, 'Start coolant'), exit(3)),
      mission('Heat Sink', 20, scan(4, 'Open valve'), scan(3, 'Seal tank'), exit(1)),
      mission('Pressure Drop', 22, scan(2, 'Read gauge'), hold(3, 6, 'Vent steam'), exit(2)),
      mission('Meltdown', 22, boss, scan(2, 'Trip breaker', 5), exit(4)),
    ],
  },
  {
    name: 'Wild Signal',
    goal: 'Locate the remote station and recover its field recordings.',
    episodes: [
      mission('Lost Patrol', 16, reach(3), scan(1, 'Find tracks'), exit(2)),
      mission('Fern Crossing', 18, hold(1, 4, 'Find recorder'), scan(3, 'Test signal'), exit(4)),
      mission('Silent Grove', 20, scan(4, 'Mark trail'), reach(4), hold(2, 5, 'Recover tape'), exit(2)),
      mission(
        'Field Notes',
        22,
        hold(1, 5, 'Copy logs'),
        scan(2, 'Send logs'),
        scan(1, 'Hide trail'),
        exit(3),
      ),
    ],
  },
  {
    name: 'Night Run',
    goal: 'Restore city transit and clear the evacuation platform.',
    episodes: [
      mission('Turnstile', 18, scan(1, 'Find pass'), hold(2, 4, 'Unlock gates'), exit(2)),
      mission('Blue Express', 18, scan(2, 'Read board'), hold(4, 5, 'Route train'), exit(1)),
      mission('Switchyard', 20, reach(1), scan(4, 'Reset points'), hold(3, 5, 'Open tunnel'), exit(3)),
      mission('Midnight Local', 22, hold(2, 5, 'Start train'), scan(3, 'Clear track', 5), exit(3)),
    ],
  },
  {
    name: 'Thin Air',
    goal: 'Realign the mountain dishes and send the distress signal.',
    episodes: [
      mission('Base Camp', 16, scan(2, 'Locate crew'), hold(3, 4, 'Warm radio'), exit(1)),
      mission('Echo Test', 20, reach(2), scan(4, 'Aim west dish'), scan(3, 'Aim east dish'), exit(1)),
      mission('Icebreaker', 20, hold(1, 5, 'Tune radio'), scan(2, 'Fix antenna'), exit(4)),
      mission('Zenith', 22, boss, hold(3, 6, 'Send distress'), exit(2)),
    ],
  },
  {
    name: 'Aftermath',
    goal: 'Trace the last transmission to the mesa and seal the vault.',
    episodes: [
      mission('Gatekeepers', 18, scan(2, 'Find seal'), hold(3, 5, 'Open gate'), exit(3)),
      mission(
        'Carved Path',
        20,
        scan(1, 'Read tablet'),
        scan(4, 'Read glyph'),
        scan(3, 'Decode map'),
        exit(4),
      ),
      mission('Buried Code', 22, hold(2, 6, 'Get code'), scan(2, 'Find vault'), exit(1)),
      mission('End of Line', 24, boss, scan(3, 'Set cipher', 5), hold(1, 6, 'Seal vault'), exit(3)),
    ],
  },
]
// Keep the original 33 completion IDs even as new episodes extend a series.
const additions = [
  [
    mission('Crossed Wires', 22, scan(4, 'Find tap'), hold(1, 8, 'Cut relay'), exit(1)),
    mission('Signal Fire', 24, boss, hold(4, 9, 'Send all clear'), exit(3)),
  ],
  [
    mission('Empty Bazaar', 22, hold(4, 7, 'Check safe'), scan(2, 'Tag carrier'), exit(2)),
    mission('Caravan', 24, scan(1, 'Identify van'), hold(3, 9, 'Stop convoy'), exit(4)),
  ],
  [
    mission('Ice Station', 22, hold(1, 8, 'Read log'), scan(3, 'Warm beacon'), exit(1)),
    mission('Northern Lights', 24, boss, hold(2, 9, 'Reset uplink'), exit(3)),
  ],
  [mission('Deep Water', 24, hold(4, 8, 'Cut moorings'), scan(2, 'Mark cargo'), exit(3))],
  [mission('Cold Steel', 24, scan(2, 'Test coolant'), hold(3, 8, 'Lock furnace'), exit(1))],
  [mission('Last Canopy', 24, hold(3, 8, 'Collect samples'), scan(1, 'Find pilot'), exit(2))],
  [mission('End of Service', 24, scan(4, 'Clear platform'), hold(2, 9, 'Launch train'), exit(1))],
  [mission('Summit Rescue', 24, boss, hold(3, 8, 'Call airlift'), exit(4))],
  [mission('Daybreak', 24, scan(1, 'Confirm seal'), hold(4, 10, 'End broadcast'), exit(2))],
]
let legacy = 0,
  extra = 33
series.forEach((group, map) => {
  for (const ep of group.episodes) ep.saveId = legacy++
  for (const ep of additions[map]) group.episodes.push({ ...ep, saveId: extra++ })
})
export const episodes = series.flatMap((group, map) =>
  group.episodes.map((episode, index) => {
    const goals = [...episode.goals]
    if (goals.length === 3) {
      const actions = [
        'Patch uplink',
        'Trace convoy',
        'Thaw valve',
        'Read seal',
        'Cut fuel',
        'Check tracks',
        'Divert rail',
        'Align dish',
        'Open passage',
      ]
      const node = [2, 4, 1, 3].find((n) => !goals.some(([kind, , id]) => kind === 'SCAN' && id === n))
      goals.splice(1, 0, scan(node, actions[map]))
    }
    const upstairs = goals.findLastIndex((g) => g[0] === 'HOLD')
    if (upstairs >= 0 && index > 0) goals[upstairs] = [...goals[upstairs], true]
    return { ...episode, guards: episode.guards + 12, goals, map, index }
  }),
)
export function describe([kind, amount, number, action, upper, hint], value = null) {
  const time = (value === null ? amount : Math.max(0, Math.ceil(amount - value))) + 's'
  if (!['DISABLE', 'OFFICER', 'EXTRACT', 'REACH', 'COMMAND', 'SCAN', 'HOLD'].includes(kind))
    return action + (upper ? ' ↑ 2F' : '') + (hint ? ' · ' + hint : '')
  if (kind === 'DISABLE') return 'Shoot camera 0' + number
  if (kind === 'OFFICER') return 'Eliminate officer 0' + number
  if (kind === 'EXTRACT' && action) return 'Regroup at gate 0' + number
  if (kind === 'COMMAND') return 'Destroy the command drone'
  if (kind === 'EXTRACT') return 'Extract at gate 0' + number
  if (kind === 'REACH') return 'Enter building 0' + number
  return (
    action +
    ' · ' +
    (kind === 'SCAN' ? 'Node ' : 'Bldg ') +
    '0' +
    number +
    (upper ? ' ↑ 2F' : '') +
    ' · ' +
    time
  )
}
export function setupEpisode(s, K, episode) {
  s[K.SITE] = episode.site ?? 0
  s[K.CONDITION] = episode.condition ?? 0
  s[K.MAP_ID] = episode.biome ?? episode.map
  s[K.STAGE] = episode.stage ?? 0
  s[K.ROUTE] = episode.dispatch
    ? 1000 + episode.id * K.STAGES + episode.stage
    : episode.index + 5 * s[K.STAGE] + (episode.site ? 100 + episode.map * 100 : 0)
  s[K.GUARDS] = episode.guards
  s[K.TASK_COUNT] = episode.goals.length
  episode.goals.forEach(([kind, amount, room = 0], i) => s.set([K[kind], amount, room], K.TASKS + 3 * i))
  s[K.UP_TASK] = episode.goals.findIndex((g) => g[4]) + 1
  prepareWorld(s, K, episode)
  if (episode.site) s[K.CODE] = [123, 132, 213, 231, 312, 321][(episode.saveId + episode.stage) % 6]
}

export function phase(ep, stage = 0, legacy = false) {
  if (legacy === true) return legacyPhase(ep, stage)
  const id = ep.id ?? episodes.indexOf(ep)
  const base = { ...episodes[id], id }
  if (legacy === 22) return { ...operation(base, stage), legacy: 22 }
  return assignment(base, stage)
}
// Restore only the in-progress stage of a v2.1 save with its original
// collision layout and tasks. Every subsequent stage uses the new itinerary.
const operations = [
  ['Insertion', 'Read dispatch', 'Open route'],
  ['First light', 'Cut perimeter power', 'Locate beacon'],
  ['Silent approach', 'Clone pass', 'Trace guards'],
  ['Lost contact', 'Restore comms', 'Decode distress'],
  ['Counterwatch', 'Copy patrol log', 'Find blind spot'],
  ['Side channel', 'Trace repeater', 'Upload key'],
  ['Blackout', 'Trip switch', 'Reset grid'],
  ['The informant', 'Collect evidence', 'Relay orders'],
  ['Forward post', 'Recover orders', 'Patch radio'],
  ['Interception', 'Track courier', 'Decrypt route'],
  ['High ground', 'Locate observer', 'Signal squad'],
  ['False trail', 'Plant decoy', 'Send diversion'],
  ['Under pressure', 'Secure supplies', 'Call transport'],
  ['Wiretap', 'Record channel', 'Trace command'],
  ['Last defense', 'Open barrier', 'Lift lockdown'],
  ['Infiltration', 'Steal clearance', 'Find entrance'],
  ['Final approach', 'Trace target', 'Arm uplink'],
]
function legacyPhase(ep, stage = 0) {
  const base = episodes[ep.id ?? episodes.indexOf(ep)]
  const id = episodes.indexOf(base)
  if (stage === operations.length) return { ...base, id, stage, chapter: base.name }
  const [chapter, a, b] = operations[stage],
    seed = stage + base.index + base.map
  const r = 1 + (seed % 4),
    n = 1 + ((seed * 3) % 4)
  const camera = (i) => ['DISABLE', 1, i + 1]
  const officer = (i) => ['OFFICER', 1, i + 1]
  const upstairs = [...hold(r, 6 + (stage % 4), a), true]
  let goals
  if (stage === 0)
    goals = base.goals
      .slice(0, 3)
      .map((g, i) =>
        g[0] === 'COMMAND'
          ? camera(i)
          : g[0] === 'REACH'
            ? g
            : [g[0], g[1], g[2], [a, 'Trace signal', b][i], g[4]],
      )
  else
    switch ((stage + id) % 6) {
      case 0:
        goals = [camera(0), upstairs, scan(n, b, 6)]
        break
      case 1:
        goals = [scan(n, a, 5), officer(1), [...hold(r, 8, b), true]]
        break
      case 2:
        goals = [upstairs, camera(1), hold((r % 4) + 1, 8, b)]
        break
      case 3:
        goals = [officer(0), hold(r, 7, a), scan(n, b, 7)]
        break
      case 4:
        goals = [scan(n, a, 6), camera(1), [...hold(r, 9, b), true]]
        break
      default:
        goals = [upstairs, scan(n, b, 5), officer(2)]
    }
  return { ...base, id, stage, chapter, goals: [...goals, ['EXTRACT', 1, r, 'Rally']] }
}
