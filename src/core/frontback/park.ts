/**
 * The builder's new core (notes/design/04-builder-core.md): the park's state and its geometry.
 *
 * A park is a value. Every action in actions.ts copies it, changes the copy and returns it, so a
 * screen, a save and the scripted players can hold any number of parks at once. The typed arrays
 * are part of that value: nothing outside this folder writes to them.
 */
import type { Cause } from '../data/breaks.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { ParkStand, SpeciesId, Terrain } from '../../contract/park.ts'
import { ADVISOR, BRIDGE, BUILDING_SIDE, FB_GROUND, FB_SITE, FB_SPECIES, LAND, ROUNDS, START, type AttentionAct, type BuildingKind, type FenceKind, type GroundUse, type Tag } from '../data/frontBack.ts'
import { penLess, type Genes } from '../data/genes.ts'
import type { CabinKind, LineInk, LineTune } from '../data/gondola.ts'
import type { SceneryKind } from '../data/scenery.ts'
import type { WalkPiece } from '../data/corners.ts'
import type { AnswerKind, CoasterLook } from '../data/coaster.ts'
import { generateTerrain } from '../park/site.ts'
import type { Refusal } from './actions.ts'
import type { GoneTo } from './left.ts'
import type { LineReading } from './line.ts'

export const W = FB_SITE.width
export const H = FB_SITE.height
export const N = W * H

/** The side a pen's front faces (04 3.1: it is turned before it is placed). Its back faces the other way. */
export type Turn = 'north' | 'east' | 'south' | 'west'
export const TURNS: readonly Turn[] = ['north', 'east', 'south', 'west']

/** What stands on a cell. A cell in both the path and the lane is an underpass; a plot is a staked part of the Ice Age (04 8). */
export const KIND = { free: 0, path: 1, lane: 2, under: 3, pen: 4, building: 5, plot: 6 } as const
export type Kind = (typeof KIND)[keyof typeof KIND]
/** A cell no way can cross and no end can stand on: a pen, a building or a staked plot. */
export const isSolid = (k: number): boolean => k === KIND.pen || k === KIND.building || k === KIND.plot

/** How keepers come to a thing: below the ground, or over a back area behind it, on the ground and closed to guests. */
export type StaffWay = 'tunnel' | 'back'

export interface FbPen {
  readonly id: number
  readonly species: SpeciesId
  /** Its keepers come up from below, at a door inside the fence (staffWay.ts). Absent: over a back area, as in every game from before there were tunnels (2026-12-29). */
  readonly tunnel?: true
  /** Top-left cell; the side comes from the species. */
  readonly corner: number
  readonly turn: Turn
  readonly fence: FenceKind
  /** 04 10: every animal has a name on its gate sign. */
  readonly name: string
  /** The player gave the name (a rename); absent for the name the game gave, and in saves from before it. */
  readonly named?: true
  /** R148: its viewing platform (the front) is a themed tower of the first tier (3) or the second (5); absent: a plain platform. It moves with the pen and goes when the pen is sold. */
  readonly tower?: 3 | 5
  /** R150: the coat the player painted it (act 'paint'; the screen's to draw); absent: as it came. */
  readonly coat?: string
  /** What it was born with (R290); absent in the zoo, where nobody has asked: `genesOf` answers for one with none. */
  readonly genes?: Genes
  /** On the island: its number among the kin (areas/state.ts Bred). */
  readonly who?: number
  /** On the island's night: the name of the breed it is one of, for the printed map (areas/night.ts). */
  readonly breed?: string
  /** On the island: it came over from the zoo in a crate. */
  readonly zoo?: true
  /** R301: the pen's own look (act 'dress'; the screen's to draw, no number changes); absent: as pens come. */
  readonly look?: PenLook
  /** On the island (R329): statues of it that came over and have not been stood up yet, each by its look. */
  readonly casts?: readonly Cast[]
  /** The colour the player painted its crate (data/theMove.ts CRATE_WOODS); absent: plain wood. */
  readonly wood?: number
  /** R410: who looks after it, by his place in ROSTER (data/risk.ts); absent: nobody has been asked yet. */
  readonly carer?: number
  /** D316: the day whoever looks after it took it on, and the days the player last gave it a look and a coat, as the ground it stands on counts them; absent: long ago. */
  readonly lately?: { readonly carer?: number; readonly look?: number; readonly coat?: number }
  /** R349: what has happened to it, the oldest first (moments.ts); absent: nothing yet. */
  readonly had?: readonly Had[]
  /** The day of the park on which it came to stand where it stands; absent in saves from before it (2026-12-25). */
  readonly stands?: number
  /** R451: the people it has killed, and in how many separate breaks. The owner, 2026-12-27: "it gains a tag 'Maneater / Maneater x <number of people it's killed>'". */
  readonly killed?: Killed
  /** R389: on the island, it knows him since the night: it comes to its fence and looks at him, longer than the others do. */
  readonly knows?: true
  /** What it was to him in the big night, of `day` as the calendar had it: it was out; it stood before him; he had a loaded gun and fired none of it there; he hit it, and it lives (far-8, D270). */
  readonly thatNight?: { readonly day: number; readonly out?: true; readonly met?: true; readonly held?: true; readonly struck?: true }
}

export interface Killed { readonly people: number; readonly breaks: number }
/** A statue on its way in its animal's crate: its look and its moment as one number (pieces.ts `castOf`), and the plate that is on it. */
export type Cast = number | { readonly cast: number; readonly plate: string }
/** R349: one thing that happened to an animal, as a mason can cut it. */
export interface Moment {
  /** It got out; it runs beside a ride's train, or does what its kind does there; it hatched; it was on the posters; it stood before him in the night, and lives (R390); it went round on a day of his own (R388), whose name is in `ride`. */
  readonly what: 'out' | 'beside' | 'hatched' | 'posters' | 'night' | 'day'
  /** The day, as the calendar there had it. */
  readonly when: string
  /** The square it happened on, of the ground whoever reads this stands on; absent where that is another ground, or nobody knows. */
  readonly at?: number
  readonly ride?: string
  readonly does?: AnswerKind
}
/** What came of an escape, as it stands on its animal's card: why it got out, the guests it cost, the guards who were hurt, and the bill, $M. */
export interface Came { readonly why?: Cause | undefined; readonly killed: number; readonly hurt: number; readonly billM: number }
/** The same as its animal has it, with the ground its square is of: the zoo, or an area of the island by its name; `came`: of one that got out, since 2026-12-31. */
export type Had = Moment & { readonly on: string; readonly came?: Came | undefined }

