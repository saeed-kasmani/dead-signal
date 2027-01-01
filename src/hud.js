import { instruction } from './operations.js'
import { regions } from './world.js'
import { describe } from './missions.js'
import { guns } from './catalog.js'
import { Vector3 } from 'three'
const K = STATE_OFFSETS
export const pad = (v, n = 2) => String(v).padStart(n, '0')
export function hud(canvas, s) {
  const c = canvas.getContext('2d')
  let W, H, R
  function resize() {
    W = innerWidth
    H = innerHeight
    const d = Math.min(devicePixelRatio, 2)
    canvas.width = W * d
    canvas.height = H * d
    c.setTransform(d, 0, 0, d, 0, 0)
    R = Math.max(0.65, Math.min(W / 1250, H / 720, 1.5))
  }
  resize()
  let mark = 0,
    killed = false,
    bonus = '',
    timer = 0,
    banner = 0,
    critical = false
  function message(msg) {
    bonus = msg
    timer = 1.3
  }
  function shot() {
    if (!s[K.RESULT]) return
    mark = 0.16
    killed = s[K.RESULT] === 3
    critical = s[K.RESULT] === 2
    if (killed)
      message(
        s[K.ONLINE] === 1 || s[K.ONLINE] === 3
          ? 'PLAYER DOWN'
          : '+' + s[K.SHOT_SCORE] + (s[s[K.TARGET] + 4] === K.SOLDIER ? '   SOLDIER DOWN' : '   DRONE DOWN'),
      )
  }
  function draw(dt, camera, yaw, touch, names, free, episode, route, kit) {
    c.clearRect(0, 0, W, H)
    const seat = s[K.SEAT + s[K.SELF]]
    const red = '#ff4142',
      white = '#f4f5f0',
      dark = '#091116ca',
      gold = '#ffc054'
    const w = W / R,
      h = H / R,
      x = w / 2,
      y = h / 2
    c.save()
    c.scale(R, R)
    const rect = (x, y, w, h, color) => {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    const text = (str, x, y, size, color = white, align = 'left', face = 'Barlow') => {
      c.font = (face === 'Barlow' ? '700 ' : '') + size + 'px ' + face
      c.textAlign = align
      c.fillStyle = color
      c.fillText(str, x, y)
    }
    if (s[K.INVULN] > 0 || s[K.HP] < 30) {
      const fade = c.createRadialGradient(x, y, h * 0.22, x, y, w * 0.58)
      fade.addColorStop(0, '#d00a0800')
      fade.addColorStop(1, 'rgba(220,4,0,' + Math.min(1, s[K.INVULN] * 2 + (s[K.HP] < 30 ? 0.34 : 0)) + ')')
      rect(0, 0, w, h, fade)
      if (s[K.INVULN]) {
        c.save()
        c.translate(x, y)
        c.rotate(Math.atan2(s[K.DMG_X], -s[K.DMG_Z]) - yaw)
        c.strokeStyle = red
        c.lineWidth = 5
        c.beginPath()
        c.arc(0, 0, 79, -1.96, -1.18)
        c.stroke()
        c.restore()
      }
    }
    if (
      !seat &&
      !s[K.NEARBY + s[K.SELF]] &&
      s[K.PROPS + 196] &&
      s[K.ELAPSED] < 7 &&
      !s[K.ADS] &&
      !s[K.TRIGGER] &&
      !s[K.ONLINE]
    ) {
      rect(24, 159, 139, 24, dark)
      text(touch ? 'VEHICLES  /  TAP DRIVE' : 'VEHICLES  /  PRESS E', 93, 176, 14, '#81ffe3', 'center')
    }
    // Player-relative radar. A triangle marks threats outside the camera frustum.
    const rx = 89,
      ry = 89
    c.fillStyle = dark
    c.beginPath()
    c.arc(rx, ry, 62, 0, Math.PI * 2)
    c.fill()
    c.save()
    c.clip()
    c.translate(rx, ry)
    c.rotate(-yaw)
    c.scale(2.45, 2.45)
    c.translate(-s[K.PX], -s[K.PZ])
    for (let i = 0; i < K.BOXES; i++) {
      const b = K.COVER + 5 * i
      c.fillStyle = i >= K.YARD && i < 48 ? '#e1eceb91' : '#9bafbf70'
      const w = Math.max(0.32, s[b + 2]),
        d = Math.max(0.32, s[b + 3])
      if (i >= 56 && (s[K.PROPS + i] === K.CAR || s[K.PROPS + i] === K.TRUCK)) c.fillStyle = '#67fbe1'
      c.fillRect(s[b] - w, s[b + 1] - d, 2 * w, 2 * d)
    }
    c.strokeStyle = '#b4d2d890'
    c.lineWidth = 0.45
    const bx = episode ? K.LONG_X : K.LIMIT,
      bz = episode ? K.LONG_Z : K.LIMIT
    c.strokeRect(-bx, -bz, 2 * bx, 2 * bz)
    c.restore()
    c.strokeStyle = '#dfedff50'
    c.lineWidth = 1
    for (let r of [30, 61]) {
      c.beginPath()
      c.arc(rx, ry, r, 0, Math.PI * 2)
      c.stroke()
    }
    c.beginPath()
    c.moveTo(rx - 47, ry - 38)
    c.lineTo(rx, ry)
    c.lineTo(rx + 47, ry - 38)
    c.stroke()
    c.fillStyle = white
    c.beginPath()
    c.moveTo(rx, ry - 7)
    c.lineTo(rx + 5, ry + 5)
    c.lineTo(rx, ry + 3)
    c.lineTo(rx - 5, ry + 5)
    c.fill()
    for (let i = 0; i < K.SLOTS + 4; i++) {
      const enemy = i < K.SLOTS
      const a = enemy ? K.ENEMIES + i * K.STRIDE : K.SUPPLY + (i - K.SLOTS) * 3
      if (enemy ? s[a + 3] <= 0 : s[a + 2] > 0) continue
      const m = K.MARKS + 3 * i
      const marked = episode && enemy && s[m] > 0
      const dx = (marked ? s[m + 1] : s[a]) - s[K.PX],
        dz = (marked ? s[m + 2] : s[a + (enemy ? 2 : 1)]) - s[K.PZ]
      if (
        episode &&
        enemy &&
        !marked &&
        s[a + 4] === K.SOLDIER &&
        !s[K.TACTICS + i * K.RECORD + K.VISIBLE] &&
        Math.hypot(dx, dz) > 7
      )
        continue
      if (episode && Math.hypot(dx, dz) > 32) continue
      const angle = Math.atan2(dx, -dz) - yaw
      const l = Math.min(55, Math.hypot(dx, dz) * 2.45)
      const u = rx + l * Math.sin(angle),
        v = ry - l * Math.cos(angle)
      if (!enemy) {
        if (i % 2) rect(u - 2, v - 3, 5, 6, gold)
        else {
          rect(u - 4, v - 1, 8, 3, '#7cffce')
          rect(u - 1, v - 4, 3, 9, '#7cffce')
        }
        continue
      }
      if (marked) {
        c.fillStyle = gold
        c.beginPath()
        c.moveTo(u, v - 5)
        c.lineTo(u + 5, v)
        c.lineTo(u, v + 5)
        c.lineTo(u - 5, v)
        c.fill()
        continue
      }
      const isBoss = s[a + 4] === 3
      const soldier = s[a + 4] === K.SOLDIER
      const p = new Vector3(s[a], s[a + 1] + (soldier ? 0.45 : s[a + 6] * 0.85), s[a + 2]).project(camera)
      c.fillStyle = red
      c.beginPath()
      if (soldier) c.rect(u - 3.3, v - 3.3, 6.6, 6.6)
      else c.arc(u, v, isBoss ? 5 : 3.6, 0, Math.PI * 2)
      c.fill()
      if (p.z > 1 || Math.abs(p.x) > 0.98 || Math.abs(p.y) > 0.98) {
        c.save()
        c.translate(x, y)
        c.rotate(angle)
        c.translate(0, -h * 0.29)
        c.beginPath()
        c.moveTo(0, -8)
        c.lineTo(-6, 4)
        c.lineTo(6, 4)
        c.fill()
        c.restore()
      } else if ((s[a + 3] < s[a + 8] || isBoss) && (!soldier || s[K.TACTICS + i * K.RECORD + K.VISIBLE])) {
        const bar = isBoss ? 108 : 52,
          bx = x + p.x * x - bar / 2,
          by = y - p.y * y - 8
        rect(bx - 1, by - 1, bar + 2, 6, dark)
        rect(bx, by, (bar * s[a + 3]) / s[a + 8], 4, red)
        if (isBoss) text('COMMAND', bx + bar / 2, by - 6, 14, white, 'center')
      }
    }
    const tdm = s[K.ONLINE] === 3
    const side = s[K.PLAYERS + K.PLAYER_SIZE * s[K.SELF] + K.TEAM]
    const friendly = (p) => s[K.ONLINE] === 2 || (tdm && side === s[p + K.TEAM])
    if (s[K.ONLINE]) {
      for (let i = 0; i < K.MAX_PLAYERS; i++) {
        const p = K.PLAYERS + i * K.PLAYER_SIZE
        if (i === s[K.SELF] || !s[p + K.ACTIVE] || !s[p + K.HP]) continue
        const dx = s[p + K.PX] - s[K.PX],
          dz = s[p + K.PZ] - s[K.PZ]
        const angle = Math.atan2(dx, -dz) - yaw
        const radius = Math.min(55, Math.hypot(dx, dz) * 2.45)
        c.save()
        c.translate(rx + radius * Math.sin(angle), ry - radius * Math.cos(angle))
        c.rotate(Math.PI / 4)
        rect(-5, -5, 10, 10, dark)
        rect(-3.5, -3.5, 7, 7, friendly(p) ? '#5eefe7' : red)
        c.restore()
      }
    }
    if (!episode) {
      rect(x - 105, 25, 210, 46, dark)
      rect(x - 105, 25, 4, 46, red)
    }
    const versus = s[K.ONLINE] === 1 || tdm
    if (episode) {
      const index = s[K.TASK_INDEX],
        goal = episode.goals[index]
      const tint = '#77f6e2'
      const mid = Math.max(x, 275)
      const width = Math.min(340, 2 * (mid - 158), 2 * (w - mid - 24))
      const title = goal
        ? (K[goal[0]] >= K.TAKE ? instruction(goal, s, K) : describe(goal, s[K.TASK_VALUE])).toUpperCase()
        : 'OBJECTIVES COMPLETE'
      rect(mid - width / 2, 17, width, 67, dark)
      text(
        'EP ' + pad(episode.index + 1) + '  /  ' + episode.name.toUpperCase(),
        mid,
        39,
        14,
        tint,
        'center',
        'Plex',
      )
      text(title, mid, 67, Math.min(23, width / Math.max(11, title.length * 0.5)), white, 'center')
      const area = Math.max(0, Math.min(3, Math.floor((K.LONG_Z - s[K.PZ]) / 60)))
      const district =
        !seat &&
        !s[K.NEARBY + s[K.SELF]] &&
        episode.dispatch &&
        goal?.[3] === episode.chapter &&
        title.startsWith(episode.chapter.toUpperCase())
          ? episode.district
          : episode.site
            ? episode.chapter
            : regions[episode.map][area]
      rect(mid - width / 2, 85, width, 24, dark)
      text(
        pad(episode.stage + 1) + '/' + K.STAGES + ' · ' + district.toUpperCase(),
        mid,
        102,
        Math.min(14, width / (0.63 * (district.length + 9))),
        tint,
        'center',
        'Plex',
      )
      // Radio reports appear on entering a new district. Clear them as
      // soon as the player starts shooting or aiming. Pause retains the text.
      if (
        !seat &&
        !s[K.NEARBY + s[K.SELF]] &&
        episode.dispatch &&
        episode.stage % 6 === 0 &&
        s[K.ELAPSED] < 9 &&
        !s[K.TRIGGER] &&
        !s[K.ADS] &&
        !s[K.ALARM] &&
        index === 0
      ) {
        const ww = Math.min(480, w - 40),
          fs = w < 620 ? 17 : 18
        c.font = '700 ' + fs + 'px Barlow'
        const lines = ['']
        for (const word of episode.dispatch.split(' ')) {
          const phrase = (lines.at(-1) + ' ' + word).trim()
          if (c.measureText(phrase).width > ww - 28) lines.push(word)
          else lines[lines.length - 1] = phrase
        }
        const top = h - 116 - lines.length * 21
        rect(x - ww / 2, top - 23, ww, lines.length * 21 + 55, dark)
        text(
          'ACT 0' + (episode.act + 1) + '  /  ' + episode.district.toUpperCase(),
          x,
          top - 5,
          14,
          gold,
          'center',
          'Plex',
        )
        lines.forEach((line, i) => text(line, x, top + 16 + 21 * i, fs, white, 'center'))
        text(
          episode.report.toUpperCase(),
          x,
          top + 18 + lines.length * 21,
          Math.min(14, ww / (episode.report.length * 0.64)),
          tint,
          'center',
          'Plex',
        )
      }
      let risk = 0
      for (let i = 0; i < 4; i++) {
        const b = K.CAMERAS + i * K.CAMERA_SIZE
        if (!s[b + 2]) continue
        risk = Math.max(risk, s[b + 3])
        const dx = s[b] - s[K.PX],
          dz = s[b + 1] - s[K.PZ]
        if (Math.hypot(dx, dz) > 23) continue
        const angle = Math.atan2(dx, -dz) - yaw
        const r = Math.hypot(dx, dz) * 2.45
        const u = rx + Math.sin(angle) * r,
          v = ry - Math.cos(angle) * r
        c.beginPath()
        c.moveTo(u, v)
        const dir = Math.atan2(s[b + 4], -1) - yaw - Math.PI / 2
        c.arc(u, v, 20, dir - 0.65, dir + 0.65)
        c.fillStyle = s[b + 3] ? '#ff453567' : '#ffb04340'
        c.fill()
        rect(u - 3, v - 3, 6, 6, gold)
      }
      if (risk || s[K.ALARM]) {
        const raised = s[K.ALARM] > 0
        rect(mid - 105, 113, 210, 25, dark)
        text(
          raised ? 'ALARM  /  BACKUP CALLED' : 'CAMERA  /  BREAK SIGHT',
          mid,
          130,
          15,
          raised ? red : gold,
          'center',
        )
        rect(mid - 105, 137, 210 * (raised ? s[K.ALARM] / 9 : risk), 3, raised ? red : gold)
      }
      if (goal && s[K.CARRIER] && !risk && !s[K.ALARM]) {
        text(
          s[K.CARRIER] === s[K.SELF] + 1
            ? 'CARRYING CASE'
            : 'CASE / ' + (names?.[s[K.CARRIER] - 1] || 'SQUADMATE'),
          mid,
          130,
          15,
          gold,
          'center',
        )
      }
      const fraction = goal ? s[K.TASK_VALUE] / goal[1] : 0
      rect(mid - width / 2, 81, width, 3, '#fff4')
      rect(mid - width / 2, 81, (width * (index + fraction)) / episode.goals.length, 3, tint)
      if (goal && route) {
        const { distance, path } = route
        const dx = route.x - s[K.PX],
          dz = route.z - s[K.PZ]
        c.save()
        c.beginPath()
        c.arc(rx, ry, 58, 0, Math.PI * 2)
        c.clip()
        c.translate(rx, ry)
        c.rotate(-yaw)
        c.beginPath()
        c.moveTo(0, 0)
        for (const [u, v] of path) c.lineTo((u - s[K.PX]) * 2.45, (v - s[K.PZ]) * 2.45)
        c.strokeStyle = tint
        c.lineWidth = 2.8
        c.stroke()
        c.restore()
        const angle = Math.atan2(dx, -dz) - yaw
        const l = Math.min(54, Math.hypot(dx, dz) * 2.45)
        const diamond = (u, v, r) => {
          c.save()
          c.translate(u, v)
          c.rotate(Math.PI / 4)
          rect(-r - 2, -r - 2, r * 2 + 4, r * 2 + 4, dark)
          rect(-r, -r, r * 2, r * 2, tint)
          rect(2 - r, 2 - r, r * 2 - 4, r * 2 - 4, dark)
          c.restore()
        }
        diamond(rx + l * Math.sin(angle), ry - l * Math.cos(angle), 6)
        if ((goal[0] === 'CHOICE' || goal[0] === 'DUAL') && !s[K.PAD_A] && !s[K.PAD_B]) {
          const m = K.POINTS + 6 * index
          for (const offset of [0, 4]) {
            const dx = s[m + offset] - s[K.PX],
              dz = s[m + offset + 1] - s[K.PZ]
            const azimuth = Math.atan2(dx, -dz) - yaw
            const radius = Math.min(50, Math.hypot(dx, dz) * 2.45)
            const u = rx + Math.sin(azimuth) * radius,
              v = ry - Math.cos(azimuth) * radius
            rect(u - 9, v - 9, 18, 18, dark)
            text(offset ? 'B' : 'A', u, v + 6, 17, offset ? gold : tint, 'center')
          }
        }
        if (
          distance > (goal[0] === 'EXTRACT' ? 1.6 : 3) ||
          route.focus ||
          ['COMMAND', 'DISABLE', 'OFFICER'].includes(goal[0])
        ) {
          const target = new Vector3(route.x, route.y, route.z).project(camera)
          const side = Math.sign(Math.sin(angle)) || 1
          const off = target.z > 1 || target.z < -1 || Math.abs(target.x) > (touch?.buttons ? 0.56 : 0.82)
          const u = off ? x + side * x * 0.56 : x + x * target.x
          const v = off ? h * 0.38 : Math.max(115, Math.min(h * 0.64, y - y * target.y))
          diamond(u, v, 9)
          rect(u - 37, v + 16, 74, 23, dark)
          text(
            (off && side < 0 ? '‹ ' : '') + Math.ceil(distance) + ' m' + (off && side > 0 ? ' ›' : ''),
            u,
            v + 33,
            17,
            tint,
            'center',
          )
        } else
          text(
            ['BOARD', 'TEAM_UP', 'EXTRACT'].includes(goal[0]) && s[K.ONLINE]
              ? 'WAIT FOR SQUAD'
              : goal[0] === 'DRAIN'
                ? 'CLEAR 6 M RADIUS'
                : goal[0] === 'WITHDRAW'
                  ? 'WAIT FOR SQUAD'
                  : 'IN ZONE',
            mid,
            160,
            18,
            tint,
            'center',
          )
      }
    } else if (tdm) {
      text('ATLAS  ' + s[K.TEAM_SCORE], x - 94, 54, 18, '#61e3ee')
      text('/ ' + K.TEAM_GOAL, x, 54, 13, white, 'center', 'Plex')
      text(s[K.TEAM_SCORE + 1] + '  VIPER', x + 94, 54, 18, '#ff956f', 'right')
      text('YOU   /   ' + (side ? 'VIPER' : 'ATLAS'), x, 89, 16, white, 'center')
    } else if (versus) {
      text('VERSUS', x - 88, 54, 21)
      text('FIRST TO ' + K.GOAL, x + 88, 53, 14, white, 'right', 'Plex')
    } else {
      text('WAVE  ' + pad(s[K.WAVE]) + ' / 05', x - 88, 54, 21)
      text(pad(s[K.LEFT]) + ' LEFT', x + 88, 53, 14, white, 'right', 'Plex')
      rect(w - 171, 25, 145, 46, dark)
      text('SCORE', w - 158, 53, 13, '#d1d8df', 'left', 'Plex')
      text(pad(s[K.SCORE], 6), w - 40, 56, 25, white, 'right')
    }
    if (s[K.ONLINE]) {
      let top = versus ? 25 : 76
      for (let i = 0; i < K.MAX_PLAYERS; i++) {
        const p = K.PLAYERS + i * K.PLAYER_SIZE
        if (!s[p + K.ACTIVE]) continue
        const self = i === s[K.SELF],
          color = self ? gold : versus ? white : '#5eefe7'
        // On phones the top right is reserved for pause, scores and voice.
        if (episode && touch) {
          if (!self) {
            rect(37, 156 + (i - (i > s[K.SELF] ? 1 : 0)) * 21, 122, 20, dark)
            text((names[i] || 'Ally').slice(0, 10), 40, 171 + (i - (i > s[K.SELF] ? 1 : 0)) * 21, 14, color)
            text(s[p + K.HP], 155, 171 + (i - (i > s[K.SELF] ? 1 : 0)) * 21, 14, color, 'right')
          }
        } else if (!tdm || self) {
          rect(w - 222, top, 196, 26, dark)
          text((self ? 'YOU' : names[i] || 'Player').toUpperCase(), w - 211, top + 18, 16, color)
          text(
            versus ? s[p + K.KILLS] + ' K' : s[p + K.HP] + ' HP',
            w - 37,
            top + 18,
            14,
            color,
            'right',
            'Plex',
          )
          top += 27
        }
        if (friendly(p) && !self && s[p + K.HP]) {
          const v = new Vector3(s[p], s[p + K.EYE] + 0.56, s[p + 1]).project(camera)
          if (v.z < 1 && v.z > 0) text(names[i], x + v.x * x, y - v.y * y, 16, color, 'center')
        }
      }
      if (s[K.RESPAWN]) {
        rect(0, 0, w, h, '#060b11aa')
        text('RESPAWNING IN ' + Math.ceil(s[K.RESPAWN]), x, y - 38, 32, white, 'center')
      } else if (free || s[K.SHIELD]) {
        const hint = free ? 'CLICK TO AIM' : 'SPAWN PROTECTION'
        rect(x - 108, h * 0.69 - 21, 216, 30, dark)
        text(hint, x, h * 0.69, 16, gold, 'center', 'Plex')
      }
    }
    const base = h - 29
    const charge = Math.ceil(s[K.RECHARGE + s[K.SELF]])
    if (episode && !touch && !seat) {
      rect(w - 241, base - 90, 214, 26, dark)
      text('G   /   ' + ['', 'PULSE', 'JAMMER', 'SUPPLY'][kit], w - 225, base - 72, 15, white)
      text(charge ? charge + ' s' : 'READY', w - 42, base - 72, 15, charge ? gold : '#7cffce', 'right')
    }
    if (s[K.CROUCH]) text('CROUCHED', 32, base - 73, 15, white, 'left', 'Plex')
    rect(27, base - 61, 192, 62, dark)
    rect(27, base - 61, 4, 62, red)
    rect(46, base - 40, 18, 6, red)
    rect(52, base - 46, 6, 18, red)
    text(s[K.HP], 75, base - 25, 36)
    text('HEALTH', 203, base - 28, 13, white, 'right', 'Plex')
    for (let i = 0; i < 10; i++) {
      rect(46 + i * 16, base - 16, 14, 5, '#485057')
      rect(
        46 + i * 16,
        base - 16,
        14 * Math.max(0, Math.min(1, s[K.HP] / 10 - i)),
        5,
        s[K.HP] <= 30 ? red : white,
      )
    }
    rect(w - 241, base - 61, 214, 62, dark)
    rect(w - 31, base - 61, 4, 62, red)
    const weapon = guns[s[K.GUN]],
      ammo = s[weapon.mag]
    if (seat) {
      const v = K.FLEET + seat * K.ENGINE
      const speed = s[v + 2],
        truck = s[K.PROPS + seat] === K.TRUCK
      text(truck ? 'CARGO 6×6' : 'SPORT GT', w - 224, base - 31, 19)
      text(
        speed < -0.05 ? 'REVERSE' : speed > 0.05 ? 'DRIVE' : 'IDLE',
        w - 224,
        base - 13,
        12,
        '#7cf4e3',
        'left',
        'Plex',
      )
      text(pad(Math.round(Math.abs(speed) * 3.6)), w - 84, base - 14, 44, white, 'right')
      text('KM/H', w - 79, base - 16, 14, white)
      rect(w - 241, base - 62, 210 * Math.min(1, Math.abs(speed) / (truck ? 13 : 19)), 3, '#7cf4e3')
      if (Math.abs(speed) < 0.2) {
        rect(x - 134, Math.max(151, h * 0.24), 268, 33, dark)
        text(
          touch ? 'DRAG MOVE TO DRIVE  /  HOLD BRAKE' : 'W S   DRIVE     A D   STEER     SPACE   BRAKE',
          x,
          Math.max(151, h * 0.24) + 22,
          16,
          '#a4fbee',
          'center',
        )
      }
    } else {
      text(weapon.name, w - 224, base - 31, 24)
      text(weapon.mode, w - 224, base - 13, 12, '#c4cbd0', 'left', 'Plex')
      text(pad(ammo), w - 110, base - 14, 47, ammo <= 5 ? gold : white, 'right')
      text(
        '/ ' + (weapon.stock ? pad(s[weapon.stock], 3) : '∞'),
        w - 99,
        base - 17,
        17,
        white,
        'left',
        'Plex',
      )
      c.shadowColor = '#000'
      c.shadowBlur = 3
      if (s[K.GUN] === 4 && s[K.ADS] && !s[K.RELOAD]) {
        const radius = Math.min(x, y) * 0.82
        c.save()
        c.beginPath()
        c.rect(0, 0, w, h)
        c.arc(x, y, radius, 0, Math.PI * 2)
        c.fillStyle = 'rgba(3,6,10,.84)'
        c.fill('evenodd')
        c.beginPath()
        c.arc(x, y, radius, 0, Math.PI * 2)
        c.strokeStyle = '#1e2329'
        c.lineWidth = 12
        c.stroke()
        for (const dir of [-1, 1]) {
          rect(x + dir * 6, y - 1, dir * (radius - 6), 2, '#0a1116')
          rect(x - 1, y + dir * 6, 2, dir * (radius - 6), '#0a1116')
          for (let i = 1; i <= 8; i++) {
            rect(x + (i * dir * radius) / 10, y - 5, 1.5, 10, '#0a1116')
            rect(x - 5, y + (i * dir * radius) / 10, 10, 1.5, '#0a1116')
          }
        }
        c.restore()
      }
      if (!s[K.ADS] || s[K.RELOAD]) {
        const k = (s[K.GUN] === 3 ? 20 : 7) + Math.max(0, s[K.COOLDOWN] * 28)
        for (let j of [-1, 1]) {
          rect(x - 1, y + j * k, 2, j * 7, white)
          rect(x + j * k, y - 1, j * 7, 2, white)
        }
      }
      c.fillStyle = s[K.ADS] || (touch && s[K.ON_TARGET]) ? red : white
      c.beginPath()
      c.arc(x, y, 2, 0, Math.PI * 2)
      c.fill()
      if (mark > 0) {
        c.save()
        c.translate(x, y)
        c.rotate(Math.PI / 4)
        for (let j of [-1, 1]) {
          const color = killed ? red : critical ? gold : white
          rect(-1.5, j * 7, 3, j * 10, color)
          rect(j * 7, -1.5, j * 10, 3, color)
        }
        c.restore()
        mark -= dt
      }
    }
    if (timer > 0) {
      text(bonus, x, y + 55, 18, white, 'center')
      timer -= dt
    }
    if (!seat && s[K.RELOAD]) {
      text('RELOADING', x, y + 85, 15, white, 'center', 'Plex')
      rect(x - 50, y + 94, 100, 3, dark)
      rect(x - 50, y + 94, 100 * (1 - s[K.RELOAD] / s[K.RELOAD_LENGTH]), 3, white)
    } else if (!seat && !ammo) text('OUT OF AMMO   /   SWITCH WEAPON', x, y + 85, 18, gold, 'center')
    if (!seat && !episode && !versus && (s[K.BREAK_TIME] > 0 || banner > 0)) {
      const msg = s[K.BREAK_TIME]
        ? 'WAVE CLEAR   /   NEXT IN ' + Math.ceil(s[K.BREAK_TIME])
        : s[K.WAVE] === 5
          ? 'FINAL WAVE'
          : 'WAVE ' + pad(s[K.WAVE])
      text(msg, x, h * 0.23, 34, white, 'center')
      banner -= dt
    }
    if (touch) {
      for (const b of touch.buttons) {
        if (b.label === 'KIT' && !episode) continue
        const action = b.action ?? b.label
        if (seat && !['MOVE', 'FIRE', 'II'].includes(action)) continue
        const stick = b.label === 'MOVE' ? touch.stick : null
        const active =
          stick ||
          { FIRE: s[K.TRIGGER], ADS: s[K.ADS], DUCK: s[K.CROUCH], LOAD: s[K.RELOAD], JUMP: s[K.VY] }[action]
        const u = (stick?.x ?? b.x) / R,
          v = (stick?.y ?? b.y) / R,
          r = b.r / R
        c.fillStyle = active ? (stick ? '#052328aa' : '#b3232bbf') : '#060a103b'
        c.strokeStyle = active ? '#fff' : '#ffffff72'
        c.lineWidth = active ? 2.5 : 1.5
        c.beginPath()
        c.arc(u, v, r, 0, Math.PI * 2)
        c.fill()
        c.stroke()
        if (stick) {
          c.fillStyle = s[K.SPRINT] ? '#7cf4e3' : '#ffffffde'
          c.beginPath()
          c.arc(u + stick.dx * r * 0.64, v + stick.dy * r * 0.64, r * 0.39, 0, Math.PI * 2)
          c.fill()
          if (s[K.SPRINT]) text('SPRINT', u, v - r - 9, 16, '#7cf4e3', 'center')
        } else {
          const font = Math.max(10, Math.min(19, b.r * 0.42)) / R
          text(
            seat && action === 'FIRE' ? 'BRAKE' : action === 'KIT' && charge ? charge + 's' : action,
            u,
            v + font * 0.34,
            font,
            white,
            'center',
          )
        }
      }
    }
    c.restore()
  }
  return {
    draw,
    resize,
    shot,
    message,
    wave() {
      banner = 1.45
      mark = timer = 0
    },
  }
}
