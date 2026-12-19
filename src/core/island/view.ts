/**
 * The island's first screen (07's build order, step 7: locked land only; R158), as values: `islandView` is everything
 * the screen draws and `islandClick` every click it makes, as `fbView` and `act` are for the six rounds' screen. The
 * screen computes no rule and the core gives it no words: a refusal is an id (`IslandRefusal['code']`), and the
 * screen's lane owns the words and pictures for each. The screen is reached only from the test door, never from the
 * plain address (plainAddress.test.ts).
 *
 * Step 7's clicks are three: take a wild zone, drop a crate on a zone of ours (it opens into a pen), and end the month.
 * The settings, herds, the sign and the build bar come at step 8 and widen `IslandClick` then.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { BEDS, ISLAND_BRIDGE, ISLAND_MAP, LETTERS, type IslandTerrain, type LetterId } from '../data/island.ts'
import { islandAct, priceOfAct } from './acts.ts'
import { letterDate, endMonth } from './month.ts'
import type { Island, IslandAct, IslandCut, IslandRefusal, LetterOutcome, MonthReport, ZoneIndex } from './state.ts'
import { islandThreat } from './threat.ts'
import { isOurs, oursOf } from './zones.ts'

/** A click the screen can make, or why it cannot now, with its price before the click (07 section 21). */
export type Offer = { readonly ok: true; readonly priceM: number } | { readonly ok: false; readonly refusal: IslandRefusal }

/** A pen standing in a zone of ours: the animal, its heads as the night counts them, its zoo name. */
export interface PenView {
  readonly species: SpeciesId
  readonly heads: number
  readonly name: string
  readonly fromZoo: boolean
  /** The zoo's coat (R150), carried from its crate; absent: as it came. */
  readonly coat?: string
}

/** One square of the 8 by 6 map. */
export interface ZoneView {
  readonly zone: ZoneIndex
  readonly x: number
  readonly y: number
  readonly land: 'wild' | 'town' | 'ours'
  readonly terrain: IslandTerrain
  /** Zones from the town (0: the town's own). */
  readonly fromTown: number
  /** What taking it costs, $M (rule 2), shown on hover whether or not it can be taken now. */
  readonly priceM: number
  /** The click `{ do: 'take', zone }` now: its price, or why not ('ours', 'not-next-to-ours', 'cash'; the town: 'cash' while short of its price, else 'town'). */
  readonly take: Offer
  /** Ours: its pens, in the order they were dropped; empty for wild land and the town. */
  readonly pens: readonly PenView[]
  readonly resorts: number
  /** Guests the zone sent to the beds at the last month's end (0 before the first). */
  readonly guests: number
}

/** The first zone as the player lands on it (rule 1): the airstrip along it, the control room, the resort beside it. */
export interface LandingView {
  readonly zone: ZoneIndex
  readonly airstrip: true
  readonly control: true
  readonly runway: boolean
  /** Beds in resorts over the island, and the seats the airstrip (or the runway) lands a month (rule 7). */
  readonly beds: number
  readonly seats: number
  /** The beds were full at the last month's end (guests in beds reached them): the resort's line and button come then (07 section 2). */
  readonly bedsFull: boolean
}

/** A crate of the zoo's by the plane, and what it opens as: a pen of this animal, these heads, this name. */
export interface CrateView {
  readonly crate: number
  readonly species: SpeciesId
  readonly heads: number
  readonly name: string
  /** Its pen's stars at the zoo, 0 to 3. */
  readonly stars: number
  /** The pen it opens into when dropped on a zone of ours. */
  readonly opensAs: PenView
  /** The click `{ do: 'pen', zone, crate }` on each zone of ours, by zone: its price or why not ('cash'). */
  readonly drop: readonly { readonly zone: ZoneIndex; readonly offer: Offer }[]
}

/** The open letter on the top bar (rule 9): who asks, for how many guests in beds a month, by which month, and the count. */
export interface LetterView {
  readonly id: LetterId
  readonly ask: number
  /** Guests in beds at the last month's end (0 before the first). */
  readonly count: number
  /** The month it is due, months from the landing (the bridge's two months added once taken). */
  readonly by: number
  /** The bridge has been taken for this letter: its date moved by `ISLAND_BRIDGE.months`, `ISLAND_BRIDGE.loanM` paid in. */
  readonly bridged: boolean
}

/** The bridge (rule 9): what a letter short at its own date gets, once a letter. */
export interface BridgeView {
  readonly months: number
  readonly loanM: number
  /** Still to come for the open letter: short at `by`, it is taken at that month's end. */
  readonly ahead: boolean
}

