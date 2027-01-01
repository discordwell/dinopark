/**
 * Every click of the builder's new core, as a pure function from a park to the next park or to a
 * refusal with its reason (04 3.9: the game never refuses a click without showing why).
 */
import type { SpeciesId } from '../../contract/park.ts'
import {
  ANIMAL_NAMES, ARMOURY, BUILDING_SIDE, DIG, type AttentionAct, FB_BUILDING, FB_FENCE, FB_SPECIES, ICE_AGE, LAND, LAY, MOVE, NAME_MAX, TOWER,
  type BuildingKind, type FenceKind,
} from '../data/frontBack.ts'
import { isFolkThing } from '../data/folk.ts'
import { bornCoat, type Genes } from '../data/genes.ts'
import { ROSTER } from '../data/risk.ts'
import {
  KIND, TURNS, animalPriceM, cheb, doorOf, doorSquare, draftOf, endsOf, groundTakes, inParcel, isLane, isPath, isSolid, landNamed, maxXOf, openTo, penEnds, ringOf, sideOf, squareCells, xOf, yOf,
  type StaffWay, type Draft, type FbBuilding, type Ground, type FbPark, type FbPen, type FbPiece, type FbPlot, type Had, type PenLook, type Turn,
} from './park.ts'
import { lineById } from './line.ts'
import { lineAct, lineCells, linesClear, sellLine, type LineAction } from './lineAct.ts'
import { coasterById } from './coasterRead.ts'
import { coasterAct, coastersClear, sellCoaster, type CoasterAction } from './coasterAct.ts'
import { glassLeft, tunnelsOf } from './tunnel.ts'
import { attackOn, nextPart, nightAhead, pickUpCuts, projectOf, stakeFault, waitOf } from './iceAge.ts'
import { keepLookout, lookoutOf } from './inView.ts'
import { laneOff, type Before, type Standing } from './laneOff.ts'
import { STAR_ROUND, brokenThing, fedFrom, hasKeepers, mendPriceM, mendTurns, readPark, seenCells, stepsSeen, stepsTo, towersWith } from './rules.ts'
import { BESIDE, fieldOf, goesRound, isBelow, isDug, layRoute, ledBelow, mouthsOf, prune, roundWay, routeTo, stepsBelow, takeOut, tunnelTo, wayTo, type Field, type Mode, type Way } from './ways.ts'
import { GIVEN, PLATES, PLATE_MAX, SCENERY, SCENERY_SELLS, forLooks, type SceneryKind } from '../data/scenery.ts'
import { WALK, WALK_PIECES } from '../data/corners.ts'
import { lookOfPen } from './corners.ts'
import { cutOn, happenedTo } from './moments.ts'
import { likeIt } from './brought.ts'
import { unsell, withSold } from './sold.ts'
import { emptied, emptyOf, isDearToHim, withSign, type GoneTo } from './left.ts'
import { CRATE_WOODS } from '../data/theMove.ts'
import { carried, castIs, castOf, costNothing, hasCome, isDear, isKept, refusedAt, remembered, settled, settledSince, worthM, type Settled, type Unfit } from './pieces.ts'

export type PlaceableBuilding = Exclude<BuildingKind, 'visitorCenter' | 'lab'>

export type Action =
  | { readonly type: 'pen'; readonly species: SpeciesId; readonly corner: number; readonly turn: Turn; readonly fence: FenceKind; /** On the island: what it was born with (R290). */ readonly genes?: Genes } & Served
  | { readonly type: 'building'; readonly kind: PlaceableBuilding; readonly corner: number; readonly turn: Turn } & Pick<Served, 'way'>
  | { readonly type: 'move'; readonly id: number; readonly corner: number; readonly turn: Turn } & Served
  /** A standing pen's back area made a tunnel: its old squares are taken up, for a share of what they cost (DIG). */
  | { readonly type: 'tunnel'; readonly id: number }
  /** The walk laid all the way round a standing pen; where it has a staff path at its back that is made a tunnel first, for without that nobody gets round. */
  | { readonly type: 'round'; readonly id: number }
  /** Walk, or tunnel, laid square by square, each beside what is there or beside the one before it; and squares of it taken up again, for half. (The owner, 2026-12-30: "you should be able to build a path over a tunnel".) */
  | { readonly type: 'walk' | 'dig'; readonly put: readonly number[]; readonly take: readonly number[] }
  /** `back`: by the player's own hand on its card, to be had back while the day lasts (sold.ts): not what an offer takes for more, nor what goes into a crate. */
  /** `to`: it goes for good, and to whom: one he made something of leaves its place as it was (left.ts, R391). An empty place that is sold is taken up. */
  | { readonly type: 'sell'; readonly id: number; readonly back?: true; readonly to?: GoneTo }
  | { readonly type: 'fence'; readonly id: number; readonly fence: FenceKind }
  | { readonly type: 'certify'; readonly id: number; readonly weapons: number }
  | { readonly type: 'rename'; readonly id: number; readonly name: string }
  /** 04 8: the Ice Age project's next part staked at `corner` (its side is the part's, ICE_AGE.parts). */
  | { readonly type: 'stake'; readonly corner: number }
  /**
   * A part lifted into the hand (from the palette, or a standing part to move). It changes nothing,
   * except on the project round's last day with nothing staked, where it is the cut (04 8.4).
   */
  | { readonly type: 'pickUp' }
  /** R136 (2): a broken pen mended now, for MEND.share of what its animal and fence cost (rules.ts mendPriceM). */
  | { readonly type: 'mend'; readonly id: number }
  /**
   * R148: the pen's viewing platform upgraded to a themed tower (TOWER.priceM[0]), or a tower to its second tier
   * (TOWER.priceM[1]). Taken only where it would stand on a pack: three of a mark no other tower stands on, or five.
   */
  | { readonly type: 'tower'; readonly id: number }
  /** R148: the next of LAND.plots bought, for its price, once its round has opened and while the zoo lasts: its columns are the park's from then on. */
  | { readonly type: 'land' }
  /** R150: an exhibit animal painted a coat (the screen's to name and draw), or with none, '', in its own colours again. Free; it changes no rule, only the animal's attention. */
  | { readonly type: 'paint'; readonly id: number; readonly coat: string }
  /** R410: one of the keepers, by his place in ROSTER, looks after the animal of a pen from now on. Free, whenever he likes. */
  | { readonly type: 'carer'; readonly id: number; readonly who: number }
  /** R150: the screen opened an exhibit animal's card. Free; it changes nothing but the animal's attention. */
  | { readonly type: 'look'; readonly id: number }
  /** R288: a gondola built, changed, dressed, or its last change taken back (lineAct.ts). Sold as anything is, by its id. */
  | LineAction
  /** R324: a coaster built, changed, dressed or its last change taken back, and what is kept on paper (coasterAct.ts). Sold by its id. */
  | CoasterAction
  /**
   * R299: the player's own scenery, all at once: pieces taken up by their ids, then pieces laid, each on the ground the
   * ones before it left. A piece turned, coloured or moved is taken up and laid again in one act, free on the day it was laid.
   */
  | { readonly type: 'decor'; readonly put: readonly Put[]; readonly take: readonly number[]; /** What is taken up goes into a crate again, for nothing: one stood up out of it by mistake (FbPark.crated); `dear`: only what has his own words or a moment on it, and the rest is sold. */ readonly crate?: true | 'dear' }
  /** R301: a pen's own look. Free; no number changes. R350: `look.walk`, the walk to it as well, costs WALK.priceM once, and what is chosen for a piece of it nothing. */
  | { readonly type: 'dress'; readonly id: number; readonly look: PenLook }
  /** R362: his own words on a plate, on a piece that stands; none takes it off. Free. */
  | { readonly type: 'plate'; readonly id: number; readonly text: string }
  /** D341: the name of one that lives elsewhere now hung over its old gate again, or taken down. */
  | { readonly type: 'placeSign'; readonly id: number; readonly up: boolean }
  /** The crate one of them will travel in painted: a pen's animal, or one bought into a crate (`ahead`). */
  | { readonly type: 'wood'; readonly id: number; readonly ahead?: true; readonly wood: number }
  /** The last thing sold today put back as it was, for what it brought (sold.ts). */
  | { readonly type: 'unsell' }
  /** The animal for sale bought straight into a crate: no ground is wanted for it here, and it goes along. */
  | { readonly type: 'ahead' }

/**
 * How keepers come to what is placed, and whether the walk goes all the way round it. The hand and the players say which way; with none said it is a back area, or for a move the way it had, so
 * that whatever was done before there were tunnels is done again as it was.
 */
export interface Served {
  readonly way?: StaffWay
  /** With a tunnel: the walk goes all the way round it. */
  readonly round?: true
  /** A pen with its door for a tunnel and nothing dug to it: no way would feed it there. The first yard set down near enough digs to it (`digToHungry`). */
  readonly unled?: true
}
/** What one act says of it, for another that carries it out. */
export const servedAs = ({ way, round, unled }: Served): Served => ({ ...(way ? { way } : {}), ...(round ? { round } : {}), ...(unled ? { unled } : {}) })

