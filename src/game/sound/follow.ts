/**
 * Unit `shell`. Sound eleven, the second fight (lane/pack: a pair shot runs, then follows you at its distance in view, and
 * comes in only when the rifle is empty or you are hurt): each follower now and then chuckles where it stands
 * (PACK_FOLLOW), each on its own clock, so a player with eyes shut can count them by where the chuckles come from and
 * hears nothing rise until they come in (`pack.rise`).
 */
import { PACK_FOLLOW } from '../../core/data/sound.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import type { HeardAnimal } from './scene.ts'
import { between, seeded } from './synth.ts'

const EPSILON = 1e-9

export interface Follow {
  /** The animals following now: the chuckles due from `now` to `until`, each once. */
  /**
   * The animals following now: the chuckles due from `now` to `until`, each once. Sound twelve: while you stand still
   * (`player` has not moved PACK_FOLLOW.feet.stillMetres in PACK_FOLLOW.feet.stillSeconds), a chuckle of one `behind`
   * you comes with its feet shifting on the ground after it (`feet`, when).
   */
  update(following: readonly HeardAnimal[], now: number, until: number, player?: Vec2, behind?: (a: HeardAnimal) => boolean): { readonly animal: HeardAnimal; readonly t: number; readonly feet?: number }[]
  /** Sound twelve: a chuckle heard from a cue (packFollows) at `t`, which the followers' own take turns with. */
  heard(t: number): void
  /**
   * Sound thirteen (NIGHT_ORDER): another sound holds the air from `from` to `to`: no chuckle is heard inside it (one
   * due waits until it is over), and no follower's feet.
   */
  hold(from: number, to: number): void
  /** Sound thirteen: whether a chuckle started at `t` would share the air with a hold. */
  holding(t: number): boolean
  stop(): void
}

/** A number from a follower's key, so each keeps its own clock from frame to frame and night to night. */
function seedOf(key: string): number {
  // FNV-1a, then mixed (murmur's finaliser): keys one letter apart get clocks that do not keep step.
  let h = 0x811c9dc5
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193)
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}

export function createFollow(): Follow {
  const F = PACK_FOLLOW
  const clocks = new Map<string, { next: number; rng: () => number }>()
  /** When the chuckles of the last few seconds were heard, every follower's. */
  let said: number[] = []
  /** Where you stood over the last PACK_FOLLOW.feet.stillSeconds. */
  let stood: { at: Vec2; t: number }[] = []
  /** Sound thirteen: the holds still to come or under way, which no chuckle (`F.apartSeconds` long) may touch. */
  let holds: { from: number; to: number }[] = []
  const heldAt = (t: number): { from: number; to: number } | undefined => holds.find((h) => t > h.from - F.apartSeconds && t < h.to)
  return {
    update(following, now, until, player, behind) {
      const due: { animal: HeardAnimal; t: number; feet?: number }[] = []
      if (player) stood = [...stood.filter((p) => p.t >= now - F.feet.stillSeconds), { at: player, t: now }]
      const still = player !== undefined && stood.every((p) => Math.hypot(p.at.x - player.x, p.at.z - player.z) < F.feet.stillMetres)
      said = said.filter((t) => t > now - F.apartSeconds)
      holds = holds.filter((h) => h.to > now)
      const keep = new Set<string>()
      for (const a of following) {
        if (!a.key) continue
        keep.add(a.key)
        let c = clocks.get(a.key)
        if (!c) {
          const rng = seeded(seedOf(a.key))
          clocks.set(a.key, (c = { next: now + rng() * F.firstSeconds, rng }))
        }
        while (c.next < until) {
          // They take turns: a chuckle that would land on another's waits until that one is done, so each is heard as one.
          // Sound thirteen: and one that would share the air with a sound holding it waits until that is over.
          for (;;) {
            // EPSILON: a chuckle pushed to another's end (t + apart) is not still on it; in floating point the two can
            // differ by a last bit and push it to the same place again, for ever (six followers, found by order.test.ts).
            const clash = said.find((t) => Math.abs(t - c.next) < F.apartSeconds - EPSILON)
            const held = heldAt(c.next)
            if (clash === undefined && held === undefined) break
            c.next = Math.max(clash === undefined ? -Infinity : clash + F.apartSeconds, held === undefined ? -Infinity : held.to)
          }
          if (c.next >= until) break
          const feet = c.next + F.feet.afterSeconds
          const feetHeld = heldAt(feet) !== undefined || heldAt(feet + F.feet.steps[F.feet.steps.length - 1]!) !== undefined
          if (c.next >= now) due.push({ animal: a, t: c.next, ...(still && behind?.(a) && !feetHeld ? { feet } : {}) })
          said.push(c.next)
          c.next += between(c.rng, F.everySeconds)
        }
      }
      for (const key of clocks.keys()) if (!keep.has(key)) clocks.delete(key)
      return due
    },
    heard(t) {
      said.push(t)
    },
    hold(from, to) {
      holds.push({ from, to })
    },
    holding(t) {
      return heldAt(t) !== undefined
    },
    stop() {
      clocks.clear()
      said = []
      stood = []
      holds = []
    },
  }
}
