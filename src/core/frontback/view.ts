/**
 * What the builder's screens read from the new core, as values (R118 (1): the core names a refusal,
 * a need and a lack as values; the screen owns one table of pictures and words for them). Three
 * things the screen draws all the time: the gate sign on every pen, the hand when a part is held
 * over a cell, and the top bar.
 */
import type { SpeciesId } from '../../contract/park.ts'
import {
  FB_BUILDING, FB_FENCE, FB_SPECIES, ICE_AGE, ROUNDS, SECTIONS,
  type FenceKind, type PartyId, type SectionId, type Tag,
} from '../data/frontBack.ts'
import { REFUSAL_CODES, type Action, type PlaceableBuilding, type Refusal } from './actions.ts'
import { reading, preview, type Preview } from './hand.ts'
import { animalPriceM, openTo, type Attack, type FbPark, type Turn } from './park.ts'
import { landsOn, nextPart, nightAhead, projectClosed, stakeCorners } from './iceAge.ts'
import { advise, type Need } from './players.ts'
import { brokenThing, hasKeepers, mendPriceM, mendTurns, type Lack } from './rules.ts'

// ------------------------------------------------------------------ the gate sign

/** The sign at a pen's front (art/signs' `prop.sign.gate`): the animal, its name, its stars and the one thing it lacks. */
export interface GateSign {
  readonly pen: number
  readonly species: SpeciesId
  /** Up to NAME_MAX characters, the default from ANIMAL_NAMES until the player renames it. */
  readonly name: string
  readonly stars: 0 | 1 | 2 | 3
  /** The pennant: closed eye ('path'), bowl ('bowl'), crossed eye ('eye'); null at three stars or before the round that asks for it. */
  readonly lack: Lack
  readonly scenes: readonly Tag[]
  /** R148: its platform is a themed tower of this tier; null: a plain platform. */
  readonly tower: 3 | 5 | null
  readonly guests: number
  /** Broken in the night (04 8.5): no stars until it mends at the end of a day it is seen and kept. */
  readonly broken: boolean
}

export function gateSigns(park: FbPark): GateSign[] {
  return reading(park).pens.map((r) => ({
    pen: r.pen.id,
    species: r.pen.species,
    name: r.pen.name,
    stars: r.stars,
    lack: r.lack,
    scenes: r.scenes,
    tower: r.pen.tower ?? null,
    guests: r.guests,
    broken: r.broken,
  }))
}

// ------------------------------------------------------------------ the broken pens (R136)

/** One broken pen's mending, as its hammer and card show it (R136; the builder's shape of 23:45Z). */
export interface MendRow {
  readonly pen: number
  /** The day's ends until a keeper yard reaches it (1: the end of the day about to run); null while `need` keeps it from mending. */
  readonly days: number | null
  /** What `{ type: 'mend', id: pen }` costs now. Given for every row; `act` refuses the mend with `lacks` while `need` is set. */
  readonly priceM: number
  /** Not seen ('path') or no yard's keepers reach it with food ('bowl'): the need shows first. */
  readonly need: 'path' | 'bowl' | null
}

/** One row per id in `park.broken`, in that order (by id): a pen's, or a ground's broken fence (`pen` is then the ground's id). Empty when nothing is broken. */
export function mendOrder(park: FbPark): MendRow[] {
  return mendTurns(park, reading(park)).map((t) => ({ ...t, priceM: mendPriceM(brokenThing(park, t.pen)!) }))
}

// ------------------------------------------------------------------ the palette and the hand

/** A placeable part: an action without its cell and turn (builder's ask, 07:09Z). */
export type Part =
  | { readonly type: 'pen'; readonly species: SpeciesId; readonly fence: FenceKind }
  | { readonly type: 'building'; readonly kind: PlaceableBuilding }

/** A stable id per part, for the palette's pictures: `pen.<species>.<fence>` or `building.<kind>`. */
export type PartId = `pen.${SpeciesId}.${FenceKind}` | `building.${PlaceableBuilding}`

export const partId = (part: Part): PartId => (part.type === 'pen' ? `pen.${part.species}.${part.fence}` : `building.${part.kind}`)

export interface PaletteEntry {
  readonly id: PartId
  readonly part: Part
  /** The round it comes in; the screen shows it locked before then. */
  readonly round: number
  readonly ready: boolean
  /** The part's own price, before the path and lane the hand will show. */
  readonly priceM: number
}

const BUILDINGS: readonly PlaceableBuilding[] = ['yard', 'station', 'control', 'shelter']

/** Everything the player can hold, in a stable order: animals by the round they come in, then buildings. */
export function palette(park: FbPark): PaletteEntry[] {
  const out: PaletteEntry[] = []
  const species = (Object.keys(FB_SPECIES) as SpeciesId[]).sort((a, b) => FB_SPECIES[a].round - FB_SPECIES[b].round)
  for (const s of species) {
    for (const fence of Object.keys(FB_FENCE) as FenceKind[]) {
      const part: Part = { type: 'pen', species: s, fence }
      const round = FB_SPECIES[s].round
      out.push({ id: partId(part), part, round, ready: openTo(park) >= round, priceM: animalPriceM(park, s) + FB_FENCE[fence].priceM })
    }
  }
  for (const kind of BUILDINGS) {
    const part: Part = { type: 'building', kind }
    const round = FB_BUILDING[kind].round
    out.push({ id: partId(part), part, round, ready: openTo(park) >= round || (kind === 'yard' && hasKeepers(park)), priceM: FB_BUILDING[kind].priceM })
  }
  return out
}