/** One piece to lay. `of`: the pen whose animal a statue shows. */
export interface Put {
  readonly kind: SceneryKind
  readonly spot: number
  readonly turn: Turn
  readonly look: number
  readonly ink: number
  readonly of?: number
  /** A statue of one of his that stands in another area of the island: who it is, since no pen here has it. */
  readonly model?: Omit<NonNullable<FbPiece['of']>, 'pen'>
  /** The plate that was on it, where a standing one is set anew. */
  readonly plate?: string
  /** R349: what of its life a statue shows, and the ground this park is (moments.ts): the zoo, or an area of the island. */
  readonly moment?: { readonly had: Had; readonly on: string }
  /** One that waits in its crate (FbPark.crated), by its id: it stands as it was, and the rest of this says nothing. */
  readonly crate?: number
}

/** Why a click is refused. Every refusal carries one as a value; the screen owns its picture and words (R118 (1)). */
export type Refusal =
  /** `round`: the letter it comes with; none for scenery that has not come yet (R309). */
  | { readonly code: 'not-yet'; readonly round?: number }
  | { readonly code: 'off-site' }
  | { readonly code: 'parcel-closed'; readonly cell: number }
  | { readonly code: 'ground'; readonly cell: number }
  /** A wood, where only a pen can stand: it is neither steep nor wet, and was refused as both. */
  | { readonly code: 'wood'; readonly cell: number }
  | { readonly code: 'occupied'; readonly cell: number }
  | { readonly code: 'touches-pen'; readonly cell: number }
  | { readonly code: 'front-blocked'; readonly cell: number }
  | { readonly code: 'back-blocked'; readonly cell: number }
  | { readonly code: 'door-blocked'; readonly cell: number }
  | { readonly code: 'no-path'; readonly cell: number }
  | { readonly code: 'no-lane'; readonly cell: number }
  | { readonly code: 'cash'; readonly priceM: number; readonly cashM: number }
  | { readonly code: 'fixed' }
  | { readonly code: 'unknown'; readonly id: number }
  | { readonly code: 'not-a-station' }
  | { readonly code: 'same' }
  | { readonly code: 'name' }
  | { readonly code: 'over' }
  /** The animal is out: whoever is to have it waits until it is home (running/rounds.ts, areas/run.ts). */
  | { readonly code: 'out' }
  /** R136 (2): a mend of a pen that is not broken. */
  | { readonly code: 'not-broken' }
  /** R136 (2): a broken pen mends by the same needs as its stars (04 8.5): not seen ('path') or not fed ('bowl'), it shows that need first. */
  | { readonly code: 'lacks'; readonly lack: 'path' | 'bowl' }
  /** R142 (1): an Ice Age part that would leave no place beside the ground for the part after it. */
  | { readonly code: 'walls-in' }
  /** R148: a tower with no pack of its own in view (`want` 3), or a second tier with no five of its mark in the wider view (`want` 5). */
  | { readonly code: 'no-view'; readonly want: 3 | 5 }
  /** R288, a gondola: the next post is out of the cable's reach; a cabin would strike the house on `cell`; it does not go from a station to a station; and a house that would stand in a standing line's way. */
  | { readonly code: 'span'; readonly cell: number }
  | { readonly code: 'house'; readonly cell: number }
  /** On the island: no cable passes over it, however high (About). */
  | { readonly code: 'tall'; readonly cell: number }
  | { readonly code: 'half-line' }
  | { readonly code: 'under-line'; readonly cell: number }
  /** R324, a coaster: too low over what stands on `cell`, which wants `needM` metres; no ground for a post within reach there; a piece that climbs or falls more than a train can; a track that does not come home; and what would stand in a standing one's way. */
  | { readonly code: 'low'; readonly cell: number; readonly needM: number; /** The ride it is too low over. */ readonly by?: number }
  | { readonly code: 'post'; readonly cell: number }
  | { readonly code: 'steep'; readonly cell: number }
  | { readonly code: 'half-track' }
  | { readonly code: 'under-track'; readonly cell: number }
  /** R351, a glass tunnel: nobody lives where it would go through; two do; too long inside; another is there already; its mouth or its way out has no free ground, or the ride cannot come down to it from where it is; it strikes what is no home; one mouth without the other; a pen that is to go while a ride goes through it; and a gondola's cable that hangs too low over it. */
  | { readonly code: 'glass'; readonly cell: number; readonly why: 'none' | 'two' | 'long' | 'taken' | 'mouth' | 'reach' | 'strikes' | 'half' | 'home' | 'cable' }
  /** A line turns more sharply at its last post than a cabin can (R405). */
  | { readonly code: 'turn'; readonly cell: number; readonly glass: boolean }
  /** R299: a piece of scenery where people or keepers walk or look over; one that stands only over a walk, over the works or in a pen. */
  | Extract<Unfit, { readonly code: 'way' | 'wants' }>

/** Every refusal code, for the screen's test that its table has an entry for each (R118 (1)). */
const REFUSAL_CODE_SET: Readonly<Record<Refusal['code'], true>> = {
  'not-yet': true, 'off-site': true, 'parcel-closed': true, ground: true, wood: true, occupied: true, 'touches-pen': true,
  'front-blocked': true, 'back-blocked': true, 'door-blocked': true, 'no-path': true, 'no-lane': true, cash: true,
  fixed: true, unknown: true, 'not-a-station': true, same: true, name: true, over: true, out: true, 'not-broken': true, lacks: true, 'walls-in': true, 'no-view': true, way: true, wants: true,
  span: true, house: true, tall: true, 'half-line': true, 'under-line': true,
  low: true, post: true, steep: true, 'half-track': true, 'under-track': true, glass: true, turn: true,
}
export const REFUSAL_CODES = Object.keys(REFUSAL_CODE_SET) as Refusal['code'][]

export type Outcome =
  | { readonly ok: true; readonly park: FbPark; readonly priceM: number; readonly laid: Laid }
  | { readonly ok: false; readonly refusal: Refusal }

/**
 * The routes an action laid, for the hand to draw before the click: their cells and what the click
 * paid for each. A move re-lays its routes on the park with it lifted and pruned, so only the core
 * knows their price (builder, 20:50Z: a sum over the cells on the park before the click was off by -1.6 to +2.5).
 */
export interface Laid {
  readonly path: readonly number[]
  readonly lane: readonly number[]
  readonly pathM: number
  readonly laneM: number
  /** What was dug, and the walk round the pen, where there was any. */
  readonly tunnel?: readonly number[]
  readonly tunnelM?: number
  readonly round?: readonly number[]
  readonly roundM?: number
}

const refuse = (refusal: Refusal): Outcome => ({ ok: false, refusal })
const NONE: Laid = { path: [], lane: [], pathM: 0, laneM: 0 }

/** All of a park that decides what a click lays on it, what the ways cost and what scenery goes: not the purse, which is another with every ticket sold. */
const GROUND = [
  'kind', 'owner', 'pathParent', 'laneParent', 'below', 'walks', 'byHand', 'terrain', 'mapSeed', 'pens', 'buildings', 'grounds', 'herd', 'plots', 'lines', 'coasters', 'decor', 'crated', 'about', 'sightlines', 'round', 'bought', 'bridged', 'late', 'day', 'nextId',
] as const satisfies readonly (keyof FbPark)[]
/** What was worked out of a park's ground, for whoever asks next (D217): parks are values, so none of it goes stale. */
interface Worked {
  readonly of: FbPark
  path?: Field
  lane?: Field
  tunnel?: Field
  /** For `leastField`. */
  leastPath?: Field
  leastLane?: Field
  /** What all his scenery would bring back, $M, and whether every piece of it has its ground. */
  backM?: number
  fits?: boolean
  /** What is seen of it from its platforms. */
  views?: Omit<Before, 'laid'>
  /** Pens tried on it, by their side, their corner and their turn. */
  readonly pens: Map<number, (PenStood | Refused)[]>
}
const worked = new WeakMap<Uint8Array, Worked>()
function workedOf(park: FbPark): Worked {
  let out = worked.get(park.kind)
  if (!out || (out.of !== park && GROUND.some((k) => out!.of[k] !== park[k]))) worked.set(park.kind, (out = { of: park, pens: new Map() }))
  return out
}
export const cachedField = (park: FbPark, mode: Mode): Field => (workedOf(park)[mode] ??= fieldOf(park, mode))
const viewsOf = (park: FbPark): Omit<Before, 'laid'> => (workedOf(park).views ??= { from: lookoutOf(park), leastM: leastField(park, 'lane').dist })
/** The least a way costs to each square, whatever it goes through and along: his gardens and the staff paths, which a way goes round at a price. */
const leastField = (park: FbPark, mode: Mode): Field =>
  (mode === 'tunnel' ? cachedField(park, mode) : workedOf(park)[mode === 'path' ? 'leastPath' : 'leastLane'] ??= fieldOf(park, mode, true))
/** Whether every piece of his scenery has its ground, as it has in a park that an act has left. */
const allFits = (park: FbPark): boolean => (workedOf(park).fits ??= settled(park).decor === park.decor)

/**
 * Whether the purse is short of a click wherever its ways would go: its own price, with the least a way to there costs on open ground, comes to more than there is
 * and all his scenery would bring. `act` refuses each of these too, but only once all of it is laid, and in a crowded zoo with an empty purse the assistant asked
 * for hundreds, most of a second for one word (D217): who only asks whether a click can be had asks this first. False says nothing.
 */
