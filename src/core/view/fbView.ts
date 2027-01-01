/**
 * The builder of 04 (front and back), one frame as a value: read from the core lane's functions
 * (src/core/frontback/view.ts) and worded from fbWords.ts. The screen computes no rule; it draws this.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { BUILDING_SIDE, FB_SPECIES, ICE_AGE, MOVE, NOVELTY, ROUNDS, SCENE_SPECIES, SECTIONS, TOWER, TUNNELS, type PartyId, type SectionId, type Tag } from '../data/frontBack.ts'
import { act, type Action, type Served } from '../frontback/actions.ts'
import { preview as previewOf, reading, spotOf, type Preview } from '../frontback/hand.ts'
import { nextPart } from '../frontback/iceAge.ts'
import { threatOf } from '../frontback/threat.ts'
import { isDressed } from '../frontback/packing.ts'
import { H, TURNS, W, buildingById, buildingsOf, cellOf, cheb, endsOf, inParcel, openTo, maxXOf, plotOnOffer, penById, penEnds, sideOf, squareCells, xOf, yOf, type FbPark, type FbPen, type StaffWay, type Turn } from '../frontback/park.ts'
import { advice, type Advice, type Need } from '../frontback/players.ts'
import { drawsOf } from '../running/sights.ts'
import { FB_VIEW } from '../data/fbLook.ts'
import { choiceOf, costsIn, servedBy, taken, type Choice } from '../frontback/serves.ts'
import { breachesOf, hasKeepers, largePens, sceneCount, scenesOver, uncoveredPath, weaponsHeld, weaponsNeeded } from '../frontback/rules.ts'
import { gateSigns, hand, handMoving, iceAge, mendOrder, palette, partId, placing, topBar, type GateSign, type MendRow, type PartId, type Part, type TopBar } from '../frontback/view.ts'
import { NO_WHY } from './refusals.ts'
import { BOWL_MOVE, BUTTON, FIRST_LINE, LETTER, LOST_AT_CUT, LOST_LINE, NEED_LINE, PART_NAME, SHUT_TICKET, SAVE_LAST, TOWER_MOVE, TOWER_SEES, TOWER_TURN,WEAPONS_TICKET, animalName, nearMissNeeds, ticketOf } from './fbWords.ts'
import * as exact from '../geom/exactMath.ts'

/** `said`: which of the two plates he has chosen himself (serves.ts Choice). How it goes down is found out for each place it is held over (heldThere). */
interface HeldServed extends Served { readonly said?: 'first' | 'back'; /** The page's hand (serves.ts `plain`). Absent: a scripted player's. */ readonly hand?: true }
/** What the player holds: a part from the palette, or a standing pen or building lifted to move. */
export type Held =
  | ({ readonly kind: 'part'; readonly part: Part } & HeldServed)
  | ({ readonly kind: 'moving'; readonly id: number } & HeldServed)
  /** The Ice Age project's next part, to stake (04 8.3). */
  | { readonly kind: 'stake' }

export interface FbUi {
  readonly held: Held | null
  readonly turn: Turn
  /** The cell under the pointer. */
  readonly hover: number | null
  /** The animal the Guests window names (whyGuests.ts nextAnimal): the line that says an animal would bring more guests names that one too, and not the one it has fewest of. */
  readonly next?: () => SpeciesId | undefined
}

export const FB_IDLE: FbUi = { held: null, turn: 'south', hover: null }

export interface PaletteTile {
  readonly id: PartId
  readonly part: Part
  readonly name: string
  readonly priceM: number
  /** The cash covers the part's own price (its path and lane come on top, shown in the hand). */
  readonly affordable: boolean
  /** Its own price while it goes for less (park.ts Sale), or null. */
  readonly fullM: number | null
  /** The advisor's need points at this tile, or it goes for less than its price. */
  readonly hinted: boolean
}

export interface HandFrame {
  readonly corner: number
  readonly side: number
  readonly turn: Turn
  readonly held: Held
  readonly preview: Preview
  /** The ways it could be served there (wayPlates.ts). */
  readonly choice?: Choice | null
}

/** Whether something the hand says of its click turns on money that has come or gone since the park was read, with `readM` in it: a price of it lies between the two. */
export function outOfDate(hand: Pick<HandFrame, 'preview' | 'choice'> | null, readM: number, cashM: number): boolean {
  if (!hand) return false
  const { preview: pr, choice } = hand, can = (purseM: number) => (m: number): boolean => m <= purseM + 1e-9
  const all = [pr.ok ? pr.priceM : pr.refusal.code === 'cash' ? pr.refusal.priceM : null, choice?.first?.costs.priceM, choice?.back?.costs.priceM].filter((m) => typeof m === 'number')
  return all.some((m) => can(readM)(m) !== can(cashM)(m))
}

export interface FbFrame {
  readonly bar: TopBar
  readonly party: PartyId
  readonly letter: { readonly from: string; readonly says: string; readonly guests: number; readonly byDay: number }
  readonly palette: readonly PaletteTile[]
  readonly signs: readonly GateSign[]
  readonly hand: HandFrame | null
  readonly need: Need
  /** The advisor's one line. */
  readonly line: string
  /** The pen the need is about, if any (it is marked on the plan). */
  readonly needPen: number | null
  /**
   * Where the advisor's click would put the part it names, while that part is in hand: its cells, so the
   * plan can show one good spot (04 10: the advisor names a need some click can meet now, with that click).
   */
  readonly suggested: readonly number[]
  /** Round twenty-three: the move the advisor names for a tower, drawn on the plan while nothing is in hand; null otherwise. */
  readonly towerMove: TowerMovePicture | null
  /** The last open column of the site: the round's parcel (04 5); the ground beyond waits for a later round. */
  readonly parcelMaxX: number
  /** The Ice Age project's tile while a part is left to stake (04 8: never how many; nothing counts down). */
  readonly stake: StakeTile | null
  /** R136: each broken pen's turn to mend, its price now, or the need that keeps it from mending (the core's mendOrder). */
  readonly mends: readonly MendRow[]
  /** R148: the threat meter's reading, 0 to 1 (the core's threatOf); null before the first pen. It decides nothing. */
  readonly threat: number | null
}

export interface StakeTile {
  readonly side: number
  readonly priceM: number
  readonly affordable: boolean
  /** Nothing is staked yet: the project has just opened, and its letter's sentence is the advisor's. */
  readonly first: boolean
  /** No next part fits beside the staked ground: the tile is shut and the advisor says why. */
  readonly noRoom: boolean
}