/** An animal bought in the closing year straight into a crate: it never stands in the zoo, and goes along. */
export interface Ahead { readonly key: number; readonly species: SpeciesId; readonly name: string; readonly wood?: number; /** The day it was bought: one a month. */ readonly day: number }

/** R301: which style of each the player chose for a pen, 0 as it came. */
export interface PenLook {
  readonly fence: number
  readonly ground: number
  readonly plants: number
  readonly sign: number
  /** R350: and the walk to it (corners.ts); absent: the walk is as walks come. */
  readonly walk?: WalkLook
}

/** The walk before a pen in the pen's look. A piece that is not named here wears what the pen wears; one that is was chosen by hand (WALK_CHOICES; 0: as walks come). */
export type WalkLook = { readonly [P in WalkPiece]?: number } & {
  /** park.day when it was laid: taken back on the same day it brings back all it cost. */
  readonly day: number
}

/** R299: one piece of the player's own scenery (src/core/data/scenery.ts, pieces.ts). It stands on spots, never on what guests or keepers walk on. */
export interface FbPiece {
  readonly id: number
  readonly kind: SceneryKind
  /** Its low corner, in spots of six metres (pieces.ts spotAt). */
  readonly spot: number
  /** The side its front faces. */
  readonly turn: Turn
  readonly look: number
  readonly ink: number
  /** park.day when it was laid: taken up on the same day it brings back all it cost. */
  readonly day: number
  /** A statue's animal: its pen, and what it was when it was cast, for when it is gone. */
  readonly of?: { readonly pen: number; readonly species: SpeciesId; readonly name: string; readonly coat?: string; readonly genes?: Genes; /** R349: what of its life it is held in; absent: as it stands. */ readonly moment?: Moment }
  /** R390: the men whose names are cut in it. */
  readonly names?: readonly string[]
  /** R362: a plate on it with his own words. */
  readonly plate?: string
  /** The day those words were put on it; absent: long ago. */
  readonly plated?: number
  /** On the island: a statue that came over in its animal's crate (R329). It cost nothing here and brings nothing back: taken up, it waits to be stood somewhere else. */
  readonly came?: true
  /** R420: on the island, the line of the zoo's garden it is from (`Brought.key`), whatever it looks like by now. It cost nothing either, and lies there again when it is taken up. */
  readonly from?: number
}
/** R420: so many of one kind, look, colour and turn, out of the zoo's garden (brought.ts). */
export interface Brought { readonly key: number; readonly kind: SceneryKind; readonly look: number; readonly ink: number; readonly turn: Turn; readonly n: number }

/** On the island, what the zoo's rules do not know of an area (areas/site.ts `lent`). It is lent for an act or a reading, and no site keeps it. */
export interface Heads { readonly species: SpeciesId; readonly n: number }
/** A range and who lives on it: its plant-eaters, its hunters, or both. */
export interface RangeLife {
  readonly id: number
  readonly cells: readonly number[]
  readonly herd: Heads | null
  readonly pack: Heads | null
  /** The one eats the other. */
  readonly hunts: boolean
}
/** Whoever looks at a range thinks of its hunters as a pack, but for one alone. */
export const herdName = (life: Pick<RangeLife, 'herd' | 'pack'>, of: 'herd' | 'pack'): string => (of === 'herd' ? 'the herd' : life.pack!.n === 1 ? `the ${life.pack!.species}` : 'the pack')
export interface About {
  /** By plot of its frame: what is said of one that is his and not of this ground (areas/others.ts); null where there is nothing to say. */
  readonly others?: readonly (string | null)[]
  /** Cells no post of a gondola may stand on: the riding loop and the gates. */
  readonly kept: ReadonlySet<number>
  /** Cells no cable passes over: under the cliffs' net, the airstrip, and houses taller than a tower. */
  readonly tall: ReadonlySet<number>
  /** Cells no tunnel goes through: the area's own water and rock, for a riding loop is lent as water and a gate as rock (site.ts `lent`), and the cliffs' gorge, which is deeper than any. */
  readonly undug?: ReadonlySet<number>
  /** Metres to the top of what a heart has standing on a cell, where a cable or a track may pass over it (R405). */
  readonly high: ReadonlyMap<number, number>
  /** What lives on the ranges. */
  readonly herds: readonly RangeLife[]
  /** The nursery's yard with its young, and the riding loop with those under saddle: what a ride shows of them (R383). */
  readonly young?: { readonly cells: readonly number[]; readonly n: number }
  readonly loop?: { readonly cells: readonly number[]; readonly n: number }
  /** The cliffs' net: the squares under it, and who flies in it, by name. */
  readonly net?: { readonly cells: readonly number[]; readonly flyers: readonly string[] }
  /** How many of the zoo's guests one here stands for: a ride's seats take so many times as many of them (R358). */
  readonly per: number
  /** What the island calls a thing that stands here and no rule of a zoo knows, by its owner's number: a hotel, a stable, the riding yard. */
  readonly called?: (owner: number) => string | null
  /** What the island answers of a cable that leaves this ground, for the hand that draws it (areas/farLine.ts); absent where nobody may leave it. */
  readonly beyond?: Beyond
}
/** Asked of a span with an end on other ground than this. Cells in an answer are this ground's, -1 for one off it. */
export interface Beyond {
  /** Whether it may span more than `LINE.reach`: from high to high, no more than that of it over his land. */
  spans(a: LinePost, b: LinePost): boolean
  /** The first thing its cabins would strike off this ground, or null. */
  strikes(a: LinePost, b: LinePost, own: number): Refusal | null
  /** The towers it wants on its way; null where none lead there. */
  towers(from: LinePost, to: LinePost, high: boolean, own: number, already: readonly LinePost[]): LinePost[] | null
  /** The high tower on his land, in whichever zone, that stands nearest to a place of this ground's squares and takes the next cable from `from`; null where none does. */
  near(from: LinePost, at: { readonly x: number; readonly y: number }, own: number, already: readonly LinePost[]): LinePost | null
  /** $M of path to the door of a station there. */
  wayM(p: LinePost): number
  /** What a line that is drawn so shows and brings; `of`: the standing one it was. Null until two of its posts stand on his land: one held over nobody's stands nowhere yet. */
  reads(posts: readonly LinePost[], ring: boolean, of?: GoneOn): LineReading | null
}
/** A standing line that is gone on with; `home`: it is one zone's own, and he has gone out of that with it: whose, and its number there (its own is -1 meanwhile, for here that may be another thing's). */
export interface GoneOn extends FbLine { readonly home?: { readonly zone: string; readonly line: number } }
const none: readonly FbLine[] = [], together = new WeakMap<readonly FbLine[], { readonly own: readonly FbLine[]; readonly all: readonly FbLine[] }>()
/** Every line whose posts or cables are on this ground or over it: its own, and those from zone to zone. For what stands and hangs there; whose a line is, and what it brings, is asked of `lines`. */
export function linesHere({ lines: own = none, farLines: far }: Pick<FbPark, 'lines' | 'farLines'>): readonly FbLine[] {
  if (!far?.length) return own
  let out = together.get(far)
  if (out?.own !== own) together.set(far, (out = { own, all: [...own, ...far] }))
  return out.all
}

