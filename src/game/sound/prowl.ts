/**
 * Unit `shell`. Sound fifteen, step 2 (R177 (1): the ear tells on which side of you they move about; PROWL): when
 * each animal awake to you and near is heard prowling. Pure, a clock of its own: an animal is heard once `quietSeconds`
 * have gone with nothing of its own heard (its hiss, chitter, steps: `heard`), then every `everySeconds`, uneven, so the
 * prowling is never a pulse. An animal that is growling, coming in your frame, following at its distance or stunned has
 * its own sound, and does not prowl.
 */
import { HUNTER_SIGHT } from '../../core/data/animals.ts'
import { EARS, PROWL } from '../../core/data/sound.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { between } from './synth.ts'
import type { HeardAnimal } from './scene.ts'

export interface Prowl {
  /** A sound of `key`'s own was heard at `t`. */
  heard(key: string, t: number): void
  /** The prowling heard from now to `until`: each animal and when. */
  update(animals: readonly HeardAnimal[], player: Vec2, growling: ReadonlySet<string>, now: number, until: number): { readonly animal: HeardAnimal; readonly t: number }[]
}

/** Whether an animal prowls now: awake to you, a hunter, within EARS.nearMetres, and with no sound of its own going. */
export function prowling(a: HeardAnimal, player: Vec2, growling: ReadonlySet<string>): boolean {
  if (!a.key || !a.hunts || !a.stirred) return false
  if (a.coming !== undefined || a.following || a.stunned !== undefined || a.fleeing || growling.has(a.key)) return false
  return Math.hypot(a.at.x - player.x, a.at.z - player.z) <= EARS.nearMetres
}

const TEETH: ReadonlySet<string> = new Set(HUNTER_SIGHT.hunters)
/** As what one that prowls is heard: a hunter's low rasp and a claw, or what eats plants, blowing through its nose. */
export const prowlsAs = (kind: HeardAnimal['kind']): 'animal.prowl' | 'animal.snort' => (TEETH.has(kind) ? 'animal.prowl' : 'animal.snort')

export function createProwl(rng: () => number): Prowl {
  const last = new Map<string, number>()
  const next = new Map<string, number>()
  return {
    heard(key, t) {
      last.set(key, Math.max(t, last.get(key) ?? -Infinity))
      next.delete(key)
    },
    update(animals, player, growling, now, until) {
      const out: { animal: HeardAnimal; t: number }[] = []
      const near = new Set<string>()
      for (const a of animals) {
        if (!prowling(a, player, growling)) continue
        const key = a.key!
        near.add(key)
        // Woken or come near: heard once it has been quiet long enough, not at once over a warning it just gave.
        let t = next.get(key) ?? Math.max(now, (last.get(key) ?? -Infinity) + PROWL.quietSeconds)
        while (t < until) {
          if (t >= now) out.push({ animal: a, t })
          last.set(key, t)
          t += between(rng, prowlsAs(a.kind) === 'animal.prowl' ? PROWL.everySeconds : PROWL.blows.everySeconds)
        }
        next.set(key, t)
      }
      for (const key of next.keys()) if (!near.has(key)) next.delete(key)
      return out
    },
  }
}