/**
 * Round twenty-three, stranger Y (whole-y, 042): what a held thing costs to place, and whether the cash pays it. A
 * part from the palette its tile's price; a lifted pen the move's; the Ice Age's part its stake. The keeper-yard tool
 * stayed in hand once the money ran out, and the advisor blamed the land ("No room for a keeper yard on our land").
 */
export function heldPriceM(park: FbPark, held: Held): number {
  if (held.kind === 'moving') return MOVE.priceM
  if (held.kind === 'stake') return ICE_AGE.stakeM
  const id = partId(held.part)
  return palette(park).find((e) => e.id === id)?.priceM ?? 0
}
export const heldPaid = (park: FbPark, held: Held): boolean => heldPriceM(park, held) <= park.cashM + 1e-9

/** An animal in hand the park already has: which of its kind it would be and its share of the first's draw (NOVELTY); null otherwise. */
export function repeatKind(park: FbPark, held: Held | null): { readonly species: SpeciesId; readonly nth: number; readonly share: number } | null {
  if (held?.kind !== 'part' || held.part.type !== 'pen') return null
  const species = held.part.species
  const nth = park.pens.filter((p) => p.species === species).length + 1
  return nth < 2 ? null : { species, nth, share: NOVELTY[Math.min(nth, NOVELTY.length) - 1]! }
}

/**
 * A click with a part in hand that the core refuses, on a pen: the pen whose card it opens, the part put down.
 * Round twenty-three (stranger Y): with a keeper yard in hand the advisor said "Click a pen to move it." and a click
 * on a pen did nothing; only Escape freed the hand. `action`: the click at the ghost drawn, or null when none is drawn. Null where the click builds, or is on no pen.
 */
export function penClickedThrough(park: FbPark, held: Held, action: Action | null, cell: number): number | null {
  if (held.kind !== 'part' || (action !== null && act(park, action).ok)) return null
  const owner = park.owner[cell] ?? -1
  return park.pens.some((p) => p.id === owner) ? owner : null
}

/** The click a held thing makes at `corner`. */
export function heldAction(held: Held, corner: number, turn: Turn): Action {
  if (held.kind === 'stake') return { type: 'stake', corner }
  const way = held.way ? { way: held.way } : {}, round = { ...(held.round ? { round: true as const } : {}), ...(held.unled ? { unled: true as const } : {}) }
  if (held.kind === 'moving') return { type: 'move', id: held.id, corner, turn, ...way, ...round }
  const act = placing(held.part, corner, turn)
  return act.type === 'pen' ? { ...act, ...way, ...round } : act.type === 'building' ? { ...act, ...way } : act
}
/** Whether there are two ways to serve it, once keepers come: a pen's, or a house's to the others. */
const isServed = (park: FbPark, held: Held): held is Exclude<Held, { readonly kind: 'stake' }> => TUNNELS.offered && held.kind !== 'stake' && held.way === undefined && hasKeepers(park) && (held.kind === 'moving' || held.part.type === 'pen' || held.part.type === 'building')
/** The ways to try it by where only the ground is asked: over a staff path, and from below, which needs nothing free behind it. */
const eitherWay = (park: FbPark, held: Held): readonly Held[] => (isServed(park, held) ? [{ ...held, way: 'back' }, { ...held, way: 'tunnel' }] : [held])
/** What it would do there, over a staff path or, where none can be laid, from below: for whoever tries many places and asks what pays of none. */
export function heldPlain(park: FbPark, held: Held, corner: number, turn: Turn): Preview {
  const [first, other] = eitherWay(park, held), preview = previewOf(park, heldAction(first!, corner, turn)), then = preview.ok || !other ? preview : previewOf(park, heldAction(other, corner, turn))
  return then.ok ? then : preview
}
export interface There { readonly held: Held; readonly preview: Preview; /** What there is to choose from; null where there is nothing. */ readonly choice: Choice | null }
const theres = new WeakMap<FbPark, { readonly key: string; readonly there: There }>()
/** What is held as it goes down there: as he chose, or as is usual there (serves.ts). Asked again and again of one place. */
export function heldThere(park: FbPark, held: Held, corner: number, turn: Turn): There {
  const plain = (as: Held, choice: Choice | null): There => ({ held: as, preview: previewOf(park, heldAction(as, corner, turn)), choice })
  if (!isServed(park, held)) return plain(held, null)
  const key = `${JSON.stringify(held)}:${corner}:${turn}`, had = theres.get(park)
  if (had?.key === key) return had.there
  const id = held.kind === 'moving' ? held.id : park.nextId, choice = choiceOf(held.kind === 'moving' ? penById(park, id) !== undefined : held.part.type === 'pen', (s) => costsIn(park, heldAction({ ...held, ...s }, corner, turn), id), held.hand === true)
  const there = plain({ ...held, ...servedBy(taken(choice, held.said, park.cashM) ?? { way: 'back' }) }, choice)
  theres.set(park, { key, there })
  return there
}
/** How keepers would come to what is held. */
export const heldWay = (park: FbPark, held: Held): StaffWay =>
  held.kind === 'stake' ? 'back' : held.way ?? (held.kind === 'moving' && (penById(park, held.id) ?? park.buildings.find((b) => b.id === held.id))?.tunnel ? 'tunnel' : 'back')

/**
 * The project's tile, from the core's own view of it: before the cut, and after it to the last part (R138:
 * the Ice Age goes on in the morning and the open park). `noRoom`: a part is asked and none fits beside the
 * staked ground (core, round eight: exposed after the bell); the tile is shut and says why (stranger L: the
 * Mammoth ground "refused without a word"; 04 9: "never refused a click without the reason on screen").
 */
export function stakeTile(park: FbPark): StakeTile | null {
  const p = iceAge(park)
  if (!p.open || p.next === null || p.nightAhead || p.closed) return null
  const noRoom = p.corners.length === 0
  return { side: p.next, priceM: ICE_AGE.stakeM, affordable: !noRoom && ICE_AGE.stakeM <= park.cashM + 1e-9, first: p.staked === 0, noRoom }
}

/**
 * The palette a round shows: only what the round has brought in (04 5). Animals behind wire (the Act's
 * fences are the licence's), then the buildings the round has opened.
 */
