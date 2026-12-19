/**
 * Unit `shell`. Round three, R115: a relay's hold heard while it counts (HOLD in src/core/data/sound.ts):
 * the box's motor winding up, its ratchet catching faster and its hum rising with the share held.
 * Round six (05 rule 6, a job is a 3 s pull): when it stops it is either pulled home (the jobs pulled went up:
 * the motor stops dead and job.done says the rest) or let go (the pawl drops, the slack knocks back and the
 * motor runs down). The hold and the jobs pulled are the scene's (scene.ts `hold`, `jobs`).
 */
import { HOLD, PLACE } from '../../core/data/sound.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import type { HeldStart } from './feeding.ts'
import { type Ear, held, type Held, heldHeard } from './held.ts'
import { filter, gain, osc } from './synth.ts'
import { tick } from './voices.ts'

export interface Hold {
  update(hold: { readonly at: Vec2; readonly share: number } | undefined, jobs: number, ear: Ear | null, now: number, until: number): HeldStart[]
  /** Stopped at once (the night left); returns its stop for the log. */
  stop(now: number): HeldStart[]
}

/** The cue's own law: whole within PLACE.nearMetres, then 1 / distance. */
const LAW = { nearMetres: PLACE.nearMetres, power: 1 }

export function createHold(ctx: BaseAudioContext, into: AudioNode, reverb: AudioNode, rng: () => number): Hold {
  let on: { sound: Held; motor: OscillatorNode; band: BiquadFilterNode; hum: GainNode; ratchet: GainNode; next: number; ends: AudioScheduledSourceNode[] } | null = null
  /** The jobs pulled when the hold was last heard: one more when it stops is a pull home. */
  let jobsBefore = 0
  const end = (now: number, how: 'home' | 'letGo' | 'gone'): void => {
    if (!on) return
    const { sound, motor, band, ratchet, ends } = on
    ratchet.gain.setTargetAtTime(0, now, 0.005)
    if (how === 'home') {
      // Pulled home: the motor stops dead under the lever's clunk (job.done).
      sound.stop(now, HOLD.homeSeconds)
      for (const n of ends) n.stop(now + HOLD.homeSeconds + 0.05)
      on = null
      return
    }
    // Let go (or the night left): the motor runs down and is gone.
    motor.frequency.cancelScheduledValues(now)
    motor.frequency.setValueAtTime(motor.frequency.value, now)
    motor.frequency.exponentialRampToValueAtTime(Math.max(1, motor.frequency.value * HOLD.downShare), now + HOLD.downSeconds)
    band.frequency.setTargetAtTime(band.frequency.value * HOLD.downShare, now, HOLD.downSeconds / 3)
    if (how === 'letGo') {
      // The pawl drops into the rack and the lever's slack knocks back: kept where it was, and stopped.
      const L = HOLD.letGo
      const s = { ctx, out: sound.input, t: now, rng }
      tick(s, L.pawlHz, 0.02, L.pawl, L.pawlQ)
      const knock = osc(s, 'sine', L.slackHz, now, L.slackSeconds)
      knock.frequency.exponentialRampToValueAtTime(L.slackHz * L.slackFall, now + L.slackSeconds)
      const e = gain(ctx, 0)
      e.gain.setValueAtTime(L.slack, now)
      e.gain.exponentialRampToValueAtTime(0.001, now + L.slackSeconds)
      knock.connect(e).connect(sound.input)
    }
    sound.stop(now, HOLD.downSeconds)
    for (const n of ends) n.stop(now + HOLD.downSeconds + 0.05)
    on = null
  }
  return {
    update(hold, jobs, ear, now, until) {
      const started: HeldStart[] = []
      const pulled = jobs > jobsBefore
      jobsBefore = jobs
      if (!hold) {
        // Sound eight (stranger P: "relay.hold:caught ... I never heard ... anything that sounded caught"): the hold's end
        // is named for what it is, the lever home, so the heard list reads as the job does.
        if (on) started.push({ key: pulled ? 'relay.hold:home' : 'relay.hold:letGo', gain: 0, pan: 0 })
        end(now, pulled ? 'home' : 'letGo')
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
        started.push({ key: 'relay.hold', gain: h.gain, pan: h.pan, ahead: h.ahead, metres: h.metres })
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
      end(now, 'gone')
      return was ? [{ key: 'relay.hold:stop', gain: 0, pan: 0 }] : []
    },
  }
}