export function beyondPurse(park: FbPark, action: Action): boolean {
  if (action.type !== 'pen' && action.type !== 'building' && action.type !== 'move') return false
  const pen = action.type === 'move' ? park.pens.find((p) => p.id === action.id) : action.type === 'pen' ? action : undefined
  if (action.type === 'move' && !pen && !park.buildings.some((b) => b.id === action.id)) return false
  // The ways' prices are summed square by square, in another order than here.
  const hasM = park.cashM + (workedOf(park).backM ??= (park.decor ?? []).reduce((m, p) => m + (isKept(p) ? 0 : worthM(park, p)), 0)) + 1e-5
  const ownM = action.type === 'pen' ? animalPriceM(park, action.species) + FB_FENCE[action.fence].priceM : action.type === 'building' ? FB_BUILDING[action.kind].priceM : MOVE.priceM
  if (ownM > hasM) return true
  // With what is moved taken up.
  const from = action.type === 'move' ? lifted(park, action.id) : park, leastM = (mode: Mode, cell: number): number => (cell < 0 ? 0 : leastField(from, mode).dist[cell]!)
  const { front, back } = endsOf(action.corner, pen ? sideOf(pen) : BUILDING_SIDE, action.turn), dug = wayOf(action, park) === 'tunnel'
  return ownM + (pen ? leastM('path', front) + (!hasKeepers(park) ? 0 : dug ? leastM('tunnel', doorSquare({ ...pen, corner: action.corner, turn: action.turn })) : leastM('lane', back)) : leastM(dug ? 'tunnel' : 'lane', front)) > hasM
}

/** The way keepers are to come to what an act places: what it says, else the one it had. */
const wayOf = (a: Extract<Action, { readonly type: 'pen' | 'building' | 'move' }>, park: FbPark): StaffWay =>
  a.way ?? (a.type === 'move' && (park.pens.find((p) => p.id === a.id) ?? park.buildings.find((b) => b.id === a.id))?.tunnel ? 'tunnel' : 'back')
/** The same thing served that way. */
function served<T extends { readonly tunnel?: true }>(thing: T, way: StaffWay): T {
  const { tunnel: _, ...rest } = thing
  return (way === 'tunnel' ? { ...rest, tunnel: true } : rest) as T
}

/** The cells a footprint covers, or the first reason it cannot stand there. */
function footprint(park: FbPark, corner: number, side: number, isPen: boolean): number[] | Refusal {
  if (corner < 0) return { code: 'off-site' }
  const cells = squareCells(corner, side), { kind, terrain } = park
  if (!cells) return { code: 'off-site' }
  for (const c of cells) {
    if (!inParcel(park, c)) return { code: 'parcel-closed', cell: c }
    if (!groundTakes(terrain[c]!, isPen)) return { code: terrain[c] === 'forest' ? 'wood' : 'ground', cell: c }
    if (kind[c] !== KIND.free) return { code: 'occupied', cell: c }
  }
  if (isPen) {
    for (const c of ringOf(corner, side)) if (kind[c] === KIND.pen) return { code: 'touches-pen', cell: c }
  }
  return cells
}

/** An end cell may take a route: on the site, in the parcel, not a ridge, a pen or a building. */
function endFree(park: FbPark, c: number, own: readonly number[]): boolean {
  if (c < 0 || !inParcel(park, c) || park.terrain[c] === 'ridge') return false
  if (own.includes(c)) return false
  return !isSolid(park.kind[c]!)
}

/**
 * Lays the route of `mode` to `target` on the draft (a ride's hand asks for its station's), using the cached field of `base`, the park before it, when its route misses the
 * new footprint; none (a move): the way is looked for on the draft as it is. A lane keeps out of the views of what is `standing`.
 */
export function lay(draft: Draft, base: FbPark | null, mode: Mode, target: number, fresh: readonly number[], standing: Standing | null = null): { cells: number[]; priceM: number } | null {
  let route = base && routeTo(cachedField(base, mode), target)
  // What was placed since is in nobody's way below.
  if (mode === 'tunnel' && base ? !route : !base || !route || route.cells.some((c) => fresh.includes(c) || draft.kind[c] !== base.kind[c])) route = wayTo(draft, mode, target)
  if (!route) return null
  const way = mode === 'lane' && standing ? laneOff(draft, standing, target, route) : route
  layRoute(draft, mode, way)
  return way
}

function occupy(draft: Draft, cells: readonly number[], kind: number, id: number): void {
  for (const c of cells) { draft.kind[c] = kind; draft.owner[c] = id }
}

function vacate(draft: Draft, id: number): void {
  for (let c = 0; c < draft.owner.length; c++) if (draft.owner[c] === id) { draft.kind[c] = KIND.free; draft.owner[c] = -1 }
}

/** `left`: what scenery the ground leaves standing, where that is known already. */
function finish(draft: Draft, asksM: number, laid: Laid, ride: 'line' | 'coaster' | null = null, left: Settled = settled(draft)): Outcome {
  // R299: what was laid over takes up the scenery that stood there, and pays for it.
  const stood = draft.decor
  if (left.decor !== stood) { draft.decor = left.decor; draft.crated = left.crated }
  const priceM = asksM - left.backM
  if (priceM > draft.cashM + 1e-9) return refuse({ code: 'cash', priceM, cashM: draft.cashM })
  draft.cashM -= priceM
  // What was last done to a gondola or a coaster can be taken back until anything else is done.
  if (ride !== 'line' && draft.lineBack) draft.lineBack = undefined
  else if (draft.lineBack && left.decor !== stood) draft.lineBack = { ...draft.lineBack, priceM, decor: stood! }
  if (ride !== 'coaster' && draft.coasterBack) draft.coasterBack = undefined
  else if (draft.coasterBack && left.decor !== stood) draft.coasterBack = { ...draft.coasterBack, priceM, decor: stood! }
  Object.assign(draft, projectOf(draft))
  // Core round thirteen: the first act that leaves the plot named marks the round it was named in (park.ts landNamed).
  if (draft.landNamed === null && landNamed(draft)) draft.landNamed = draft.round
  return { ok: true, park: draft, priceM, laid }
}

/** The squares a pen or a house would stand on, or why it cannot: asked before anything is laid for it. */
function penCells(base: FbPark, pen: Pick<FbPen, 'species' | 'genes' | 'corner' | 'turn' | 'tunnel'>): number[] | Refusal {
  const side = sideOf(pen), cells = footprint(base, pen.corner, side, true)
  if (!Array.isArray(cells)) return cells
  const { front, back } = endsOf(pen.corner, side, pen.turn)
  if (!endFree(base, front, cells)) return { code: 'front-blocked', cell: front }
  // The keeper gate stands from the first round, though lanes come with Series A (04 3.1). A door inside the fence asks nothing of the ground behind it.
  return pen.tunnel || endFree(base, back, cells) ? cells : { code: 'back-blocked', cell: back }
}
function houseCells(base: FbPark, b: Pick<FbBuilding, 'corner' | 'turn'>): number[] | Refusal {
  const cells = footprint(base, b.corner, BUILDING_SIDE, false), door = endsOf(b.corner, BUILDING_SIDE, b.turn).front
  return !Array.isArray(cells) || endFree(base, door, cells) ? cells : { code: 'door-blocked', cell: door }
}

/** Digs the tunnel to a pen's door, near enough to a yard to feed it where that can be. The last square is the pen's own, and its feed is carried as far as the fence. */
function digTo(draft: Draft, pen: FbPen): Way | null {
  const way = tunnelTo(draft, doorSquare(pen), FB_SPECIES[pen.species].reach + 1)
  if (way) layRoute(draft, 'tunnel', way)
  return way
}

/** Puts a pen down with its ends laid (04 3.2): the path to its front, the lane to its back once lanes exist. `steps`: filled with how far from food the lanes it chose between would have it (Tried). */
function standPen(draft: Draft, base: FbPark | null, pen: FbPen, cells: readonly number[], steps: number[] = [], unled = false): { priceM: number; laid: Laid } | Refusal {
  const { front, back } = penEnds(pen)
  const lanes = hasKeepers(draft)
  occupy(draft, cells, KIND.pen, pen.id)
  const path = lay(draft, base, 'path', front, cells)
  if (!path) return { code: 'no-path', cell: front }
  if (pen.tunnel) {
    const dug = lanes && !unled ? digTo(draft, pen) : { cells: [], priceM: 0 }
    if (!dug) return { code: 'no-lane', cell: doorSquare(pen) }
    return { priceM: path.priceM + dug.priceM, laid: { path: path.cells, lane: [], pathM: path.priceM, laneM: 0, tunnel: dug.cells, tunnelM: dug.priceM } }
  }
  let lane: { cells: number[]; priceM: number } | null = { cells: [], priceM: 0 }
  if (lanes) {
    lane = lay(draft, base, 'lane', back, cells, { pens: [...draft.pens, pen], buildings: draft.buildings, inHand: { pen, steps }, ...(base ? { was: { ...viewsOf(base), laid: [...cells, ...path.cells] } } : {}) })
    if (!lane) return { code: 'no-lane', cell: back }
  }
  return { priceM: path.priceM + lane.priceM, laid: { path: path.cells, lane: lane.cells, pathM: path.priceM, laneM: lane.priceM } }
}