export function shownPalette(park: FbPark, need: Need, click: Action | null = null): PaletteTile[] {
  const named = (need.kind === 'animal' && click?.type !== 'move') || need.kind === 'save' || need.kind === 'no-room' ? need.species : null
  // The building the need asks for: a yard for a hungry pen (unless no yard can reach it and the pen is to be
  // moved: stranger R and Marrow), the part a section of the Act wants.
  const wanted = need.kind === 'bowl' ? (click?.type === 'move' ? null : 'yard') : need.kind === 'section' ? SECTION_PART[need.section] : null
  return palette(park)
    .filter((e) => e.ready && (e.part.type === 'pen' ? e.part.fence === fenceShown(park, e.part.species) : SHOWN_BUILDINGS.includes(e.part.kind)))
    .map((e) => {
      const fullM = e.part.type === 'pen' && park.sale?.species === e.part.species ? FB_SPECIES[e.part.species].priceM : null
      return {
        id: e.id,
        part: e.part,
        name: e.part.type === 'pen' ? animalName(e.part.species) : PART_NAME[e.part.kind],
        priceM: e.priceM,
        affordable: e.priceM <= park.cashM + 1e-9,
        fullM,
        hinted: fullM !== null || (e.part.type === 'pen' ? e.part.species === named && need.kind === 'animal' : e.part.kind === wanted),
      }
    })
}

/**
 * The one fence the palette offers each animal: wire, and for a large predator once s.9 is in force the
 * cheaper of the two it allows, electric (04 6: "half the price, and no moat hiding the animal").
 */
export const fenceShown = (park: FbPark, s: SpeciesId): 'wire' | 'electric' => (FB_SPECIES[s].large && park.round >= SECTIONS.s9.round ? 'electric' : 'wire')

/**
 * The sections of the Act a letter brings in with the park's round, as the letter shows them. s.9 is left off:
 * nothing can ever ask for it. The only large predator comes in s.9's own round, and the palette offers it behind
 * the electric fence s.9 allows (fenceShown), so no pen can breach it (stranger R: "After the T. rex, nothing ever
 * asked for s.9's electric fence or moat"). The rule stays in the core's Act; the letter says only what can be asked.
 */
export const sectionsOpening = (park: FbPark): SectionId[] =>
  (Object.keys(SECTIONS) as SectionId[]).filter((s) => SECTIONS[s].round === park.round && s !== 's9')

/** The buildings the palette offers once their round opens: keeper yards (Series A), then the Act's (the licence). */
const SHOWN_BUILDINGS: readonly string[] = ['yard', 'station', 'control', 'shelter']

/** The part each section of the Act asks for, so the palette lights it while the advisor reads the section. */
export const SECTION_PART: Readonly<Record<SectionId, 'control' | 'station' | 'shelter' | null>> = { s4: 'control', s7: 'station', s9: null, s11: null, s14: 'shelter' }

/** The moments the owner's three advisor lines are about (R118 (5)); the words stay in src/core/data/advisor.ts. */
export type OwnerMoment = 'clone' | 'expect' | 'underwhelmed' | 'tower'

/**
 * The owner's moment a change of the park brings, the latest first: the first tyrannosaurus put in its pen
 * ("Underwhelmed?", a beat after it arrives; the owner: "there has to be a scene where you get like a T-Rex
 * and the game asks you"); the first hunters on sale ("Personally I recommend..."); the animals the lab
 * can make opened for the first time, before the first pen (the cloning line). `before` is the park the
 * screen drew until now, null on its first frame: a moment is an arrival, so a screen opened on a park
 * where the tyrannosaurus already stands (a reload, the morning after) says none of it (stranger L: the
 * line came on a click on a dilophosaurus in compact's morning). The screen says each once.
 */
export function ownerMoment(park: FbPark, before: FbPark | null): OwnerMoment | null {
  const rex = (p: FbPark) => p.pens.some((x) => x.species === 'tyrannosaurus')
  if (rex(park) && before !== null && !rex(before)) return 'underwhelmed'
  // R148: the core's moment, the first pen placed near another where towers are open (park.nearSpot turns from null).
  const near = (p: FbPark) => typeof p.nearSpot === 'number'
  if (near(park) && before !== null && !near(before)) return 'tower'
  if (rex(park)) return null
  const hunters = (p: FbPark) => palette(p).some((e) => e.ready && e.part.type === 'pen' && FB_SPECIES[e.part.species].tags.includes('hunter'))
  if (hunters(park)) return before !== null && !hunters(before) ? 'expect' : null
  if (park.round === 0 && park.pens.length === 0) return 'clone'
  return null
}

/**
 * Whether the time for one of them is past, read or not: the first is of the moment before there is an animal. It had stood there from the first picture, he took an animal in hand, and with that set down
 * the same line came back word for word (a 11 of the fourth jobs, 2026-12-30).
 */
export const momentPast = (moment: OwnerMoment, park: Pick<FbPark, 'pens'>): boolean => moment === 'clone' && park.pens.length > 0

/** The square a held part covers, centred on the pointer's cell. */
export function sideOfHeld(park: FbPark, held: Held): number {
  if (held.kind === 'part') return held.part.type === 'pen' ? sideOf(held.part.species) : 2
  if (held.kind === 'stake') return nextPart(park) ?? ICE_AGE.parts[0]!
  const pen = penById(park, held.id)
  return pen ? sideOf(pen) : 2
}

export function cornerAt(cell: number, side: number): number {
  const half = side >> 1
  const x = Math.min(W - side, Math.max(0, xOf(cell) - half))
  const y = Math.min(H - side, Math.max(0, yOf(cell) - half))
  return cellOf(x, y)
}

/**
 * Where the held thing goes with the pointer on `cell`. The Ice Age's part goes to the corner nearest the
 * pointer where it may be staked (R142 (1): "placing one is never a hunt"; round sixteen, frames 15 and 19:
 * by the site's edge the ghost stood red in one place as the pointer moved), and where it stands when none is.
 * Any other part goes to the nearest corner where it fits within FB_VIEW.snapCells of the pointer's
 * (round seventeen's play: a diplodocus and two keeper yards took eight tries each across LANE HERE, PATH
 * HERE, NEEDS CLEAR LAND and NOT OURS YET on a crowded Series A), else stays under the pointer to show why.
 */
export function heldCorner(park: FbPark, held: Held, cell: number, turn: Turn): number {
  const corner = cornerAt(cell, sideOfHeld(park, held))
  if (held.kind === 'stake') return nearestOf(iceAge(park).corners, corner) ?? corner
  // Off our land the ghost stays under the pointer and says so (stranger N: it "snaps back to its old spot with no label").
  if (!inParcel(park, cell)) return corner
  const fits = fitCorners(park, held, turn)
  if (fits.includes(corner)) return corner
  const near = nearestOf(fits, corner)
  return near !== null && Math.max(Math.abs(xOf(near) - xOf(corner)), Math.abs(yOf(near) - yOf(corner))) <= FB_VIEW.snapCells ? near : corner
}

