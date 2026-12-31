import backdrop from '../assets/map-0.webp'

const $ = (id) => document.getElementById(id)
const key = 'dead-signal.touch.v1'
const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
const orientation = () => (innerWidth >= innerHeight ? 'landscape' : 'portrait')
const names = {
  FIRE: 'Fire 1',
  FIRE2: 'Fire 2',
  MOVE: 'Move',
  ADS: 'Aim',
  LOAD: 'Reload',
  SWAP: 'Swap',
  JUMP: 'Jump',
  KIT: 'Field kit',
  DUCK: 'Crouch',
  II: 'Pause',
  SCORES: 'Scores',
  MIC: 'Mic',
}
const online = { SCORES: 'showScores', MIC: 'mic' }

function defaults(w, h) {
  const vertical = h > w
  const top = vertical ? 127 : Math.max(32, Math.min(84, h - 254))
  const inset = vertical ? 56 : 72
  const bottom = vertical ? 148 : 111
  return [
    { x: inset, y: h - bottom, r: 30, label: 'FIRE' },
    { x: w - inset, y: h - bottom, r: 35, label: 'MOVE' },
    { x: w - inset - 65, y: h - bottom + 8, r: 22, label: 'ADS' },
    { x: w - inset + 15, y: h - bottom - 68, r: 22, label: 'LOAD' },
    { x: w - inset - 37, y: h - bottom - 65, r: 22, label: 'SWAP' },
    { x: vertical ? inset : w - inset - 91, y: h - bottom - 59, r: 22, label: 'JUMP' },
    { x: vertical ? inset + 60 : inset, y: h - bottom - 60, r: 22, label: 'KIT' },
    { x: inset + 61, y: h - bottom + 6, r: 22, label: 'DUCK' },
    { x: w - 40, y: top, r: 22, label: 'II' },
    { x: w - 93, y: top, r: 22, label: 'SCORES' },
    { x: w - 146, y: top, r: 22, label: 'MIC' },
    {
      x: vertical ? w - inset : w - inset - 128,
      y: h - bottom - (vertical ? 127 : 0),
      r: 27,
      label: 'FIRE2',
      action: 'FIRE',
    },
  ]
}

// Only edited controls get overrides. Unchanged ones retain their edge
// anchors, including when mobile browser chrome expands or collapses.
function resolve(layout) {
  const w = innerWidth,
    h = innerHeight
  const pads = defaults(w, h).map((b) => {
    const entry = layout[orientation()]?.[b.label]
    if (Array.isArray(entry) && entry.length === 3 && entry.every(Number.isFinite)) {
      b.r = clamp(entry[2], 22, 80)
      b.x = w * entry[0]
      b.y = h * entry[1]
    }
    b.x = clamp(b.x, b.r + 4, w - b.r - 4)
    b.y = clamp(b.y, b.r + 4, h - b.r - 4)
    return b
  })
  // Keep existing custom layouts usable when adding the second trigger.
  const extra = pads.find((b) => b.label === 'FIRE2')
  const free = (x, y) => pads.every((b) => b === extra || Math.hypot(x - b.x, y - b.y) >= extra.r + b.r + 3)
  const anchor = pads.find((b) => b.label === 'FIRE')
  if (!layout[orientation()]?.FIRE2 && (anchor.x >= w / 2 || !free(extra.x, extra.y))) {
    let best = Infinity
    for (let y = h - 100; y >= 45; y -= 12)
      for (let x = 45; x < w - 44; x += 12) {
        const cost = Math.hypot(x - (anchor.x < w / 2 ? w - 85 : 85), y - (h - 143))
        if (cost < best && free(x, y)) {
          best = cost
          extra.x = x
          extra.y = y
        }
      }
  }
  return pads
}

function place(el, b) {
  el.style.setProperty('--pad-x', b.x + 'px')
  el.style.setProperty('--pad-y', b.y + 'px')
  el.style.setProperty('--diameter', b.r * 2 + 'px')
  el.style.setProperty('--pad-text', clamp(b.r * 0.42, 10, 19) + 'px')
}