/** The ground alone of what has one. */
const groundOf = ({ kind, owner, pathParent, laneParent, below, walks, byHand }: Ground): Ground => ({ kind, owner, pathParent, laneParent, ...(below ? { below } : {}), ...(walks ? { walks } : {}), ...(byHand ? { byHand } : {}) })
/** A pen as it stood when it was tried: the ground with it, what was laid, and what scenery that left. */
interface PenStood extends Ground, Tried { readonly priceM: number; readonly laid: Laid; readonly left: Settled }
interface Refused extends Tried { readonly refusal: Refusal }
/** How far off the kind that was tried is fed, and how many steps from food it was asked about: another that is fed at as many of these lies there just so. */
interface Tried { readonly reach: number; readonly steps: readonly number[] }
/** The ground with a pen of its size put down there. It is the same for most kinds that are as large, and the assistant, the gold square and the hand each try many in one place. */
function penStood(park: FbPark, pen: FbPen, unled = false): PenStood | Refusal {
  const cells = penCells(park, pen)
  if (!Array.isArray(cells)) return cells
  const { pens } = workedOf(park), key = ((pen.corner * 4 + TURNS.indexOf(pen.turn)) * 8 + sideOf(pen)) * 3 + (unled ? 2 : pen.tunnel ? 1 : 0), { reach } = FB_SPECIES[pen.species]
  let tried = pens.get(key)
  if (!tried) pens.set(key, (tried = []))
  let out = tried.find((t) => t.steps.every((n) => (n <= t.reach) === (n <= reach)))
  if (!out) {
    const draft = draftOf(park), steps: number[] = [], stood = standPen(draft, park, pen, cells, steps, unled)
    draft.pens.push(pen)
    if ('code' in stood) out = { reach, steps, refusal: stood }
    else {
      const left = leftOf(draft, park)
      out = { reach, steps, ...stood, ...groundOf(draft), left }
      if (park.sightlines) keepLookout({ ...draft, decor: left.decor }, viewsOf(park).from, [...cells, ...stood.laid.path, ...stood.laid.lane])
    }
    tried.push(out)
  }
  return 'refusal' in out ? out.refusal : out
}
/** What scenery is left once something stands on a park: only what is near to it is looked at again, where all of it had its ground before. */
const leftOf = (draft: Draft, was: FbPark): Settled => (draft.decor?.length && allFits(was) ? settledSince(draft, was) : settled(draft))

/** What laying a walk on a square costs that is free. */
const walkM = (park: Pick<FbPark, 'terrain'>, c: number): number => (park.terrain[c] === 'water' ? LAY.path.water : park.terrain[c] === 'forest' ? LAY.path.forest : LAY.path.open)
/**
 * Lays the walk all the way round a pen served from below, wherever guests can come along its fence (ways.ts roundWay); over a staff path at a bridge's price. Where one runs along the fence, what lies behind that is joined to the walks there are
 * by the cheapest way, as any place is.
 */
function layRound(draft: Draft, pen: FbPen): { readonly cells: readonly number[]; readonly priceM: number } {
  const ring = roundWay(draft, pen), its = new Set(ring), at = ring.filter((c) => isPath(draft.kind[c]!)), own: number[] = [], joins = new Map<number, readonly number[]>()
  let priceM = 0
  const along = (): void => {
    for (let i = 0; i < at.length; i++) for (let s = 4 * at[i]!, end = s + 4; s < end; s++) {
      const n = BESIDE[s]!
      if (!its.has(n) || isPath(draft.kind[n]!)) continue
      priceM += isLane(draft.kind[n]!) ? LAY.underpass : walkM(draft, n)
      draft.kind[n] = isLane(draft.kind[n]!) ? KIND.under : KIND.path
      draft.pathParent[n] = at[i]!
      own.push(n)
      at.push(n)
    }
  }
  along()
  for (let left = ring.filter((c) => !isPath(draft.kind[c]!)); left.length; left = ring.filter((c) => !isPath(draft.kind[c]!))) {
    const field = fieldOf(draft, 'path'), to = left.reduce((a, c) => (field.dist[c]! < field.dist[a]! - 1e-9 ? c : a)), way = routeTo(field, to)
    if (!way) break
    layRoute(draft, 'path', way)
    priceM += way.priceM
    const [, ...on] = way.cells
    joins.set(to, on.filter((c) => !its.has(c)).reverse())
    const mine = way.cells.filter((c) => its.has(c))
    own.push(...mine)
    at.push(...mine)
    along()
  }
  // What joins them hangs on them, and goes with them.
  if (own.length) draft.walks = [...(draft.walks ?? []), ...own]
  // As one goes round it, for whoever draws the line of it.
  return { cells: own.sort((a, b) => ring.indexOf(a) - ring.indexOf(b)).flatMap((c) => [...(joins.get(c) ?? []), c]), priceM }
}
/**
 * The walk all round a pen goes on over the ground that something else leaves beside it: it had ended before a staff path along the fence, and as that went one bare square lay in its way, and nobody got round an animal any more
 * to which nothing had been done (island 10, 2026-12-31). Nobody pays for it. `was`: the park before.
 */
function closeRounds(draft: Draft, was: FbPark): void {
  if (!was.sightlines) return
  const stood = new Map(was.pens.map((p) => [p.id, p])), left = draft.pens.filter((p) => { const q = stood.get(p.id); return p.tunnel && q?.tunnel && q.corner === p.corner && q.turn === p.turn && ringOf(p.corner, sideOf(p)).some((c) => c >= 0 && draft.kind[c] === KIND.free && was.kind[c] !== KIND.free) })
  if (!left.length) return
  const walked = stepsSeen(was) ?? seenCells(was)
  for (const p of left) if (goesRound(was, p, walked)) layRound(draft, p)
}
/** The first square beside this one that is so. */
const beside = (c: number, is: (n: number) => boolean): number | undefined => [0, 1, 2, 3].map((s) => BESIDE[4 * c + s]!).find((n) => n >= 0 && is(n))
/** With a pen goes the walk that was laid round it, but for what goes round another. */
function dropRound(draft: Draft, pen: FbPen): void {
  if (!draft.walks?.length) return
  const ring = new Set(ringOf(pen.corner, sideOf(pen)))
  for (const p of draft.pens) if (p.id !== pen.id) for (const c of ringOf(p.corner, sideOf(p))) ring.delete(c)
  draft.walks = draft.walks.filter((c) => !ring.has(c))
}

/** The square before the door of a house joined from below is its own bit of ground, shut to guests, and joined to no other. */
function openDoor(draft: Draft, door: number): void {
  if (isLane(draft.kind[door]!)) return
  draft.kind[door] = draft.kind[door] === KIND.free ? KIND.lane : KIND.under
  draft.laneParent[door] = -1
}
function closeDoor(draft: Draft, b: FbBuilding): void {
  const door = doorOf(b)
  // One of the lanes that came with the house of a zone stays.
  if (!b.tunnel || draft.laneParent[door] !== -1 || [0, 1, 2, 3].some((s) => { const n = BESIDE[4 * door + s]!; return n >= 0 && draft.laneParent[n] === -1 })) return
  draft.laneParent[door] = -2
  draft.kind[door] = draft.kind[door] === KIND.under ? KIND.path : KIND.free
}
/** A yard that was moved leaves what hung on its door alone leading nowhere: it is joined to the others again. What that costs. */
function rejoin(draft: Draft): number {
  let priceM = 0
  const again = (mode: 'lane' | 'tunnel', at: number): void => {
    const way = wayTo(draft, mode, at)
    if (!way?.cells.length) return
    layRoute(draft, mode, way)
    priceM += way.priceM
  }
  if (!draft.buildings.some((b) => b.tunnel) && !draft.below) return 0
  for (const p of draft.pens) if (p.tunnel) again('tunnel', doorSquare(p)); else if (isLane(draft.kind[penEnds(p).back] ?? KIND.free)) again('lane', penEnds(p).back)
  for (const b of draft.buildings) if (b.tunnel && b.kind !== 'lab') again('tunnel', doorOf(b))
  return priceM
}
/**
 * A yard that was set down digs to every animal served from below that goes hungry and is near enough to it: its mouth hung on nothing, and whoever built one for a hungry animal had it hungry still. Tunnels
 * lay themselves (the owner, 2026-12-30). What that costs, and the squares.
 */