const fitting = new WeakMap<FbPark, Map<string, readonly number[]>>()
/** The corners where the held thing fits as the hand is turned, once per park, held thing and turn. */
export function fitCorners(park: FbPark, held: Held, turn: Turn): readonly number[] {
  let byKey = fitting.get(park)
  if (!byKey) fitting.set(park, (byKey = new Map()))
  const key = `${JSON.stringify(held)}:${turn}`
  let out = byKey.get(key)
  if (!out) {
    const side = sideOfHeld(park, held), ways = eitherWay(park, held)
    const found: number[] = []
    for (let corner = 0; corner < W * H; corner++) {
      if (xOf(corner) > W - side || yOf(corner) > H - side) continue
      if (ways.some((h) => act(park, heldAction(h, corner, turn)).ok)) found.push(corner)
    }
    byKey.set(key, (out = found))
  }
  return out
}

const rich = new WeakMap<FbPark, FbPark>()
/**
 * The held part fits nowhere only because the path and the lane it would lay cost more than the cash left: with money
 * there is ground for it, some way round (whole-4, 2026-12-22, with $6.2M and a $6.0M gallimimus in hand: "No room for a
 * gallimimus on our land. Half the map is empty grass").
 */
export function shortOfCash(park: FbPark, held: Held): boolean {
  let of = rich.get(park)
  if (!of) rich.set(park, (of = { ...park, cashM: 1e6 }))
  const plenty = of
  return TURNS.every((t) => fitCorners(park, held, t).length === 0) && TURNS.some((t) => fitCorners(plenty, held, t).length > 0)
}

/** The corner of `corners` nearest `to`, or null when there is none. */
export function nearestOf(corners: readonly number[], to: number): number | null {
  let best: number | null = null, bestD = Infinity
  for (const c of corners) {
    const d = exact.hypot2(xOf(c) - xOf(to), yOf(c) - yOf(to))
    if (d < bestD) { bestD = d; best = c }
  }
  return best
}

/**
 * Every cell the held part covers at some corner where it fits, turned as the hand is turned: the
 * ground the screen lights while a part is held, so the player sees where it goes before trying
 * spots one by one (round twelve, the coordinator's hand play: TAKEN and NOT OURS YET four times running).
 */
export function fitsOf(park: FbPark, held: Held, turn: Turn): readonly number[] {
  const side = sideOfHeld(park, held)
  const cells = new Set<number>()
  for (const corner of fitCorners(park, held, turn)) for (const c of squareCells(corner, side) ?? []) cells.add(c)
  return [...cells]
}

/**
 * `fitsOf` and `fitsTurned` worked out once per park, held thing and turn, for a screen that asks each
 * frame. Keyed by the held thing itself: keyed by its palette id, a lifted pen and the Ice Age's stake
 * shared one key, and the stake took the empty ground of a pen the cash could not move (stranger L: "No
 * room for a mammoth ground on our land" with room beside the stakes, after Marrow was lifted and put back).
 */
export function fitsKept(): { fits(park: FbPark, held: Held, turn: Turn): readonly number[]; turned(park: FbPark, held: Held, turn: Turn): boolean } {
  let fits: { park: FbPark; key: string; cells: readonly number[] } | null = null
  let turned: { park: FbPark; key: string; fits: boolean } | null = null
  const keyOf = (held: Held, turn: Turn) => `${JSON.stringify(held)}:${turn}`
  return {
    fits(park, held, turn) {
      const key = keyOf(held, turn)
      if (fits?.park !== park || fits.key !== key) fits = { park, key, cells: fitsOf(park, held, turn) }
      return fits.cells
    },
    turned(park, held, turn) {
      const key = keyOf(held, turn)
      if (turned?.park !== park || turned.key !== key) turned = { park, key, fits: fitsTurned(park, held, turn) }
      return turned.fits
    },
  }
}

/**
 * Whether the held part, fitting nowhere as the hand is turned, fits somewhere turned another way: the
 * advisor then says to press R, not that there is no room (stranger I, 227, 261, 266).
 */
export function fitsTurned(park: FbPark, held: Held, turn: Turn): boolean {
  return TURNS.some((t) => t !== turn && fitsOf(park, held, t).length > 0)
}

/** What the held part would do at the pointer: the core's hand. */
export function handFrame(park: FbPark, ui: FbUi): HandFrame | null {
  if (!ui.held || ui.hover === null) return null
  const side = sideOfHeld(park, ui.held)
  const corner = heldCorner(park, ui.held, ui.hover, ui.turn)
  return { corner, side, turn: ui.turn, ...heldThere(park, ui.held, corner, ui.turn) }
}

export function fbFrame(park: FbPark, ui: FbUi): FbFrame {
  // On the day late the strip asks what that day needs, not the round's number (stranger Y: the bar said 440 while 396
  // was what counted, against the stamp's "Tomorrow 396 will do").
  const asked = topBar(park)
  const bar = park.late ? { ...asked, demand: nearMissNeeds(asked.demand) } : asked
  const says = screenAdvice(park), next = says.need.kind === 'animal' && !says.need.scene ? ui.next?.() : undefined
  const a: Omit<Advice, 'project'> = next ? { need: { kind: 'animal', species: next }, click: null } : says
  const signs = gateSigns(park)
  const nameOf = (pen: number) => signs.find((s) => s.pen === pen)?.name ?? ''
  const round = ROUNDS[Math.min(park.round, ROUNDS.length - 1)]!
  const click = a.click
  // Round twenty-three: a pen the advisor says to move is the pen its need is about.
  const towerMove = a.need.kind === 'animal' && click?.type === 'move' ? click : null
  const needPen = a.need.kind === 'bowl' || a.need.kind === 'eye' || a.need.kind === 'path' || a.need.kind === 'mend' || a.need.kind === 'tower' ? a.need.pen : towerMove ? towerMove.id : null
  const heldPart = ui.held?.kind === 'part' ? ui.held.part : null
  const same = click && heldPart && (click.type === 'pen' ? heldPart.type === 'pen' && heldPart.species === click.species : click.type === 'building' && heldPart.type === 'building' && heldPart.kind === click.kind)
  const movingNamed = towerMove && ui.held?.kind === 'moving' && ui.held.id === towerMove.id ? penById(park, towerMove.id) : undefined
  const suggested = same && (click.type === 'pen' || click.type === 'building') ? (squareCells(click.corner, click.type === 'pen' ? sideOf(click.species) : BUILDING_SIDE) ?? [])
    : movingNamed && towerMove ? (squareCells(towerMove.corner, sideOf(movingNamed)) ?? []) : []
  return {
    bar,
    party: round.partyId,
    letter: { ...LETTER[round.partyId], guests: round.guests, byDay: park.deadline },
    palette: shownPalette(park, a.need, a.click),
    signs,
    hand: handFrame(park, ui),
    need: a.need,
    line: a.need.kind === 'bowl' && a.click?.type === 'move' ? BOWL_MOVE(nameOf(a.need.pen))
      : towerMove && a.need.kind === 'animal' && a.need.scene ? (towerMove.corner === penById(park, towerMove.id)?.corner ? TOWER_TURN : TOWER_MOVE)(nameOf(towerMove.id), a.need.scene.tag)
      // Stranger Y (047): "Save up: run a day" on the round's last day, with nothing left to buy in before its verdict.
      : a.need.kind === 'save' && park.day + 1 >= park.deadline ? SAVE_LAST
      : a.need.kind === 'animal' && !park.pens.length ? FIRST_LINE.animal(a.need.species)
      : NEED_LINE[a.need.kind](a.need, nameOf),
    needPen,
    suggested,
    towerMove: towerMove && a.need.kind === 'animal' && a.need.scene && !ui.held ? towerMovePicture(park, towerMove, a.need.scene.tag) : null,
    parcelMaxX: maxXOf(park),
    stake: stakeTile(park),
    mends: park.broken.length ? mendOrder(park) : [],
    threat: park.pens.length ? threatOf(park) : null,
  }
}

