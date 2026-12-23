/**
 * Unit `shell`. Sound eight: the night's two repeated animal sounds, held to what they say. Pure: the counting tool
 * (tools/sound/night-count.ts) and the engine pass the same cues.
 *
 * The hiss (round seven's count: thousands a night; R150, the owner: "they're not eager to get into a fight"): one animal
 * hisses no more than once in `HISS_REST.seconds`. The view repeats a warned pack's hiss every 1.2 s while it shadows you
 * (look's WARNING), one of its animals in turn; here each animal, known by where the hiss comes from (the scene's
 * nearest animal within `matchMetres`), keeps its rest, so a warning is said and then held, and a new animal warning is
 * still heard at once.
 *
 * The chitter (stranger N and night-local-6: "pack.chitter, about once a second" from start to finish, the opening's
 * raptor on the view's 1.1 s clock): its rate and pitch follow how near it is (`CHITTER_CLOSE`), from where the cue is
 * placed. Far, a chitter now and then, low; near, every one the view sends, faster and higher, so closing is heard.
 */
import { CHITTER_CLOSE, HISS_REST } from '../../core/data/sound.ts'
import { animalAt } from './heard.ts'
import type { SoundScene } from './scene.ts'

type At = { readonly x: number; readonly z: number }

/** The key of the scene's animal nearest `at` within `matchMetres`, if any. */
export function keyAt(scene: SoundScene, at: At): string | null {
  let best: string | null = null
  let bestMetres: number = HISS_REST.matchMetres
  for (const a of 'animals' in scene ? (scene.animals ?? []) : []) {
    const d = Math.hypot(a.at.x - at.x, a.at.z - at.z)
    if (a.key && d < bestMetres) [best, bestMetres] = [a.key, d]
  }
  return best
}

export interface HissRest {
  /** Whether a hiss at `at` is heard at `now`; if so its animal's rest begins. */
  admits(scene: SoundScene, at: At, now: number): boolean
}

export function createHissRest(seconds: number = HISS_REST.seconds): HissRest {
  const last = new Map<string, number>()
  return {
    admits(scene, at, now) {
      const key = keyAt(scene, at)
      if (key === null) return true
      if (now - (last.get(key) ?? -Infinity) < seconds) return false
      last.set(key, now)
      return true
    },
  }
}

/** How close a chitter is: 1 within `CHITTER_CLOSE.nearMetres`, 0 at `farMetres` and beyond. */
export const closenessOf = (metres: number): number => Math.max(0, Math.min(1, (CHITTER_CLOSE.farMetres - metres) / (CHITTER_CLOSE.farMetres - CHITTER_CLOSE.nearMetres)))

export interface ChitterRest {
  /** Whether a chitter `metres` off, from the animal `key` (or none), is heard at `now`. */
  admits(key: string | null, metres: number, now: number): boolean
}

/** A chitter rests `restSeconds` at its far end and none near, so the rate rises as it comes. */
export function createChitterRest(): ChitterRest {
  const last = new Map<string, number>()
  return {
    admits(key, metres, now) {
      const k = key ?? 'chitter'
      if (now - (last.get(k) ?? -Infinity) < Math.max(CHITTER_CLOSE.leastRestSeconds, CHITTER_CLOSE.restSeconds * (1 - closenessOf(metres)))) return false
      last.set(k, now)
      return true
    },
  }
}

/**
 * Sound nine (stranger R: the opening's chitter "played about once a second for the whole 249 s and never changed before a
 * catch"): a chitter from an animal coming at you in your frame is held back, so the warning (coming.ts) is heard in its
 * place and the bed it was gives way before the strike.
 */
export const chitterHeld = (scene: SoundScene, at: At | null): boolean => animalAt(scene, at)?.coming !== undefined
