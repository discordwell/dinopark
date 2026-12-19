/**
 * Unit `shell`. Sound eight (round seven's count: the hiss thousands of times a night; R150, the owner: "they're not eager
 * to get into a fight"): one animal hisses no more than once in `HISS_REST.seconds`. The view repeats a warned pack's
 * hiss every 1.2 s while it shadows you (look's WARNING), one of its animals in turn; here each animal, known by where
 * the hiss comes from (the scene's nearest animal within `matchMetres`), keeps its rest, so a warning is said and then
 * held, and a new animal warning is still heard at once. Pure: the counting tool (tools/sound/night-count.ts) and the
 * engine pass the same hisses.
 */
import { HISS_REST } from '../../core/data/sound.ts'
import type { SoundScene } from './scene.ts'

export interface HissRest {
  /** The key of the animal a hiss at `at` comes from, if one stands there. */
  keyOf(scene: SoundScene, at: { readonly x: number; readonly z: number }): string | null
  /** Whether a hiss at `at` is heard at `now`, and if so its animal's rest begins. */
  admits(scene: SoundScene, at: { readonly x: number; readonly z: number }, now: number): boolean
}

export function createHissRest(seconds: number = HISS_REST.seconds): HissRest {
  const last = new Map<string, number>()
  const keyOf = (scene: SoundScene, at: { readonly x: number; readonly z: number }): string | null => {
    let best: string | null = null
    let bestMetres: number = HISS_REST.matchMetres
    for (const a of 'animals' in scene ? (scene.animals ?? []) : []) {
      const d = Math.hypot(a.at.x - at.x, a.at.z - at.z)
      if (a.key && d < bestMetres) [best, bestMetres] = [a.key, d]
    }
    return best
  }
  return {
    keyOf,
    admits(scene, at, now) {
      const key = keyOf(scene, at)
      if (key === null) return true
      if (now - (last.get(key) ?? -Infinity) < seconds) return false
      last.set(key, now)
      return true
    },
  }
}