/**
 * R137: one line for each of the lost, where they stood: the building the night named them at, in the
 * palette's words. The map's sign for them and the night's card say these lines, word for word.
 */
export function lostLines(park: FbPark): string[] {
  return park.fallen.map((f) => {
    const b = buildingById(park, f.building)
    const place = b ? (PART_NAME[b.kind as keyof typeof PART_NAME] ?? b.kind).toLowerCase() : ''
    // R160: one the cut took before the night's first frame was on no card of the night; the morning says when.
    return f.cut ? LOST_AT_CUT(f.name, place) : LOST_LINE(f.name, place)
  })
}

/**
 * R146 (2): what shuts the park, at the place. The first section in force the park breaches, the cells it
 * is about (s.7: the path no station reaches; s.9: the pens of large predators behind wire; s.11: the
 * stations, where an armoury is certified; s.14: the shelter too near the control room; s.4 and a missing
 * shelter have no place yet), and the pen it is said by: the one nearest those cells.
 */
export interface Shut {
  readonly section: SectionId
  readonly cells: readonly number[]
  readonly pen: number | null
}

export function shutOf(park: FbPark): Shut | null {
  const section = breachesOf(park)[0]
  if (section === undefined) return null
  const squares = (corner: number, side: number): readonly number[] => squareCells(corner, side) ?? []
  const cells: readonly number[] =
    section === 's7' ? uncoveredPath(park)
    : section === 's9' ? largePens(park).filter((p) => p.fence === 'wire').flatMap((p) => squares(p.corner, sideOf(p)))
    : section === 's11' ? buildingsOf(park, 'station').flatMap((b) => squares(b.corner, BUILDING_SIDE))
    : section === 's14' ? buildingsOf(park, 'shelter').flatMap((b) => squares(b.corner, BUILDING_SIDE))
    : []
  let pen: number | null = null, best = Infinity
  for (const p of park.pens) for (const c of squares(p.corner, sideOf(p))) for (const d of cells) {
    const gap = exact.hypot2(xOf(c) - xOf(d), yOf(c) - yOf(d))
    if (gap < best) { best = gap; pen = p.id }
  }
  return { section, cells, pen }
}

/**
 * s.11 shut and the weapons out of reach: what the cheapest station's Armoury would cost with the weapons the Act
 * still wants, when that is more than the cash; null when s.11 does not shut the park or the cash covers it.
 */
export function armouryOutOfReachM(park: FbPark): number | null {
  if (!breachesOf(park).includes('s11')) return null
  const weapons = Math.max(0, weaponsNeeded(park) - weaponsHeld(park))
  let best = Infinity
  for (const b of buildingsOf(park, 'station')) {
    const out = act({ ...park, cashM: Infinity }, { type: 'certify', id: b.id, weapons })
    if (out.ok) best = Math.min(best, out.priceM)
  }
  return Number.isFinite(best) && best > park.cashM ? best : null
}

const reaching = new WeakMap<FbPark, Map<string, readonly number[]>>()
/**
 * R146 (2): with a station in hand, the corners where it fits and would reach some of the path no station
 * reaches now: the land that would take it, before a spot is valid (stranger N found the reach "by accident
 * ... ~6 min after the letter"). Empty when the park is not shut by s.7, or when no such corner is ours.
 */
export function stationSpots(park: FbPark, held: Held, turn: Turn): readonly number[] {
  if (held.kind === 'stake') return []
  const kind = held.kind === 'part' ? (held.part.type === 'building' ? held.part.kind : null) : buildingById(park, held.id)?.kind ?? null
  if (kind !== 'station') return []
  let byKey = reaching.get(park)
  if (!byKey) reaching.set(park, (byKey = new Map()))
  const key = `${JSON.stringify(held)}:${turn}`
  let out = byKey.get(key)
  if (!out) {
    const open = uncoveredPath(park)
    const found: number[] = []
    if (open.length > 0) {
      for (const corner of fitCorners(park, held, turn)) {
        const after = act(park, heldAction(held, corner, turn))
        if (!after.ok) continue
        const still = new Set(uncoveredPath(after.park))
        if (open.some((c) => !still.has(c))) found.push(corner)
      }
    }
    byKey.set(key, (out = found))
  }
  return out
}

/** The species' name and its crowd, for a palette tile's title. */
export const tileTitle = (s: SpeciesId): string => `${animalName(s)}: up to ${FB_SPECIES[s].crowd} guests a month`

export { partId }

/**
 * The hand's number and its shut (stranger R, f146): the park's net change in guests a day, every view the click
 * spoils counted in it, and the section of the Act the click would newly shut the park by, said as a shut.
 * Stranger I (205, 269) saw "+24" on a click that shut the park; R saw "-994" (the park's whole count) on one
 * that cost 36 once a station stood. The number is the net change; the shut is its own ticket.
 */
export interface HandGain {
  readonly guests: number
  readonly shuts: SectionId | null
  /** The red ticket the hand shows for `shuts` (SHUT_TICKET; s.11's counts the weapons), or null. */
  readonly ticket: string | null
}

