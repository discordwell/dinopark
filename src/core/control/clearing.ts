/**
 * Where one press on CLEAR clears. It had only asked for a second click, on the guests: two strangers did not see that, and a guest died of it (2026-12-29).
 * So it is worked out from what the screen shows: the animal he has just clicked, else the one that will have somebody first; and the place that one stands in, with as many of the others as there is
 * room for. The screen shows the place before he presses, and says by whom it is: it had named the quiet animal over a button that cleared round the other (2026-12-29).
 */
import { CLEAR } from '../data/control.ts'
import { inRing, ringAt } from './crowd.ts'
import { clearable } from './escape.ts'
import { dangerOf } from './forecast.ts'
import { far, type Spot } from './ground.ts'
import { about, loose, type Beast, type Escape } from './state.ts'

/** Of the whole ring, how far from its middle he may stand for whose sake it is called. */
const WELL_IN = 0.75
/** Metres from an animal within which guests are near it; one that it is after is wherever he is. */
const NEAR = CLEAR.metres * 2

/** A place, and the animal it is cleared for; null: nobody is near any of them, and it is the nearest there are. */
export interface Clears { readonly at: Spot; readonly beast: number | null }
/** The place to be cleared next, whether or not the last call was a moment ago; null: nobody is left to be sent. `meant`: the animal he means. */
export function clearsFirst(e: Escape, meant: number | null = null): Clears | null {
  const guests = e.guests.filter(about)
  /** The fullest ring that he is well within. */
  const round = (him: Spot): Spot | null => guests.filter((g) => far(g.at, him) < CLEAR.ringM * WELL_IN && clearable(e, g.at)).map((g) => ({ at: g.at, n: inRing(e, g.at) })).sort((p, q) => q.n - p.n || far(p.at, him) - far(q.at, him))[0]?.at ?? null
  // One that runs hurts nobody.
  const out = e.beasts.filter((b) => loose(b) && b.wild.nature !== 'runner').map((b) => ({ b, d: dangerOf(e, b) })).sort((p, q) => Number(q.b.id === meant) - Number(p.b.id === meant) || (p.d?.seconds ?? 999) - (q.d?.seconds ?? 999))
  const nearest = (b: Beast) => [...guests].sort((p, q) => far(p.at, b.at) - far(q.at, b.at))
  for (const { b, d } of out) {
    // A quiet one is dangerous to whoever crowds about it, and one that hunts to him it is after.
    if (b.wild.nature === 'grazer') { if (ringAt(e, b.at, b.id).left > 0 && clearable(e, b.at)) return { at: b.at, beast: b.id }; continue }
    const who = d?.guests[0], near = [...(who === undefined ? [] : [e.guests[who]!]), ...nearest(b).filter((g) => far(g.at, b.at) <= NEAR)].map((g) => round(g.at)).find((at) => at !== null)
    if (near) return { at: near, beast: b.id }
  }
  // Nobody is near a quiet one: there is nobody to be sent away for its sake.
  const at = out.filter(({ b }) => b.wild.nature !== 'grazer').flatMap(({ b }) => nearest(b)).map((g) => round(g.at)).find((s) => s !== null)
  return at ? { at, beast: null } : null
}
