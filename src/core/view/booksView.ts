/** What guests thought in a month, counted, as the window Guests says it (src/game/bar/books.ts). What sent them away is one line under the rating (ratingView.ts raisesOf). */
import type { Thought } from '../running/state.ts'
import { POINTED } from './runWords.ts'

const SAID: readonly Thought[] = ['lovely', 'hungry', 'works', 'same', 'pretty', 'rode', 'tame', 'wild', 'dear']
export interface Counted { readonly what: string; readonly n: number }
/** `all`: the thoughts of a month, of one park or of each area of the island. */
export function thoughtsOf(all: readonly Partial<Record<Thought, number>>[]): readonly Counted[] {
  return SAID.map((k) => ({ what: POINTED.thoughts[k as keyof typeof POINTED.thoughts], n: all.reduce((n, t) => n + (t[k] ?? 0), 0) })).filter((c) => c.n > 0 && c.what)
}