export function shownGain(park: FbPark, pr: Extract<Preview, { ok: true }>): HandGain {
  const before = reading(park).breaches
  const shuts = pr.reading.breaches.find((s) => !before.includes(s)) ?? null
  const ticket = shuts === null ? null : shuts === 's11' ? WEAPONS_TICKET(weaponsHeld(pr.after), weaponsNeeded(pr.after)) : SHUT_TICKET[shuts]
  return { guests: Math.round(pr.guestsDelta), shuts, ticket }
}

/**
 * Every standing pen whose view the click spoils: works brought within its spot's reach. The core's `spoils`
 * names only a third star lost; a pen not yet fed has no third star to lose, and its view is spoiled all the
 * same (stranger R, f146: one red line from Saffron's ghost, and Bramble's and Juniper's views spoiled too).
 */
export function viewsSpoiled(park: FbPark, pr: Extract<Preview, { ok: true }>, moving: number | null = null): number[] {
  const before = new Map(reading(park).pens.map((r) => [r.pen.id, new Set(r.spoiledBy)]))
  const out = new Set(pr.spoils)
  for (const r of pr.reading.pens) {
    const was = before.get(r.pen.id)
    if (was && r.pen.id !== moving && r.spoiledBy.some((c) => !was.has(c))) out.add(r.pen.id)
  }
  return [...out].sort((a, b) => a - b)
}

/**
 * R138: the open park's first line is the project's until a part is marked or a day runs: `at` is the open park's
 * day and parts staked when the screen first drew it. One function for the screen and the words lane's eye.
 */
export const openFirst = (park: FbPark, at: { readonly day: number; readonly staked: number } | null): boolean =>
  at !== null && at.day === park.day && at.staked === park.plots.length

/** R148: what a pen's card says of its platform: what its tower sees, and the upgrade on offer with its price. */
export interface TowerCard {
  /** What its tower sees (TOWER_SEES); null for a plain platform. */
  readonly sees: string | null
  /** The pen whose tower counts two of the same animals, so that each draws less; null when none does. */
  readonly sharedWith: string | null
  /** The upgrade the rules would take now (a tower, or its second tier), with its price; null when none would. */
  readonly offer: { readonly label: string; readonly priceM: number; readonly affordable: boolean } | null
}

/** R148: the land for sale as its sign shows it: where it lies, its price, and the three words a click gets if refused. */
export interface SaleSign {
  readonly x: number
  readonly columns: number
  readonly priceM: number
  readonly refused: string | null
}

export function saleSign(park: FbPark): SaleSign | null {
  const offer = plotOnOffer(park)
  if (!offer) return null
  const out = act(park, { type: 'land' })
  return { x: offer.x, columns: offer.columns, priceM: offer.priceM, refused: out.ok ? null : ticketOf(out.refusal) || NO_WHY.landYet }
}

/** The tower row of pen `id`'s card, read from the core's towers and its preview of the upgrade (act 'tower'). */
export function towerCard(park: FbPark, id: number): TowerCard {
  const pen = penById(park, id)
  if (!pen || openTo(park) < TOWER.round) return { sees: null, sharedWith: null, offer: null }
  const towers = reading(park).towers
  const t = towers.find((x) => x.pen === id)
  const name = (penId: number) => penById(park, penId)?.name ?? ''
  const other = t?.shared ? towers.find((x) => x !== t && x.tag !== null && x.animals.filter((a) => t.animals.includes(a)).length >= TOWER.sharedAnimals) : undefined
  const sharedWith = other ? name(other.pen) : null
  const sees = t ? TOWER_SEES({ tag: t.tag, animals: t.animals.map(name), sharedWith }) : null
  const tier = pen.tower === 5 ? null : pen.tower === 3 ? 1 : 0
  // Taken by the rules but for the money: offered, and shut until it can be paid.
  const out = tier === null ? null : act(park, { type: 'tower', id })
  const takes = out !== null && (out.ok || out.refusal.code === 'cash')
  const offer = tier !== null && takes ? { label: tier === 0 ? BUTTON.tower : BUTTON.towerAgain, priceM: TOWER.priceM[tier], affordable: out!.ok } : null
  // What a plain platform is short of is told with the tower in the hand (towerHand.ts), and no longer on its animal's card.
  return { sees, sharedWith, offer }
}

/**
 * The themes a viewing tower can have, those a guest names first at the front: the marks that three kinds of animal bear. Two are colossal, so a tower that lacked "one more" of them lacked it for good (2026-12-28).
 */
export const THEMES: readonly Tag[] = (['grazer', 'hunter', 'large', 'cretaceous', 'jurassic', 'colossal'] as const).filter((t) => Object.values(FB_SPECIES).filter((s) => s.tags.includes(t)).length >= SCENE_SPECIES)

/** Round twenty: the mark plain platform `pen` sees most kinds of, and how many; null when it already sees three. */
export function towerShort(park: FbPark, pen: FbPen): { tag: Tag; have: number } | null {
  const front = penEnds(pen).front
  if (front < 0) return null
  const best = THEMES.map((tag) => ({ tag, have: sceneCount(park, front, tag) })).reduce((a, b) => (b.have > a.have ? b : a))
  return best.have >= SCENE_SPECIES ? null : best
}

/** Round twenty-one: a corner where the held pen, placed, lets a platform become a themed tower, and that tower's mark. */
export interface TowerSpot {
  readonly corner: number
  readonly tag: Tag
  /** Whose platform; null: the held pen's own. */
  readonly pen: number | null
  /** Guests a day more with the pen there and its tower built. */
  readonly gain: number
}
/** Guests a day more once the pen stands as `pr` has it and the platform of `pen` is a tower, whatever the purse holds. */
export function towerGain(park: FbPark, pr: Extract<Preview, { ok: true }>, pen: number): number {
  const built = act({ ...pr.after, cashM: 1e6 }, { type: 'tower', id: pen })
  return built.ok ? Math.round(drawsOf(built.park) - drawsOf(park)) : -Infinity
}

const towering = new WeakMap<FbPark, Map<string, readonly TowerSpot[]>>()

/** The species a held pen is: a pen from the palette, or a standing pen lifted to move; null for anything else. */
const heldSpecies = (park: FbPark, held: Held): SpeciesId | null =>
  held.kind === 'part' ? (held.part.type === 'pen' ? held.part.species : null) : held.kind === 'moving' ? penById(park, held.id)?.species ?? null : null

/**
 * Round twenty-one (step 4, "a tower is found, not hunted"): the corners where the held pen, placed as the hand would
 * place it, lets a platform become a themed tower (towersOpened), with the mark that tower would carry. Only corners
 * whose platform sees a kind short of three, or within a tower's view of a plain platform that does, are tried in
 * full; and only those where the pen and its tower together bring more guests than there are: a second gallimimus that
 * spoiled a view had been asked for, for a tower that did not make up for it. Cached per park, hand and turn, as the fits are.
 */
