import { slot } from './network.js'
const K = STATE_OFFSETS
export const teamNames = ['Atlas', 'Viper']
export function scoreboard(s) {
  const board = document.getElementById('scoreboard')
  const scores = document.getElementById('scores')
  let last = ''
  function render(names, me) {
    const teams = s[K.ONLINE] === 3
    const rows = []
    for (let i = 0; i < K.MAX_PLAYERS; i++) {
      const p = slot(i)
      if (!s[p + K.ACTIVE]) continue
      rows.push({
        name: names[i] || 'Player',
        local: i === me,
        team: s[p + K.TEAM],
        k: s[p + K.KILLS],
        d: s[p + K.DEATHS],
        a: s[p + K.ASSISTS],
      })
    }
    const key = JSON.stringify([rows, teams, s[K.TEAM_SCORE], s[K.TEAM_SCORE + 1]])
    if (key === last) return
    last = key
    rows.sort((a, b) => b.k - a.k || b.a - a.a || a.d - b.d)
    scores.replaceChildren()
    for (const team of teams ? [0, 1] : [0]) {
      const table = document.createElement('table')
      const header = table.createTHead().insertRow()
      if (teams) table.dataset.team = team
      for (const title of [
        teams ? teamNames[team] + '  /  ' + s[K.TEAM_SCORE + team] : 'Player',
        'Kills',
        'Deaths',
        'Assists',
      ]) {
        const cell = document.createElement('th')
        cell.textContent = title
        header.append(cell)
      }
      const body = table.createTBody()
      for (const row of rows) {
        if (teams && row.team !== team) continue
        const tr = body.insertRow()
        if (row.local) tr.className = 'self'
        for (const value of [row.name + (row.local ? ' · YOU' : ''), row.k, row.d, row.a])
          tr.insertCell().textContent = value
      }
      scores.append(table)
    }
  }
  return {
    render,
    show(visible) {
      board.hidden = !visible
    },
    reset() {
      board.hidden = true
      last = ''
      document.body.append(board)
    },
    final(names, me) {
      render(names, me)
      document.getElementById('results').append(board)
      board.hidden = false
    },
    get visible() {
      return !board.hidden
    },
  }
}
