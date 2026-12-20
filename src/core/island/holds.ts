/**
 * Core nineteen, step 1: what holds guests now, and the one buy that would lift them (a cold player sat at 73 guests
 * for seven months with $164M, through two resorts, a restaurant, a hunt zone and the runway, "and nothing on screen
 * told me why", docs/play/island-local-10). Guests in beds at a month's end are the least of three (07 rules 6 and 7):
 * the beds (resorts, pooled), the seats (the airstrip's or the runway's) and the guests who want to come (each zone's
 * draw, in reach of a resort). The screen showed the first two; this names which of the three holds, the animals that
 * draw no one and why, and the buy the rules say lifts the count most at this month's end: every single click the
 * screen offers that could add guests, made on a copy and the month's end played on it (`endMonth`).
 */
import { ANIMAL_BAR, BEDS, SIGHTSEERS, isHunterKind, type PreyKind } from '../data/island.ts'
import { islandAct, priceOfAct } from './acts.ts'
import { keepOf } from './herd.ts'
import { endMonth } from './month.ts'
import { comfortOf, ratingOf } from './rating.ts'
import type { Island, IslandAct, IslandRefusal, OurZone, ZoneIndex } from './state.ts'
import { isOurs, resortNear, zoneIndexOf } from './zones.ts'

/** Which of the three is the least at this month's end: the beds, the seats, the guests who want to come; 'shut': the strip lands nobody (the morning after a run for the town). */
export type HeldBy = 'beds' | 'seats' | 'draw' | 'shut'

/**
 * Animals of ours that draw no sightseer, by zone and why: no resort in or next to the zone ('resort'); loose in a zone
 * locked or set to Hunt, where only pens draw ('setting'); a herd or pack over SIGHTSEERS.countMost, where the heads
 * past it draw nothing more ('most').
 */
export interface Unseen { readonly zone: ZoneIndex; readonly why: 'resort' | 'setting' | 'most'; readonly heads: number }

/** The buy: its click, its price now or why not (cash), and the guests in beds at this month's end with it made. */
export interface Lift {
  readonly click: IslandAct
  readonly offer: { readonly ok: true; readonly priceM: number } | { readonly ok: false; readonly refusal: IslandRefusal }
  readonly guests: number
}

export interface Holds {
  readonly by: HeldBy
  /** At this month's end with nothing more done: guests in beds, the guests who want to come, the beds, the seats. */
  readonly guests: number
  readonly wanted: number
  readonly beds: number
  readonly seats: number
  readonly unseen: readonly Unseen[]
  /**
   * The single click that brings the most guests in beds at this month's end, the cheapest of equals: of those the money
   * pays for, else of all (its offer then the cash refusal). Null: no single click lifts the count this month.
   */
  readonly lift: Lift | null
}

const bedsOf = (island: Pick<Island, 'zones'>): number => island.zones.reduce((s, z) => s + (isOurs(z) ? z.buildings.resorts : 0), 0) * BEDS.resort
const holdsAnimals = (z: OurZone): boolean => !!(z.herd || z.pack || z.pens.length)

function unseenOf(island: Island): Unseen[] {
  const out: Unseen[] = []
  for (const z of island.zones) {
    if (!isOurs(z) || !holdsAnimals(z)) continue
    const zone = zoneIndexOf(z)
    const loose = (z.herd?.n ?? 0) + (z.pack?.n ?? 0)
    if (!resortNear(island, z)) { out.push({ zone, why: 'resort', heads: loose + z.pens.reduce((s, p) => s + p.heads, 0) }); continue }
    if (z.use.setting === 'locked' || z.use.setting === 'hunt') { if (loose) out.push({ zone, why: 'setting', heads: loose }); continue }
    const over = Math.max(0, (z.herd?.n ?? 0) - SIGHTSEERS.countMost) + Math.max(0, (z.pack?.n ?? 0) - SIGHTSEERS.countMost)
    if (over) out.push({ zone, why: 'most', heads: over })
  }
  return out
}

/**
 * Every single click the screen offers that could add guests at this month's end. Left out, as the rules make them add
 * none: land alone, fields and keeps; animals where no resort is in reach (rule 7) but the setting that raises one; loose
 * animals in a locked zone, or of a kind already over SIGHTSEERS.countMost in a zone that shows them (rule 6).
 */