/** R150: how many times the player did each thing with one exhibit animal (attention.ts reads it; no rule does). */
export type Attention = Readonly<Record<AttentionAct, number>>

export interface FbBuilding {
  readonly id: number
  readonly kind: BuildingKind
  /** Top-left cell of the 2 by 2 footprint. */
  readonly corner: number
  /** The side its door faces. */
  readonly turn: Turn
  /** It is joined to the others below the ground: of its way only the square before its door is above. Absent: by a back area. */
  readonly tunnel?: true
  /** s.11: a station certified as an armoury, and the heavy weapons it holds. */
  readonly armoury: boolean
  readonly weapons: number
}

/** One round's outcome, as the table and the morning-after screen read it. */
export interface RoundRecord {
  readonly round: number
  /** Met by its first deadline (no bridge). */
  readonly firstDeadline: boolean
  readonly met: boolean
  /** It went to the bridge before it was decided. */
  readonly bridged: boolean
  /** Met a day late, for the near miss's fee (NEAR_MISS): not the first deadline, and no bridge. */
  readonly late: boolean
  readonly day: number
  readonly guests: number
}

/** A part of the Ice Age project staked on its ground (04 8.3: it stays in the night as a staked plot). */
export interface FbPlot {
  readonly id: number
  /** Which of ICE_AGE.parts it is, from 0. */
  readonly part: number
  readonly corner: number
  readonly side: number
  /** The build day it was staked on (park.day + 1 then). */
  readonly day: number
}

/**
 * R138 (2): the mammoths, landed on the Ice Age's ground once every part is staked and the letter's
 * days are up: one pen of a kind no palette offers, its stars by the same rules as any pen's (seen from
 * its front, kept at its back, unspoilt), its numbers in MAMMOTHS. The ground's cells become a pen's.
 */
export interface FbHerd {
  readonly id: number
  /** The day at whose end they landed. */
  readonly day: number
  /** Every staked part's cells, in the order staked. */
  readonly cells: readonly number[]
  /** The viewing spot and the keeper gate: cells outside the ground on its edge, the path and lane laid to them when they landed (-1: none could be laid). */
  readonly front: number
  readonly back: number
}

/**
 * 06 rule 2, a ground: open ground on the parcel, fenced, gated and joined to the path, holding a pack
 * bought by the head. Core round nine has only what the test parks need (grounds.ts): no act lays one and
 * it draws no guests; the design round decides both. Its cells are KIND.pen, owned by its id, as the
 * mammoths' are (the herd is a ground too: `groundsOf` in grounds.ts reads it as one).
 */
export interface FbGround {
  readonly id: number
  readonly use: Exclude<GroundUse, 'herd'>
  readonly species: SpeciesId
  /** Animals on it. */
  readonly head: number
  readonly name: string
  readonly cells: readonly number[]
  readonly fence: FenceKind
  /** The gate guests come through, a cell outside its edge the path reaches; the keeper gate, on the lane (-1: none could be laid). */
  readonly front: number
  readonly back: number
  /** A pen whose animal is gone, as it stood, name and all, and the day it was left: on the island since R331, and in the zoo where one he made something of was given or sold away (`to`: to whom; left.ts, R391). Nobody lives in it until the player has somebody move in, or takes it up. */
  readonly empty?: { readonly pen: FbPen; readonly since: number; readonly to?: GoneTo; /** One that went to live elsewhere takes its name off the gate; he has hung it up again (D341). */ readonly sign?: true }
}

/** R138 (1): the park's best day, the most guests it drew in one day of the whole run. */
export interface BestDay {
  readonly day: number
  readonly guests: number
}

/** 04 8.2: what counts as security done well, each one more part the animals wait. */
export type Security = 'stations' | 'armouries' | 'moats' | 'kept'

/** When the attack came (04 8.3, 8.4), and once the night is over how it ended. */
export interface Attack {
  /** The click that would place the Nth part; the first part picked up on the round's last day; or the bell. */
  readonly by: 'part' | 'pickUp' | 'bell'
  readonly round: number
  /** The day whose build it came in (the bell: the day that rang it). */
  readonly day: number
  /** Parts staked when it came, the cutting part included. */
  readonly parts: number
  /** N: the parts the animals waited, ICE_AGE.wait and one for each of `security`. */
  readonly wait: number
  readonly security: readonly Security[]
  readonly pens: number
  /** Null while the night is ahead: nothing can be built until the morning (morning.ts). */
  readonly ending: 'contain' | 'escape' | null
}

/** One of the detail lost in the night, named at their station in the morning (04 8.5). */
export interface Fallen {
  readonly name: string
  /** The building they are named at: their station, or the room the player sat in. */
  readonly building: number
  /** Taken by the cut before the night's first frame (NightReport.fallen's `cut`, R160): the morning says so. */
  readonly cut?: true
}

/** A breakout by day as it was answered: the run's history, which the night reads (what is out, and why). */
export interface PastBreakout {
  readonly day: number
  readonly round: number
  readonly pen: number
  /** The building the team left from, -1 when none could reach. */
  readonly team: number
  readonly rounds: 'stun' | 'lethal'
  readonly steps: number
  readonly billM: number
}

/**
 * Where a post of a line between zones stands that is on other ground than this one (areas/farLine.ts): there its own cell is -1, as every cell off a ground is. Whose ground it is on, its
 * corner or its cell there and its door; and its middle by this ground's squares, on a ridge or not. Never kept: it is worked out for whoever asks.
 */