function digToHungry(draft: Draft, yard: FbBuilding): { readonly cells: readonly number[]; readonly priceM: number } {
  const cells: number[] = [], done = { cells, priceM: 0 }
  if (yard.kind !== 'yard' || !hasKeepers(draft)) return done
  let steps: Int16Array | null = null
  for (const p of draft.pens) if (p.tunnel) {
    const at = doorSquare(p), most = FB_SPECIES[p.species].reach + 1
    steps ??= stepsBelow(draft, mouthsOf(draft))
    if ((steps[at]! >= 0 && steps[at]! <= most) || Math.abs(xOf(at) - xOf(doorOf(yard))) + Math.abs(yOf(at) - yOf(doorOf(yard))) > most) continue
    const way = tunnelTo(draft, at, most)
    if (!way?.cells.length || (steps[way.root] ?? 0) + way.cells.length > most) continue
    for (const c of way.cells) if (!isBelow(draft, c)) cells.push(c)
    done.priceM += way.priceM
    layRoute(draft, 'tunnel', way)
    steps = null
  }
  return done
}
/** The staff path to a pen that has none, if keepers feed it over that; null where its back takes none, and where it would be too far: nobody pays for a way that feeds nobody (serves.ts). The zoo by the button has its paths to all of them, as it always did. */
function laneTo(draft: Draft, pen: FbPen): Way | null {
  const { back } = penEnds(pen)
  if (back < 0 || !inParcel(draft, back) || draft.terrain[back] === 'ridge' || isSolid(draft.kind[back]!) || isLane(draft.kind[back]!)) return null
  const route = wayTo(draft, 'lane', back), way = route && laneOff(draft, draft, back, route)
  if (!way || !draft.sightlines) return way
  const then = draftOf(draft)
  layRoute(then, 'lane', way)
  const steps = stepsTo(fedFrom(then), pen)
  return steps >= 0 && steps <= FB_SPECIES[pen.species].reach ? way : null
}
/** And a yard brings the staff path to those that have none because every one was too long: the first paths go to none of them (layLanesForStandingPens). */
function leadToHungry(draft: Draft, yard: FbBuilding): { readonly cells: readonly number[]; readonly priceM: number } {
  const cells: number[] = [], door = doorOf(yard)
  let priceM = 0
  if (yard.kind === 'yard' && hasKeepers(draft)) for (const p of draft.pens) {
    const { back } = penEnds(p)
    if (p.tunnel || back < 0 || isLane(draft.kind[back]!) || Math.abs(xOf(back) - xOf(door)) + Math.abs(yOf(back) - yOf(door)) > FB_SPECIES[p.species].reach) continue
    const way = laneTo(draft, p)
    if (!way) continue
    layRoute(draft, 'lane', way)
    cells.push(...way.cells)
    priceM += way.priceM
  }
  return { cells, priceM }
}
const andLed = (laid: Laid, { cells, priceM }: { readonly cells: readonly number[]; readonly priceM: number }): Laid => (cells.length ? { ...laid, lane: [...laid.lane, ...cells], laneM: laid.laneM + priceM } : laid)
/** The same with what else was laid for it. */
const andDug = (laid: Laid, { cells, priceM }: { readonly cells: readonly number[]; readonly priceM: number }): Laid => (cells.length ? { ...laid, tunnel: [...(laid.tunnel ?? []), ...cells], tunnelM: (laid.tunnelM ?? 0) + priceM } : laid)
/** What of the back areas an act has taken up gives back. */
const laneBackM = (was: FbPark, now: Draft): number => {
  let m = 0
  for (let c = 0; c < was.kind.length; c++) if (isLane(was.kind[c]!) && !isLane(now.kind[c]!)) { const t = was.terrain[c]; m += t === 'water' ? LAY.lane.water : t === 'forest' ? LAY.lane.forest : LAY.lane.open }
  return m * DIG.backGives
}

function standBuilding(draft: Draft, base: FbPark | null, b: FbBuilding, cells: readonly number[]): { priceM: number; laid: Laid } | Refusal {
  const door = doorOf(b)
  occupy(draft, cells, KIND.building, b.id)
  if (b.tunnel) {
    const dug = lay(draft, base, 'tunnel', door, cells)
    if (!dug) return { code: 'no-lane', cell: door }
    openDoor(draft, door)
    return { priceM: dug.priceM, laid: { ...NONE, tunnel: dug.cells, tunnelM: dug.priceM } }
  }
  // Every works joins the lane, which is one tree from the lab's door; a yard feeds by lane steps from its door.
  const lane = lay(draft, base, 'lane', door, cells, { pens: draft.pens, buildings: [...draft.buildings, b], ...(base ? { was: { ...viewsOf(base), laid: cells } } : {}) })
  if (!lane) return { code: 'no-lane', cell: door }
  return { priceM: lane.priceM, laid: { path: [], lane: lane.cells, pathM: 0, laneM: lane.priceM } }
}

/** The list names are given from: today's, but while something is played again that was done under another (keep/zooKeep.ts openZooLog). */
let given = ANIMAL_NAMES
/** What `done` gives, with these names for whoever comes to stand in a park meanwhile. */
export function namedFrom<T>(names: readonly string[], done: () => T): T {
  const was = given
  given = names
  try { return done() } finally { given = was }
}
/** The name the next animal gets until the player changes it: the first of the list, from its id on, that nobody wears who stands in a pen or in a crate for the island (three of the sixteen on a last card were called SENTRY, 2026-12-24); and that nobody of his ever had, while there is one (D389). */
export function defaultName(park: FbPark): string {
  const worn = new Set([...park.pens, ...(park.ahead ?? [])].map((p) => p.name)), names = given.map((_, i) => given[(park.nextId + i) % given.length]!).filter((n) => !worn.has(n))
  return names.find((n) => !park.gone?.includes(n)) ?? names[0] ?? given[park.nextId % given.length]!
}

/** The park with one pen or building taken up and what only it used pruned: what a move starts from. */
const lifts = new WeakMap<FbPark, Map<number, FbPark>>()
export function lifted(park: FbPark, id: number): FbPark {
  let m = lifts.get(park)
  if (!m) { m = new Map(); lifts.set(park, m) }
  let out = m.get(id)
  if (!out) {
    const draft = draftOf(park), pen = park.pens.find((p) => p.id === id), house = park.buildings.find((b) => b.id === id)
    vacate(draft, id)
    if (pen) dropRound(draft, pen)
    if (house) closeDoor(draft, house)
    draft.pens = draft.pens.filter((p) => p.id !== id)
    draft.buildings = draft.buildings.filter((b) => b.id !== id)
    prune(draft)
    out = draft
    m.set(id, out)
  }
  return out
}

/** R150: the acts that count as attention to the exhibit animal they name, and what each counts as. */
const ATTENDED: Partial<Readonly<Record<Action['type'], AttentionAct>>> = { rename: 'named', paint: 'painted', move: 'moved', look: 'looked', tower: 'tower' }

/**
 * Applies one action. Never throws for a click a player could make; refuses with a reason instead. A done act
 * with an exhibit animal is counted in its attention (R150).
 */
export function act(park: FbPark, action: Action): Outcome {
  const done = rule(park, action), out = done.ok && action.type === 'sell' && action.back && !emptyOf(park, action.id) ? { ...done, park: withSold(park, done.park, action.id, -done.priceM) } : done
  if (out.ok && out.park.kind !== park.kind) {
    // Whatever was built: nobody's home goes from round a ride's glass, no train may strike it, and no cabin the glass.
    const struck = glassLeft(park, out.park) ?? (park.coasters?.length ? coastersClear(out.park, park) : null) ?? (out.park.lines?.length && tunnelsOf(out.park).length ? linesClear(out.park, park) : null)
    if (struck) return refuse(struck)
  }
  const did = ATTENDED[action.type]
  if (!out.ok || !did || !('id' in action) || action.id === null || !park.pens.some((p) => p.id === action.id)) return out
  const was = out.park.attention[action.id] ?? { named: 0, painted: 0, moved: 0, looked: 0, tower: 0 }
  return { ...out, park: { ...out.park, attention: { ...out.park.attention, [action.id]: { ...was, [did]: was[did] + 1 } } } }
}