function candidates(island: Island): IslandAct[] {
  const out: IslandAct[] = [{ do: 'runway' }]
  for (const z of island.zones) {
    if (!isOurs(z)) continue
    const zone = zoneIndexOf(z)
    out.push({ do: 'build', zone, what: 'resort' })
    const reached = resortNear(island, z)
    if (reached) {
      for (const { kind, heads } of ANIMAL_BAR) {
        out.push({ do: 'buyPen', zone, species: kind, heads })
        const n = z.herd?.kind === kind ? z.herd.n : z.pack?.kind === kind ? z.pack.n : 0
        if (z.use.setting === 'locked' || (z.use.setting !== 'hunt' && n >= SIGHTSEERS.countMost)) continue
        out.push(isHunterKind(kind) ? { do: 'pack', zone, kind, n: heads } : { do: 'herd', zone, kind: kind as PreyKind, n: heads })
      }
      island.crates.forEach((c, crate) => { if (c.heads > 0) out.push({ do: 'pen', zone, crate }) })
    }
    if (!holdsAnimals(z)) continue
    for (const to of ['tours', 'roam', 'hunt', 'locked'] as const) if (to !== z.use.setting) out.push({ do: 'set', zone, to })
    // The keep a pack is cut to each month (rule 8): one more on the sign, or as many as draw (rule 6).
    const keep = keepOf(z)
    if (reached && z.pack && keep !== null && keep < SIGHTSEERS.countMost) for (const n of new Set([keep + 1, SIGHTSEERS.countMost])) out.push({ do: 'keep', zone, n })
    // A piece of security can only lift where the rating costs guests (SECURITY.comfort under 1).
    if (comfortOf(ratingOf(island, z)) < 1) for (const what of ['station', 'fence', 'moat', 'armoury', 'guestShelter', 'guestEscape'] as const) out.push({ do: 'build', zone, what })
  }
  return out
}

/** Guests in beds at this month's end and the next (one only where the day is cut at this one). */
function twoEnds(island: Island, first = endMonth(island)): number[] {
  return first.island.cut ? [first.report.filled] : [first.report.filled, endMonth(first.island).report.filled]
}

/**
 * `first`: this month's end as things stand, where the caller has played it already. The lift is ranked by the guests
 * it adds at the worse of this month's end and the next, so that a lot the keep cuts and the hunters shoot (guests for
 * one month) ranks under what keeps them; it must add a guest at this month's end.
 */
export function holdsOf(island: Island, first = endMonth(island)): Holds {
  const base = first.report
  const beds = bedsOf(island)
  const seats = island.runway ? BEDS.runwaySeats : BEDS.airstripSeats
  const shut = island.morning !== null && island.month < island.morning.stripOpens
  const cap = Math.min(beds, seats)
  const by: HeldBy = shut ? 'shut' : base.wanted <= cap ? 'draw' : beds <= seats ? 'beds' : 'seats'
  let lift: Lift | null = null
  let rank = -Infinity
  if (!shut) {
    const was = twoEnds(island, first)
    for (const click of candidates(island)) {
      const p = priceOfAct(island, click)
      if (!p.ok) continue
      const r = islandAct({ ...island, cashM: Math.max(island.cashM, p.priceM) }, click)
      if (!r.ok) continue
      const end = endMonth(r.island)
      const guests = end.report.filled
      if (guests <= base.filled) continue
      const paid = p.priceM <= island.cashM
      // Paid for first, then the most guests kept, then the most this month, then the cheapest. What is kept is no
      // more than this month's rise, so a click that cannot rank over the best so far is not played a second month.
      const most = (paid ? 1e12 : 0) + (guests - base.filled) * 1e7 + guests * 1e3 - p.priceM
      if (most <= rank) continue
      const kept = Math.min(...twoEnds(r.island, end).map((g, k) => g - was[k]!))
      const score = (paid ? 1e12 : 0) + kept * 1e7 + guests * 1e3 - p.priceM
      if (score <= rank) continue
      rank = score
      lift = { click, offer: paid ? p : { ok: false, refusal: { code: 'cash', priceM: p.priceM, cashM: island.cashM } }, guests }
    }
  }
  return { by, guests: base.filled, wanted: base.wanted, beds, seats, unseen: unseenOf(island), lift }
}