export interface Elsewhere { readonly zone: string; readonly cell: number; readonly door: number; readonly x: number; readonly y: number; readonly ridge: boolean; /** No post at all: the end of the cable as the hand holds it over nobody's land (`zone` ''). */ readonly hand?: true }
/**
 * What holds a gondola's cable up (11 section 2, R288): a station, two squares by two, its door a path cell beside the
 * side it faces; or a tower on one square, low or high. The cable and its cabins stand on nothing: they are worked out
 * from these (line.ts).
 */
export type LinePost =
  | { readonly what: 'station'; readonly corner: number; readonly turn: Turn; readonly door: number; readonly at?: Elsewhere }
  | { readonly what: 'mast'; readonly cell: number; readonly high: boolean; readonly at?: Elsewhere }
  /** R351: a mouth of a glass tunnel, on a free square outside the fence. They come two after each other, and the cable between the two runs in glass (tunnel.ts). */
  | { readonly what: 'mouth'; readonly cell: number }

export interface FbLine {
  readonly id: number
  /** In the order the cable runs. The first is a station; so is the last, but in a ring, which goes on from the last to the first. */
  readonly posts: readonly LinePost[]
  readonly ring: boolean
  readonly name: string
  /** The player gave the name. */
  readonly named?: true
  readonly cabin: CabinKind
  readonly cabins: number
  /** The colours of its cabins, its towers and its lamps, and its tune: they change no number. */
  readonly ink: { readonly cabins: LineInk; readonly towers: LineInk; readonly lamps: LineInk }
  readonly tune: LineTune
  /** $M a ride, as the player set it; absent, what the ride is worth. */
  readonly fareM?: number
  /** Three of a sort under it, and named for them. */
  readonly theme?: Tag
  /** $M that went into it as it stands: what a sale gives a share of. */
  readonly costM: number
  /** Guests may ride. Until it opens nobody does, and changing it costs no more than what is new in it. */
  readonly open?: true
  /** The most View it ever had, and the day it last showed something new (its first among them). */
  readonly best: number
  readonly news: number
  readonly glass?: GlassDays
  /** On the island: it hangs the cabins that came over from the zoo, and whoever rode it there comes for it (R358). */
  readonly zoo?: true
}
/** R351: how those whose homes a ride goes through in glass have borne it up to a day, by the place (tunnel.ts Place.key), 0 for one at ease to 1; and the day its blinds are down, when nobody looks in or out. Absent in a ride with no tunnel. */
export interface GlassDays { readonly day: number; readonly worn: readonly { readonly at: string; readonly by: number }[]; readonly blinds?: number }

/** The last thing done to a line, while nothing else has been done since: taken back whole (act 'line', `do: 'back'`). */
export interface LineBack {
  readonly id: number
  readonly was: FbLine | null
  /** What was paid, with what the scenery it was laid over brought back; and that scenery, to be set out again. */
  readonly priceM: number
  readonly decor?: readonly FbPiece[]
  /** What was done to it before that, each on its own, the oldest first: taken back after it, one by one (five cabins, five times). */
  readonly before?: readonly Omit<LineBack, 'before'>[]
}

/** The eight ways a train goes, clockwise from north. */
export type Way8 = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7
/** Where a piece of track ends: the middle of a square, the way the train goes there, and how high, in steps (COASTER.stepM). What lies between two of them is one piece (coaster.ts). `glass` (R351): the piece that ends here runs in a tunnel, on the ground (`up` 0 at both its ends). `brake` (D380): on the piece that ends here the train is held to what its curve bears. */
export interface TrackNode { readonly cell: number; readonly way: Way8; readonly up: number; readonly glass?: true; readonly brake?: true }
/** A coaster's station, two squares by two as a gondola's: people come up at the side it faces, the track runs along the other. */
export interface CoasterStation {
  readonly corner: number
  readonly turn: Turn
  readonly door: number
  /** The train leaves to the left of who comes up its stairs, not to the right. */
  readonly flip: boolean
}
/** One of the player's animals as the front car wears it, and as it was when it was put there, for when it is gone. */
export interface CoasterHead { readonly pen: number; readonly species: SpeciesId; readonly name: string; readonly coat?: string; readonly genes?: Genes }

/** R324: a coaster. Its chains, its posts and its speed are worked out from its track (coaster.ts, coasterAct.ts) and never kept. */
export interface FbCoaster {
  readonly id: number
  readonly station: CoasterStation
  /** The ends of its pieces in the order the train comes to them; the last is the station's own mouth. */
  readonly track: readonly TrackNode[]
  readonly name: string
  readonly named?: true
  readonly look: CoasterLook
  readonly ink: { readonly train: LineInk; readonly rails: LineInk; readonly posts: LineInk }
  readonly tune: LineTune
  readonly trains: number
  readonly head?: CoasterHead
  /** Squares along it where the camera stands; absent, at the best of it. */
  readonly camera?: number
  readonly fareM?: number
  readonly costM: number
  /** The day it opened (park.day then); absent until it has, and till then changing it costs no more than what is new in it. */
  readonly open?: number
  /** The most Thrill it ever had, and the day it was last news. */
  readonly best: number
  readonly news: number
  readonly glass?: GlassDays
  /** On the island: it stood in the zoo, and whoever rode it there comes for it (R358). */
  readonly zoo?: true
}
/** A coaster on paper: its track in squares from its station's corner, the station facing south. It goes where the player goes. */
export interface Drawing {
  readonly id: number
  readonly name: string
  readonly flip: boolean
  readonly track: readonly { readonly x: number; readonly y: number; readonly way: Way8; readonly up: number; readonly glass?: true; readonly brake?: true }[]
  readonly look: CoasterLook
  readonly ink: FbCoaster['ink']
  readonly tune: LineTune
  readonly head?: CoasterHead
  readonly thrill: number
  /** What it is built of went along with it, and it stands the next time for nothing but its ways. */
  readonly shipped?: true
  /** It came over from the zoo. */
  readonly zoo?: true
}
/** A coaster half drawn, in chalk: what is laid from the station on, and what it is to come home to (the station's mouth, or the rest of a standing one). */
export interface Chalk {
  readonly station: CoasterStation
  readonly before: readonly TrackNode[]
  readonly after: readonly TrackNode[]
  /** The standing coaster it is a change of. */
  readonly of?: number
  /** The drawing it was set down from: what is still as drawn costs half. */
  readonly paper?: number
}
/** The last thing done to a coaster, as `LineBack`. */
export interface CoasterBack {
  readonly id: number
  readonly was: FbCoaster | null
  readonly priceM: number
  readonly decor?: readonly FbPiece[]
  readonly before?: readonly Omit<CoasterBack, 'before'>[]
}

