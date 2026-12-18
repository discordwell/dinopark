/**
 * Unit `shell`. Round three, R115: a relay's hold heard while it counts (HOLD in src/core/data/sound.ts):
 * the box's motor winding up, its ratchet catching faster and its hum rising with the share held;
 * stopped the moment it stops counting, the motor running down. The hold is the scene's (scene.ts `hold`).
 */
import { HOLD, PLACE } from '../../core/data/sound.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import type { HeldStart } from './feeding.ts'
import { type Ear, held, type Held, heldHeard } from './held.ts'
import { filter, gain, osc } from './synth.ts'
import { tick } from './voices.ts'

export interface Hold {
  update(hold: { readonly at: Vec2; readonly share: number } | undefined, ear: Ear | null, now: number, until: number): HeldStart[]
  /** Stopped at once (the night left); returns its stop for the log. */
  stop(now: number): HeldStart[]
}

/** The cue's own law: whole within PLACE.nearMetres, then 1 / distance. */
const LAW = { nearMetres: PLACE.nearMetres, power: 1 }

export function createHold(ctx: BaseAudioContext, into: AudioNode, reverb: AudioNode, rng: () => number): Hold {
  let on: { sound: Held; motor: OscillatorNode; band: BiquadFilterNode; hum: GainNode; ratchet: GainNode; next: number; ends: AudioScheduledSourceNode[] } | null = null
  const end = (now: number): void => {
    if (!on) return
    const { sound, motor, band, ratchet, ends } = on
    // The ratchet stops at once; the motor runs down and is gone.
    ratchet.gain.setTargetAtTime(0, now, 0.005)
    motor.frequency.cancelScheduledValues(now)
    motor.frequency.setValueAtTime(motor.frequency.value, now)
    motor.frequency.exponentialRampToValueAtTime(Math.max(1, motor.frequency.value * HOLD.downShare), now + HOLD.downSeconds)
    band.frequency.setTargetAtTime(band.frequency.value * HOLD.downShare, now, HOLD.downSeconds / 3)
    sound.stop(now, HOLD.downSeconds)
    for (const n of ends) n.stop(now + HOLD.downSeconds + 0.05)
    on = null
  }
  return {
    update(hold, ear, now, until) {
      const started: HeldStart[] = []
      if (!hold) {
        if (on) started.push({ key: 'relay.hold:stop', gain: 0, pan: 0 })
        end(now)
        return started
      }
      if (!on) {
        const sound = held(ctx, into, reverb, LAW, HOLD.level, now, HOLD.inSeconds)
        const s = { ctx, out: sound.input, t: now, rng }
        const motor = osc(s, 'sawtooth', HOLD.fromHz, now, 1e6)
        const band = filter(ctx, 'bandpass', HOLD.fromHz * HOLD.motorBandRatio, HOLD.motorQ)
        motor.connect(band).connect(gain(ctx, 0.6)).connect(sound.input)
        const hum = gain(ctx, HOLD.hum[0])
        hum.connect(sound.input)
        const hums = ([[1, 'sine'], [2, 'triangle'], [3, 'sine']] as const).map(([k, type]) => {
          const o = osc(s, type, HOLD.humHz * k, now, 1e6)
          o.connect(gain(ctx, 1 / k)).connect(hum)
          return o
        })
        const ratchet = gain(ctx, 1)
        ratchet.connect(sound.input)
        on = { sound, motor, band, hum, ratchet, next: now, ends: [motor, ...hums] }
        const h = heldHeard(LAW, hold.at, ear)
        started.push({ key: 'relay.hold', gain: h.gain, pan: h.pan })
      }
      const share = Math.max(0, Math.min(1, hold.share))
      const hz = HOLD.fromHz + (HOLD.toHz - HOLD.fromHz) * share
      on.motor.frequency.setTargetAtTime(hz, now, 0.05)
      on.band.frequency.setTargetAtTime(hz * HOLD.motorBandRatio, now, 0.05)
      on.hum.gain.setTargetAtTime(HOLD.hum[0] + (HOLD.hum[1] - HOLD.hum[0]) * share, now, 0.1)
      on.sound.move(hold.at, ear, now)
      on.next = Math.max(on.next, now)
      while (on.next < until) {
        tick({ ctx, out: on.ratchet, t: on.next, rng }, HOLD.clickHz * (0.95 + rng() * 0.1), 0.01, HOLD.click, HOLD.clickQ)
        on.next += 1 / (HOLD.fromClicks + (HOLD.toClicks - HOLD.fromClicks) * share)
      }
      return started
    },
    stop(now) {
      const was = on !== null
      end(now)
      return was ? [{ key: 'relay.hold:stop', gain: 0, pan: 0 }] : []
    },
  }
}