export function touchLayout() {
  const dialog = $('touchEditor'),
    pick = $('padChoice'),
    size = $('padSize'),
    edit = $('editTouch')
  const buttons = [],
    targets = new Map()
  let saved = {},
    draft,
    drag,
    preview,
    timer
  try {
    const stored = JSON.parse(localStorage.getItem(key))
    for (const mode of ['landscape', 'portrait']) {
      const data = stored?.[mode]
      if (data && typeof data === 'object' && !Array.isArray(data)) saved[mode] = data
    }
  } catch {}
  function resize() {
    const pads = resolve(saved)
    buttons.splice(0, buttons.length, ...pads.filter((b) => !online[b.label]))
    for (const b of pads) if (online[b.label]) place($(online[b.label]), b)
    if (dialog.open) {
      endDrag()
      render()
    }
  }
  function render() {
    preview = resolve(draft)
    for (const b of preview) {
      const el = targets.get(b.label)
      const selected = pick.value === b.label
      el.setAttribute('aria-pressed', selected)
      place(el, b)
      if (selected) {
        size.value = 2 * b.r
        $('padValue').textContent = size.value + ' px'
      }
    }
    const current = preview.find((b) => b.label === pick.value)
    const overlap = preview.find(
      (b) => b !== current && Math.hypot(current.x - b.x, current.y - b.y) < current.r + b.r - 1,
    )
    $('padHint').classList.toggle('overlap', !!overlap)
    $('padMode').textContent = orientation()
    $('padHint').textContent = overlap
      ? 'Overlaps ' + names[overlap.label]
      : online[pick.value]
        ? 'Online only · Drag to position'
        : 'Drag to move · Slide to resize'
  }
  function update(x, y, r) {
    const mode = orientation()
    draft[mode] ??= {}
    draft[mode][pick.value] = [x / innerWidth, y / innerHeight, r]
    render()
  }
  function endDrag() {
    drag = null
    dialog.classList.remove('dragging')
  }
  function move(e) {
    if (!drag || e.pointerId !== drag.id) return
    const { dx, dy, r } = drag
    const x = clamp(e.clientX - dx, r + 4, innerWidth - r - 4)
    const y = clamp(e.clientY - dy, r + 4, innerHeight - r - 4)
    dialog.classList.add('dragging')
    update(x, y, r)
  }
  for (const [id, name] of Object.entries(names)) {
    const el = document.createElement('button')
    el.type = 'button'
    el.textContent = id.startsWith('FIRE') ? name : id
    el.dataset.pad = id
    el.setAttribute('aria-label', name)
    if (online[id]) el.className = 'onlinePad'
    $('padTargets').append(el)
    targets.set(id, el)
    pick.add(new Option(name, id))
    el.onpointerdown = (e) => {
      if (drag || e.button !== 0) return
      e.preventDefault()
      pick.value = id
      render()
      const b = preview.find((b) => b.label === id)
      drag = { id: e.pointerId, dx: e.clientX - b.x, dy: e.clientY - b.y, r: b.r }
      el.setPointerCapture(e.pointerId)
    }
    el.onpointermove = move
    el.onlostpointercapture = (e) => {
      if (drag?.id === e.pointerId) endDrag()
    }
    el.onclick = () => {
      pick.value = id
      render()
    }
  }
  pick.onchange = render
  size.oninput = () => {
    const b = preview.find((b) => b.label === pick.value)
    update(b.x, b.y, Number(size.value) / 2)
  }
  $('padDock').onclick = () => dialog.classList.toggle('dockBottom')
  $('padFlip').onclick = () => {
    const layout = (draft[orientation()] ??= {})
    for (const b of preview) {
      if (b.label === 'II' || online[b.label]) continue
      layout[b.label] = [1 - b.x / innerWidth, b.y / innerHeight, b.r]
    }
    render()
  }
  $('padReset').onclick = () => {
    delete draft[orientation()]
    render()
  }
  $('padCancel').onclick = () => dialog.close()
  dialog.onclose = endDrag
  $('padSave').onclick = () => {
    let message = 'Layout saved'
    try {
      localStorage.setItem(key, JSON.stringify(draft))
    } catch {
      message = 'Applied for this session only'
    }
    saved = draft
    dialog.close()
    resize()
    edit.textContent = message
    clearTimeout(timer)
    timer = setTimeout(() => (edit.textContent = 'Edit layout'), 2400)
  }
  edit.hidden = false
  edit.onclick = () => {
    draft = JSON.parse(JSON.stringify(saved))
    pick.value = 'FIRE'
    dialog.classList.remove('dockBottom')
    dialog.style.setProperty('--map', 'url(' + backdrop + ')')
    dialog.showModal()
    render()
  }
  function hit(x, y, campaign) {
    // Prefer the closest center when two enlarged targets overlap.
    let nearest,
      distance = Infinity
    for (const b of buttons) {
      if (b.label === 'KIT' && !campaign) continue
      const d = Math.hypot(b.x - x, b.y - y)
      if (d <= b.r + 7 && d < distance) {
        nearest = b
        distance = d
      }
    }
    if (nearest) return nearest
    const pad = buttons.find((b) => b.label === 'MOVE')
    const side = pad.x < innerWidth / 2 ? x < innerWidth * 0.34 : x > innerWidth * 0.66
    return side ? pad : { label: 'LOOK' }
  }
  return { buttons, resize, hit, dialog }
}
