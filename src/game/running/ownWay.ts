/**
 * The gold steps back (R407): whoever has set three animals down elsewhere than on the assistant's gold square, and was no worse off for it, is no longer shown
 * the square, nor the gold frame round the animal he would buy. day-6, who knows such games: they "play the game for me if I let them". His key, held, or
 * his button has both back at once: for what is in hand, and pressed once more for good. Whoever goes by the gold never sees a difference.
 */
import type { Judged } from '../../core/view/goodSpot.ts'
import { OWN_WAY } from '../../core/view/runWords.ts'

/** So many times by himself, and well. */
export const OWN_TIMES = 3
/** What is kept of it: how often he has done well by himself, or that he wants the gold for good. */
export type OwnWayKept = number | 'always'

export interface OwnWay {
  /** An animal was set down so, with the gold shown or not. True as the assistant steps back for it: he says so once. */
  sets(how: Judged | null): boolean
  /** Each frame: what is in hand (its key), or null, and whether his key is down. */
  hand(what: string | null, key: boolean): void
  /** The gold stands on the plan and round the animal he would buy. */
  shows(): boolean
  /** His button: for what is in hand, then for good. */
  ask(): void
  /** What stands on his button; null while there is none. */
  button(): string | null
}

export function createOwnWay(kept: { read(): OwnWayKept; write(now: OwnWayKept): void }): OwnWay {
  let now = kept.read(), held: string | null = null, down = false
  /** He has asked, since what is in his hand last changed. */
  let asked = false
  const put = (next: OwnWayKept): void => { if (next !== now) kept.write((now = next)) }
  const steps = (): boolean => now !== 'always' && now >= OWN_TIMES
  return {
    sets(how) {
      if (now === 'always') return false
      const was = steps()
      if (how === 'own') put(Math.min(OWN_TIMES, now + 1))
      // Who sets one on the gold now and then goes by it.
      else if (how === 'gold' && !was) put(Math.max(0, now - 1))
      return !was && steps()
    },
    hand(what, key) {
      down = key
      // Asked which to take, he is shown it until one is taken; asked where, until it stands or is put away.
      if (what !== held) asked = false
      held = what
    },
    shows: () => !steps() || down || asked,
    ask() {
      if (steps() && asked) put('always')
      asked = steps()
    },
    button: () => (!steps() ? null : asked ? OWN_WAY.always : held === null ? OWN_WAY.which : OWN_WAY.where),
  }
}