/** A square as it was before a sale: what stood on it, whose it was, and the squares its walk and its lane were laid from; and what the sale left there (`then`: a lane that went under a walk leaves the walk). */
export interface SoldSquare { readonly cell: number; readonly kind: number; readonly owner: number; readonly path: number; readonly lane: number; readonly then: number; /** The tunnel that went with it, as `lane`; absent: none did. */ readonly below?: number }
/** Something sold, as it was, to be taken back while the day lasts (sold.ts, D68). One of `pen`, `building`, `line` and `coaster`. */
export interface Sold {
  readonly day: number
  /** What it brought, $M, and its place among its kind. */
  readonly priceM: number
  readonly at: number
  readonly pen?: FbPen
  readonly building?: FbBuilding
  readonly line?: FbLine
  readonly coaster?: FbCoaster
  /** Its fence was down since a night. */
  readonly broken?: true
  /** The scenery that went with it, or was changed by it. */
  readonly decor?: readonly FbPiece[]
  /** The squares of the walk round it. */
  readonly walks?: readonly number[]
  readonly ground: readonly SoldSquare[]
}

/** An animal that goes for less than its own price for a while (src/core/running/offers.ts). */
export interface Sale {
  readonly species: SpeciesId
  readonly priceM: number
}

export interface FbPark {
  /** An area of the island, handed to the control screen: what stands in it that is no pen and no building of the zoo's (areas/night.ts `standsOf`). */
  readonly stands?: readonly ParkStand[]
  readonly mapSeed: number
  readonly terrain: readonly Terrain[]
  readonly pens: readonly FbPen[]
  readonly buildings: readonly FbBuilding[]
  /** KIND per cell. Derived from the pens, the buildings and the two networks; kept for speed. */
  readonly kind: Uint8Array
  /** The pen or building id on a cell, or -1. */
  readonly owner: Int16Array
  /**
   * The two sets of cells that lay themselves (04 3.2), each a forest of trees: the cell a cell was
   * laid from, -1 at a root (the visitor center's door for the path, the lab's door for the lane),
   * -2 where the cell is not in that set.
   */
  readonly pathParent: Int16Array
  readonly laneParent: Int16Array
  /**
   * The keepers' tunnels, a layer of their own below the site: the square each was dug from, -1 at a mouth, -2 where there is none; absent in a park without any. `kind` knows nothing of
   * them, so whatever may stand on a square may stand on one with a tunnel under it. (The owner, 2026-12-29: "you can build something on top of it! The point of having a tunnel is that you can do that!")
   */
  readonly below?: Int16Array
  /** Squares of walk laid for themselves and not to come to something: those round a pen. */
  readonly walks?: readonly number[]
  /**
   * Squares of walk and of tunnel he laid by hand (the owner, 2026-12-30). They stay though nothing hangs on them, also when a pen beside them goes, and what is set down later joins them where they
   * are nearer.
   */
  readonly byHand?: { readonly walk: readonly number[]; readonly tunnel: readonly number[] }
  readonly cashM: number
  /** Days run so far. */
  readonly day: number
  readonly round: number
  /** The day by whose end the round's demand is due. */
  readonly deadline: number
  readonly bridged: boolean
  /**
   * The round fell short by under NEAR_MISS.share on its deadline and runs one day late (R127 (1)):
   * at that day's end it is met for the fee, or, short by more, goes to the bridge.
   */
  readonly late: boolean
  /** The share of the next round's grant this round has earned (bridges cut it). */
  readonly grantShare: number
  readonly nextId: number
  readonly record: readonly RoundRecord[]
  /** Every breakout of the run so far, in the order the days sounded them. */
  readonly breakouts: readonly PastBreakout[]
  /** The IPO round is decided: the first half's build is over. */
  readonly over: boolean
  /** 04 8.1: the Ice Age project has opened (it stays open once it has). */
  readonly project: boolean
  /** The build day the project opened on, its letter read ("Mammoths land in ten days"); null before it. */
  readonly letter: number | null
  /** R138 (2): the mammoths once they have landed; null before. */
  readonly herd: FbHerd | null
  /**
   * R148, the moment for the owner's tower line ("the first time you place another pen nearby"): the build day on
   * which the player first placed a pen, in a round with towers (TOWER.round on), whose platform lies within
   * TOWER.view[0] of another pen's, so the two share sights; null before. Set once and never cleared: the screen
   * says the line when it turns from null.
   */
  readonly nearSpot: number | null
  /** R148: how many of LAND.plots the player has bought, in order (the first is bought before the second). */
  readonly bought: number
  /** The days those were bought on, as the park counts them; absent until one is, and for those of older games. */
  readonly landOn?: readonly number[]
  /**
   * Core round thirteen: the round in which the advisor named the plot on offer (`landNamed`), set by the first act
   * that leaves it named and cleared when a plot is bought; null before. He names each plot in that round only.
   */
  readonly landNamed: number | null
  /**
   * R150: attention by day, per exhibit animal by its pen's id: what the player did with it and how often, written by
   * the acts (rename, paint, move, tower, look). A record only: no rule of the day reads it; sold animals keep their row.
   */
  readonly attention: Readonly<Record<number, Attention>>
  /** 06 rule 2: the park's open grounds and what lives on them (the test parks' only, core round nine). */
  readonly grounds: readonly FbGround[]
  /** R138 (1): the best day so far; null before the first day runs. */
  readonly best: BestDay | null
  readonly plots: readonly FbPlot[]
  /** Null until the cut; then when it came, and after the night how it ended. */
  readonly attack: Attack | null
  /** 04 8.5: pens broken in the night: no stars until they mend by the same needs. */
  readonly broken: readonly number[]
  readonly fallen: readonly Fallen[]
  /** One animal at another price than its own, until it is put in a pen. */
  readonly sale?: Sale | undefined
  /** Those who wait in crates for the move and never had a pen here, in the order they were bought. */
  readonly ahead?: readonly Ahead[]
  /** Names of animals that were his and are not any more, the first gone first (running/rounds.ts); absent: nobody has gone. */
  readonly gone?: readonly string[]
  /** The gondolas, in the order they were built; absent in a park that never had one. */
  readonly lines?: readonly FbLine[]
  /** On the island, the lines from zone to zone that pass over this ground or stand on it, each whole and by this ground's squares (areas/farLine.ts `derived`): the island's, and no part of a save here. */
  readonly farLines?: readonly FbLine[]
  readonly lineBack?: LineBack | undefined
  /** R324: the coasters, in the order they were built; absent in a park that never had one. */
  readonly coasters?: readonly FbCoaster[]
  readonly coasterBack?: CoasterBack | undefined
  readonly chalk?: Chalk | undefined
  /** What was sold today, the last one last. */
  readonly sold?: readonly Sold[]
  /** R325: the drawings the player keeps. */
  readonly drawings?: readonly Drawing[]
  readonly about?: About | undefined
  /**
   * R289: guests see the works by real lines of sight (hides.ts). The running zoo's and the island areas'; absent in the zoo
   * by the button, whose rule stays the square of five by five round the platform.
   */
  readonly sightlines?: true
  /** $M the keepers' first lanes cost, which come off the next party's money; there from the moment the keepers are, where the hundredth guest came before the letter (rules.ts hasKeepers). */
  readonly keepersM?: number
  /** The round whose things are for sale since the goal before it was met, while that one's letter is on its way or lies there unopened (`openTo`). */
  readonly opened?: number
  /** R449: on the island, the squares of the site's block that are his (0 to 5, of ten by ten cells, row by row); absent: all of it. The rest of it is a building of nobody's (areas/site.ts NOT_HIS). */
  readonly squares?: readonly number[]
  /** R299: the player's own scenery, oldest first; absent while he has laid none. */
  readonly decor?: readonly FbPiece[]
  /** What was built over and is never lost (pieces.ts `isKept`), each whole in a crate, to stand again for nothing: his second coaster had swallowed two statues, one with his own words on it (day-3, D75). */
  readonly crated?: readonly FbPiece[]
  /** R420: on the island, what of the zoo's garden is not set out yet, lent for an act or a reading as `about` is (areas/brought.ts): laid again, it costs nothing. */
  readonly brought?: readonly Brought[]
  /** R309: the kinds of it that have come so far, in the order they came; absent where all of them are there. */
  readonly shed?: readonly SceneryKind[]
  /** The kinds he has built for people with something of their own to do (data/folk.ts), in that order: from then on they are in the garden's tray. */
  readonly asked?: readonly SceneryKind[]
  /** The id its next piece takes: their own count, so that a hedge never moves the names and numbers of the animals after it. */
  readonly nextPiece?: number
}

