/**
 * Where one press on CLEAR clears. It had only asked for a second click, on the guests: two strangers did not see that, and a guest died of it (2026-12-29).
 * So it is worked out from what the screen shows: the animal he has just clicked, else the one that will have somebody first; and the place that one stands in, with as many of the others as there is
 * room for. The screen shows the place before he presses, and says by whom it is: it had named the quiet animal over a button that cleared round the other (2026-12-29).
 */
import { CLEAR } from '../data/control.ts'
import { inRing, ringOf } from './crowd.ts'
import { clearable } from './escape.ts'
import { dangerOf } from './forecast.ts'
import { far, type Spot } from './ground.ts'
import { about, loose, type Beast, type Escape } from './state.ts'

/** Of the whole ring, how far from its middle he may stand for whose sake it is called. */
const WELL_IN = 0.75
/** A place, and the animal it is cleared for. */
export interface Clears { readonly at: Spot; readonly beast: number }
/** The place to be cleared next, whether or not the last call was a moment ago; null: nobody is in danger who has not been told. `meant`: the animal he means. */
export function clearsFirst(e: Escape, meant: number | null = null): Clears | null {
  const guests = e.guests.filter(about)
  /** The fullest ring that he is well within. */
  const round = (him: Spot): Spot | null => guests.filter((g) => far(g.at, him) < CLEAR.ringM * WELL_IN && clearable(e, g.at)).map((g) => ({ at: g.at, n: inRing(e, g.at) })).sort((p, q) => q.n - p.n || far(p.at, him) - far(q.at, him))[0]?.at ?? null
  // One that runs hurts nobody.
  const out = e.beasts.filter((b) => loose(b) && b.wild.nature !== 'runner').map((b) => ({ b, d: dangerOf(e, b) })).sort((p, q) => Number(q.b.id === meant) - Number(p.b.id === meant) || (p.d?.seconds ?? 999) - (q.d?.seconds ?? 999))
  for (const { b } of out) {
    // Only where somebody is in danger who has not been told: there the ring is dashed and has its number. The button had been lit for one man at the far end, and then with no number at all (two players of 2026-12-31).
    if (ringOf(e, b)?.told !== false) continue
    const at = b.wild.nature === 'grazer' ? (clearable(e, b.at) ? b.at : null) : round(e.guests[b.prey]!.at)
    if (at) return { at, beast: b.id }
  }
  return null
}
