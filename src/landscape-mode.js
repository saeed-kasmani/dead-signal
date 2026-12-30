// The viewport controls the actual HUD layout. A browser that cannot lock
// the screen still lets the player switch preferences without leaving play.
export function phoneOrientation() {
  const get = (id) => document.getElementById(id)
  const select = get('phoneOrientation'),
    button = get('turnPhone'),
    panel = get('rotatePhone')
  const key = 'dead-signal.orientation.v1'
  try {
    const saved = localStorage.getItem(key)
    if (['portrait', 'landscape', 'auto'].includes(saved)) select.value = saved
  } catch {}
  const current = () => (innerHeight > innerWidth ? 'portrait' : 'landscape')
  const blocked = () => select.value !== 'auto' && current() !== select.value
  let generation = 0
  function update() {
    panel.hidden = !blocked()
    const wide = select.value === 'landscape'
    button.textContent = 'Use ' + select.value
    get('turnHint').textContent = wide
      ? 'Turn your phone sideways to play horizontally.'
      : 'Hold your phone upright to play vertically.'
    get('playHere').textContent = current() === 'portrait' ? 'Play vertically' : 'Play horizontally'
  }
  function release() {
    generation++
    try {
      window.screen.orientation?.unlock?.()
    } catch {}
  }
  function choose() {
    release()
    try {
      localStorage.setItem(key, select.value)
    } catch {}
    update()
  }
  async function request() {
    update()
    if (select.value === 'auto' || (!blocked() && !document.fullscreenElement)) return
    const token = ++generation
    try {
      if (!document.fullscreenElement && document.fullscreenEnabled)
        await document.documentElement.requestFullscreen()
      if (token !== generation) return
      await window.screen.orientation.lock(select.value)
    } catch {
      if (token !== generation) return
      button.textContent = 'Try again'
      get('turnHint').textContent =
        'Turn off rotation lock and rotate your phone, or play in the current view.'
    }
  }
  get('playHere').onclick = () => {
    select.value = current()
    choose()
  }
  select.onchange = choose
  button.onclick = request
  addEventListener('resize', update)
  update()
  return { request, release, blocked }
}
