/**
 * Unit `shell`. Sound eight, R152 (the owner's side: "the way out is heard and seen before any card"; night-local-6: "I
 * never saw or heard a helicopter"): the helicopter over the shelter from the frame every door relay is on, as the view
 * stands it on the deck. A held sound where the shelter is (WAY_OUT_SOUND.law), so it is heard from the shelter's side
 * and grows as you walk home; over its first `arriveSeconds` it comes in from far off, quiet and dull to whole.
 */
import { WAY_OUT_SOUND } from '../../core/data/sound.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import type { HeldStart } from './feeding.ts'
import { type Ear, held, type Held, heldHeard } from './held.ts'
import { filter, gain, noise, osc, type Strike, tremolo } from './synth.ts'

export interface WayOut {
  /** Where the way out waits (absent until every door relay is on), heard by `ear`. */
  update(at: Vec2 | undefined, ear: Ear | null, now: number): HeldStart[]
  stop(now: number): HeldStart[]
}

/** Long enough for any night: the rotor's sources run this long and are stopped with it. */
const FOREVER = 3600

export function createWayOut(ctx: BaseAudioContext, into: AudioNode, reverb: AudioNode, rng: () => number): WayOut {
  const W = WAY_OUT_SOUND
  let rotor: Held | null = null
  return {
    update(at, ear, now) {
      if (!at) return rotor ? this.stop(now) : []
      if (rotor) {
        rotor.move(at, ear, now)
        return []
      }
      rotor = held(ctx, into, reverb, W.law, W.level, now, W.inSeconds)
      const s: Strike = { ctx, out: rotor.input, t: now, rng }
      // Arriving: from far off, quiet and dull, to whole and bright.
      const near = gain(ctx, W.farShare)
      near.gain.setValueAtTime(W.farShare, now)
      near.gain.exponentialRampToValueAtTime(1, now + W.arriveSeconds)
      const dull = filter(ctx, 'lowpass', W.lowPassHz[0])
      dull.frequency.setValueAtTime(W.lowPassHz[0], now)
      dull.frequency.exponentialRampToValueAtTime(W.lowPassHz[1], now + W.arriveSeconds)
      dull.connect(near).connect(rotor.input)
      // The blades: a band of air chopped at the blade rate.
      const chop = tremolo({ ...s, out: dull }, W.bladeHz, W.chop, FOREVER)
      noise(s, now, FOREVER).connect(filter(ctx, 'bandpass', W.bandHz, W.q)).connect(chop).connect(dull)
      // The engine under it and its turbine over it.
      osc(s, 'sine', W.rumbleHz, now, FOREVER).connect(gain(ctx, W.rumble)).connect(dull)
      osc(s, 'sine', W.whineHz, now, FOREVER).connect(gain(ctx, W.whine)).connect(dull)
      const h = heldHeard(W.law, at, ear)
      rotor.move(at, ear, now)
      return [{ key: 'way.out', gain: h.gain, pan: h.pan }]
    },
    stop(now) {
      if (!rotor) return []
      rotor.stop(now, 1)
      rotor = null
      return [{ key: 'way.out:stop', gain: 0, pan: 0 }]
    },
  }
}
