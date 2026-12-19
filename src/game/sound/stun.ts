/**
 * Unit `shell`. Sound seven, 05 rule 3, Addendum 15 (the owner, 2026-12-19: "Larger threats are stunned and damaged but
 * not killed."): a large animal a man's shot has stunned, heard where it lies for as long as it is down (the scene's
 * `stunned`, the rules' seconds until it is on its feet). Slow deep breaths while it is down; in its last
 * STUN_SOUND.stir.seconds before the rise they quicken and grow, it snorts and drags a foot; then it rises
 * (voices.ts animalRise) over the rise's seconds. Its last seconds say more than its first: a player with their back
 * to it hears the time running out.
 */
import { GUARD_SCENE } from '../../core/data/look.ts'
import { KINDS, STUN_SOUND } from '../../core/data/sound.ts'
import type { HeldStart } from './feeding.ts'
import { type Ear, held, type Held, heldHeard } from './held.ts'
import type { HeardAnimal } from './scene.ts'
import { envelope, filter, gain, noise, osc, type Strike, strike, swell } from './synth.ts'
import { breathe, VOICE, type AnimalKind } from './voices.ts'

export interface Stun {
  /** The stunned animals now (each with its `stunned` seconds), heard by `ear`. */
  update(stunned: readonly HeardAnimal[], ear: Ear | null, now: number, until: number): HeldStart[]
  stop(now: number): HeldStart[]
}

/** How far into its stir an animal `seconds` from its feet is: 0 down and still, 1 at the rise's start. */
export const stirOf = (seconds: number): number => Math.max(0, Math.min(1, 1 - (seconds - GUARD_SCENE.riseSeconds) / STUN_SOUND.stir.seconds))

interface Down {
  readonly sound: Held
  readonly kind: AnimalKind
  next: number
  inward: boolean
  /** The time its rise was started at, once it has been. */
  rose: number | null
}

export function createStun(ctx: BaseAudioContext, into: AudioNode, reverb: AudioNode, rng: () => number): Stun {
  const down = new Map<string, Down>()
  const B = STUN_SOUND.breath
  const S = STUN_SOUND.stir
  return {
    update(stunned, ear, now, until) {
      const started: HeldStart[] = []
      const keep = new Set(stunned.map((a) => a.key ?? ''))
      for (const [key, d] of down) {
        if (keep.has(key)) continue
        // On its feet and its own again (its rise already sounded), or gone: let the last of it ring out.
        d.sound.stop(now, 0.6)
        down.delete(key)
        started.push({ key: 'animal.stun:stop', gain: 0, pan: 0 })
      }
      for (const a of stunned) {
        const key = a.key ?? ''
        const seconds = a.stunned ?? 0
        let d = down.get(key)
        if (!d) {
          d = { sound: held(ctx, into, reverb, STUN_SOUND.law, 1, now, STUN_SOUND.inSeconds), kind: a.kind, next: now + 0.2, inward: true, rose: null }
          down.set(key, d)
          const h = heldHeard(STUN_SOUND.law, a.at, ear)
          started.push({ key: 'animal.stun', gain: h.gain, pan: h.pan, ahead: h.ahead, metres: h.metres, ...(a.key ? { who: a.key } : {}) })
        }
        d.sound.move(a.at, ear, now)
        const size = KINDS[d.kind].size
        // The rise: once, the moment the rules' clock comes to it (or at once if it is already past).
        if (d.rose === null && seconds <= GUARD_SCENE.riseSeconds) {
          const t = now + Math.max(0, seconds - GUARD_SCENE.riseSeconds)
          d.rose = t
          VOICE['animal.rise']({ ctx, out: d.sound.input, t, rng }, d.kind)
          const h = heldHeard(STUN_SOUND.law, a.at, ear)
          started.push({ key: 'animal.rise', gain: h.gain, pan: h.pan, ahead: h.ahead, metres: h.metres, ...(a.key ? { who: a.key } : {}) })
        }
        // Breathing while it is down (from its fall, the man's scene's `down`), quickening and growing through the
        // stir; none over the rise.
        const toFall = GUARD_SCENE.windUp + GUARD_SCENE.beats.saveApex.down - (GUARD_SCENE.stunSeconds + GUARD_SCENE.riseSeconds - seconds)
        d.next = Math.max(d.next, now + Math.max(0, toFall + STUN_SOUND.afterFallSeconds))
        while (d.rose === null && d.next < until) {
          const left = seconds - (d.next - now)
          if (left <= GUARD_SCENE.riseSeconds) break
          const stir = stirOf(left)
          const cycle = B.cycleSeconds * (1 - (1 - S.fastest) * stir) * (0.92 + rng() * 0.16)
          const length = cycle * (d.inward ? B.inShare : 1 - B.inShare)
          const peak = B.level * (1 + (S.louder - 1) * stir)
          breathOf({ ctx, out: d.sound.input, t: d.next, rng }, d.inward, length, peak, size)
          // In its stir it snorts as the breath goes out, and drags a foot under it.
          if (!d.inward && stir > 0 && rng() < stir) snort({ ctx, out: d.sound.input, t: d.next + length * 0.1, rng }, size)
          if (d.inward && stir > 0.4 && rng() < stir * 0.6) drag({ ctx, out: d.sound.input, t: d.next + length * 0.5, rng })
          d.next += length
          d.inward = !d.inward
        }
      }
      return started
    },
    stop(now) {
      const stopped = [...down.values()].map((d): HeldStart => {
        d.sound.stop(now, 0.3)
        return { key: 'animal.stun:stop', gain: 0, pan: 0 }
      })
      down.clear()
      return stopped
    },
  }
}

/** One of its breaths down: through a big chest (formants lower the larger it is), with the rumble in it. */
function breathOf(s: Strike, inward: boolean, seconds: number, peak: number, size: number): void {
  const B = STUN_SOUND.breath
  const low = 1.4 - size * 0.6
  breathe(s, inward, seconds, peak, B.formants.map((f) => f * low), B.q, 1.1)
  if (inward) return
  const r = osc(s, 'sine', B.rumbleHz * low, s.t, seconds)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, peak * B.rumble, seconds * 0.2, seconds, seconds * 0.6)
  r.connect(e).connect(s.out)
}

/** A snort through the nose, sharp and wet. */
function snort(s: Strike, size: number): void {
  const S = STUN_SOUND.stir
  const n = noise(s, s.t, 0.14)
  const e = envelope(s.ctx)
  strike(e.gain, s.t, S.snort, 0.01, 0.14)
  n.connect(filter(s.ctx, 'bandpass', S.snortHz * (1.3 - size * 0.5), S.snortQ)).connect(e).connect(s.out)
}

/** A foot dragged under it on the ground. */
function drag(s: Strike): void {
  const S = STUN_SOUND.stir
  const n = noise(s, s.t, 0.4)
  const e = envelope(s.ctx)
  swell(e.gain, s.t, S.drag, 0.08, 0.4, 0.2)
  n.connect(filter(s.ctx, 'bandpass', 600, 1.2)).connect(gain(s.ctx, 1)).connect(e).connect(s.out)
}
