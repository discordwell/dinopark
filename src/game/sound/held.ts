/**
 * Unit `shell`. A sound that lasts and stays where it is while you move: an animal eating, a relay's
 * hold. Unlike a cue, whose distance and side are fixed the moment it starts, a held sound is moved
 * every frame, so walking away from it is heard as you walk.
 */
import { EARS_OUT, MIX, PLACE, WALLED } from '../../core/data/sound.ts'
import { behindOf, headPanner, moveBehind, moveHead, type EarsMode } from './out.ts'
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
  /** Heard from `at` by `ear` from `now`: the level, side and dullness glide there within a frame; `walled`, round a wall (WALLED). */
  move(at: Vec2, ear: Ear | null, now: number, walled?: boolean): ReturnType<typeof heldHeard>
  /** Where it was heard from at its last move (before one, at you, silent): its stop is logged there (feeding.ts heldAt). */
  readonly heard: ReturnType<typeof heldHeard>
  /** Down to silence over `seconds` from `now`, and let go after. */
  stop(now: number, seconds: number): void
}

/** A held sound into `into` (and the space's `reverb`), coming in over `inSeconds`; on headphones placed by the head-related panner (out.ts). */
export function held(ctx: BaseAudioContext, into: AudioNode, reverb: AudioNode, law: Law, level: number, now: number, inSeconds: number, mode: EarsMode = 'speakers'): Held {
  const input = gain(ctx, 1)
  const fade = gain(ctx, 0)
  fade.gain.setValueAtTime(0, now)
  fade.gain.linearRampToValueAtTime(level, now + Math.max(MIX.declick, inSeconds))
  const distance = gain(ctx, 0)
  const tone = filter(ctx, 'lowpass', PLACE.openHz, 0.5)
  const head = mode === 'headphones' ? headPanner(ctx, 0, 1, -EARS_OUT.headHeightMetres, 1) : null
  const pan = head ?? new StereoPannerNode(ctx, { pan: 0 })
  const wet = gain(ctx, 0)
  input.connect(fade).connect(distance).connect(tone)
  // Sound fifteen, step 3: on speakers a sound behind you is told by BEHIND.way (out.ts); on headphones the panner places it.
  const back = head ? null : behindOf(ctx, tone, pan, 0)
  if (head) tone.connect(pan)
  pan.connect(into)
  fade.connect(wet).connect(reverb)
  const glide = 0.03
  let heard: ReturnType<typeof heldHeard> = { gain: 0, pan: 0, ahead: 1, metres: 0 }
  return {
    input,
    get heard() {
      return heard
    },
    move(at, ear, at0, walled = false) {
      const h = heldHeard(law, at, ear)
      heard = h
      const air = h.metres > PLACE.airMetres ? Math.max(PLACE.minAirHz, (PLACE.airHz * PLACE.airMetres) / h.metres) : PLACE.openHz
      distance.gain.setTargetAtTime(h.gain * (walled ? 10 ** (WALLED.db / 20) : 1), at0, glide)
      tone.frequency.setTargetAtTime(Math.min(air, walled ? WALLED.hz : PLACE.openHz), at0, glide)
      // On headphones the head-related panner tells behind from ahead; on speakers BEHIND.way does (out.ts).
      const dry = back ? moveBehind(back, Math.max(0, -h.ahead), at0, glide) : 1
      if (head) moveHead(head, h.pan, h.ahead, -EARS_OUT.headHeightMetres, h.metres, at0, glide)
      else (pan as StereoPannerNode).pan.setTargetAtTime(h.pan * (1 - PLACE.shadowGain / 2), at0, glide)
      // The night's space falls away half as fast as the voice: far off it is more space than voice,
      // and still fainter (a cue's space holds up with distance, and a held sound 60 m off was then all space).
      wet.gain.setTargetAtTime(PLACE.wetNear * Math.sqrt(h.gain) * dry, at0, glide)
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
