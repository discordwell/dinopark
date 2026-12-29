/**
 * Where one press on CLEAR clears. It had only asked for a second click, on the guests: two strangers did not see that, and a guest died of it (2026-12-29).
 * So it is worked out from what the screen shows: the animal that will have somebody first, and the place that one stands in, with as many of the others as there is room for.
 */
import { CLEAR } from '../data/control.ts'
import { inRing } from './crowd.ts'
import { takes } from './escape.ts'
import { dangerOf } from './forecast.ts'
import { far, type Spot } from './ground.ts'
import { about, loose, type Escape } from './state.ts'

/** Of the whole ring, how far from its middle he may stand for whose sake it is called. */
const WELL_IN = 0.75

/** The place to be cleared now, or null: nobody is left to be sent, or the last call was a moment ago. */
export function clearsFirst(e: Escape): Spot | null {
  const may = (at: Spot): boolean => takes(e, { kind: 'clear', at }), guests = e.guests.filter(about)
  /** The fullest ring that he is well within. */
  const round = (him: Spot): Spot | null => guests.filter((g) => far(g.at, him) < CLEAR.metres * WELL_IN && may(g.at)).map((g) => ({ at: g.at, n: inRing(e, g.at) })).sort((p, q) => q.n - p.n || far(p.at, him) - far(q.at, him))[0]?.at ?? null
  const out = e.beasts.filter(loose).map((b) => ({ b, d: dangerOf(e, b) })).sort((p, q) => (p.d?.seconds ?? 999) - (q.d?.seconds ?? 999))
  for (const { b, d } of out) {
    // A quiet one is dangerous to whoever crowds about it, and one that hunts to him it is after.
    if (b.wild.nature === 'grazer' && may(b.at)) return b.at
    const who = d?.guests[0], near = [...(who === undefined ? [] : [e.guests[who]!]), ...[...guests].sort((p, q) => far(p.at, b.at) - far(q.at, b.at))].map((g) => round(g.at)).find((at) => at !== null)
    if (near) return near
  }
  return null
}
