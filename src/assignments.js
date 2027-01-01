import { stories } from './stories.js'

// A design record consists of a site, its main verb and the four orders.
// Lowercase orders depend on the earlier uppercase action. All four are
// evaluated by Blood, including when a guest completes the objective.
export const conditions = [
  'Clear · Normal patrols',
  'Fog · Shorter sight lines',
  'Machinery · Shots carry less',
  'Lockdown · Faster cameras',
  'Outage · Cameras cycle off',
  'Field support · Kits recharge faster',
  'Echoes · Shots carry farther',
  'Red alert · Wider alarm response',
  'Overwatch · Longer sentry sight lines',
]
const orders = {
  A: ['TAKE', 1, 'Collect the pass'],
  R: ['ROOF', 1, 'Check upstairs records', true],
  Q: ['BREACH', 1, 'Shoot the yellow X'],
  E: ['EYE_CAM', 1, 'Shoot the camera'],
  O: ['BLACKOUT', 4, 'Destroy all cameras'],
  S: ['SCOPE', 2, 'Sight the beacon'],
  F: ['FUSE', 1, 'Shoot the red switch'],
  K: ['KEYPAD', 3, 'Shoot switches in order'],
  I: ['SNEAK', 4, 'Slip past surveillance'],
  G: ['GHOST', 4, 'Hide from surveillance'],
  T: ['TAP', 5, 'Listen without firing'],
  H: ['HUNT', 3, 'Stop the patrol'],
  W: ['SWEEP', 2, 'Clear both floors'],
  V: ['TRACK', 2],
  D: ['DEFEND', 14, 'Hold the upper floor', true],
  N: ['DRAIN', 8, 'Secure the perimeter'],
  Y: ['DUAL', 2, 'Link both pads'],
  U: ['USE', 4],
  L: ['LURE', 2],
  l: ['SURVIVE', 16, 'Survive the response'],
  P: ['PLANT', 4],
  p: ['WITHDRAW', 1, 'Fall back 18 m'],
  X: ['LOAD_CASE', 1, 'Collect the case'],
  x: ['DELIVER', 1],
  J: ['USE', 3],
  j: ['SPRINT_TO', 1, 'Race to the cutoff'],
  C: ['CHARGE', 5],
  c: ['CHAIN', 3, 'Link the next circuit'],
  B: ['CHOICE', 1],
  b: ['BRANCH', 1, 'Follow the chosen route'],
  M: ['ESCORT', 165],
  q: ['TEAM_UP', 1, 'Meet at the pier'],
  Z: ['EXTRACT', 1],
}
const hints = {
  S: 'Use sights',
  V: 'Use sights',
  K: 'Shoot in order',
  I: 'Crouch unseen',
  G: 'Stay hidden',
  T: 'No firing',
  Y: 'Link pads',
  M: 'Stay within 9 m',
  B: 'Street or office',
  N: 'Keep 6 m clear',
}
const props = [
  '',
  'cargo crane truck shed',
  'rock shed barrier dish',
  'market house wall tree',
  'stack tank pipe shed',
  'pipe rock tree log',
  'pine log watch house',
  'kiosk car barrier shed',
  'watch dish hangar barrier',
  'tree tree log tent',
  'city barrier car tree',
  'crane tank cargo truck',
  'arch house market wall',
  'watch truck tent hangar',
  'pipe truck shed stack',
  'neon kiosk city car',
  'arch rock wall watch',
  'wall truck barrier watch',
]
// Profile of the surrounding streets, separate from the working site.
const neighborhoods = [
  'city car dish tree',
  'stack pipe tank barrier',
  'dish car kiosk truck',
  'neon watch city dish',
  'house arch tree tent',
  'house market wall shed',
  'truck watch barrier rock',
  'kiosk market house arch',
  'market tent wall car',
  'truck cargo tent rock',
  'hangar tent dish wall',
  'tank pipe stack hangar',
  'dish watch barrier truck',
  'tank rock tent shed',
  'dish pine watch barrier',
  'cargo truck shed wall',
  'tree rock crane dish',
  'crane pipe truck cargo',
  'kiosk car cargo barrier',
  'tank crane shed watch',
  'stack truck shed wall',
  'tank pipe tree rock',
  'pipe stack tank barrier',
  'hangar stack truck pipe',
  'cargo shed tank wall',
  'tree tent watch log',
  'tree pipe shed log',
  'tree rock tree dish',
  'tent house tree shed',
  'hangar tree watch tent',
  'kiosk wall neon car',
  'city neon barrier kiosk',
  'cargo shed truck wall',
  'house kiosk car neon',
  'barrier tent car truck',
  'tent pine log house',
  'pine rock dish watch',
  'pine pipe shed tank',
  'watch rock arch dish',
  'hangar tent truck pine',
  'arch wall market rock',
  'rock tree house arch',
  'rock shed wall dish',
  'watch barrier truck arch',
  'kiosk dish car city',
]