/** The click a held part makes at a cell and turn. */
export const placing = (part: Part, corner: number, turn: Turn): Action =>
  part.type === 'pen' ? { ...part, corner, turn } : { ...part, corner, turn }

/**
 * The hand (04 3.8): a part held over a cell with a turn. Either everything the click would do
 * (the path and lane laid with their price, the pen's stars, the change in guests, what its spot
 * sees and what spoils it, which pens it would spoil or feed, the scenes it counts toward) or the
 * refusal's value. The same function the scripted players choose by.
 */
export const hand = (park: FbPark, part: Part, corner: number, turn: Turn): Preview => preview(park, placing(part, corner, turn))

/**
 * The same for a part already standing, lifted and held somewhere new ($1M plus what it lays).
 * Every other click on a standing part (sell, fence, certify, rename) previews the same way: `preview(park, action)`.
 */
export const handMoving = (park: FbPark, id: number, corner: number, turn: Turn): Preview => preview(park, { type: 'move', id, corner, turn })

// ------------------------------------------------------------------ the top bar

/** The top bar's one sentence, as values: "{party} wants {demand} guests a day by day {deadline}. Guests today {guests}." */
export interface TopBar {
  readonly round: number
  readonly partyId: PartyId
  readonly demand: number
  /** Guests a day the park draws now. */
  readonly guests: number
  /** Guests counted toward the demand: 0 while a section of the Act is breached. */
  readonly counted: number
  readonly day: number
  readonly deadline: number
  readonly daysLeft: number
  /** The deadline was missed once and the bridge is running (04 5). */
  readonly bridged: boolean
  readonly cashM: number
  /** Sections in force the park breaches; s.7's text is the owner's sentence (SECTIONS.s7.text). */
  readonly breaches: readonly SectionId[]
  /** The one need the advisor names. */
  readonly need: Need
  readonly over: boolean
  /** R138 (1): the park's best day so far (its guests and the day), null before a day has run. */
  readonly best: FbPark['best']
}

export function topBar(park: FbPark): TopBar {
  const r = reading(park)
  const round = ROUNDS[Math.min(park.round, ROUNDS.length - 1)]!
  return {
    round: park.round,
    partyId: round.partyId,
    demand: round.guests,
    guests: r.guests,
    counted: r.counted,
    day: park.day,
    deadline: park.deadline,
    daysLeft: Math.max(0, park.deadline - park.day),
    bridged: park.bridged,
    cashM: park.cashM,
    breaches: r.breaches,
    need: advise(park),
    over: park.over,
    best: park.best,
  }
}

/** Sections in force by the round: what the screen's copy of the Act lists. */
export const sectionsInForce = (park: FbPark): SectionId[] =>
  (Object.keys(SECTIONS) as SectionId[]).filter((s) => park.round >= SECTIONS[s].round)

// ------------------------------------------------------------------ the values the screen's tables must cover

export const LACKS: readonly Exclude<Lack, null>[] = ['path', 'bowl', 'eye']
/** Every need's kind, for the screen's test that its table has a line for each (R118 (1)); a record, so a new kind cannot be left out. */
const NEED_KIND_SET: Readonly<Record<Need['kind'], true>> = { section: true, bowl: true, path: true, animal: true, 'no-room': true, save: true, eye: true, mend: true, open: true, tower: true, land: true }
export const NEED_KINDS = Object.keys(NEED_KIND_SET) as Need['kind'][]
export { REFUSAL_CODES }
export type { Refusal, Need, Lack }

// ------------------------------------------------------------------ the Ice Age (04 8)

/**
 * The project as the screen shows it: whether it is open, the parts it asks for and how many are
 * staked, the side of the next. Never N: "nothing counts down". The click that stakes the next part is
 * `{ type: 'stake', corner }`; lifting any part into the hand is `{ type: 'pickUp' }` (on the round's
 * last day it can be the cut). After a click, `nightAhead` says the cut has come: hand `cutOf` (or the
 * test door's `nightOf`) the park, and after the night `morningAfter` with what it reports.
 */
export interface IceAgeView {
  readonly open: boolean
  /** Each part's side, in the order asked (art's prop.plot). */
  readonly parts: readonly number[]
  readonly staked: number
  /** The next part's side, or null when it is not open or all are staked. */
  readonly next: number | null
  /**
   * R128 (1): the corners where the next part may be staked (money aside), for the hand to show before
   * the click: after the first part, only beside a part already staked. Empty when no part is asked.
   */
  readonly corners: readonly number[]
  readonly nightAhead: boolean
  /** When the cut came and how the night ended; null before the cut. */
  readonly attack: Attack | null
  /**
   * R138 (2): the day at whose end the mammoths land (every part staked, the letter's ten days up);
   * null while parts are left to stake, and once they have landed. Parts left to stake: parts.length - staked.
   */
  readonly landsOn: number | null
  readonly landed: boolean
  /** R142 (2): closed with the parts staked (no next part fits after the cut): the herd is one mammoth a part. */
  readonly closed: boolean
}

export function iceAge(park: FbPark): IceAgeView {
  return {
    open: park.project, parts: ICE_AGE.parts, staked: park.plots.length, next: nextPart(park), corners: stakeCorners(park),
    nightAhead: nightAhead(park), attack: park.attack, landsOn: landsOn(park), landed: park.herd !== null,
    closed: projectClosed(park),
  }
}
