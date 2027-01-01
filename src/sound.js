// Short procedural effects. The audio context starts only after a user action.
export function audio(cfg) {
  let ctx,
    master,
    noise,
    rain,
    engineNode,
    inside = false
  function start() {
    if (!window.AudioContext) return
    if (!ctx) {
      ctx = new AudioContext()
      master = ctx.createGain()
      master.connect(ctx.destination)
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const a = noise.getChannelData(0)
      for (let i = 0; i < a.length; i++) a[i] = 2 * Math.random() - 1
      rain = ctx.createGain()
      rain.gain.value = 0
      const hiss = ctx.createBufferSource(),
        dampen = ctx.createBiquadFilter()
      hiss.buffer = noise
      hiss.loop = true
      dampen.frequency.value = 2450
      hiss.connect(dampen).connect(rain).connect(master)
      hiss.start()
    }
    if (ctx.state === 'suspended') ctx.resume()
    master.gain.value = cfg.mute ? 0 : cfg.gain / 100
  }
  function play(f, end, duration, level, delay = 0, type = 'sine', pan = 0) {
    if (!ctx || cfg.mute) return
    const t = ctx.currentTime + delay
    const env = ctx.createGain(),
      stereo = ctx.createStereoPanner()
    stereo.pan.value = pan
    env.connect(stereo)
    stereo.connect(master)
    env.gain.setValueAtTime(level, t)
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    let source
    if (type === 'noise') {
      source = ctx.createBufferSource()
      source.buffer = noise
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(f, t)
      filter.frequency.exponentialRampToValueAtTime(end, t + duration)
      source.connect(filter)
      filter.connect(env)
    } else {
      source = ctx.createOscillator()
      source.type = type
      source.frequency.setValueAtTime(f, t)
      source.frequency.exponentialRampToValueAtTime(end, t + duration)
      source.connect(env)
    }
    source.start(t)
    source.stop(t + duration)
  }
  return {
    start,
    door() {
      play(142, 43, 0.18, 0.4)
      play(2400, 170, 0.115, 0.175, 0.037, 'noise')
    },
    engine(kind, speed = 0, gas = 0) {
      if (!ctx) return
      const now = ctx.currentTime
      if (!kind) {
        if (engineNode) {
          engineNode.gain.gain.setTargetAtTime(0, now, 0.036)
          engineNode.motor.stop(now + 0.25)
          engineNode = null
        }
        return
      }
      if (!engineNode) {
        const motor = ctx.createOscillator(),
          filter = ctx.createBiquadFilter(),
          gain = ctx.createGain()
        motor.type = 'sawtooth'
        gain.gain.value = 0
        motor.connect(filter).connect(gain).connect(master)
        motor.start()
        engineNode = { motor, filter, gain }
      }
      const rpm = 1 + Math.abs(speed) * 0.103 + Math.abs(gas) * 0.36
      engineNode.motor.frequency.setTargetAtTime((kind === 10 ? 32 : 46) * rpm, now, 0.093)
      engineNode.filter.frequency.setTargetAtTime(114 * rpm, now, 0.093)
      engineNode.gain.gain.setTargetAtTime(0.076 + 0.036 * Math.abs(gas), now, 0.085)
    },
    weather(active, covered = false) {
      inside = covered
      if (active) start()
      if (rain)
        rain.gain.setTargetAtTime(
          active ? [0.056, 0.015, 0.027][cfg.map] * (inside ? 0.16 : 1) : 0,
          ctx.currentTime,
          0.16,
        )
    },
    footfall(volume, side) {
      if (inside) play(1750, 125, 0.13, volume * 0.21, 0.053, 'noise', -side)
      play(365, 100, 0.16, volume * 0.54, 0, 'noise', side)
      play(3000, 390, 0.09, volume * 0.19, 0.016, 'noise', side)
      play(99, 44, 0.15, volume * 0.17, 0.009, 'sine', side)
    },
    foghorn() {
      play(96, 91, 2.7, 0.18, 0, 'sawtooth')
      play(140, 138, 2.8, 0.12, 0.04, 'triangle')
    },
    bell() {
      for (const f of [390, 784, 1130, 1940]) play(f, f * 0.996, 2.7, 0.086)
    },
    detonate() {
      play(147, 32, 0.79, 0.65)
      play(3500, 69, 1, 0.8, 0, 'noise')
      play(710, 103, 1, 0.37, 0.21, 'noise')
    },
    breach() {
      play(1760, 86, 0.45, 0.52, 0, 'noise')
      for (let i = 0; i < 5; i++) play(3200, 160, 0.16, 0.16, 0.04 + i * 0.05, 'noise')
    },
    alarm() {
      for (let i = 0; i < 3; i++) play(520, 1040, 0.43, 0.15, i * 0.57, 'sawtooth')
    },
    click() {
      play(740, 380, 0.07, 0.14)
    },
    shot(id, result, soldier) {
      if (inside) {
        play(3300, 240, 0.31, 0.32, 0.041, 'noise', -0.65)
        play(2300, 160, 0.43, 0.18, 0.085, 'noise', 0.59)
      }
      play([143, 196, 176, 92, 116][id], 38, [0.21, 0.19, 0.15, 0.47, 0.37][id], 0.57)
      if (id === 3 || id === 4) {
        play(5700, 270, 0.62, 0.73, 0, 'noise')
        play(2000, 190, 0.43, 0.37, 0.12, 'noise')
        if (id === 3) {
          play(3940, 234, 0.18, 0.33, 0.23, 'noise')
          play(2460, 310, 0.14, 0.35, 0.44, 'noise')
        }
      }
      play(9400, 440, 0.14, 0.64, 0, 'noise')
      play(1100, 100, 0.36, 0.4, 0.025, 'noise')
      if (result) play(result === 3 ? 1220 : 890, 540, 0.115, 0.16, 0.045, 'triangle')
      if (result === 3 && !soldier) {
        play(2500, 240, 0.63, 0.7, 0.06, 'noise')
        play(102, 30, 0.55, 0.42, 0.06)
      }
    },
    rifle(pan, range) {
      const gain = 1 / (1 + range * 0.063)
      play(4800, 640, 0.105, gain * 0.68, 0, 'noise', pan)
      play(192, 59, 0.18, gain * 0.24, 0, 'sine', pan)
      play(1450, 310, 0.38, gain * 0.22, 0.061, 'noise', -pan * 0.63)
    },
    bolt(pan) {
      play(660, 74, 0.32, 0.12, 0, 'sawtooth', pan)
    },
    reload(duration) {
      for (let t of [0, duration * 0.32, duration * 0.76]) play(3700, 920, 0.14, 0.35, t, 'noise')
    },
    hurt() {
      play(320, 26, 0.37, 0.57)
      play(1700, 150, 0.39, 0.43, 0, 'noise')
    },
    pickup() {
      play(460, 1190, 0.22, 0.17)
    },
  }
}
