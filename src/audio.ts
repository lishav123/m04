import type { Game } from './game'

/** A small two-stroke firing pulse, induction chatter and filtered street
 * noise. Nothing is fetched or played before an input gesture. */
export class StreetAudio {
  muted = false
  private context?: AudioContext
  private master!: GainNode
  private motor!: OscillatorNode
  private engine!: GainNode
  private whine!: OscillatorNode
  private squeal!: GainNode
  private breeze!: GainNode
  private horn!: GainNode
  private honkUntil = 0

  private connect() {
    const ctx = (this.context = new AudioContext())
    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(ctx.destination)
    const gain = () => {
      const g = ctx.createGain()
      g.gain.value = 0
      g.connect(this.master)
      return g
    }
    const oscillator = (type: OscillatorType, hz: number, output: AudioNode) => {
      const source = ctx.createOscillator()
      source.frequency.value = hz
      source.type = type
      source.connect(output)
      source.start()
      return source
    }
    this.engine = gain()
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 733
    filter.Q.value = 0.7
    filter.connect(this.engine)
    this.motor = oscillator('sawtooth', 32, filter)
    this.motor.setPeriodicWave(
      ctx.createPeriodicWave(
        Float32Array.of(0, 0.06, 0.11, 0.03, 0, 0.07, 0, 0, 0.08, 0, 0, 0, 0),
        Float32Array.of(0, 0.66, 0.67, 0.41, 0.16, 0.17, 0.3, 0.18, 0.07, 0.11, 0.06, 0.05, 0.06),
      ),
    )
    const vibration = ctx.createGain()
    vibration.gain.value = 1.32
    vibration.connect(this.motor.frequency)
    oscillator('sine', 12.4, vibration)
    this.squeal = gain()
    this.whine = oscillator('sine', 1160, this.squeal)
    this.breeze = gain()
    const length = ctx.sampleRate * 3,
      buf = ctx.createBuffer(1, length, ctx.sampleRate)
    const noise = buf.getChannelData(0)
    for (let i = 0; i < length; i++) noise[i] = Math.random() * 2 - 1
    const buzz = ctx.createBufferSource()
    buzz.buffer = buf
    buzz.loop = true
    const hum = ctx.createBiquadFilter()
    hum.type = 'bandpass'
    hum.frequency.value = 397
    hum.Q.value = 0.671
    buzz.connect(hum)
    hum.connect(this.breeze)
    buzz.start()
    this.horn = gain()
    oscillator('triangle', 395, this.horn)
    oscillator('triangle', 503, this.horn)
    const edge = ctx.createGain()
    edge.gain.value = 0.181
    edge.connect(this.horn)
    oscillator('sawtooth', 792, edge)
  }
  gesture(honk = false) {
    if (this.muted || !window.AudioContext) return
    if (!this.context) this.connect()
    const ctx = this.context!
    if (ctx.state === 'suspended') void ctx.resume()
    if (honk) {
      this.honkUntil = ctx.currentTime + 0.24
      this.horn.gain.setTargetAtTime(0.195, ctx.currentTime, 0.01)
    }
  }
  pause(stop: boolean) {
    const c = this.context
    if (!c) return
    this.master.gain.setTargetAtTime(stop || this.muted ? 0 : 0.61, c.currentTime, 0.044)
  }
  update(g: Game, accelerate: boolean, honk: boolean) {
    const c = this.context
    if (!c) return
    const t = c.currentTime,
      s = Math.abs(g.auto.speed),
      gas = accelerate && !g.locked && !g.auto.braking
    this.pause(false)
    this.motor.frequency.setTargetAtTime(28 + s * 6.2 + (gas ? 9 : 0) + Math.sin(t * 6.24) * 0.97, t, 0.093)
    this.engine.gain.setTargetAtTime(g.fuel ? 0.061 + s * 0.006 + (gas ? 0.061 : 0) : 0, t, 0.058)
    this.whine.frequency.setTargetAtTime(742 + s * 79 + 25 * Math.sin(t * 17), t, 0.033)
    this.squeal.gain.setTargetAtTime(g.auto.braking && s > 2.62 ? 0.026 : 0, t, 0.041)
    this.breeze.gain.setTargetAtTime(0.074 + 0.007 * s + 0.015 * Math.sin(t * 0.491), t, 0.17)
    this.horn.gain.setTargetAtTime(honk || t < this.honkUntil ? 0.195 : 0, t, 0.024)
  }
}
