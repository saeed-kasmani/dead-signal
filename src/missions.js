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
      mission('First Contact', 3, hold(3, 3, 'Get access key'), hold(2, 4, 'Link relay'), exit(2)),
      mission('Power Cycle', 4, scan(1, 'Trace power'), hold(1, 5, 'Restart grid'), exit(4)),
      mission('Trace Route', 5, scan(3, 'Intercept call'), hold(4, 6, 'Trace source'), exit(1)),
    ],
  },
  {
    name: 'Dust Trail',
    goal: 'Follow the courier’s route and secure the stolen cipher.',
    episodes: [
      mission('Dead Drop', 3, reach(3), hold(2, 6, 'Collect cipher'), exit(2)),
      mission('Ambush', 5, scan(2, 'Find courier'), hold(4, 5, 'Recover radio'), exit(3)),
      mission('Cipher Run', 6, hold(1, 6, 'Decode files'), scan(4, 'Send data'), exit(3)),
    ],
  },
  {
    name: 'Whiteout',
    goal: 'Disable the array and destroy the command drone.',
    episodes: [
      mission('Cold Front', 4, scan(2, 'Check sensors'), hold(3, 5, 'Restore heat'), exit(4)),
      mission(
        'Chain Reaction',
        5,
        hold(2, 4, 'Cut power'),
        hold(4, 4, 'Cut backup'),
        hold(1, 5, 'Shut array'),
        exit(1),
      ),
      mission('Final Signal', 6, boss, hold(3, 5, 'Erase records'), exit(3)),
    ],
  },
  {
    name: 'Black Tide',
    goal: 'Track the missing cargo through the dockyards and secure the manifest.',
    episodes: [
      mission('Customs Check', 3, scan(1, 'Scan cargo'), hold(1, 4, 'Copy manifest'), exit(1)),
      mission('Blind Channel', 4, reach(4), scan(2, 'Tag shipment'), exit(3)),
      mission(
        'Ship to Shore',
        5,
        hold(4, 5, 'Board crane'),
        scan(3, 'Track vessel'),
        scan(4, 'Signal ship'),
        exit(2),
      ),
      mission('Last Ferry', 6, scan(1, 'Find terminal'), hold(2, 6, 'Lower ramp'), exit(4)),
    ],
  },
  {
    name: 'Flashpoint',
    goal: 'Cool the furnaces and stop the runaway production line.',
    episodes: [
      mission('Red Shift', 4, reach(2), hold(3, 5, 'Start coolant'), exit(3)),
      mission('Heat Sink', 5, scan(4, 'Open valve'), scan(3, 'Seal tank'), exit(1)),
      mission('Pressure Drop', 6, scan(2, 'Read gauge'), hold(3, 6, 'Vent steam'), exit(2)),
      mission('Meltdown', 6, boss, scan(2, 'Trip breaker', 5), exit(4)),
    ],
  },
  {
    name: 'Wild Signal',
    goal: 'Locate the remote station and recover its field recordings.',
    episodes: [
      mission('Lost Patrol', 3, reach(3), scan(1, 'Find tracks'), exit(2)),
      mission('Fern Crossing', 4, hold(1, 4, 'Find recorder'), scan(3, 'Test signal'), exit(4)),
      mission('Silent Grove', 5, scan(4, 'Mark trail'), reach(4), hold(2, 5, 'Recover tape'), exit(2)),
      mission(
        'Field Notes',
        6,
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
      mission('Turnstile', 4, scan(1, 'Find pass'), hold(2, 4, 'Unlock gates'), exit(2)),
      mission('Blue Express', 4, scan(2, 'Read board'), hold(4, 5, 'Route train'), exit(1)),
      mission('Switchyard', 5, reach(1), scan(4, 'Reset points'), hold(3, 5, 'Open tunnel'), exit(3)),
      mission('Midnight Local', 6, hold(2, 5, 'Start train'), scan(3, 'Clear track', 5), exit(3)),
    ],
  },
  {
    name: 'Thin Air',
    goal: 'Realign the mountain dishes and send the distress signal.',
    episodes: [
      mission('Base Camp', 3, scan(2, 'Locate crew'), hold(3, 4, 'Warm radio'), exit(1)),
      mission('Echo Test', 5, reach(2), scan(4, 'Aim west dish'), scan(3, 'Aim east dish'), exit(1)),
      mission('Icebreaker', 5, hold(1, 5, 'Tune radio'), scan(2, 'Fix antenna'), exit(4)),
      mission('Zenith', 6, boss, hold(3, 6, 'Send distress'), exit(2)),
    ],
  },
  {
    name: 'Aftermath',
    goal: 'Trace the last transmission to the mesa and seal the vault.',
    episodes: [
      mission('Gatekeepers', 4, scan(2, 'Find seal'), hold(3, 5, 'Open gate'), exit(3)),
      mission(
        'Carved Path',
        5,
        scan(1, 'Read tablet'),
        scan(4, 'Read glyph'),
        scan(3, 'Decode map'),
        exit(4),
      ),
      mission('Buried Code', 6, hold(2, 6, 'Get code'), scan(2, 'Find vault'), exit(1)),
      mission('End of Line', 7, boss, scan(3, 'Set cipher', 5), hold(1, 6, 'Seal vault'), exit(3)),
    ],
  },
]
export const episodes = series.flatMap((group, map) =>
  group.episodes.map((episode, index) => ({ ...episode, map, index })),
)
export function describe([kind, amount, number, action], value = null) {
  const time = (value === null ? amount : Math.max(0, Math.ceil(amount - value))) + 's'
  if (kind === 'COMMAND') return 'Destroy the command drone'
  if (kind === 'EXTRACT') return 'Extract at gate 0' + number
  if (kind === 'REACH') return 'Enter building 0' + number
  return action + ' · ' + (kind === 'SCAN' ? 'Node ' : 'Bldg ') + '0' + number + ' · ' + time
}
export function setupEpisode(s, K, episode) {
  s[K.MAP_ID] = episode.map
  s[K.ROUTE] = episode.map >= 3 ? episode.index : 0
  s[K.GUARDS] = episode.guards
  s[K.TASK_COUNT] = episode.goals.length
  episode.goals.forEach(([kind, amount, room = 0], i) => s.set([K[kind], amount, room], K.TASKS + 3 * i))
}
