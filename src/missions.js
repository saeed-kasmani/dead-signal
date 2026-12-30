// A series follows one location. Goals run in order, with the same definitions
// feeding the briefing, the HUD and the Blood simulation.
const reach = (room) => ['REACH', 1, room]
const hold = (room, seconds) => ['HOLD', seconds, room]
const kills = (count) => ['ELIMINATE', count]
export const series = [
  {
    name: 'Dead Air',
    goal: 'Restore the relay and trace the source of the jamming.',
    episodes: [
      { name: 'First Contact', wave: 1, goals: [kills(2), reach(3)] },
      { name: 'Power Cycle', wave: 1, goals: [hold(2, 8), reach(1)] },
      { name: 'Trace Route', wave: 2, goals: [kills(6), hold(4, 10)] },
    ],
  },
  {
    name: 'Dust Trail',
    goal: 'Follow the courier’s route and secure the stolen cipher.',
    episodes: [
      { name: 'Dead Drop', wave: 1, goals: [reach(3), reach(2), hold(2, 6)] },
      { name: 'Ambush', wave: 2, goals: [['CLEAR', 2], reach(4)] },
      { name: 'Cipher Run', wave: 3, goals: [hold(1, 12), reach(3)] },
    ],
  },
  {
    name: 'Whiteout',
    goal: 'Disable the array and destroy the command drone.',
    episodes: [
      { name: 'Cold Front', wave: 2, goals: [['SURVIVE', 35], reach(3)] },
      { name: 'Chain Reaction', wave: 3, goals: [hold(2, 8), hold(4, 8), hold(1, 8)] },
      { name: 'Final Signal', wave: 5, goals: [['COMMAND', 1], reach(3)] },
    ],
  },
]
export const episodes = series.flatMap((group, map) =>
  group.episodes.map((episode, index) => ({ ...episode, map, index })),
)
export function describe([kind, amount, room], value = null) {
  const building = 'Building 0' + room
  const time = (value === null ? amount : Math.max(0, Math.ceil(amount - value))) + 's'
  const count = (value === null ? '' : Math.floor(value) + '/') + amount
  switch (kind) {
    case 'REACH':
      return 'Reach ' + building
    case 'HOLD':
      return 'Hold ' + building + ' · ' + time
    case 'ELIMINATE':
      return 'Eliminate ' + count + ' enemies'
    case 'CLEAR':
      return 'Clear ' + count + ' waves'
    case 'SURVIVE':
      return 'Survive ' + time
    case 'COMMAND':
      return 'Destroy the command drone'
  }
}
export function setupEpisode(s, K, episode) {
  s[K.MAP_ID] = episode.map
  s[K.WAVE] = episode.wave - 1
  s[K.TASK_COUNT] = episode.goals.length
  episode.goals.forEach(([kind, amount, room = 0], i) => s.set([K[kind], amount, room], K.TASKS + 3 * i))
}