function rule(park: FbPark, action: Action): Outcome {
  // The build waits while the night is ahead (04 8.3), and is over at a bell no night has followed;
  // after the night's ending the park stays open to build in, the last card included (builder, round fourteen).
  if (nightAhead(park) || (park.over && !park.attack?.ending)) return refuse({ code: 'over' })
  switch (action.type) {
    case 'pen': {
      const sp = FB_SPECIES[action.species]
      if (sp.round > openTo(park)) return refuse({ code: 'not-yet', round: sp.round })
      const bare: FbPen = { id: park.nextId, species: action.species, corner: action.corner, turn: action.turn, fence: action.fence, name: '', stands: park.day, ...(action.genes ? { genes: action.genes } : {}), ...(action.way === 'tunnel' ? { tunnel: true as const } : {}) }
      const stood = penStood(park, bare, action.unled && bare.tunnel)
      if ('code' in stood) return refuse(stood)
      // The walk round it is laid on a ground of its own: the one it was tried on is kept for the next who asks.
      const draft = action.round && bare.tunnel ? draftOf({ ...park, ...groundOf(stood) }) : draftOf(park, stood), pen: FbPen = { ...bare, name: defaultName(park) }
      // R148: the first pen placed, where towers are in force, whose platform shares sights with another's.
      if (park.nearSpot === null && openTo(park) >= TOWER.round) {
        const front = penEnds(pen).front
        if (front >= 0 && park.pens.some((p) => { const f = penEnds(p).front; return f >= 0 && cheb(f, front) <= TOWER.view[0] })) draft.nearSpot = park.day + 1
      }
      draft.pens.push(pen)
      draft.nextId++
      if (park.sale?.species === action.species) draft.sale = undefined
      const round = action.round && pen.tunnel ? layRound(draft, pen) : null
      return finish(draft, animalPriceM(park, action.species) + FB_FENCE[action.fence].priceM + stood.priceM + (round?.priceM ?? 0), round ? { ...stood.laid, round: round.cells, roundM: round.priceM } : stood.laid, null, round?.cells.length ? leftOf(draft, park) : stood.left)
    }
    case 'building': {
      const spec = FB_BUILDING[action.kind]
      if (spec.round > openTo(park) && !(action.kind === 'yard' && hasKeepers(park))) return refuse({ code: 'not-yet', round: spec.round })
      const cells = houseCells(park, action)
      if (!Array.isArray(cells)) return refuse(cells)
      const draft = draftOf(park)
      const b: FbBuilding = { id: park.nextId, kind: action.kind, corner: action.corner, turn: action.turn, armoury: false, weapons: 0, ...(action.way === 'tunnel' ? { tunnel: true as const } : {}) }
      const stood = standBuilding(draft, park, b, cells)
      if ('code' in stood) return refuse(stood)
      draft.buildings.push(b)
      draft.nextId++
      const under = linesClear(draft, park)
      if (under) return refuse(under)
      const dug = digToHungry(draft, b), led = leadToHungry(draft, b)
      return finish(draft, spec.priceM + stood.priceM + dug.priceM + led.priceM, andLed(andDug(stood.laid, dug), led), null, leftOf(draft, park))
    }
    case 'move': {
      const pen = park.pens.find((p) => p.id === action.id)
      const b = park.buildings.find((x) => x.id === action.id)
      if (!pen && !b) return refuse({ code: 'unknown', id: action.id })
      if (b && (b.kind === 'visitorCenter' || b.kind === 'lab')) return refuse({ code: 'fixed' })
      // Take it up, drop what only it used, and stand it again: its ends lay afresh (04 3.9).
      const up = lifted(park, action.id)
      const way = wayOf(action, park), cells = pen ? penCells(up, served({ ...pen, corner: action.corner, turn: action.turn }, way)) : houseCells(up, action)
      if (!Array.isArray(cells)) return refuse(cells)
      const draft = draftOf(up)
      if (pen) {
        const moved: FbPen = served({ ...pen, corner: action.corner, turn: action.turn, stands: park.day }, way)
        const stood = standPen(draft, null, moved, cells, [], action.unled)
        if ('code' in stood) return refuse(stood)
        if (draft.decor) draft.decor = carried(draft.decor, pen, moved)
        draft.pens.push(moved)
        draft.pens.sort((p, q) => p.id - q.id)
        const round = action.round && moved.tunnel ? layRound(draft, moved) : null
        closeRounds(draft, park)
        return finish(draft, MOVE.priceM + stood.priceM + (round?.priceM ?? 0), round ? { ...stood.laid, round: round.cells, roundM: round.priceM } : stood.laid, null, leftOf(draft, park))
      }
      const moved: FbBuilding = served({ ...b!, corner: action.corner, turn: action.turn }, way)
      const stood = standBuilding(draft, null, moved, cells)
      if ('code' in stood) return refuse(stood)
      draft.buildings.push(moved)
      draft.buildings.sort((p, q) => p.id - q.id)
      const under = linesClear(draft, park)
      if (under) return refuse(under)
      const againM = b!.kind === 'yard' ? rejoin(draft) : 0, dug = digToHungry(draft, moved), led = leadToHungry(draft, moved)
      closeRounds(draft, park)
      return finish(draft, MOVE.priceM + stood.priceM + againM + dug.priceM + led.priceM, andLed(andDug(stood.laid, dug), led), null, leftOf(draft, park))
    }
    case 'sell': {
      const pen = park.pens.find((p) => p.id === action.id)
      if (!pen && lineById(park, action.id)) return sellLine(park, action.id, finish)
      if (!pen && coasterById(park, action.id)) return sellCoaster(park, action.id, finish)
      const house = pen ? undefined : park.buildings.find((b) => b.id === action.id)
      if (house?.kind === 'station') {
        // The guards sent home (R373): what a player who looks for money finds first.
        const draft = draftOf(park)
        vacate(draft, house.id)
        closeDoor(draft, house)
        draft.buildings = draft.buildings.filter((b) => b.id !== house.id)
        prune(draft)
        closeRounds(draft, park)
        return finish(draft, -FB_BUILDING.station.priceM * MOVE.sellShare, NONE)
      }
      if (emptyOf(park, action.id)) {
        // An empty place is taken up: the ground is free again, and its walk and lane go as after a sale.
        const draft = draftOf(park)
        vacate(draft, action.id)
        dropRound(draft, emptyOf(park, action.id)!.empty.pen)
        draft.grounds = draft.grounds.filter((g) => g.id !== action.id)
        prune(draft)
        closeRounds(draft, park)
        return finish(draft, 0, NONE)
      }
      if (!pen) return refuse(house ? { code: 'fixed' } : { code: 'unknown', id: action.id })
      const draft = draftOf(park)
      if (action.to && isDearToHim(park, pen)) draft.grounds = [...draft.grounds, emptied(pen, park.day, action.to)]
      else { vacate(draft, pen.id); dropRound(draft, pen) }
      draft.pens = draft.pens.filter((p) => p.id !== pen.id)
      draft.broken = park.broken.filter((id) => id !== pen.id)
      // Its statues stay, as it was.
      Object.assign(draft, remembered(park, pen.id))
      prune(draft)
      closeRounds(draft, park)
      return finish(draft, -FB_SPECIES[pen.species].priceM * MOVE.sellShare, NONE)
    }
    case 'tunnel': {
      const pen = park.pens.find((p) => p.id === action.id), house = pen ? undefined : park.buildings.find((b) => b.id === action.id)
      if (!pen && !house) return refuse({ code: 'unknown', id: action.id })
      if (house && (house.kind === 'visitorCenter' || house.kind === 'lab')) return refuse({ code: 'fixed' })
      // One whose way he took up has it dug again.
      if ((pen ?? house!).tunnel && !(pen && hasKeepers(park) && ledBelow(park)[doorSquare(pen)] !== 1)) return refuse({ code: 'same' })
      const draft = draftOf(park), to = pen ? doorSquare(pen) : doorOf(house!), lanes = hasKeepers(park)
      // A yard is no way to itself.
      if (house) draft.buildings = draft.buildings.filter((b) => b.id !== house.id)
      const dug = pen ? (lanes ? digTo(draft, pen) : { cells: [], priceM: 0 }) : lay(draft, null, 'tunnel', to, [])
      if (!dug) return refuse({ code: 'no-lane', cell: to })
      if (pen) draft.pens = draft.pens.map((p) => (p.id === pen.id ? served(p, 'tunnel') : p))
      else {
        draft.buildings = park.buildings.map((b) => (b.id === house!.id ? served(b, 'tunnel') : b))
        // The square before its door is cut off from the lane it was the end of.
        if (draft.laneParent[to]! >= 0) draft.laneParent[to] = -1
      }
      prune(draft)
      const againM = house?.kind === 'yard' ? rejoin(draft) : 0
      closeRounds(draft, park)
      return finish(draft, dug.priceM + againM - laneBackM(park, draft), { ...NONE, tunnel: dug.cells, tunnelM: dug.priceM })
    }
    case 'walk': {
      if (!action.put.length && !action.take.length) return refuse({ code: 'same' })
      const draft = draftOf(park)
      let priceM = 0
      for (const c of action.put) {
        if (c < 0) return refuse({ code: 'off-site' })
        if (!inParcel(park, c)) return refuse({ code: 'parcel-closed', cell: c })
        if (park.terrain[c] === 'ridge') return refuse({ code: 'ground', cell: c })
        if (draft.kind[c] !== KIND.free && draft.kind[c] !== KIND.lane) return refuse({ code: 'occupied', cell: c })
        const from = beside(c, (n) => isPath(draft.kind[n]!))
        if (from === undefined) return refuse({ code: 'no-path', cell: c })
        // Over a staff path at a bridge's price.
        priceM += draft.kind[c] === KIND.lane ? LAY.underpass : walkM(park, c)
        layRoute(draft, 'path', { cells: [c], root: from })
      }
      if (action.put.length) draft.byHand = { walk: [...(draft.byHand?.walk ?? []), ...action.put], tunnel: draft.byHand?.tunnel ?? [] }
      if (action.take.length) {
        // Only what he laid himself: the walk to a pen, a house or a station goes with that.
        const his = new Set(action.take.filter((c) => draft.byHand?.walk.includes(c) || draft.walks?.includes(c)))
        if (!his.size) return refuse({ code: 'same' })
        const had = seenCells(draft), gone = takeOut(draft.pathParent, his)
        const lost = [...draft.pens.map((p) => penEnds(p).front), ...draft.grounds.map((g) => g.front), ...draft.buildings.filter((b) => b.kind === 'visitorCenter').map(doorOf), ...(draft.lines ?? []).flatMap((l) => l.posts.flatMap((p) => (p.what === 'station' ? [p.door] : []))), ...(draft.coasters ?? []).map((c) => c.station.door)]
        for (const c of gone) {
          priceM -= (park.kind[c] === KIND.under ? LAY.underpass : walkM(park, c)) * DIG.backGives
          draft.kind[c] = draft.kind[c] === KIND.under ? KIND.lane : KIND.free
        }
        // Somebody's only way from the gate lies over it: what is left may hang on the arch to the next zone alone.
        const has = seenCells(draft), cut = lost.find((c) => c >= 0 && had[c]! >= 0 && has[c]! < 0)
        if (cut !== undefined) return refuse({ code: 'no-path', cell: cut })
        const stays = (c: number): boolean => !gone.includes(c)
        if (draft.walks) draft.walks = draft.walks.filter(stays)
        if (draft.byHand) draft.byHand = { ...draft.byHand, walk: draft.byHand.walk.filter(stays) }
      }
      return finish(draft, priceM, { ...NONE, path: action.put, pathM: priceM }, null, leftOf(draft, park))
    }
    case 'dig': {
      if (!action.put.length && !action.take.length) return refuse({ code: 'same' })
      if (!hasKeepers(park)) return refuse({ code: 'not-yet', round: STAR_ROUND.kept })
      const draft = draftOf(park), mouths = new Set(mouthsOf(park))
      let priceM = 0
      for (const c of action.put) {
        if (c < 0) return refuse({ code: 'off-site' })
        if (!inParcel(park, c)) return refuse({ code: 'parcel-closed', cell: c })
        if (!isDug(park, c)) return refuse({ code: 'ground', cell: c })
        if (isBelow(draft, c)) return refuse({ code: 'same' })
        const from = beside(c, (n) => isBelow(draft, n) || mouths.has(n))
        if (from === undefined) return refuse({ code: 'no-lane', cell: c })
        priceM += DIG.squareM
        layRoute(draft, 'tunnel', { cells: [c], root: from })
      }
      if (action.put.length) draft.byHand = { walk: draft.byHand?.walk ?? [], tunnel: [...(draft.byHand?.tunnel ?? []), ...action.put] }
      if (action.take.length) {
        const take = new Set(action.take.filter((c) => isBelow(draft, c) && !mouths.has(c)))
        if (!take.size) return refuse({ code: 'same' })
        const gone = takeOut(draft.below!, take)
        priceM -= gone.length * DIG.squareM * DIG.backGives
        if (draft.byHand) draft.byHand = { ...draft.byHand, tunnel: draft.byHand.tunnel.filter((c) => !gone.includes(c)) }
        // A yard on which nothing hangs any more has no mouth.
        prune(draft)
      }
      return finish(draft, priceM, { ...NONE, tunnel: action.put, tunnelM: priceM })
    }
    case 'round': {
      const pen = park.pens.find((p) => p.id === action.id)
      if (!pen) return refuse({ code: 'unknown', id: action.id })
      if (!hasKeepers(park)) return refuse({ code: 'not-yet', round: STAR_ROUND.kept })
      const draft = draftOf(park), its = pen.tunnel ? pen : served(pen, 'tunnel'), dug = pen.tunnel ? null : digTo(draft, its)
      if (!pen.tunnel) {
        if (!dug) return refuse({ code: 'no-lane', cell: doorSquare(pen) })
        draft.pens = draft.pens.map((p) => (p.id === pen.id ? its : p))
        prune(draft)
      }
      const backM = laneBackM(park, draft), round = layRound(draft, its)
      closeRounds(draft, park)
      if (!round.cells.length && !dug) return refuse({ code: 'same' })
      return finish(draft, round.priceM + (dug?.priceM ?? 0) - backM, { ...NONE, round: round.cells, roundM: round.priceM, ...(dug ? { tunnel: dug.cells, tunnelM: dug.priceM } : {}) }, null, leftOf(draft, park))
    }
    case 'fence': {
      const pen = park.pens.find((p) => p.id === action.id)
      if (!pen) return refuse({ code: 'unknown', id: action.id })
      if (pen.fence === action.fence) return refuse({ code: 'same' })
      const draft = draftOf(park)
      draft.pens = draft.pens.map((p) => (p.id === pen.id ? { ...p, fence: action.fence } : p))
      return finish(draft, Math.max(0, FB_FENCE[action.fence].priceM - FB_FENCE[pen.fence].priceM), NONE)
    }
    case 'certify': {
      if (park.round < 4) return refuse({ code: 'not-yet', round: 4 })
      const b = park.buildings.find((x) => x.id === action.id)
      if (!b) return refuse({ code: 'unknown', id: action.id })
      if (b.kind !== 'station') return refuse({ code: 'not-a-station' })
      if (action.weapons < 0 || (b.armoury && action.weapons === 0)) return refuse({ code: 'same' })
      const draft = draftOf(park)
      draft.buildings = draft.buildings.map((x) => (x.id === b.id ? { ...x, armoury: true, weapons: x.weapons + action.weapons } : x))
      return finish(draft, (b.armoury ? 0 : ARMOURY.certifyM) + action.weapons * ARMOURY.weaponM, NONE)
    }
    case 'rename': {
      const pen = park.pens.find((p) => p.id === action.id)
      if (!pen) return refuse({ code: 'unknown', id: action.id })
      const name = action.name.trim()
      if (!name || name.length > NAME_MAX) return refuse({ code: 'name' })
      const draft = draftOf(park)
      draft.pens = draft.pens.map((p) => (p.id === pen.id ? { ...p, name, named: true } : p))
      return finish(draft, 0, NONE)
    }
    case 'stake': {
      if (!park.project) return refuse({ code: 'not-yet', round: ICE_AGE.round })
      const side = nextPart(park)
      if (side === null) return refuse({ code: 'same' })
      const fault = stakeFault(park, action.corner, side)
      if (fault) return refuse(fault)
      const cells = squareCells(action.corner, side)!
      const draft = draftOf(park)
      const plot: FbPlot = { id: park.nextId, part: park.plots.length, corner: action.corner, side, day: park.day + 1 }
      occupy(draft, cells, KIND.plot, plot.id)
      draft.plots.push(plot)
      draft.nextId++
      // 04 8.3: the click that would place the Nth part is the cut, N as the park stands before it.
      if (park.attack === null && draft.plots.length >= waitOf(park)) draft.attack = attackOn(draft, 'part', park.day + 1)
      return finish(draft, ICE_AGE.stakeM, NONE)
    }
    case 'mend': {
      const pen = brokenThing(park, action.id)
      if (!pen) return refuse({ code: 'unknown', id: action.id })
      const turn = mendTurns(park, readPark(park)).find((t) => t.pen === action.id)
      if (!turn) return refuse({ code: 'not-broken' })
      if (turn.need) return refuse({ code: 'lacks', lack: turn.need })
      const draft = draftOf(park)
      draft.broken = park.broken.filter((id) => id !== action.id)
      return finish(draft, mendPriceM(pen), NONE)
    }
    case 'tower': {
      if (openTo(park) < TOWER.round) return refuse({ code: 'not-yet', round: TOWER.round })
      const pen = park.pens.find((p) => p.id === action.id)
      if (!pen) return refuse({ code: 'unknown', id: action.id })
      if (pen.tower === 5) return refuse({ code: 'same' })
      const tier = pen.tower ? 5 : 3
      const pens = park.pens.map((p) => (p.id === pen.id ? { ...p, tower: tier } as const : p))
      const t = towersWith(park, pens).find((x) => x.pen === pen.id)!
      if (t.tag === null || (tier === 5 && !t.five)) return refuse({ code: 'no-view', want: tier })
      // Nothing stands on other ground for it.
      const same = allFits(park), draft = same ? draftOf(park, park) : draftOf(park)
      draft.pens = pens
      return finish(draft, TOWER.priceM[tier === 3 ? 0 : 1], NONE, null, same ? { decor: park.decor, crated: park.crated, backM: 0 } : settled(draft))
    }
    case 'paint': {
      const pen = park.pens.find((p) => p.id === action.id)
      if (!pen) return refuse({ code: 'unknown', id: action.id })
      // With no colour named the paint comes off, and it is as it came: far-8 tried yellow on its own and could not take it off again (D289).
      const coat = action.coat.trim() || bornCoat(pen.genes)
      if (coat === pen.coat) return refuse({ code: 'same' })
      const draft = draftOf(park)
      draft.pens = draft.pens.map((p) => { if (p.id !== pen.id) return p; const { coat: _, ...bare } = p, lately = { ...p.lately, coat: park.day }; return coat === undefined ? { ...bare, lately } : { ...bare, coat, lately } })
      return finish(draft, 0, NONE)
    }
    case 'carer': {
      const pen = park.pens.find((p) => p.id === action.id)
      if (!pen || ROSTER[action.who] === undefined) return refuse({ code: 'unknown', id: action.id })
      if (pen.carer === action.who) return refuse({ code: 'same' })
      const draft = draftOf(park)
      draft.pens = draft.pens.map((p) => (p.id === pen.id ? { ...p, carer: action.who, lately: { ...p.lately, carer: park.day } } : p))
      return finish(draft, 0, NONE)
    }
    case 'line': return lineAct(park, action, { lay: (draft, target) => lay(draft, park, 'path', target, action.do === 'lay' ? lineCells(action) : []), finish: (draft, priceM, laid) => finish(draft, priceM, laid, 'line') })
    case 'coaster': return coasterAct(park, action, (draft, priceM, laid) => finish(draft, priceM, laid, 'coaster'))
    case 'look': {
      if (!park.pens.some((p) => p.id === action.id)) return refuse({ code: 'unknown', id: action.id })
      return { ok: true, park, priceM: 0, laid: NONE }
    }
    case 'decor': {
      if (!action.put.length && !action.take.length) return refuse({ code: 'same' })
      const draft = draftOf(park)
      let priceM = 0
      let pens = park.pens, crated = park.crated ?? []
      // R420: what of the zoo's garden is still to be set out here, and what of it this act takes up: turned, coloured or moved it stays the piece it was.
      let brought = park.brought
      const up: FbPiece[] = []
      for (const id of action.take) {
        const p = park.decor?.find((x) => x.id === id)
        if (!p) return refuse({ code: 'unknown', id })
        // Nor is one that came over and is no animal's here sold: it waits to be stood somewhere else.
        if (isKept(p) && (action.crate === true || GIVEN.has(p.kind) || (action.crate === 'dear' && isDear(p)) || (costNothing(p) &&!pens.some((q) => q.id === p.of?.pen)))) { crated = [...crated, p]; continue }
        if (p.from !== undefined) up.push(p)
        priceM -= worthM(park, p)
        if (p.came && p.of) pens = pens.map((q) => (q.id === p.of!.pen ? { ...q, casts: [...(q.casts ?? []), castOf(q, p)] } : q))
      }
      let decor: readonly FbPiece[] = (park.decor ?? []).filter((p) => !action.take.includes(p.id))
      for (const put of action.put) {
        const spec = SCENERY[put.kind]
        if (put.crate === undefined && !hasCome(park, put.kind) && !isFolkThing(put.kind)) return refuse({ code: 'not-yet' })
        const why = refusedAt({ ...park, decor }, put)
        if (why) return refuse(why)
        // One out of its crate stands as it did, for nothing.
        if (put.crate !== undefined) {
          const box = crated.find((p) => p.id === put.crate)
          if (box?.kind !== put.kind) return refuse({ code: 'unknown', id: put.crate })
          crated = crated.filter((p) => p !== box)
          decor = [...decor, { ...box, spot: put.spot, turn: put.turn }]
          continue
        }
        const pen = put.kind === 'statue' ? pens.find((p) => p.id === put.of) : undefined
        if (put.kind === 'statue' && !pen && !put.model) return refuse({ code: 'unknown', id: put.of ?? -1 })
        // One that came over with its animal is only stood up (R329).
        const cast = pen?.casts?.length ? castIs(pen, pen.casts[0]!) : undefined
        if (pen && cast !== undefined) pens = pens.map((q) => { if (q !== pen) return q; const { casts, ...rest } = q; return casts!.length > 1 ? { ...rest, casts: casts!.slice(1) } : rest })
        // What it does beside a ride is written on the animal once it is cut in stone: the statue goes where it goes, and the ride may not.
        if (pen && !cast && put.moment) pens = happenedTo(pens, pen.id, put.moment.had)
        const moment = cast ? cast.moment : put.moment && cutOn(put.moment.had, put.moment.on), shows = moment ? { moment } : {}
        const same = up.findIndex((p) => p.kind === put.kind), from = same < 0 ? likeIt(brought, put)?.key : up.splice(same, 1)[0]!.from
        if (same < 0 && from !== undefined) brought = brought!.map((b) => (b.key === from ? { ...b, n: b.n - 1 } : b))
        decor = [...decor, {
          id: draft.nextPiece ?? 1, kind: put.kind, spot: put.spot, turn: put.turn, look: cast?.look ?? put.look, ink: put.ink, day: park.day, ...(put.plate || cast?.plate ? { plate: put.plate ?? cast!.plate! } : {}), ...(cast === undefined ? {} : { came: true as const }), ...(from === undefined ? {} : { from }),
          ...(pen ? { of: { pen: pen.id, species: pen.species, name: pen.name, ...(pen.coat ? { coat: pen.coat } : {}), ...(pen.genes ? { genes: pen.genes } : {}), ...shows } } : put.kind === 'statue' ? { of: { pen: -1, ...put.model!, ...shows } } : {}),
        }]
        draft.nextPiece = (draft.nextPiece ?? 1) + 1
        if (cast === undefined && from === undefined && !forLooks(park, put.kind)) priceM += spec.priceM
      }
      draft.decor = decor
      const first = action.put.map((p) => p.kind).filter((k, i, all) => isFolkThing(k) && !park.asked?.includes(k) && all.indexOf(k) === i)
      if (first.length) draft.asked = [...(park.asked ?? []), ...first]
      if (crated.length || park.crated) draft.crated = crated.length ? crated : undefined
      if (pens !== park.pens) draft.pens = [...pens]
      return finish(draft, priceM, NONE)
    }
    case 'unsell': return unsell(park, (draft, priceM) => finish(draft, priceM, NONE))
    case 'plate': {
      const on = park.decor?.find((p) => p.id === action.id), text = action.text.replace(/\s+/g, ' ').trim().slice(0, PLATE_MAX)
      if (!on || !PLATES.has(on.kind)) return refuse({ code: 'unknown', id: action.id })
      if ((on.plate ?? '') === text) return refuse({ code: 'same' })
      const { plate: _, plated: _d, ...bare } = on
      return { ok: true, park: { ...park, decor: park.decor!.map((p) => (p === on ? (text ? { ...bare, plate: text, plated: park.day } : bare) : p)) }, priceM: 0, laid: NONE }
    }
    case 'placeSign': {
      const grounds = withSign(park.grounds, action.id, action.up)
      return grounds ? { ok: true, park: { ...park, grounds }, priceM: 0, laid: NONE } : refuse({ code: 'same' })
    }
    case 'wood': {
      const of = action.ahead ? park.ahead?.find((a) => a.key === action.id) : park.pens.find((p) => p.id === action.id)
      if (!of) return refuse({ code: 'unknown', id: action.id })
      if ((of.wood ?? 0) === action.wood || !CRATE_WOODS[action.wood]) return refuse({ code: 'same' })
      const paint = <T extends { readonly wood?: number }>(x: T): T => { const { wood: _, ...plain } = x; return (action.wood ? { ...plain, wood: action.wood } : plain) as T }
      return { ok: true, park: action.ahead ? { ...park, ahead: park.ahead!.map((a) => (a === of ? paint(a) : a)) } : { ...park, pens: park.pens.map((p) => (p === of ? paint(p) : p)) }, priceM: 0, laid: NONE }
    }
    case 'ahead': {
      const { sale } = park
      if (!sale) return refuse({ code: 'unknown', id: -1 })
      if (park.cashM < sale.priceM - 1e-9) return refuse({ code: 'cash', priceM: sale.priceM, cashM: park.cashM })
      const all = park.ahead ?? []
      return { ok: true, park: { ...park, cashM: park.cashM - sale.priceM, sale: undefined, ahead: [...all, { key: (all.at(-1)?.key ?? 0) + 1, species: sale.species, name: defaultName({ ...park, nextId: park.nextId + all.length }), day: park.day }] }, priceM: sale.priceM, laid: NONE }
    }
    case 'dress': {
      const pen = park.pens.find((p) => p.id === action.id)
      if (!pen) return refuse({ code: 'unknown', id: action.id })
      const { fence, ground, plants, sign, walk } = action.look, was = lookOfPen(pen)
      if (was.fence === fence && was.ground === ground && was.plants === plants && was.sign === sign && !walk === !was.walk && WALK_PIECES.every((p) => walk?.[p] === was.walk?.[p])) return refuse({ code: 'same' })
      const draft = draftOf(park)
      const chosen = Object.fromEntries(WALK_PIECES.flatMap((p) => { const n = walk?.[p]; return n === undefined ? [] : [[p, n]] }))
      const look: PenLook = { fence, ground, plants, sign, ...(walk ? { walk: { ...chosen, day: was.walk?.day ?? park.day } } : {}) }
      draft.pens = draft.pens.map((p) => (p.id === pen.id ? { ...p, look, ...(was.ground === ground ? {} : { lately: { ...p.lately, look: park.day } }) } : p))
      const backM = was.walk && !walk ? WALK.priceM * (was.walk.day === park.day ? 1 : SCENERY_SELLS) : 0
      return finish(draft, (walk && !was.walk ? WALK.priceM : 0) - backM, NONE)
    }
    case 'land': {
      const plot = LAND.plots[park.bought]
      if (!plot || park.round >= LAND.offeredUntil) return refuse({ code: 'same' })
      if (openTo(park) < plot.round) return refuse({ code: 'not-yet', round: plot.round })
      const draft = draftOf(park)
      draft.bought = park.bought + 1
      draft.landOn = [...(park.landOn ?? []), park.day]
      draft.landNamed = null
      return finish(draft, plot.priceM, NONE)
    }
    case 'pickUp': {
      if (!pickUpCuts(park)) return { ok: true, park, priceM: 0, laid: NONE }
      const draft = draftOf(park)
      draft.attack = attackOn(park, 'pickUp', park.day + 1)
      return { ok: true, park: draft, priceM: 0, laid: NONE }
    }
  }
}

