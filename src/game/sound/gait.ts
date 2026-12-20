/**
 * Unit `shell`. Sound eleven (the brief: "a player with their back to it hears an uneven walk going away"): a hurt animal's
 * feet on the drawn limp's cycle (LIMP_GAIT), heard where it is as it goes. The pace is what is heard, the animal's
 * movement from frame to frame, so the beats keep the drawn clip's (which is stepped by the ground it covers); standing,
 * it makes none. The view's own footfalls (firstPersonView `footfalls`) are a walk's and play no limp.
 */
import { KINDS, LIMP_GAIT, PACK_WOUND } from '../../core/data/sound.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import type { HeardAnimal } from './scene.ts'
import type { AnimalKind } from './voices.ts'

/** One foot of a limp to play: whose, which, when, and the cycle it is in. */
export interface Foot {
  readonly animal: HeardAnimal
  readonly weak: boolean
  readonly t: number
  readonly cycle: number
  /** Sound twelve: its share of the full step, 1 until LIMP_GAIT.fadeMetres before it is out of hearing, then to 0. */
  readonly fade: number
  /** Sound thirteen: running from you (PACK_WOUND.flight), heard far; `even`: not hurt, so not on a limp. */
  readonly fleeing: boolean
  readonly even: boolean
}

export interface Gait {
  /**
   * The animals limping now, heard from `player`: the feet that land from `now` to `until`, each once. Sound thirteen: and
   * those fleeing (a pair your round turned), the hurt one on its limp, the other even, both heard to PACK_WOUND.flight.
   */
  update(limping: readonly HeardAnimal[], player: Vec2, now: number, until: number): Foot[]
  stop(): void
}

type Walker = keyof typeof LIMP_GAIT.walk.cycle
type Runner = keyof typeof LIMP_GAIT.run.cycle
const walks = (k: AnimalKind): k is Walker => k in LIMP_GAIT.walk.cycle
const runs = (k: AnimalKind): k is Runner => k in LIMP_GAIT.run.cycle

/** Seconds a limp's cycle lasts for `kind` at `pace` m/s: the run's clip above LIMP_GAIT.runAbove where it has one. Null: no limp of its own. */
export function limpCycleOf(kind: AnimalKind, pace: number): number | null {
  const G = LIMP_GAIT
  if (runs(kind) && pace > G.runAbove) return (G.run.cycle[kind] * G.run.pace[kind]) / pace
  return walks(kind) ? (G.walk.cycle[kind] * G.walk.pace) / pace : null
}

interface Track {
  /** Where it was heard over the last LIMP_GAIT.smoothSeconds, oldest first. */
  seen: { at: Vec2; t: number }[]
  /** When its next weak foot lands. */
  next: number
}

export function createGait(): Gait {
  const G = LIMP_GAIT
  const tracks = new Map<string, Track>()
  return {
    update(limping, player, now, until) {
      const feet: Foot[] = []
      const keep = new Set<string>()
      for (const a of limping) {
        const key = a.key
        if (!key) continue
        keep.add(key)
        let was = tracks.get(key)
        if (!was) tracks.set(key, (was = { seen: [], next: now }))
        // Its pace over the last smoothSeconds heard (a frame that repeats a place, or two ticks in one, does not jolt it).
        was.seen = [...was.seen.filter((p) => p.t >= now - G.smoothSeconds && p.t < now), { at: a.at, t: now }]
        const first = was.seen[0]!
        const span = now - first.t
        if (span < G.smoothSeconds / 3) {
          was.next = now
          continue
        }
        const pace = Math.hypot(a.at.x - first.at.x, a.at.z - first.at.z) / span
        const cycle = limpCycleOf(a.kind, pace)
        // Sound twelve (sound eleven's finding: a wounded raptor's run "stops at once instead of fading out"): its feet fade
        // over the last `fadeMetres` before it is out of hearing, not cut there.
        const size = KINDS[a.kind].size >= KINDS.stegosaurus.size ? 'large' : 'small'
        const fleeing = a.fleeing === true
        const even = (fleeing || a.homeward === true) && a.limping !== true
        const [far, fadeOver] = fleeing ? [PACK_WOUND.flight.metres, PACK_WOUND.flight.fadeMetres] : [G.metres[size], G.fadeMetres[size]]
        const fade = Math.min(1, (far - Math.hypot(a.at.x - player.x, a.at.z - player.z)) / fadeOver)
        if (pace < G.standing || cycle === null || fade <= 0) {
          was.next = Math.max(was.next, now)
          continue
        }
        was.next = Math.max(was.next, now)
        while (was.next < until) {
          for (const weak of [true, false]) {
            // Sound thirteen: one not hurt runs even, its two feet half a cycle apart and alike.
            const t = was.next + (weak ? 0 : (even ? 0.5 : G.soundAt) * cycle)
            if (t >= now) feet.push({ animal: a, weak: weak && !even, t, cycle, fade, fleeing, even })
          }
          was.next += cycle
        }
      }
      for (const key of tracks.keys()) if (!keep.has(key)) tracks.delete(key)
      return feet
    },
    stop() {
      tracks.clear()
    },
  }
}