export const cellOf = (x: number, y: number): number => (x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x)
export const xOf = (c: number): number => c % W
export const yOf = (c: number): number => (c / W) | 0
/** Distance in cells as 04 counts "within N cells": the larger of the two axes. */
export const cheb = (a: number, b: number): number => Math.max(Math.abs(xOf(a) - xOf(b)), Math.abs(yOf(a) - yOf(b)))

/** Cells between two squares along the larger axis (0 when they touch or overlap). */
export function squareGap(a: number, sideA: number, b: number, sideB: number): number {
  const dx = Math.max(xOf(b) - (xOf(a) + sideA - 1), xOf(a) - (xOf(b) + sideB - 1), 0)
  const dy = Math.max(yOf(b) - (yOf(a) + sideA - 1), yOf(a) - (yOf(b) + sideB - 1), 0)
  return Math.max(dx, dy)
}

/** The least side of a pen. */
export const LEAST_SIDE = 3
/** The side of a kind's pen, or of one animal's own: small all over, it takes one square less (genes.ts). */
export const sideOf = (of: SpeciesId | Pick<FbPen, 'species' | 'genes'>): number =>
  typeof of === 'string' ? FB_SPECIES[of].side : Math.max(LEAST_SIDE, FB_SPECIES[of.species].side - penLess(of.genes))

/** A pen stands on open ground or forest (the trees stay inside its fence); a building on open ground only. */
export const groundTakes = (t: string, isPen: boolean): boolean => t === 'open' || (isPen && t === 'forest' && FB_GROUND.penOnForest)

/** Cells of a square of `side` at `corner`, or null when any is off the site. */
export function squareCells(corner: number, side: number): number[] | null {
  const x0 = xOf(corner), y0 = yOf(corner)
  if (x0 + side > W || y0 + side > H) return null
  const out: number[] = []
  for (let dy = 0; dy < side; dy++) for (let dx = 0; dx < side; dx++) out.push((y0 + dy) * W + x0 + dx)
  return out
}

/**
 * The cell outside the middle of the side the turn faces, and the one outside the opposite side
 * (04 3.1: the front is the viewing spot, mid-side; the back is the keeper gate). -1 off the site.
 */
export function endsOf(corner: number, side: number, turn: Turn): { front: number; back: number } {
  // The higher middle of an even side (builder, 08:25Z: art/back puts both gates of a 4-cell pen on its third cell).
  const x = xOf(corner), y = yOf(corner), m = side >> 1
  const north = cellOf(x + m, y - 1), south = cellOf(x + m, y + side)
  const west = cellOf(x - 1, y + m), east = cellOf(x + side, y + m)
  switch (turn) {
    case 'north': return { front: north, back: south }
    case 'south': return { front: south, back: north }
    case 'east': return { front: east, back: west }
    case 'west': return { front: west, back: east }
  }
}

export const penEnds = (p: FbPen): { front: number; back: number } => endsOf(p.corner, sideOf(p), p.turn)
/** The square of a pen just inside the middle of its back: where the door stands that a tunnel comes up at. */
export function doorIn(corner: number, side: number, turn: Turn): number {
  const m = side >> 1, x = xOf(corner), y = yOf(corner)
  return turn === 'north' ? cellOf(x + m, y + side - 1) : turn === 'south' ? cellOf(x + m, y) : turn === 'east' ? cellOf(x, y + m) : cellOf(x + side - 1, y + m)
}
export const doorSquare = (p: Pick<FbPen, 'species' | 'genes' | 'corner' | 'turn'>): number => doorIn(p.corner, sideOf(p), p.turn)
/** The square a pen's keepers come to it by: inside its fence from below, outside it over a back area (-1: off the site). */
export const keepersAt = (p: FbPen): number => (p.tunnel ? doorSquare(p) : penEnds(p).back)
export const doorOf = (b: Pick<FbBuilding, 'corner' | 'turn'>): number => endsOf(b.corner, BUILDING_SIDE, b.turn).front
/** The cell of a building's footprint beside its door: where the night's one-cell station stands. */
export function doorSide(b: Pick<FbBuilding, 'corner' | 'turn'>): SiteCell {
  const door = doorOf(b)
  const inside = squareCells(b.corner, BUILDING_SIDE)!
  return (inside.find((c) => Math.abs((c % W) - (door % W)) + Math.abs(((c / W) | 0) - ((door / W) | 0)) === 1) ?? inside[0]!) as SiteCell
}