export function towerSpots(park: FbPark, held: Held, turn: Turn): readonly TowerSpot[] {
  const species = heldSpecies(park, held)
  if (openTo(park) < TOWER.round || species === null) return []
  let byKey = towering.get(park)
  if (!byKey) towering.set(park, (byKey = new Map()))
  const key = `${JSON.stringify(held)}:${turn}`
  const known = byKey.get(key)
  if (known) return known
  const tags = FB_SPECIES[species].tags, scenes = scenesOver(park)
  // Plain platforms a kind short of three of one of the held animal's marks, which it would make three.
  const short = park.pens.flatMap((p) => {
    const front = penEnds(p).front
    if (p.tower || front < 0 || (held.kind === 'moving' && p.id === held.id)) return []
    return tags.some((t) => scenes(front, t) === SCENE_SPECIES - 1 && scenes(front, t, species) === SCENE_SPECIES) ? [front] : []
  })
  const side = sideOf(species)
  const found: TowerSpot[] = []
  for (let corner = 0; corner < W * H; corner++) {
    if (xOf(corner) > W - side || yOf(corner) > H - side) continue
    const front = spotOf(species, corner, turn)
    if (front < 0) continue
    const own = tags.some((t) => scenes(front, t, species) >= SCENE_SPECIES)
    if (!own && !short.some((f) => cheb(f, front) <= TOWER.view[0])) continue
    const pr = held.kind === 'part' && held.part.type === 'pen' ? hand(park, held.part, corner, turn) : held.kind === 'moving' ? handMoving(park, held.id, corner, turn) : null
    if (!pr?.ok) continue
    const opened = towersOpened(park, pr)[0]
    const at = opened === undefined ? undefined : penById(pr.after, opened)
    if (!at) continue
    const tag = THEMES.find((t) => sceneCount(pr.after, penEnds(at).front, t) >= SCENE_SPECIES)
    const gain = tag ? towerGain(park, pr, at.id) : 0
    if (tag && gain > 0) found.push({ corner, tag, pen: at.id === (held.kind === 'moving' ? held.id : park.nextId) ? null : at.id, gain })
  }
  byKey.set(key, found)
  return found
}

/**
 * Round twenty-one: the turn a pen taken in hand is held at. A pen that opens a tower only turned (seeds 7, 11 and 12
 * of 20 at Series B's first build, .audit/r21/towerSeen.ts) is turned to where it opens the most, so its spots are
 * marked at once; otherwise the hand keeps its turn.
 */
export function towerTurn(park: FbPark, held: Held, turn: Turn): Turn {
  if (towerSpots(park, held, turn).length > 0) return turn
  let best = turn, most = 0
  for (const t of TURNS) {
    const n = t === turn ? 0 : towerSpots(park, held, t).length
    if (n > most) [best, most] = [t, n]
  }
  return best
}

/**
 * Round twenty-three (step 1): how this park can make a themed tower now, the first that holds: a platform the rules
 * upgrade; the cheapest pen from the palette that opens one where it is placed; a pen of the park's own moved
 * ($1M, 04 3.9) to where it opens one. Null when none can (the letter then does not ask for one). `paid`: the cash
 * pays for the pen or the move (a tower's own price is the advisor's next click). Cached per park.
 */
export type TowerWay =
  | { readonly kind: 'upgrade'; readonly pen: number }
  | { readonly kind: 'pen'; readonly part: Extract<Part, { type: 'pen' }>; readonly corner: number; readonly turn: Turn; readonly tag: Tag; readonly paid: boolean }
  | { readonly kind: 'move'; readonly id: number; readonly corner: number; readonly turn: Turn; readonly tag: Tag; readonly paid: boolean }

/** He has named it, painted it, or dressed its pen, or cut it in stone. */
export const isHisOwn = (park: Pick<FbPark, 'attention' | 'decor'>, p: FbPen): boolean =>
  p.named === true || p.coat !== undefined || isDressed(p) || (park.attention[p.id]?.painted ?? 0) > 0 || (park.decor?.some((d) => d.of?.pen === p.id) ?? false)

const towerWays = new WeakMap<FbPark, TowerWay | null>()
export function towerWay(park: FbPark): TowerWay | null {
  if (openTo(park) < TOWER.round) return null
  if (towerWays.has(park)) return towerWays.get(park)!
  const way = findTowerWay(park)
  towerWays.set(park, way)
  return way
}

/** A tower could be had only by moving one he has made his own. */
export const towerAsksOwn = (park: FbPark): boolean => openTo(park) >= TOWER.round && towerWay(park) === null && findTowerWay(park, false) !== null
/** On the island somebody asks for one by name, and every pen goes with all he made of it: any that would do, one he has made his own last. */
export const towerWayAny = (park: FbPark): TowerWay | null => towerWay(park) ?? (openTo(park) < TOWER.round ? null : findTowerWay(park, false))
function findTowerWay(park: FbPark, spares = true): TowerWay | null {
  const up = park.pens.find((p) => !p.tower && act(park, { type: 'tower', id: p.id }).ok)
  if (up) return { kind: 'upgrade', pen: up.id }
  let pen: Extract<TowerWay, { kind: 'pen' }> | null = null
  let penPriceM = Infinity
  for (const e of palette(park)) {
    const part = e.part
    if (part.type !== 'pen' || !e.ready || part.fence !== fenceShown(park, part.species)) continue
    // The cheapest the cash pays for first, then the cheapest of all.
    const paid = e.priceM <= park.cashM + 1e-9
    if (pen && (pen.paid && !paid || (pen.paid === paid && e.priceM >= penPriceM))) continue
    // Where it brings most.
    const spot = TURNS.flatMap((turn) => towerSpots(park, { kind: 'part', part }, turn).map((s) => ({ ...s, turn }))).sort((a, b) => b.gain - a.gain)[0]
    if (spot) {
      pen = { kind: 'pen', part, corner: spot.corner, turn: spot.turn, tag: spot.tag, paid }
      penPriceM = e.priceM
    }
  }
  if (pen?.paid) return pen
  for (const p of park.pens) {
    // One he has made his own stays where he has it: nobody asks him to undo that for a tower (day-4, D118).
    if (spares && isHisOwn(park, p)) continue
    for (const turn of TURNS) {
      const spot = towerSpots(park, { kind: 'moving', id: p.id }, turn)[0]
      if (spot) return { kind: 'move', id: p.id, corner: spot.corner, turn, tag: spot.tag, paid: handMoving(park, p.id, spot.corner, turn).ok }
    }
  }
  return pen
}

