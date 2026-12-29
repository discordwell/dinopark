/**
 * Where one press on CLEAR clears. It had only asked for a second click, on the guests: two strangers did not see that, and a guest died of it (2026-12-29).
 * So it is worked out from what the screen shows: the animal that will have somebody first, and the place that one stands in.
 */
import { takes } from './escape.ts'
import { dangerOf } from './forecast.ts'
import { far, type Spot } from './ground.ts'
import { about, loose, type Escape } from './state.ts'

/** The place to be cleared now, or null: nobody is left to be sent, or the last call was a moment ago. */
export function clearsFirst(e: Escape): Spot | null {
  const may = (at: Spot): boolean => takes(e, { kind: 'clear', at })
  const out = e.beasts.filter(loose).map((b) => ({ b, d: dangerOf(e, b) })).sort((p, q) => (p.d?.seconds ?? 999) - (q.d?.seconds ?? 999))
  for (const { b, d } of out) {
    // A quiet one is dangerous to whoever crowds about it, and one that hunts to him it is after.
    const who = d?.guests[0], at = b.wild.nature === 'grazer' ? b.at : who === undefined ? null : e.guests[who]!.at
    if (at && may(at)) return at
    const near = e.guests.filter(about).sort((p, q) => far(p.at, b.at) - far(q.at, b.at)).find((g) => may(g.at))
    if (near) return near.at
  }
  return null
}
