/**
 * STAND-IN for the core's step 2 of round thirteen (asks/island.md: "one function for everything you draw and one for
 * every click"), until it lands: what the island's first screen draws, read from the core's island state, and what a
 * click does, through the core's own `islandAct`. It decides nothing: every price, refusal and count is the core's.
 * Two readings here are the screen's own until the core gives them, each marked STAND-IN and asked of the core
 * (asks/core.md, 2026-12-19): the town's refusal (07: "NEED $604M"; the rules refuse the town as not wild), and
 * whether the beds are full (07 section 2, minute 11: "Beds full: the build bar lights the resort").
 */
import type { SpeciesId } from '../../contract/park.ts'
import { BEDS, LETTERS, type IslandTerrain, type LetterId } from '../../core/data/island.ts'
import { islandAct, priceOfAct } from '../../core/island/acts.ts'
import type { Island, IslandRefusal, ZoneIndex } from '../../core/island/state.ts'

/** The letters this round shows: the council's and the Tourist Board's; nothing after it (the brief: no letter past it). */
export const LETTERS_SHOWN: readonly LetterId[] = ['council', 'tourism']

export type Take = { readonly ok: true; readonly priceM: number } | { readonly ok: false; readonly refusal: IslandRefusal }

export interface ZoneFrame {
  readonly index: ZoneIndex
  readonly x: number
  readonly y: number
  readonly terrain: IslandTerrain
  readonly land: 'wild' | 'town' | 'ours'
  readonly priceM: number
  /** Taking it now: its price, or why not (cash aside: the click says that). */
  readonly take: Take | null
  readonly resorts: number
}

export interface CrateFrame { readonly index: number; readonly species: SpeciesId; readonly name: string; readonly heads: number }
export interface PenFrame { readonly zone: ZoneIndex; readonly pen: number; readonly species: SpeciesId; readonly name: string; readonly heads: number }
export interface LetterFrame { readonly id: LetterId; readonly count: number; readonly ask: number; readonly by: number }

export interface IslandFrame {
  readonly cashM: number
  readonly month: number
  readonly zones: readonly ZoneFrame[]
  readonly landing: ZoneIndex
  readonly town: ZoneIndex
  /** The zoo's animals still in their crates by the plane. */
  readonly crates: readonly CrateFrame[]
  readonly pens: readonly PenFrame[]
  /** The open letter, while it is one this round shows. */
  readonly letter: LetterFrame | null
  /** STAND-IN: last month's guests in beds filled every bed. */
  readonly bedsFull: boolean
  /** The island has reached its cut (the last letter's bell): the month no longer runs. */
  readonly over: boolean
}

const lastFilled = (island: Island): number => island.history[island.history.length - 1]?.filled ?? 0

export function islandFrame(island: Island): IslandFrame {
  const zones = island.zones.map((z, index): ZoneFrame => {
    const take = z.land === 'wild' ? priceOfAct(island, { do: 'take', zone: index }) : null
    return {
      index, x: z.x, y: z.y, terrain: z.terrain, land: z.land, priceM: z.priceM,
      take: take && (take.ok ? { ok: true, priceM: take.priceM } : { ok: false, refusal: take.refusal }),
      resorts: z.land === 'ours' ? z.buildings.resorts : 0,
    }
  })
  const pens = island.zones.flatMap((z, zone) => (z.land === 'ours' ? z.pens.map((p, pen): PenFrame => ({ zone, pen, species: p.species, name: p.name, heads: p.heads })) : []))
  const L = LETTERS[island.letters.open]
  const letter = L && LETTERS_SHOWN.includes(L.id) ? { id: L.id, count: lastFilled(island), ask: L.ask, by: island.letters.by } : null
  const beds = zones.reduce((n, z) => n + z.resorts, 0) * BEDS.resort
  return {
    cashM: island.cashM,
    month: island.month,
    zones,
    landing: island.landing,
    town: island.town,
    crates: island.crates.map((c, index) => ({ index, species: c.species, name: c.name, heads: c.heads })).filter((c) => c.heads > 0),
    pens,
    letter,
    bedsFull: island.history.length > 0 && lastFilled(island) >= beds,
    over: island.cut !== null,
  }
}

/** The clicks this round's screen makes: take a zone, open a crate as a pen in a zone, build a resort in a zone. */
export type IslandClick =
  | { readonly do: 'take'; readonly zone: ZoneIndex }
  | { readonly do: 'pen'; readonly zone: ZoneIndex; readonly crate: number }
  | { readonly do: 'resort'; readonly zone: ZoneIndex }

export type ClickOutcome = { readonly ok: true; readonly island: Island; readonly priceM: number } | { readonly ok: false; readonly refusal: IslandRefusal }

export function islandClick(island: Island, c: IslandClick): ClickOutcome {
  const z = island.zones[c.zone]
  // STAND-IN: 07 section 21 frame 1, "clicks the town: NEED $604M"; the rules refuse the town as not wild.
  if (c.do === 'take' && z?.land === 'town') return { ok: false, refusal: { code: 'cash', priceM: z.priceM, cashM: island.cashM } }
  if (c.do === 'resort') return islandAct(island, { do: 'build', zone: c.zone, what: 'resort' })
  return islandAct(island, c)
}
