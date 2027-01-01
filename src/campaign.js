import { checkpoint, clearRun } from './checkpoints.js'
import { series, episodes, describe, phase } from './missions.js'
import { locations as maps, guns } from './catalog.js'
import atlas from '../assets/districts.webp'
import relay from '../assets/region-0.webp'
import ruins from '../assets/region-1.webp'
import frost from '../assets/region-2.webp'
import port from '../assets/map-3.webp'
import works from '../assets/map-4.webp'
import canopy from '../assets/map-5.webp'
import rail from '../assets/map-6.webp'
import summit from '../assets/map-7.webp'
import mesa from '../assets/map-8.webp'

const $ = (id) => document.getElementById(id)
const key = 'dead-signal.campaign.v1'
const art = [relay, ruins, frost, port, works, canopy, rail, summit, mesa]

export function campaign(cfg, launch, host) {
  const dialog = $('briefing')
  const completed = new Set()
  try {
    for (const id of JSON.parse(localStorage.getItem(key)) || []) {
      const current = episodes.findIndex((ep) => ep.saveId === id)
      if (current >= 0) completed.add(current)
    }
  } catch {}
  let chosen = 0
  const unlocked = (map) => episodes.every((ep, id) => ep.map >= map || completed.has(id))
  const available = (id) =>
    !!episodes[id] &&
    unlocked(episodes[id].map) &&
    (completed.has(id) ||
      episodes.every((ep, i) => ep.map !== episodes[id].map || i >= id || completed.has(i)))
  function first(map) {
    const id = episodes.findIndex((ep, i) => ep.map === map && !completed.has(i))
    return id < 0 ? episodes.findIndex((ep) => ep.map === map) : id
  }
  function preview(current) {
    const list = $('tripStops')
    $('tripTitle').textContent = current.name
    list.replaceChildren()
    for (let i = 0; i < STATE_OFFSETS.STAGES; i++) {
      const step = i === current.stage ? current : phase(episodes[current.id], i)
      const item = document.createElement('li')
      const story = phase(episodes[current.id], i)
      if (i % 6 === 0) {
        const leg = document.createElement('div')
        leg.className = 'actHead'
        leg.setAttribute('role', 'presentation')
        const pic = document.createElement('div')
        pic.className = 'actPhoto'
        const tile = story.id * 3 + story.act
        pic.style.backgroundImage = 'url(' + atlas + ')'
        pic.style.backgroundPosition = (tile % 9) * 12.5 + '% ' + (Math.floor(tile / 9) * 100) / 14 + '%'
        const info = document.createElement('div'),
          label = document.createElement('strong'),
          dispatch = document.createElement('p')
        label.textContent = 'Act 0' + (story.act + 1) + '   /   ' + story.district
        dispatch.textContent = story.dispatch
        const report = document.createElement('small')
        report.textContent = story.report
        info.append(label, dispatch, report)
        leg.append(pic, info)
        list.append(leg)
      }
      const note = document.createElement('div'),
        line = document.createElement('strong'),
        name = document.createElement('h3'),
        goals = document.createElement('p')
      if (i === current.stage) item.setAttribute('aria-current', 'step')
      line.textContent =
        String(i + 1).padStart(2, '0') +
        '  /  ' +
        (step.district ? maps[step.biome].name : 'Saved stage') +
        (i === current.stage ? '   •   CURRENT' : i < current.stage ? '   ✓' : '')
      name.textContent = step.chapter
      goals.textContent = step.goals.map((g) => describe(g)).join(' → ')
      note.append(line, name, goals)
      item.append(note)
      list.append(item)
    }
    $('itinerary').showModal()
    if (!current.stage) $('itinerary').scrollTop = 0
    else list.querySelector('[aria-current]').scrollIntoView({ block: 'center' })
  }
  $('closeTrip').onclick = () => $('itinerary').close()
  function select(id) {
    chosen = id
    const data = checkpoint(id)
    const episode = phase(episodes[id], data?.stage ?? 0, data?.legacy)
    $('missionLevel').value = data?.rows[0][STATE_OFFSETS.LEVEL] ?? cfg.level
    $('phaseStatus').textContent = 'Route · ' + (episode.stage + 1) + ' / ' + STATE_OFFSETS.STAGES + ' ›'
    $('phaseStatus').onclick = () => preview(episode)
    $('freshRun').hidden = !data
    $('freshRun').textContent = 'Start over'
    $('freshRun').onclick = () => {
      if ($('freshRun').textContent === 'Start over') {
        $('freshRun').textContent = 'Confirm restart'
        return
      }
      clearRun(id, false)
      select(id)
    }
    const map = episode.map
    $('seriesGoal').textContent =
      episode.dispatch ??
      'Finish this saved stage to join the new story. Choose Start over to play it from the beginning.'
    $('seriesMap').textContent = episode.district ?? maps[episode.biome ?? map].name
    $('campaignTotal').textContent = completed.size + ' / ' + episodes.length + ' complete'
    $('seriesList').replaceChildren()
    series.forEach((group, i) => {
      const button = document.createElement('button')
      button.dataset.series = i
      button.disabled = !unlocked(i)
      if (button.disabled) button.title = 'Complete ' + series[i - 1].name + ' first'
      button.style.backgroundImage = 'linear-gradient(90deg,#060b10ef,#10192266),url(' + art[i] + ')'
      button.setAttribute('aria-pressed', i === map)
      const progress = episodes.filter((ep, j) => ep.map === i && completed.has(j)).length
      button.innerHTML =
        '<span>Series 0' + (i + 1) + ' · ' + progress + '/' + group.episodes.length + '</span>' + group.name
      if (button.disabled) button.querySelector('span').textContent = 'Locked · Series 0' + (i + 1)
      button.onclick = () => select(first(i))
      $('seriesList').append(button)
    })
    $('nextSeries').disabled = map === series.length - 1 || !unlocked(map + 1)
    $('prevSeries').disabled = map === 0
    $('seriesList').children[map]?.scrollIntoView({ block: 'nearest', inline: 'center' })
    $('episodeList').replaceChildren()
    episodes.forEach((ep, i) => {
      if (ep.map !== map) return
      const button = document.createElement('button')
      button.dataset.episode = i
      button.setAttribute('aria-pressed', i === id)
      button.innerHTML = '<span>0' + (ep.index + 1) + '</span>' + ep.name
      const status = document.createElement('span')
      status.textContent = completed.has(i) ? '✓' : available(i) ? '›' : 'Locked'
      button.append(status)
      button.onclick = () => select(i)
      $('episodeList').append(button)
    })
    $('objectives').replaceChildren(
      ...episode.goals.map((goal) => {
        const li = document.createElement('li')
        li.textContent = describe(goal)
        return li
      }),
    )
    $('hostEpisode').disabled = $('startEpisode').disabled = !available(id)
    $('startEpisode').textContent = !available(id)
      ? 'Finish episode 0' + episode.index
      : data
        ? 'Continue game'
        : completed.has(id)
          ? 'Replay episode'
          : 'Start episode'
    $('missionWeapon').textContent = guns[cfg.gun].name + ' / ' + episode.guards + ' guards'
  }
  $('missionLevel').onchange = () => {
    $('level').value = $('missionLevel').value
    $('level').dispatchEvent(new Event('input'))
  }
  function open(id) {
    if (id === undefined) {
      try {
        const last = Number(localStorage.getItem('dead-signal.last.v21'))
        if (episodes[last] && checkpoint(last)) id = last
      } catch {}
      id ??= episodes.findIndex((_, i) => !completed.has(i))
    }
    select(
      id >= 0 && available(id)
        ? id
        : Math.max(
            0,
            episodes.findIndex((_, i) => available(i) && !completed.has(i)),
          ),
    )
    dialog.showModal()
    $('seriesList').children[episodes[chosen].map].scrollIntoView({ block: 'nearest', inline: 'center' })
  }
  function complete(episode) {
    completed.add(episode.id)
    try {
      localStorage.setItem(key, JSON.stringify([...completed].map((i) => episodes[i].saveId)))
    } catch {
      return 'Progress saved for this session only.'
    }
    if (completed.size === episodes.length) return 'All series complete.'
    if (episodes.every((ep, i) => ep.map !== episode.map || completed.has(i)))
      return series[episode.map].name + ' complete.'
    if (episode.index === series[episode.map].episodes.length - 1) return 'Episode complete.'
    return 'Episode 0' + (episode.index + 2) + ' unlocked.'
  }
  $('prevSeries').onclick = () => select(first((episodes[chosen].map + series.length - 1) % series.length))
  $('nextSeries').onclick = () => select(first((episodes[chosen].map + 1) % series.length))
  $('exitBriefing').onclick = () => dialog.close()
  $('startEpisode').onclick = () => {
    if (!available(chosen)) return
    dialog.close()
    const data = checkpoint(chosen)
    if (data) data.rows[0][STATE_OFFSETS.LEVEL] = +$('missionLevel').value
    launch(phase(episodes[chosen], data?.stage ?? 0, data?.legacy), data)
  }
  $('hostEpisode').onclick = () => {
    if (!available(chosen)) return
    dialog.close()
    $('missionLevel').onchange()
    host(chosen)
  }
  return { open, complete, dialog, available }
}
