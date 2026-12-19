// An idle month (core sixteen, step 2): a month in which nothing a sensible player could buy or set would raise the
// guests in beds or the month's pay. Read from the island at the month's start, before any click of it.
//
// "Sensible" reads: one of these bundles, paid from the money in hand, each as the screen offers it (islandClick):
//   new land:  a wild zone touching ours taken and set to Tours with a dozen gallimimus, or to Roam with four triceratops;
//   stock:     any lot of the animal bar (07 section 21) loose into a zone of ours that takes its kind, or into a new pen;
//   beds:      a resort in any zone of ours; the runway;
//   security:  a station, fence, guest shelter, guest escape, moat or armoury in a zone holding animals rated under 7
//              (nobody builds past the owner's 3 to 7 on purpose);
//   plants:    a field in a zone with a herd;
//   settings:  another setting for a zone holding animals; the keep at the sign's suggestion where it is off.
// "Would raise": played with no other click for the month's end and the two after it (a field ripens in two), the
// guests in beds at any of the three ends are a guest more, or the pay (the month's net) at the third end is $0.1M more,
// than with nothing bought. The day's cut ends the look early.
import { ANIMAL_BAR, SECURITY, isHunterKind, type PreyKind } from '../src/core/data/island.ts'
import { signMonth, suggestedKeep } from '../src/core/island/herd.ts'
import { endMonth } from '../src/core/island/month.ts'
import { ratingOf } from '../src/core/island/rating.ts'
import type { Island, IslandAct, OurZone } from '../src/core/island/state.ts'
import { islandClick } from '../src/core/island/view.ts'
import { isOurs, touchesOurs } from '../src/core/island/zones.ts'

const HORIZON = 3
type Ends = { filled: number[]; netM: number }

function ends(island: Island): Ends {
  const filled: number[] = []
  let at = island
  let netM = 0
  for (let k = 0; k < HORIZON && !at.cut; k++) {
    const e = endMonth(at)
    filled.push(e.report.filled)
    netM = e.report.netM
    at = e.island
  }
  return { filled, netM }
}

/** The sensible bundles from this island, cheapest-to-try first (new land and stock, which raise guests most often). */
export function bundles(island: Island): { name: string; acts: IslandAct[] }[] {
  const out: { name: string; acts: IslandAct[] }[] = []
  const ours = island.zones.map((z, i) => [z, i] as const).filter((x): x is readonly [OurZone, number] => isOurs(x[0]))
  for (const [i, z] of island.zones.entries()) {
    if (z.land !== 'wild' || !touchesOurs(island, z)) continue
    out.push({ name: `new land ${i} tours`, acts: [{ do: 'take', zone: i }, { do: 'set', zone: i, to: 'tours' }, { do: 'herd', zone: i, kind: 'gallimimus', n: 12 }] })
    out.push({ name: `new land ${i} roam`, acts: [{ do: 'take', zone: i }, { do: 'set', zone: i, to: 'roam' }, { do: 'herd', zone: i, kind: 'triceratops', n: 4 }] })
  }
  for (const [z, i] of ours) {
    for (const { kind, heads } of ANIMAL_BAR) {
      out.push({ name: `${kind} loose ${i}`, acts: [isHunterKind(kind) ? { do: 'pack', zone: i, kind, n: heads } : { do: 'herd', zone: i, kind: kind as PreyKind, n: heads }] })
      out.push({ name: `${kind} pen ${i}`, acts: [{ do: 'buyPen', zone: i, species: kind, heads }] })
    }
    out.push({ name: `resort ${i}`, acts: [{ do: 'build', zone: i, what: 'resort' }] })
    const holds = !!(z.herd || z.pack || z.pens.length)
    if (holds && ratingOf(island, z) < SECURITY.bandHigh) for (const what of ['station', 'fence', 'guestShelter', 'guestEscape', 'moat', 'armoury'] as const) out.push({ name: `${what} ${i}`, acts: [{ do: 'build', zone: i, what }] })
    if (z.herd) out.push({ name: `field ${i}`, acts: [{ do: 'plant', zone: i }] })
    if (holds) for (const to of ['locked', 'tours', 'roam', 'hunt'] as const) if (to !== z.use.setting) out.push({ name: `${to} ${i}`, acts: [{ do: 'set', zone: i, to }] })
    if (z.pack && z.use.setting !== 'locked' && z.use.keep === null) out.push({ name: `keep ${i}`, acts: [{ do: 'keep', zone: i, n: suggestedKeep(z, signMonth(island)) }] })
  }
  out.push({ name: 'runway', acts: [{ do: 'runway' }] })
  return out
}

/** The first sensible bundle that raises guests or pay from this month's start, or null: the month is idle. */
export function raiser(island: Island): string | null {
  if (island.cut) return null
  const base = ends(island)
  for (const b of bundles(island)) {
    let at: Island | null = island
    for (const a of b.acts) { const r = islandClick(at!, a); at = r.ok ? r.island : null; if (!at) break }
    if (!at || at.cut) continue
    const e = ends(at)
    if (e.filled.some((f, k) => f >= (base.filled[k] ?? Infinity) + 1)) return b.name
    if (e.filled.length === base.filled.length && e.netM > base.netM + 0.1) return b.name
  }
  return null
}
