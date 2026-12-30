// Mobile browsers vary in whether they can lock orientation. Keep the rotate
// prompt until the actual viewport changes, including after a denied request.
export function phoneOrientation() {
  const button = document.getElementById('turnPhone')
  async function request() {
    if (innerWidth >= innerHeight && !window.screen.orientation?.lock) return
    try {
      if (!document.fullscreenElement && document.fullscreenEnabled)
        await document.documentElement.requestFullscreen()
      if (!window.screen.orientation?.lock) throw new Error()
      await window.screen.orientation.lock('landscape')
    } catch {
      button.textContent = 'Try again'
      document.getElementById('turnHint').textContent =
        'Turn off rotation lock on your phone, then turn it sideways.'
    }
  }
  button.onclick = request
  function release() {
    try {
      window.screen.orientation?.unlock?.()
    } catch {}
  }
  return { request, release }
}
