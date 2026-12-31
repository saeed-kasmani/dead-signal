const K = STATE_OFFSETS
export function security(scene, s, { group, box, cyl, flat, glow }) {
  const units = [],
    shutters = []
  for (let i = 0; i < 4; i++) {
    const m = K.ROOMS + 4 * i
    const frame = group(scene, s[m] + 7, 0, s[m + 1])
    const boards = []
    for (let j = 0; j < 10; j++) {
      boards.push(box(frame, j % 2 ? 0x79583b : 0x976b44, 0, 0.17 + 0.34 * j, 0, 0.23, 0.324, 2.39))
    }
    for (let side of [-1, 1]) {
      box(frame, 0xd4a131, side * 0.13, 1.75, 0, 0.033, 0.16, 2.69).rotation.x = 0.68
      box(frame, 0xd4a131, side * 0.13, 1.75, 0, 0.033, 0.16, 2.69).rotation.x = -0.68
    }
    shutters.push({ frame, boards })
  }
  for (let i = 0; i < 4; i++) {
    const b = K.CAMERAS + i * K.CAMERA_SIZE
    const g = group(scene, s[b], 0, s[b + 1])
    cyl(g, 0x424e52, 0, 1.58, 0, 0.112, 3.16)
    for (const y of [0.25, 0.5, 0.75, 3]) cyl(g, 0xe0b550, 0, y, 0, 0.121, 0.11)
    box(g, 0x222b30, 0, 3.22, 0, 0.48, 0.23, 0.5)
    const head = group(g, 0, 3.58, 0)
    head.rotation.order = 'YXZ'
    head.rotation.x = 0.23
    box(head, 0xd0d7d4, 0, 0, 0, 0.64, 0.47, 0.94)
    box(head, 0x151f22, 0, 0, 0.48, 0.54, 0.36, 0.06)
    cyl(head, 0x48565d, 0, 0, 0.52, 0.17, 0.16).rotation.x = Math.PI / 2
    const lens = flat(0xffb741)
    cyl(head, lens, 0, 0, 0.61, 0.113, 0.038).rotation.x = Math.PI / 2
    const led = glow(head, 0, 0, 0.71, 0xff9f28, 1.4, 0.7)
    units.push({ b, head, lens, led })
  }
  return () => {
    shutters.forEach(({ frame, boards }, i) => {
      frame.visible = s[K.BOARDS + i] > 0
      for (let j of [3, 5, 6]) boards[j].rotation.x = (64 - s[K.BOARDS + i]) * 0.002 * (j % 2 ? 1 : -1)
    })
    for (const { b, head, lens, led } of units) {
      head.rotation.y = Math.atan(s[b + 4])
      head.rotation.x = s[b + 2] ? 0.23 : 1.28
      lens.color.set(!s[b + 2] ? 0x111315 : s[b + 3] || s[b + 6] ? 0xff251c : 0xffb741)
      if (s[b + 9] > 0) lens.color.set(0x22dddd)
      led.visible = !!s[b + 2]
      led.material.color.copy(lens.color)
    }
  }
}
