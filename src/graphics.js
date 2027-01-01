const names = ['Low', 'Medium', 'High', 'Ultra']
export const frameLimits = [30, 40, 45, 60, 90, 120, 0]

export function preset(quality, mobile) {
  return {
    quality,
    shadows: quality === 0 ? 0 : quality + 1,
    resolution: (mobile ? [50, 60, 80, 100] : [55, 75, 90, 100])[quality],
    adaptive: quality !== 3,
  }
}

export function preferences(saved, mobile) {
  const level = saved?.quality
  const options = preset(Number.isInteger(level) && names[level] ? level : mobile ? 1 : 2, mobile)
  if (Number.isInteger(saved?.shadows) && saved.shadows >= 0 && saved.shadows <= 4)
    options.shadows = saved.shadows
  if (
    Number.isInteger(saved?.resolution) &&
    saved.resolution >= 40 &&
    saved.resolution <= 100 &&
    saved.resolution % 5 === 0
  )
    options.resolution = saved.resolution
  if (typeof saved?.adaptive === 'boolean') options.adaptive = saved.adaptive
  options.fps = frameLimits.includes(saved?.fps) ? saved.fps : 60
  return options
}

// Percentages scale both dimensions. Keep large phone screens within a
// safe buffer budget, including when the device rotates into portrait.
export function pixelRatio(settings, mobile, adaptiveScale = 1) {
  const limit = mobile ? 1920 * 1080 : 3840 * 2160
  const base = Math.min(devicePixelRatio, Math.sqrt(limit / (innerWidth * innerHeight)))
  return ((base * settings.resolution) / 100) * (settings.adaptive ? adaptiveScale : 1)
}

export function graphicsPanel(cfg, mobile, save) {
  const $ = (id) => document.getElementById(id)
  const dialog = $('graphics')
  const choices = Array.from(dialog.querySelectorAll('[data-quality]'))
  const opener = $('graphicsButton')
  cfg.graphics = preferences(cfg.graphics, mobile)
  let draft
  const title = (v) => {
    const defaults = preset(v.quality, mobile)
    return names[v.quality] + (Object.keys(defaults).some((k) => v[k] !== defaults[k]) ? ' · Custom' : '')
  }
  function show() {
    choices.forEach((button, i) => button.setAttribute('aria-pressed', i === draft.quality))
    $('shadows').value = draft.shadows
    $('resolution').value = draft.resolution
    $('adaptive').checked = draft.adaptive
    $('fpsLimit').value = draft.fps
    $('resolutionValue').textContent = draft.resolution + '%'
    const ratio = pixelRatio(draft, mobile)
    $('bufferSize').textContent =
      (draft.adaptive ? 'Up to ' : '') +
      Math.floor(innerWidth * ratio) +
      ' × ' +
      Math.floor(innerHeight * ratio)
    $('qualitySummary').textContent = title(draft)
    $('graphicsHelp').textContent = draft.adaptive
      ? 'Resolution can drop during busy scenes. Controls and text stay sharp.'
      : 'Resolution stays fixed. Lower it to reduce GPU load.'
  }
  opener.onclick = () => {
    draft = { ...cfg.graphics }
    show()
    dialog.showModal()
    dialog.scrollTop = 0
  }
  choices.forEach((button, i) => {
    button.onclick = () => {
      Object.assign(draft, preset(i, mobile))
      show()
    }
  })
  for (const [id, field] of [
    ['resolution', 'resolution'],
    ['shadows', 'shadows'],
    ['fpsLimit', 'fps'],
    ['adaptive', 'adaptive'],
  ]) {
    const input = $(id)
    input.oninput = () => {
      draft[field] = input.type === 'checkbox' ? input.checked : Number(input.value)
      show()
    }
  }
  $('graphicsReset').onclick = () => {
    draft = preferences(null, mobile)
    show()
  }
  $('graphicsBack').onclick = () => dialog.close()
  $('graphicsSave').onclick = () => {
    cfg.graphics = draft
    save()
    dialog.close()
  }
  addEventListener('resize', () => {
    if (dialog.open) show()
  })
  return dialog
}