export interface IslandView {
  /** Months since the landing: the top bar's "Month N". */
  readonly month: number
  /** The clock's month (the zoo's months before the move counted), for the screen that wants the year's calendar. */
  readonly clockMonth: number
  readonly cashM: number
  /** The top bar's threat meter, 0 to 1 (threat.ts; it decides nothing). */
  readonly threat: number
  readonly map: { readonly w: number; readonly h: number }
  /** Every zone, row by row: index = y * map.w + x. */
  readonly zones: readonly ZoneView[]
  readonly town: ZoneIndex
  readonly landing: LandingView
  /** Crates still by the plane (an opened crate leaves the list). */
  readonly crates: readonly CrateView[]
  /** The open letter, or null once all three are decided. */
  readonly letter: LetterView | null
  readonly bridge: BridgeView
  /** How each letter so far came out, oldest first. */
  readonly decided: readonly LetterOutcome[]
  /** Set once the day has ended (step 7 never reaches it: the Ice Age is step 10's). */
  readonly cut: IslandCut | null
}

/** A click on the island's first screen (07 step 7). */
export type IslandClick =
  | Extract<IslandAct, { readonly do: 'take' }>
  | Extract<IslandAct, { readonly do: 'pen' }>
  /** The month runs out: its end is played (07 section 6's step, the guests, the letter, the bridge). */
  | { readonly do: 'endMonth' }

export type ClickOutcome =
  | { readonly ok: true; readonly island: Island; readonly priceM: number; readonly month: MonthReport | null }
  | { readonly ok: false; readonly refusal: IslandRefusal }

const offerOf = (island: Island, a: IslandAct): Offer => {
  const p = priceOfAct(island, a)
  if (!p.ok) return p
  return p.priceM > island.cashM ? { ok: false, refusal: { code: 'cash', priceM: p.priceM, cashM: island.cashM } } : p
}

export function islandView(island: Island): IslandView {
  const last = island.history[island.history.length - 1]
  const sent = new Map((last?.sent ?? []).map((s) => [s.zone, s.guests]))
  const beds = oursOf(island).reduce((s, z) => s + z.buildings.resorts, 0) * BEDS.resort
  const zones: ZoneView[] = island.zones.map((z, zone) => ({
    zone,
    x: z.x,
    y: z.y,
    land: z.land,
    terrain: z.terrain,
    fromTown: z.fromTown,
    priceM: z.priceM,
    take: offerOf(island, { do: 'take', zone }),
    pens: isOurs(z) ? z.pens.map((p) => ({ species: p.species, heads: p.heads, name: p.name, fromZoo: p.fromZoo, ...(p.coat ? { coat: p.coat } : {}) })) : [],
    resorts: isOurs(z) ? z.buildings.resorts : 0,
    guests: sent.get(zone) ?? 0,
  }))
  const oursAt = island.zones.flatMap((z, i) => (isOurs(z) ? [i] : []))
  const crates: CrateView[] = island.crates.flatMap((c, crate) =>
    c.heads > 0
      ? [{
          crate, species: c.species, heads: c.heads, name: c.name, stars: c.stars,
          opensAs: { species: c.species, heads: c.heads, name: c.name, fromZoo: true, ...(c.coat ? { coat: c.coat } : {}) },
          drop: oursAt.map((zone) => ({ zone, offer: offerOf(island, { do: 'pen', zone, crate }) })),
        }]
      : [])
  const L = LETTERS[island.letters.open]
  const letter: LetterView | null = L ? { id: L.id, ask: L.ask, count: last?.filled ?? 0, by: island.letters.by, bridged: island.letters.bridged } : null
  return {
    month: island.month,
    clockMonth: island.lease.movedMonth + island.month,
    cashM: island.cashM,
    threat: islandThreat(island),
    map: { w: ISLAND_MAP.w, h: ISLAND_MAP.h },
    zones,
    town: island.town,
    landing: {
      zone: island.landing, airstrip: true, control: true, runway: island.runway,
      beds,
      seats: island.runway ? BEDS.runwaySeats : BEDS.airstripSeats,
      bedsFull: beds > 0 && (last?.filled ?? 0) >= beds,
    },
    crates,
    letter,
    bridge: {
      months: ISLAND_BRIDGE.months,
      loanM: ISLAND_BRIDGE.loanM,
      ahead: L !== undefined && !island.letters.bridged && island.letters.by === letterDate(island, island.letters.open),
    },
    decided: island.letters.decided,
    cut: island.cut,
  }
}

/** One click: refused (nothing changed) when it cannot be made; the month's end returns its report. */
export function islandClick(island: Island, click: IslandClick): ClickOutcome {
  if (click.do === 'endMonth') {
    if (island.cut) return { ok: false, refusal: { code: 'not-allowed' } }
    const end = endMonth(island)
    return { ok: true, island: end.island, priceM: 0, month: end.report }
  }
  const r = islandAct(island, click)
  return r.ok ? { ok: true, island: r.island, priceM: r.priceM, month: null } : r
}
