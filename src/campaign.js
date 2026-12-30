import { series, episodes, describe } from './missions.js'
import { maps, guns } from './catalog.js'
import relay from '../assets/map-0.webp'
import ruins from '../assets/map-1.webp'
import frost from '../assets/map-2.webp'

const $ = (id) => document.getElementById(id)
const key = 'dead-signal.campaign.v1'
const art = [relay, ruins, frost]

export function campaign(cfg, launch) {
  const dialog = $('briefing')
  const completed = new Set()
  try {
    for (const id of JSON.parse(localStorage.getItem(key)) || []) {
      if (Number.isInteger(id) && episodes[id]) completed.add(id)
    }
  } catch {}
  let chosen = 0
  const available = (id) => episodes[id].index === 0 || completed.has(id - 1)
  function first(map) {
    const id = episodes.findIndex((ep, i) => ep.map === map && !completed.has(i))
    return id < 0 ? episodes.findIndex((ep) => ep.map === map) : id
  }
  function select(id) {
    chosen = id
    const episode = episodes[id]
    const map = episode.map
    $('seriesGoal').textContent = series[map].goal
    $('seriesMap').textContent = maps[map].name
    $('campaignTotal').textContent = completed.size + ' / ' + episodes.length + ' complete'
    $('seriesList').replaceChildren()
    series.forEach((group, i) => {
      const button = document.createElement('button')
      button.dataset.series = i
      button.style.backgroundImage = 'linear-gradient(90deg,#060b10ef,#10192266),url(' + art[i] + ')'
      button.setAttribute('aria-pressed', i === map)
      const progress = episodes.filter((ep, j) => ep.map === i && completed.has(j)).length
      button.innerHTML =
        '<span>Series 0' + (i + 1) + ' · ' + progress + '/' + group.episodes.length + '</span>' + group.name
      button.onclick = () => select(first(i))
      $('seriesList').append(button)
    })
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
    $('startEpisode').disabled = !available(id)
    $('startEpisode').textContent = !available(id)
      ? 'Finish episode 0' + episode.index
      : completed.has(id)
        ? 'Replay episode'
        : 'Start episode'
    $('missionWeapon').textContent = guns[cfg.gun].name + '  /  Wave 0' + episode.wave
  }
  function open(id = episodes.findIndex((_, i) => !completed.has(i))) {
    select(id < 0 ? 0 : id)
    dialog.showModal()
  }
  function complete(episode) {
    completed.add(episodes.indexOf(episode))
    try {
      localStorage.setItem(key, JSON.stringify([...completed]))
    } catch {
      return 'Progress saved for this session only.'
    }
    if (completed.size === episodes.length) return 'All three series complete.'
    if (episode.index === series[episode.map].episodes.length - 1)
      return series[episode.map].name + ' complete.'
    return 'Episode 0' + (episode.index + 2) + ' unlocked.'
  }
  $('exitBriefing').onclick = () => dialog.close()
  $('startEpisode').onclick = () => {
    if (!available(chosen)) return
    dialog.close()
    launch(episodes[chosen])
  }
  return { open, complete, dialog }
}