/** The cells around a square, corners included. */
export function ringOf(corner: number, side: number): number[] {
  const x0 = xOf(corner), y0 = yOf(corner), out: number[] = []
  for (let y = y0 - 1; y <= y0 + side; y++) {
    for (let x = x0 - 1; x <= x0 + side; x++) {
      if (x >= x0 && x < x0 + side && y >= y0 && y < y0 + side) continue
      const c = cellOf(x, y)
      if (c >= 0) out.push(c)
    }
  }
  return out
}

/** The squares along one side of a pen, outside its fence, corners left out. */
export function sideSquares(p: Pick<FbPen, 'species' | 'genes' | 'corner'>, side: Turn): number[] {
  const n = sideOf(p), x = xOf(p.corner), y = yOf(p.corner)
  return Array.from({ length: n }, (_, i) => (side === 'north' ? cellOf(x + i, y - 1) : side === 'south' ? cellOf(x + i, y + n) : side === 'west' ? cellOf(x - 1, y + i) : cellOf(x + n, y + i)))
}

/** What the parcel's edge depends on: the round, the plots bought (R148), and a bridge or a day late; and on the island the squares of the zone. */
export type ParcelOf = Pick<FbPark, 'round' | 'bridged' | 'late' | 'bought' | 'squares'>
/**
 * The last open column: the round's parcel and the plots bought beside it (R148, LAND), and during a bridge or a
 * day late (R127 (1)) the bridge's strip beyond that (BRIDGE.columns).
 */
export const maxXOf = (park: ParcelOf): number => {
  let owned = (ROUNDS[park.round] ?? ROUNDS[ROUNDS.length - 1]!).maxX
  for (let i = 0; i < park.bought; i++) owned += LAND.plots[i]!.columns
  return Math.min(W - 1, owned + (park.bridged || park.late ? BRIDGE.columns : 0))
}

/**
 * How far the goals have opened what can be had: what comes with a goal is there as soon as it is met, and not only once the next letter is opened. The bar stood grey, "after your first goal", over a goal that
 * was met (H 6, 2026-12-29). What a letter asks for, clear views and all, begins with the letter.
 */
export const openTo = (park: Pick<FbPark, 'round' | 'opened'>): number => Math.max(park.round, park.opened ?? 0)

/**
 * R148: the plot for sale now, or null: none left, its round not come, or the zoo over. `plot` is its index in
 * LAND.plots; it runs the site's full depth from column `x` (the first beyond the land owned, bridge aside),
 * `columns` wide (the last ones cut at the site's edge).
 */
export function plotOnOffer(park: Pick<FbPark, 'round' | 'opened' | 'bought'>): { readonly plot: number; readonly priceM: number; readonly x: number; readonly columns: number } | null {
  const plot = LAND.plots[park.bought]
  if (!plot || openTo(park) < plot.round || park.round >= LAND.offeredUntil) return null
  const x = maxXOf({ round: park.round, bought: park.bought, bridged: false, late: false }) + 1
  return { plot: park.bought, priceM: plot.priceM, x, columns: Math.min(plot.columns, W - x) }
}
/** On the squares of the island he bought for it (R449); the zoo's and the landing's sites are all his. */
export const plotOf = (c: number): number => Math.floor(yOf(c) / 10) * 3 + Math.floor(xOf(c) / 10)
export const onSquares = (park: Pick<FbPark, 'squares'>, c: number): boolean => park.squares === undefined || park.squares.includes(plotOf(c))
export const inParcel = (park: ParcelOf, c: number): boolean => c >= 0 && xOf(c) <= maxXOf(park) && onSquares(park, c)

/**
 * Core round thirteen: how full the parcel is, as a player sees it: the share of its ground a pen may stand on where
 * no square of `ADVISOR.fullSide` free cells fits (taken, or too hemmed in for a pen).
 */
export function parcelFull(park: Pick<FbPark, 'round' | 'bridged' | 'late' | 'bought' | 'terrain' | 'kind'>): number {
  const side = ADVISOR.fullSide, maxX = maxXOf(park), room = new Uint8Array(N)
  const ground = (c: number): boolean => xOf(c) <= maxX && groundTakes(park.terrain[c]!, true)
  // How many free squares end at each, along its row: a square of them stands where so many rows below each other have as many (every act asks this, D217).
  const run = new Uint8Array(N)
  for (let y = 0; y < H; y++) for (let x = 0, n = 0; x < W; x++) {
    const c = y * W + x
    run[c] = n = park.kind[c] === KIND.free && ground(c) ? n + 1 : 0
    let rows = 0
    while (rows < side && y - rows >= 0 && run[c - rows * W]! >= side) rows++
    if (rows === side) for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) room[c - j * W - i] = 1
  }
  let all = 0
  let full = 0
  for (let c = 0; c < N; c++) {
    if (!ground(c)) continue
    all++
    if (!room[c]) full++
  }
  return all ? full / all : 0
}

/**
 * Core round thirteen: the plot the advisor names now, or null. He names the plot on offer once: in the first round
 * the parcel stands `ADVISOR.landFull` full or more and the cash pays for it (the round `park.landNamed` holds once
 * an act has left it named), and in no later round.
 */
export function landNamed(park: Pick<FbPark, 'round' | 'bridged' | 'late' | 'bought' | 'terrain' | 'kind' | 'cashM' | 'landNamed'>): { readonly plot: number; readonly priceM: number } | null {
  const offer = plotOnOffer(park)
  if (!offer || park.cashM < offer.priceM) return null
  if (park.landNamed !== null) return park.landNamed === park.round ? offer : null
  return parcelFull(park) >= ADVISOR.landFull ? offer : null
}

export const isPath = (k: number): boolean => k === KIND.path || k === KIND.under
export const isLane = (k: number): boolean => k === KIND.lane || k === KIND.under