const toCome = new WeakMap<FbPark, FbPark>()
/** The park as it stands once its keepers' lanes are laid: before there are any, what will be laid as they come. */
export function withLanesToCome(park: FbPark): FbPark {
  if (hasKeepers(park) || !park.sightlines || !park.pens.length) return park
  let out = toCome.get(park)
  if (!out) toCome.set(park, (out = layLanesForStandingPens({ ...park, cashM: 1e6 })))
  return out
}

/**
 * When Series A opens, keepers arrive (04 5): every pen standing gets its lane laid from the lane
 * that exists, at the lane's price, in the order the pens were placed. A pen whose back is blocked
 * keeps no lane, nor does one that is too far off to be fed over it: nobody pays for a way that feeds nobody
 * (serves.ts; four newcomers of 2027-01-01 paid $0.8M to $2.9M for one). Its sign shows the bowl and its card what helps.
 */
export function layLanesForStandingPens(park: FbPark): FbPark {
  const draft = draftOf(park)
  for (const pen of park.pens) {
    if (pen.tunnel) {
      draft.cashM -= digTo(draft, pen)?.priceM ?? 0
      continue
    }
    const way = laneTo(draft, pen)
    if (!way) continue
    layRoute(draft, 'lane', way)
    draft.cashM -= way.priceM
  }
  const left = settled(draft)
  if (left.decor !== draft.decor) { draft.decor = left.decor; draft.crated = left.crated; draft.cashM += left.backM }
  return draft
}