/**
 * Round twenty-one (step 4), twenty-three (step 1): while the investors' letter asks for a tower and none stands, the
 * advisor names the way to one (towerWay): a pen that opens one (the cheapest the cash pays for), not another animal
 * elsewhere (round twenty's seed 9: "Velociraptors to scare the kids" while the player hunted a tower); or, where no new
 * pen does, a pen of the park's own to move (round twenty-two: 7 parks of 20 at the letter could make one only so). The
 * core's own need stands otherwise, and whenever it already names a tower or a pack.
 */
function investorsAdvice(park: FbPark, a: Omit<Advice, 'project'>): Omit<Advice, 'project'> {
  if (openTo(park) !== TOWER.round || a.need.kind !== 'animal' || a.need.scene || reading(park).towers.length > 0) return a
  const way = towerWay(park)
  if (!way || way.kind === 'upgrade' || !way.paid) return a
  const species = way.kind === 'pen' ? way.part.species : penById(park, way.id)!.species
  const need: Need = { kind: 'animal', species, scene: { tag: way.tag, have: SCENE_SPECIES, need: SCENE_SPECIES } }
  return { need, click: way.kind === 'pen' ? placing(way.part, way.corner, way.turn) : { type: 'move', id: way.id, corner: way.corner, turn: way.turn } }
}


/**
 * Round twenty-three (step 1): the picture of a move the advisor names for a tower ("the pen lifted and the platform's
 * two marks seen completing"): the pen's cells where it stands, its cells where the move puts it, the platform that
 * becomes a tower there, and the platforms of the pens of its mark it already sees (the moved pen makes them three).
 */
export interface TowerMovePicture {
  readonly from: readonly number[]
  readonly to: readonly number[]
  readonly tower: number
  readonly seen: readonly number[]
  readonly tag: Tag
  /** The pen stays where it stands and is turned (its platform to the other side). */
  readonly turnOnly: boolean
  /** The pen's square, in cells: its corner's column and row and its side, where it stands and where the move puts it. */
  readonly square: { readonly side: number; readonly from: { readonly x: number; readonly y: number }; readonly to: { readonly x: number; readonly y: number } }
  /** Round twenty-four: the cell outside the pen's gate where it stands, and where the move turns it to (a turn's picture runs round the pen from one to the other). */
  readonly gates: { readonly from: number; readonly to: number }
}

export function towerMovePicture(park: FbPark, click: Extract<Action, { type: 'move' }>, tag: Tag): TowerMovePicture | null {
  const pen = penById(park, click.id)
  if (!pen) return null
  const pr = handMoving(park, click.id, click.corner, click.turn)
  if (!pr.ok) return null
  const opened = towersOpened(park, pr)[0]
  const at = opened === undefined ? undefined : penById(pr.after, opened)
  if (!at) return null
  const tower = penEnds(at).front
  const seen = pr.after.pens
    .filter((p) => p.id !== click.id && p.id !== at.id && FB_SPECIES[p.species].tags.includes(tag) && penEnds(p).front >= 0 && cheb(penEnds(p).front, tower) <= TOWER.view[0])
    .map((p) => penEnds(p).front)
  const side = sideOf(pen)
  return {
    from: squareCells(pen.corner, side) ?? [],
    to: squareCells(click.corner, side) ?? [],
    tower,
    seen,
    tag,
    turnOnly: click.corner === pen.corner,
    square: { side, from: { x: xOf(pen.corner), y: yOf(pen.corner) }, to: { x: xOf(click.corner), y: yOf(click.corner) } },
    gates: { from: penEnds(pen).front, to: endsOf(click.corner, side, click.turn).front },
  }
}

/**
 * Round twenty-four: the way round a pen's fence, the short way, from the gate's side as it stands to the side a turn
 * puts it on, in cells (the square at `corner` of `side`; `from` and `to` the cells outside each gate). The points are
 * the two gates on the fence and the corners between them.
 */
export function gateRound(corner: { readonly x: number; readonly y: number }, side: number, from: number, to: number): { x: number; y: number }[] {
  const x0 = corner.x, y0 = corner.y, x1 = x0 + side, y1 = y0 + side
  // A gate's point on the fence: the middle of the cell outside it, brought onto the square's edge.
  const onFence = (cell: number) => ({ x: Math.min(x1, Math.max(x0, xOf(cell) + 0.5)), y: Math.min(y1, Math.max(y0, yOf(cell) + 0.5)) })
  // Its distance along the fence, clockwise from the corner (x0, y0): top, right, bottom, left.
  const along = (p: { x: number; y: number }) => (p.y === y0 ? p.x - x0 : p.x === x1 ? side + (p.y - y0) : p.y === y1 ? 2 * side + (x1 - p.x) : 3 * side + (y1 - p.y))
  const at = (t: number) => {
    const u = ((t % (4 * side)) + 4 * side) % (4 * side)
    return u <= side ? { x: x0 + u, y: y0 } : u <= 2 * side ? { x: x1, y: y0 + u - side } : u <= 3 * side ? { x: x1 - (u - 2 * side), y: y1 } : { x: x0, y: y1 - (u - 3 * side) }
  }
  const a = along(onFence(from)), b = along(onFence(to))
  const ahead = (((b - a) % (4 * side)) + 4 * side) % (4 * side)
  const dir = ahead <= 2 * side ? 1 : -1
  const run = dir === 1 ? ahead : 4 * side - ahead
  const points = [at(a)]
  // The corners passed on the way, then the gate it ends at.
  for (let t = side * (dir === 1 ? Math.floor(a / side) + 1 : Math.ceil(a / side) - 1); dir * (t - a) < run; t += dir * side) points.push(at(t))
  points.push(at(a + dir * run))
  return points
}

/** The advice the builder's screen gives: the core's, with the investors' tower (investorsAdvice). The screen's follower reads it. */
export const screenAdvice = (park: FbPark): Omit<Advice, 'project'> => investorsAdvice(park, advice(park))

/**
 * Round twenty: the pens whose platform the held click would let become a tower: the rules take the upgrade after
 * it (but for the money) and did not before. The held pen's own platform counts, by the id it would take.
 */
export function towersOpened(park: FbPark, pr: Extract<Preview, { ok: true }>): number[] {
  if (openTo(park) < TOWER.round) return []
  const takes = (p: FbPark, id: number): boolean => {
    const out = act(p, { type: 'tower', id })
    return out.ok || out.refusal.code === 'cash'
  }
  return pr.after.pens.filter((p) => !p.tower && takes(pr.after, p.id) && !(penById(park, p.id) && takes(park, p.id))).map((p) => p.id)
}
