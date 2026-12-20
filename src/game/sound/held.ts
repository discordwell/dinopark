/**
 * Unit `shell`. A sound that lasts and stays where it is while you move: an animal eating, a relay's
 * hold. Unlike a cue, whose distance and side are fixed the moment it starts, a held sound is moved
 * every frame, so walking away from it is heard as you walk.
 */
import { MIX, PLACE } from '../../core/data/sound.ts'
import { forward, right, type Vec2 } from '../../core/geom/vec2.ts'
import { filter, gain } from './synth.ts'

/** The listener a held sound is heard by (the engine's Listener). */
export interface Ear {
  readonly x: number
  readonly z: number
  readonly yaw: number
}

/** How a held sound falls off: whole within `nearMetres`, then (near / distance) ^ `power`. */
export interface Law {
  readonly nearMetres: number
  readonly power: number
}

export const lawGain = (law: Law, metres: number): number => (metres <= law.nearMetres ? 1 : (law.nearMetres / metres) ** law.power)

/** Its gain for distance, its side (-1 left to 1 right), how far ahead (-1 behind) and how far. */
export function heldHeard(law: Law, at: Vec2, ear: Ear | null): { readonly gain: number; readonly pan: number; readonly ahead: number; readonly metres: number } {
  if (!ear) return { gain: 1, pan: 0, ahead: 1, metres: 0 }
  const dx = at.x - ear.x
  const dz = at.z - ear.z
  const metres = Math.hypot(dx, dz)
  if (metres < 1e-6) return { gain: 1, pan: 0, ahead: 1, metres: 0 }
  const side = right(ear.yaw)
  const front = forward(ear.yaw)
  return { gain: lawGain(law, metres), pan: (dx * side.x + dz * side.z) / metres, ahead: (dx * front.x + dz * front.z) / metres, metres }
}

export interface Held {
  /** Where the sound's parts play into: they pass its distance, side and space. */
  readonly input: AudioNode
  /** Heard from `at` by `ear` from `now`: the level, side and dullness glide there within a frame. */
  move(at: Vec2, ear: Ear | null, now: number): ReturnType<typeof heldHeard>
  /** Where it was heard from at its last move (before one, at you, silent): its stop is logged there (feeding.ts heldAt). */
  readonly heard: ReturnType<typeof heldHeard>
  /** Down to silence over `seconds` from `now`, and let go after. */
  stop(now: number, seconds: number): void
}

/** A held sound into `into` (and the space's `reverb`), coming in over `inSeconds`. */
export function held(ctx: BaseAudioContext, into: AudioNode, reverb: AudioNode, law: Law, level: number, now: number, inSeconds: number): Held {
  const input = gain(ctx, 1)
  const fade = gain(ctx, 0)
  fade.gain.setValueAtTime(0, now)
  fade.gain.linearRampToValueAtTime(level, now + Math.max(MIX.declick, inSeconds))
  const distance = gain(ctx, 0)
  const tone = filter(ctx, 'lowpass', PLACE.openHz, 0.5)
  const pan = new StereoPannerNode(ctx, { pan: 0 })
  const wet = gain(ctx, 0)
  input.connect(fade).connect(distance).connect(tone).connect(pan).connect(into)
  fade.connect(wet).connect(reverb)
  const glide = 0.03
  let heard: ReturnType<typeof heldHeard> = { gain: 0, pan: 0, ahead: 1, metres: 0 }
  return {
    input,
    get heard() {
      return heard
    },
    move(at, ear, at0) {
      const h = heldHeard(law, at, ear)
      heard = h
      const air = h.metres > PLACE.airMetres ? Math.max(PLACE.minAirHz, (PLACE.airHz * PLACE.airMetres) / h.metres) : PLACE.openHz
      const dull = h.ahead < 0 ? PLACE.openHz + (PLACE.behindHz - PLACE.openHz) * -h.ahead : PLACE.openHz
      distance.gain.setTargetAtTime(h.gain, at0, glide)
      tone.frequency.setTargetAtTime(Math.min(air, dull), at0, glide)
      pan.pan.setTargetAtTime(h.pan * (1 - PLACE.shadowGain / 2), at0, glide)
      // The night's space falls away half as fast as the voice: far off it is more space than voice,
      // and still fainter (a cue's space holds up with distance, and a held sound 60 m off was then all space).
      wet.gain.setTargetAtTime(PLACE.wetNear * Math.sqrt(h.gain), at0, glide)
      return h
    },
    stop(at0, seconds) {
      fade.gain.cancelScheduledValues(at0)
      fade.gain.setValueAtTime(fade.gain.value, at0)
      fade.gain.linearRampToValueAtTime(0, at0 + Math.max(MIX.declick, seconds))
      const ctxTime = ctx.currentTime
      const after = Math.max(0, at0 + seconds + 1 - ctxTime)
      // Let go once silent: nothing more is scheduled into it.
      if (typeof setTimeout === 'function' && !(ctx instanceof OfflineAudioContext)) setTimeout(() => input.disconnect(), after * 1000)
    },
  }
}
