// Device rotation rates are degrees per second about the phone's natural
// axes. Rotate them into the current screen frame before integrating.
export function gyroscope(cfg, save, turn) {
  const toggle = document.getElementById('gyro')
  const status = document.getElementById('gyroStatus')
  const motion = window.DeviceMotionEvent
  let previous,
    orientation,
    timer,
    listening = false,
    ready = false
  function reset() {
    previous = undefined
  }
  function sample(e) {
    const rate = e.rotationRate
    if (!rate || !Number.isFinite(rate.beta) || !Number.isFinite(rate.gamma)) return
    if (!ready) {
      clearTimeout(timer)
      ready = true
      status.textContent = 'Active · Tilt to fine-tune your aim.'
    }
    const angle = window.screen.orientation?.angle ?? window.orientation ?? 0
    const dt = (e.timeStamp - previous) / 1000
    previous = e.timeStamp
    if (orientation !== angle || !(dt > 0 && dt <= 0.1)) {
      orientation = angle
      return
    }
    const a = (angle * Math.PI) / 180
    const x = rate.beta * Math.cos(a) - rate.gamma * Math.sin(a)
    const y = rate.beta * Math.sin(a) + rate.gamma * Math.cos(a)
    const speed = Math.hypot(x, y)
    if (speed < 0.45 || speed > 1200) return
    const gain = (Math.PI / 180) * dt * (cfg.gyroSens / 100) * (1 - 0.45 / speed)
    turn(-y * gain, x * gain)
  }
  function disable(message = 'Turn on to aim by tilting your phone.') {
    clearTimeout(timer)
    window.removeEventListener('devicemotion', sample)
    listening = ready = false
    reset()
    cfg.gyro = toggle.checked = false
    status.textContent = message
    save()
  }
  async function enable() {
    if (listening || toggle.disabled) return
    toggle.disabled = true
    status.textContent = 'Waiting for motion access…'
    try {
      if (motion.requestPermission && (await motion.requestPermission()) !== 'granted') {
        disable('Motion blocked. Allow motion in browser settings and retry.')
        return
      }
      listening = true
      cfg.gyro = toggle.checked = true
      save()
      status.textContent = 'Waiting for sensor…'
      window.addEventListener('devicemotion', sample)
      timer = setTimeout(() => {
        if (!ready) status.textContent = 'No readings. Check motion access or try another browser.'
      }, 3000)
    } catch {
      disable('Motion access failed. Tap to retry.')
    } finally {
      toggle.disabled = false
    }
  }
  if (!window.isSecureContext || !motion) {
    toggle.disabled = true
    document.getElementById('gyroSens').disabled = true
    status.textContent = !window.isSecureContext
      ? 'Open the HTTPS game link to use motion.'
      : 'Motion unavailable in this browser.'
  } else {
    toggle.checked = cfg.gyro
    toggle.onchange = () => (toggle.checked ? enable() : disable())
    // Restore on a real gesture so browsers that require activation can prompt.
    if (cfg.gyro) {
      status.textContent = 'Tap to restore motion access.'
      window.addEventListener(
        'click',
        () => {
          if (cfg.gyro) enable()
        },
        { once: true, capture: true },
      )
    }
  }
  return { reset }
}