// Supporting pickups and records follow the investigation between acts.
const evidence = [
  'dispatch card|switchboard log',
  'coil key|power readings',
  'phone chip|caller list',
  'cable probe|wiring plan',
  'flare kit|watch notes',
  'clay stamp|shipment list',
  'convoy key|vehicle log',
  'code wheel|printer proofs',
  'trader badge|arrest notes',
  'wagon seal|toll records',
  'thermometer|forecast log',
  'breaker key|wiring chart',
  'flight badge|control log',
  'core tag|sample book',
  'landing card|flight roster',
  'dock pass|weigh tickets',
  'buoy tag|channel chart',
  'crane key|load sheet',
  'ferry token|passenger list',
  'dive knife|depth report',
  'shift badge|crew roster',
  'pipe seal|flow readings',
  'gauge kit|valve map',
  'safety tag|casting orders',
  'alloy chip|mill records',
  'trail marker|patrol notes',
  'reel spool|tape catalog',
  'field mic|sound levels',
  'sample tag|survey notes',
  'flight tag|cargo list',
  'fare card|station log',
  'blue ticket|express times',
  'point key|rail diagram',
  'starter fuse|service sheet',
  'seat ticket|dispatch list',
  'rope clip|climber log',
  'signal meter|echo timings',
  'heat cable|lift manual',
  'range card|ridge chart',
  'medical kit|airlift list',
  'gate token|family ledger',
  'chalk block|survey map',
  'glass shard|library index',
  'door key|vault plan',
  'radio handset|roll sheet',
].map((pair) => pair.split('|'))

export function assignment(ep, stage) {
  const story = stories[ep.id]
  if (story.name !== ep.name) throw Error('Missing story for ' + ep.name)
  const act = Math.floor(stage / 6)
  const { tasks, biome, district, dispatch, condition } = story.acts[act]
  const task = tasks[stage % 6]
  const site = parseInt(task[0], 36),
    focus = task[1],
    sequence = task.slice(2, 6)
  const chapter = task.slice(7)
  // Cross back through previously cleared blocks on selected incursions.
  // Keep timed links close, the tram on its track, and charges at one point.
  const reverse = (ep.id + stage) % 3 === 1 && !/[JCM]/.test(sequence)
  const sectors = reverse ? [1, 3, 2, 4] : [1, 2, 3, 4]
  if (focus === 'M') sectors.splice(0, 4, 1, 1, 3, 4)
  const goals = Array.from(sequence, (letter, i) => {
    const [kind, amount, label, high = false] = orders[letter]
    const d = letter === 'p' ? sectors[i - 1] : sectors[i]
    const main = letter === (focus === 'X' ? 'x' : focus)
    const [item, record] = evidence[ep.id]
    const support = {
      A: 'Take the ' + item,
      R: 'Read ' + record,
      D: 'Hold ' + district,
      N: 'Secure ' + district,
      H: 'Hunt patrol 0' + d,
      W: 'Clear building 0' + d,
      E: 'Shoot camera 0' + d,
      T: 'Tap channel 0' + d + ' silently',
      F: 'Shoot fuse 0' + d,
      K: 'Shoot switches in order',
      S: 'Sight beacon 0' + d,
      Q: 'Shoot the yellow X',
      X: 'Collect the transport case',
    }
    const goal = [kind, amount, d, main ? chapter : (support[letter] ?? label), high]
    if (hints[letter] && (main || letter === 'I' || letter === 'S' || letter === 'N'))
      goal.push(hints[letter])
    return goal
  })
  return {
    ...ep,
    stage,
    site,
    chapter,
    goals,
    biome,
    act,
    condition,
    report: conditions[condition],
    district,
    dispatch,
    ending: story.ending,
    stock: props[site] + ' ' + neighborhoods[ep.id],
  }
}