export const penById = (park: FbPark, id: number): FbPen | undefined => park.pens.find((p) => p.id === id)
export const buildingById = (park: FbPark, id: number): FbBuilding | undefined => park.buildings.find((b) => b.id === id)
export const buildingsOf = (park: FbPark, kind: BuildingKind): FbBuilding[] => park.buildings.filter((b) => b.kind === kind)
/**
 * R118 (4): the room the player sits in, where the purple glow is and the claw comes: the first
 * control room placed, or before there is one the lab (the builder lane's reading, round twelve).
 */
export const occupiedRoom = (park: FbPark): FbBuilding => buildingsOf(park, 'control')[0] ?? buildingsOf(park, 'lab')[0]!

/** A mutable copy, for the actions to change before they hand it back as the next park. */
export type Draft = { -readonly [K in keyof FbPark]: FbPark[K] } & { pens: FbPen[]; buildings: FbBuilding[]; record: RoundRecord[]; breakouts: PastBreakout[]; plots: FbPlot[]; grounds: FbGround[] }

/** What an animal costs in this park now, its fence, path and lane aside. */
export const animalPriceM = (park: Pick<FbPark, 'sale'>, species: SpeciesId): number => (park.sale?.species === species ? park.sale.priceM : FB_SPECIES[species].priceM)

/** What stands on each square, and whose it is and where its ways come from. */
export type Ground = Pick<FbPark, 'kind' | 'owner' | 'pathParent' | 'laneParent' | 'below' | 'walks' | 'byHand'>
/** `on`: a ground that is laid already, which the draft takes as it is and must not write to; else it has a copy of the park's own. */
export function draftOf(park: FbPark, on?: Ground): Draft {
  const { kind, owner, pathParent, laneParent, below, walks, byHand } = on ?? { kind: park.kind.slice(), owner: park.owner.slice(), pathParent: park.pathParent.slice(), laneParent: park.laneParent.slice(), below: park.below?.slice(), walks: park.walks, byHand: park.byHand }
  return {
    ...park,
    ...(below ? { below } : {}),
    ...(walks ? { walks } : {}),
    ...(byHand ? { byHand } : {}),
    pens: park.pens.slice(),
    buildings: park.buildings.slice(),
    record: park.record.slice(),
    breakouts: park.breakouts.slice(),
    plots: park.plots.slice(),
    grounds: park.grounds.slice(),
    kind, owner, pathParent, laneParent,
  }
}

/**
 * A new park on the site `mapSeed` draws (the same site as the game's, src/core/park/site.ts), or
 * on a hand-made `site` (a reference park, a test),
 * with the visitor center and the lab standing on the south edge, the path's root at the visitor
 * center's door and the lane's at the lab's, and the seed round open.
 */
export function newFbPark(mapSeed: number, site?: readonly Terrain[]): FbPark {
  const terrain = site ? site.slice() : generateTerrain(mapSeed)
  const kind = new Uint8Array(N)
  const owner = new Int16Array(N).fill(-1)
  const pathParent = new Int16Array(N).fill(-2)
  const laneParent = new Int16Array(N).fill(-2)
  const open = (c: number): boolean => c >= 0 && terrain[c] === 'open' && kind[c] === KIND.free
  const y = H - BUILDING_SIDE
  const seed = ROUNDS[0]!
  // The two buildings and their north doors on open ground, nearest the chosen column.
  const columns = Array.from({ length: seed.maxX + 1 - BUILDING_SIDE - START.labOffset }, (_, x) => x)
    .sort((a, b) => Math.abs(a - START.visitorCenterColumn) - Math.abs(b - START.visitorCenterColumn) || a - b)
  // The visitor center's door must reach most of the seed parcel on foot, the lab's door among it:
  // a ridge between them, or one boxing the gate in, would leave the first round no ground.
  const reach = (from: number): Set<number> => {
    const seen = new Set([from]), queue = [from]
    while (queue.length) {
      const c = queue.pop()!
      for (const n of [c - 1, c + 1, c - W, c + W]) {
        if (n < 0 || n >= N || seen.has(n) || (Math.abs(xOf(n) - xOf(c)) > 1) || xOf(n) > seed.maxX) continue
        if (terrain[n] === 'ridge' || terrain[n] === 'water') continue
        seen.add(n); queue.push(n)
      }
    }
    return seen
  }
  let dry = 0
  for (let c = 0; c < N; c++) if (xOf(c) <= seed.maxX && terrain[c] !== 'ridge' && terrain[c] !== 'water') dry++
  let vcx = -1
  for (const x of columns) {
    const vc = squareCells(cellOf(x, y), BUILDING_SIDE)!, lab = squareCells(cellOf(x + START.labOffset, y), BUILDING_SIDE)!
    if (![...vc, ...lab, cellOf(x, y - 1), cellOf(x + START.labOffset, y - 1)].every(open)) continue
    const region = reach(cellOf(x, y - 1))
    if (region.has(cellOf(x + START.labOffset, y - 1)) && region.size >= dry * START.gateReachShare) { vcx = x; break }
  }
  if (vcx < 0) vcx = START.visitorCenterColumn // the generator keeps the south rows dry; forest is cleared below
  const buildings: FbBuilding[] = [
    { id: 0, kind: 'visitorCenter', corner: cellOf(vcx, y), turn: 'north', armoury: false, weapons: 0 },
    { id: 1, kind: 'lab', corner: cellOf(vcx + START.labOffset, y), turn: 'north', armoury: false, weapons: 0 },
  ]
  const ground = terrain.slice()
  for (const b of buildings) {
    for (const c of squareCells(b.corner, BUILDING_SIDE)!) { kind[c] = KIND.building; owner[c] = b.id; ground[c] = 'open' }
    const door = doorOf(b)
    ground[door] = 'open'
    if (b.kind === 'visitorCenter') { kind[door] = KIND.path; pathParent[door] = -1 } else { kind[door] = KIND.lane; laneParent[door] = -1 }
  }
  return {
    mapSeed,
    terrain: ground,
    pens: [],
    buildings,
    kind,
    owner,
    pathParent,
    laneParent,
    cashM: seed.grantM,
    day: 0,
    round: 0,
    deadline: seed.days,
    bridged: false,
    late: false,
    grantShare: 1,
    nextId: 2,
    record: [],
    breakouts: [],
    over: false,
    project: false,
    letter: null,
    herd: null,
    nearSpot: null,
    bought: 0,
    landNamed: null,
    attention: {},
    grounds: [],
    best: null,
    plots: [],
    attack: null,
    broken: [],
    fallen: [],
  }
}
