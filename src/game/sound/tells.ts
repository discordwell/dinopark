/**
 * Which of those crouched to leap tell of it now (animal.tell: a breath in, clicks that quicken, a snap), and for how long. A crouch lasts from a
 * fifth of a second to three, as the rules give time after its growl, and its warning was eight tenths from its beginning and one for a pack: the
 * snap came up to two seconds before the bite, and of two that crouched one after the other the second had none (playtest far-7, 2026-12-26,
 * who plays by ear, twice in one night: "no snap in the second before"). Now each has its own and it lasts as long as the crouch: the snap is the spring.
 */
import { PACK_VOICE } from '../../core/data/sound.ts'

/** One that crouches: who, and how many seconds it still will. */
export interface Coiled<K> { readonly key: K; readonly left: number }
export interface Tells<K> { heard(down: readonly Coiled<K>[], now: number): readonly { readonly key: K; readonly seconds: number }[] }

export function createTells<K>(): Tells<K> {
  /** Until when each has told, those that crouch still. */
  let told = new Map<K, number>()
  const T = PACK_VOICE.tell
  return {
    heard(down, now) {
      const out: { key: K; seconds: number }[] = [], next = new Map<K, number>()
      for (const { key, left } of down) {
        const until = told.get(key)
        // It gathers itself anew where the rules have it wait: then it tells anew.
        if (until !== undefined && (now < until - 1e-6 || left < T.leastSeconds)) { next.set(key, until); continue }
        const seconds = Math.min(T.mostSeconds, Math.max(T.leastSeconds, left))
        out.push({ key, seconds })
        next.set(key, now + seconds)
      }
      told = next
      return out
    },
  }
}
