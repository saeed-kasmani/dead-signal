import { series, episodes, describe } from './missions.js'
import { locations as maps, guns } from './catalog.js'
import relay from '../assets/map-0.webp'
import ruins from '../assets/map-1.webp'
import frost from '../assets/map-2.webp'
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
      if (Number.isInteger(id) && episodes[id]) completed.add(id)
    }
  } catch {}
  let chosen = 0
  const available = (id) => episodes[id].index === 0 || completed.has(id - 1) || completed.has(id)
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
      : completed.has(id)
        ? 'Replay episode'
        : 'Start episode'
    $('missionWeapon').textContent = guns[cfg.gun].name + ' / ' + episode.guards + ' guards'
  }
  function open(id = episodes.findIndex((_, i) => !completed.has(i))) {
    select(id < 0 ? 0 : id)
    dialog.showModal()
    $('seriesList').children[episodes[chosen].map].scrollIntoView({ block: 'nearest', inline: 'center' })
  }
  function complete(episode) {
    completed.add(episodes.indexOf(episode))
    try {
      localStorage.setItem(key, JSON.stringify([...completed]))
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
    launch(episodes[chosen])
  }
  $('hostEpisode').onclick = () => {
    if (!available(chosen)) return
    dialog.close()
    host(chosen)
  }
  return { open, complete, dialog, available }
}
