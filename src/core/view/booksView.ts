/** What guests thought in a month, counted, as the window Guests says it (src/game/bar/books.ts): what sent them away, and what they said of the rest. */
import type { Thought } from '../running/state.ts'
import { POINTED } from './runWords.ts'

const AWAY: readonly Thought[] = ['far', 'full', 'shut']
const SAID: readonly Thought[] = ['lovely', 'hungry', 'works', 'same', 'pretty', 'rode', 'tame', 'wild', 'dear']
export interface Counted { readonly what: string; readonly n: number }
/** `all`: the thoughts of a month, of one park or of each area of the island. */
export function thoughtsOf(all: readonly Partial<Record<Thought, number>>[]): { readonly away: readonly Counted[]; readonly says: readonly Counted[] } {
  const of = (kinds: readonly Thought[]): Counted[] => kinds.map((k) => ({ what: POINTED.thoughts[k as keyof typeof POINTED.thoughts], n: all.reduce((n, t) => n + (t[k] ?? 0), 0) })).filter((c) => c.n > 0 && c.what)
  return { away: of(AWAY), says: of(SAID) }
}
