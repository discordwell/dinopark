/**
 * The island's state: one cash, one clock, nine areas of which the player's hold a site each (R251). A site is the
 * zoo's own park value (frontback/park.ts FbPark: pens, lanes, paths, buildings on 30 by 20 cells), so the zoo's acts,
 * stars, towers and night read an area as they read the zoo. What an area has that the zoo had not stands beside it:
 * its heart's pieces (data/areas.ts HEART, never stored), the resorts, the ranges with what lives on them, and the
 * stables' riding loop. Plain data; nothing that follows from it is stored (reading.ts works it out).
 */
import type { Books } from '../running/books.ts'
import type { LineCrate } from '../frontback/lineAct.ts'
import type { Sets } from './setBy.ts'
import type { Camp, RoadThing, UnaskedWhat } from '../../contract/journey.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { CaseKind } from '../control/state.ts'
import { squareAt } from '../data/squares.ts'
import { LETTERS, SQUARE_M, areaSpec, heartOf, kindOf, areaOrder, type AgainKey, type AreaSpec, type GreatKey, type HeartId, type HeartSpec, type LetterId, type PartyKind, type SeenHow, type SpotId, type WishId, type Kind } from '../data/areas.ts'
import { waysOf, type IsleWays } from '../squares/ways.ts'
import { LANDING_ON, type ZoneOn } from '../squares/zones.ts'
import type { Asked, Whom } from '../data/breeding.ts'
import type { FenceKind } from '../data/frontBack.ts'
import type { SceneryKind } from '../data/scenery.ts'
import type { GoneTo } from '../frontback/left.ts'
import type { Copy, Genes, Trait } from '../data/genes.ts'
import type { HunterKind, PreyKind } from '../data/island.ts'
import type { Furnished } from '../frontback/packing.ts'
import type { Attention, Brought, Cast, Drawing, FbLine, FbPark, FbPen, FbPiece, Had, Killed, LinePost, PenLook, Turn } from '../frontback/park.ts'
import { dateOf } from '../running/clock.ts'
import type { Offer, Talk } from '../running/state.ts'
import type { Storms } from '../running/storm.ts'
import type { EscapeResult, Ended } from '../control/result.ts'
import type { Crew } from './crew.ts'
import type { Home } from './homes.ts'
import type { Deed, DeedKind } from './deeds.ts'
import type { Host } from './host.ts'
import type { OwnDay } from './ownDay.ts'
import type { ItsUnrest } from './itsUnrest.ts'
import type { Litter } from './litter.ts'
import type { LooksFor } from './looksFor.ts'
import type { TownIs } from './ourTown.ts'
import type { SeatTold } from './seatTold.ts'
import type { StoneAsked } from './stone.ts'

/** A resort the player built, or the hotel that came with the landing. Its ground is in the site (`site.grounds`, same id). */
export interface Resort {
  readonly id: number
  readonly corner: number
  readonly side: number
  readonly turn: Turn
  /** It came with the heart: it stands where it stands. */
  readonly given: boolean
  /** Where the planes are heard its rooms are let to people who love them, for less (LOUD.spottersPay, D352). */
  readonly spotters?: true
  /** What it is called (resortNames.ts, D363). Absent: the hotel, as it came. */
  readonly name?: string
}

export interface Head<K> { readonly kind: K; readonly n: number }

/** Open range the player fenced. Its cells and its gate on the path are in the site (`site.grounds`, same id). */
export interface Range {
  readonly id: number
  readonly prey: Head<PreyKind> | null
  readonly pack: Head<HunterKind> | null
  /** Hunters above this many are shot (a hunted range), driven next door, or sold; null: off. */
  readonly keep: number | null
  /** Those of the island's own let loose among its plant-eaters, the last two: the whole herd takes after them (R290). */
  readonly founders?: readonly Genes[]
  /** Those of his own that run on it, each as itself (R425, roamers.ts): `prey` and `pack` count them among their kind. Absent on an island from before 2026-12-27, where whoever was let loose had lost its name. */
  readonly named?: readonly Roamer[]
  /** And the young of theirs that have no name yet, the last born last. Absent on an island from before they were told apart (2026-12-27). */
  readonly young?: readonly Calf[]
  /** Guests shoot in it (a range at the jeep yard's gate). */
  readonly hunted: boolean
}

/** Two pens of a kind that see each other, by id, and the days gone toward their next clutch (hatchery.ts). */
export interface Courting { readonly a: number; readonly b: number; readonly days: number; /** Paid for: in their next clutch this trait takes this copy wherever a parent has it (R293). */ readonly nudge?: Asked; /** He lets the two rest: they lay nothing till he says so (day-5, D254). */ readonly rests?: true; /** He wants their eggs though the yard is full, when others rest by themselves (hatchery.ts restsNow, D377). */ readonly lays?: true }
/** What the lamp shows through one shell. */
export interface Egg { readonly genes: Genes; /** The laboratory wrote in it: what, and what came besides. */ readonly wrote?: Trait; readonly extra?: Trait }
/**
 * A pair's eggs on the lamp (R291): three, of which the player keeps one, or the nurse does when they are due. `of` is who the
 * parents are, by their numbers among the island's kin; `kept` the ones chosen so far, by their place, until `keep` are and the
 * others are gone.
 */
export interface Clutch {
  readonly key: number
  readonly species: SpeciesId
  readonly parents: readonly [string, string]
  readonly of: readonly [number, number]
  readonly eggs: readonly Egg[]
  readonly keep: number
  readonly kept: readonly number[]
  /** The others are gone: what lies here hatches. */
  readonly settled: boolean
  /** Eggs in it that show something nobody here had ever seen, as it was laid, and what (R393). */
  readonly news?: readonly { readonly egg: number; readonly copy: Copy }[]
  /** He let it have the place in the yard that is kept for the animal he wants (R363). */
  readonly now?: true
  /** Days it has lain, and days until it hatches. */
  readonly days: number
  readonly needs: number
}
/** A young one in the nursery yard, and the days since it hatched. */
export interface Young { readonly key: number; readonly who: number; readonly species: SpeciesId; readonly name: string; readonly coat?: string; readonly genes: Genes; readonly parents: readonly [string, string]; readonly days: number; /** He gave it its name. */ readonly named?: true; /** R433: he gave it a bottle in the night, and it knows him since, here and in whatever pen it comes to (FbPen.knows). */ readonly knows?: true }
/** What lies and grows in a hatchery or a nursery, and what was sold within the year, by the days since. */
export interface Brood {
  readonly courting: readonly Courting[]
  readonly clutches: readonly Clutch[]
  readonly young: readonly Young[]
  readonly sold: readonly { readonly species: SpeciesId; readonly days: number }[]
  /** How many raised here stand in another area. */
  readonly away: number
  readonly next: number
  /** R389: the young one (its `key`) that sleeps under a lamp in the yard since the night. Absent: none. */
  readonly lamp?: number
}
/** Nothing laid yet. */
export const NO_BROOD: Brood = { courting: [], clutches: [], young: [], sold: [], away: 0, next: 1 }
/** A nursery the player built (R291). Its ground is in the site (`site.grounds`, same id); its yard is the side its door is on. */
export interface Nursery { readonly id: number; readonly corner: number; readonly turn: Turn }

/** An animal he wants (R292): of the traits he named the copies it is to have; any other may be anything. */
export interface Want { readonly species: SpeciesId; readonly name: string; readonly genes: Genes }
/** Somebody of the island's, for its family: who its parents were, by their numbers; null for one bought or brought. */
export interface Kin { readonly who: number; readonly name: string; readonly species: SpeciesId; readonly genes: Genes; readonly of: readonly [number, number] | null; readonly born: number }
/** An order on the board (orders.ts): who asks is `id`, in the screen's words. */
export interface Order { readonly key: number; readonly id: string; readonly whom: Whom; readonly wants: readonly Asked[]; readonly gives?: Asked }
/** A sample in the drawer, and whose it was; nobody's for one that was sent. */
export interface Jar { readonly trait: Trait; readonly copy: Copy; readonly of: string | null }
/** A breed he named: what every one of it shows. */
export interface Breed { readonly name: string; readonly species: SpeciesId; readonly shows: readonly Asked[] }
/** What the player has of breeding over the whole island. */
export interface Bred {
  /** What he has told the nurse he looks for (looksFor.ts, R393): she calls him for that alone. Null: for every clutch, and she has asked; absent: she has not yet. */
  readonly looks?: LooksFor | null
  /** What eggs of each kind have shown all over, by kind, trait and copy, besides the kin. */
  readonly seen?: readonly string[]
  /** The last of those that have gone to homes of their own, and how many went (homes.ts). */
  readonly homes?: { readonly sent: readonly Home[]; readonly n: number }
  /** Traits he has met, in the order he met them: only these are named on a card. */
  readonly met: readonly Trait[]
  /** Clutches laid so far. */
  readonly clutches: number
  readonly want: Want | null
  /** Those he wanted and got: which it was, and the day. */
  readonly got: readonly { readonly want: Want; readonly who: number; readonly day: number }[]
  readonly kin: readonly Kin[]
  /** What the dealer was asked to find, and the day it is there. */
  readonly asked: { readonly species: SpeciesId; readonly what: Asked; readonly on: number } | null
  readonly orders: readonly Order[]
  /** Orders filled, and the last one's key. */
  readonly filled: number
  readonly lastOrder: number
  /** Who wrote last, the latest last, so that nobody writes the same twice in a week. */
  readonly wrote?: readonly string[]
  readonly jars: readonly Jar[]
  readonly breeds: readonly Breed[]
  /** Animals of each kind bought here so far: who is for sale next turns on it. */
  readonly bought: Readonly<Partial<Record<SpeciesId, number>>>
}
/** A pteranodon under the cliffs' net (R275): somebody, with a name and a coat, as a pen's animal is (R258). */
export interface Flyer { readonly id: number; readonly name: string; readonly coat?: string }
/** A deck guests watch the net from. Its ground is in the site (`site.grounds`, same id), its stairs behind it on the path. */
export interface Lookout { readonly id: number; readonly corner: number; readonly turn: Turn }
/** The cliffs' net: the squares its masts stand on, who flies in it, and where guests watch from. */
export interface Sky { readonly masts: readonly number[]; readonly flyers: readonly Flyer[]; readonly lookouts: readonly Lookout[] }

export interface Area {
  readonly id: HeartId
  /** What he called it. Absent: what its kind is called (`areaName`). */
  readonly name?: string
  /** Its squares by their numbers in the island's grid (R449, data/squares.ts); absent: the landing, which has the whole of its block. */
  readonly squares?: readonly number[]
  /** The house that came with it, as it was fitted onto them (squares/heart.ts); absent: the landing's (data/areas.ts HEART). */
  readonly heart?: HeartSpec
  /** The ground most of its squares had as he bought it; absent: its kind's. */
  readonly land?: AreaSpec['land']
  readonly site: FbPark
  readonly resorts: readonly Resort[]
  readonly ranges: readonly Range[]
  /** The riding loop's cells in order, from the stables' out gate to its home gate; null: none drawn. */
  readonly ride: readonly number[] | null
  /** The cliffs' net; null: no such heart. */
  readonly sky: Sky | null
  /** Heads the guests have shot in it, by kind: the big game hunter's wall. */
  readonly shot?: Readonly<Partial<Record<HunterKind, number>>>
  /** The day it was bought on (0: from the landing). */
  readonly since: number
  /** Nests, lamps and a yard for the young: the hatchery's, or a nursery's (`nursery`). */
  readonly brood?: Brood
  readonly nursery?: Nursery
  /** R389: the small ones of the night he did something for, who have stayed about here since. Absent: none. */
  readonly small?: readonly SmallOne[]
}
/** R389: whom the morning has: the calf from the sling, the chick from the great tree, the one from under the net, the runner from the crate. */
export type SmallOne = Exclude<UnaskedWhat, 'grate' | 'sack'>

/** An animal of the zoo's in its crate by the plane, or one crated up on the island to be moved. */
export interface Crate {
  readonly key: number
  readonly species: SpeciesId
  readonly name: string
  readonly coat?: string
  /** What it was born with (R290); absent only in a zoo's hand-made for a test: the landing fills it (acts.ts landIsle). */
  readonly genes?: Genes
  /** Its number among the island's kin (Bred.kin). */
  readonly who?: number
  /** It came over from the zoo, and what the player had done with it there. */
  readonly zoo?: true
  readonly care?: Attention
  /** How its last pen looked, which its next one is put up like, free; and the statues of it that are in there with it, by their looks (R329). */
  readonly look?: PenLook
  readonly casts?: readonly Cast[]
  /** Which of the six looks after it (R410), by his place in ROSTER; absent: nobody yet. */
  readonly carer?: number
  /** What has happened to it (R349). */
  readonly had?: readonly Had[]
  /** The colour of its crate, and what stood in its pen in the zoo: it stands there again in its first pen here, free. */
  readonly wood?: number
  readonly own?: readonly Furnished[]
  /** The area whose road it stands beside in its crate; absent: by the plane. */
  readonly at?: HeartId
  /** The hatchery raised it. */
  readonly raised?: true
  /** It knows him since the night (FbPen.knows). */
  readonly knows?: true
  /** Whom it has killed (FbPen.killed). */
  readonly killed?: Killed
  /** In the zoo an electric fence stood round it, and stayed there: it is said, and another offered, as it is set down (day-2, 2026-12-25: he thought it had come along). */
  readonly strong?: true
  /** The fence that was paid for round its last pen: it comes along, and stands round the next. */
  readonly fence?: FenceKind
  /** How restless it was as it left its last pen: it is no less so in the next (itsUnrest.ts). */
  readonly unrest?: ItsUnrest | undefined
}

/**
 * A young one born on a range to somebody who has a name there (R425, calves.ts): one head of the herd or the pack like any other, till he gives it a name and it is somebody too.
 * `key`: its number among the site's things, which it keeps then; `of`: its parents by their numbers among the kin, 0 for one of the herd.
 */
export interface Calf { readonly key: number; readonly species: SpeciesId; readonly of: readonly [number, number]; readonly genes: Genes; readonly born: number }

/** One of his own loose on a range, as itself (R425): what its crate had of it, and its number among the site's things, by which a card, a statue or a day of his own finds it as they find a pen's animal. */
export interface Roamer extends Omit<Crate, 'key' | 'at'> { readonly id: number; /** D316: since when its keeper has it. */ readonly lately?: FbPen['lately'] }

/**
 * One of the island's own that got away through a gate (R331). `animal` is who it is, as in a crate. Its pen stands empty
 * (empty.ts); some days later somebody has seen it (lost.ts), and from then on it can be fetched, or left.
 */
export interface Lost {
  readonly key: number
  readonly animal: Omit<Crate, 'key' | 'at'>
  /** The pen it left, and the day it left it, or got away from those sent for it. */
  readonly from: { readonly area: HeartId; readonly pen: number }
  readonly day: number
  /** The day somebody has seen it by. */
  readonly due: number
  readonly seen: { readonly at: SpotId; readonly day: number } | null
  /** Men are out for it, and are back on this day; null: nobody was sent. */
  readonly sent: number | null
  /** Times it was sent for before, and got away again. */
  readonly tries: number
}

/** Something he gave in the zoo's last year, and to whom (given.ts): the month's offer it was, whom it was about, and the days after the landing at which it turns up. */
export interface Given {
  /** What was asked for; or, for one that was sold (R391), where it went. */
  readonly kind: Offer['kind'] | GoneTo['kind']
  readonly nth: number
  readonly species: SpeciesId
  /** The name it had in the zoo; and its number among the island's kin, where it came along. */
  readonly name: string
  readonly who?: number
  readonly on: number
  readonly came?: true
}

export interface LetterOutcome { readonly id: LetterId; readonly day: number; readonly how: 'met' | 'late' | 'missed' }

/**
 * Somebody who writes and wants something else than more guests (parties.ts): `nth` of those who ask that way before him, which says who it is. `who`: whom it is about, by
 * their numbers among the island's kin. `by`: the day by whose night it has to stand, the day of the rail, or the first of the quiet ones.
 */
export interface Party {
  readonly kind: PartyKind
  readonly nth: number
  readonly on: number
  readonly by: number
  readonly paysM: number
  readonly who: readonly number[]
  /** 'sees': one window that looks out on it and on water, or on the two of them; both from one rail; or it from the saddle, as the riding loop goes by. */
  readonly how?: SeenHow
  /** 'sets': what he is to set by it with his own hands (setBy.ts, R395). */
  readonly sets?: Sets
  /** Whose letter it is, where kind and `nth` do not say so: one of the great houses, or somebody who writes a second time, by what he was the first (data/areas.ts AGAIN). */
  readonly said?: Said
  /** A ride of his they speak of, by its name. */
  readonly ride?: string
  /** It is somebody he met in the zoo, who has turned up here (given.ts). */
  readonly friend?: Friend
  /** What the cheapest way to do it was, as it was asked: one of the animals moved, a resort moved, or a new one. */
  readonly way?: 'animal' | 'resort' | 'built' | 'set'
  /** What the cheapest way to do it cost as it was asked, or what stays away for it, $M; and guests fewer. */
  readonly costM: number
  readonly fewer?: number
  /** 'quiet': the most guests there may be. */
  readonly most?: number
  /** He has said yes, and the day is still to come or is on. */
  readonly yes?: true
}
export interface PartyOutcome { readonly kind: PartyKind; readonly day: number; readonly how: 'met' | 'missed' | 'no'; readonly who: readonly number[]; readonly friend?: Friend; /** Whose letter it was: for a stranger's first the way he asked and which of those he was ('loop:1'). */ readonly said?: Said | FirstKey }
export type FirstKey = `${SeenHow | 'day' | 'quiet'}:${number}`
export type Said = `again:${AgainKey}` | `great:${GreatKey}`
/** Who of those he said yes to in the zoo: by what they asked for there, and how many had before them. */
export interface Friend { readonly kind: Offer['kind']; readonly nth: number }
/** A month gone by: who slept here at its end, and its money. */
export interface Night { readonly day: number; readonly beds: number; readonly inM: number; readonly outM: number; /** What the money was for (running/books.ts); absent for a month from before there were books. */ readonly by?: Books | undefined }

/** What the zoo hands over at the landing: its money, its animals, and the kinds of escape met there. */
export interface ZooLeft {
  /** Months of the calendar gone by when he lands; absent for a zoo made by hand: none. */
  readonly month?: number
  readonly cashM: number
  /** What the island council sends for it, $M; absent: what it sends for a zoo nobody counted (data/theMove.ts LANDING). */
  readonly councilM?: number
  readonly crates: readonly Omit<Crate, 'key' | 'zoo'>[]
  readonly met?: readonly CaseKind[]
  /** What he gave there in its last year, the first asked first. */
  readonly given?: readonly Pick<Given, 'kind' | 'nth' | 'species' | 'name' | 'came'>[]
  /** The zoo's gondola, packed: the first line on the island opens with it. */
  readonly gondola?: LineCrate
  /** His coasters on paper (R325): those that stood in the zoo, and every drawing he has kept, to be set down in any area. */
  readonly drawings?: readonly Drawing[]
  /** Statues of animals that are not with him any more, and other pieces with his words on them (packing.ts `kept`): in crates on the landing. */
  readonly kept?: readonly FbPiece[]
  /** The rest of its garden, in crates and cuttings (R420, frontback/brought.ts). */
  readonly garden?: readonly Brought[]
  /** The kinds he had built there for people with something of their own to do (data/folk.ts). */
  readonly asked?: readonly SceneryKind[]
  /** Names of those that were his there and do not come along: nobody on the island gets one of them (names.ts, D389). */
  readonly gone?: readonly string[]
}

/** A post of a line from zone to zone: whose ground it stands on, and there as any line's post does. */
export interface FarPost { readonly zone: HeartId; readonly post: Exclude<LinePost, { readonly what: 'mouth' }> }
/** A gondola from zone to zone (farLine.ts): the island's, with its posts by the zones they stand in. Its name is his, or '' while it is called by where it goes. */
export interface FarLine extends Omit<FbLine, 'posts' | 'glass' | 'theme'> { readonly posts: readonly FarPost[] }
/** What the last thing done to one changed, to be had back whole while nothing else has been done: the ground of the zones it touches, the lines, and what was paid. Not kept: a game that is opened begins anew. */
export interface FarBack {
  readonly id: number
  readonly priceM: number
  readonly far: readonly FarLine[]
  readonly grounds: readonly { readonly zone: HeartId; readonly was: Pick<FbPark, 'kind' | 'owner' | 'pathParent' | 'laneParent' | 'decor' | 'crated' | 'lines'> }[]
  readonly before?: FarBack
}

export interface Isle {
  readonly seed: number
  /** Days gone by since the landing. */
  readonly day: number
  readonly cashM: number
  /** Owed to the bank (LOAN). */
  readonly loanM: number
  /** Guests on the island now: each plane moves it toward the guests who would come (ISLE_MONTH.lands). */
  readonly guests: number
  readonly planes: number
  /** The most there have been at once; absent on an island from before it was counted. */
  readonly most?: number
  /** Whether the hotel manager sees to the seats and the beds (host.ts, R422). Absent: he has not asked. */
  readonly host?: Host
  /** The town is ours, and with it the council: nobody takes a lease any more. */
  readonly town: boolean
  /** What he has made of it (R398). */
  readonly townIs?: TownIs
  readonly areas: readonly Area[]
  readonly crates: readonly Crate[]
  readonly nextCrate: number
  /** The gondolas from zone to zone, in the order they were built; absent while there never was one. */
  readonly far?: readonly FarLine[]
  readonly farBack?: FarBack
  /** The gondola's crate from the zoo, until a line is laid; absent: none came. */
  readonly gondola?: LineCrate
  /** His coasters on paper (R325): those that stood in the zoo, and every drawing he has kept, to be set down in any area. */
  readonly drawings?: readonly Drawing[]
  /** What came of the zoo's garden, as it was at the landing (brought.ts); absent where nothing did, and on an island from before it was brought (2026-12-27). */
  readonly brought?: readonly Brought[]
  /** The kinds he had built in the zoo, or on land that is sold, for people with something of their own to do; those of his areas are written on their sites (areas/folk.ts). */
  readonly asked?: readonly SceneryKind[]
  /** The letter open: its place in LETTERS, the month by whose end it is due, and what became of those before it. */
  readonly letter: { readonly open: number; readonly by: number; readonly late: boolean; /** The one letter more that counts guests is written once so many are here (R395): till then none lies there. */ readonly waits?: true; readonly decided: readonly LetterOutcome[]; /** The tick it comes at, while it is still on its way: a while after the last was decided (letterNow). */ readonly at?: number; /** The month it came in, or the last was decided in. */ readonly from?: number; /** What this one asks and pays, set as it was opened (ask.ts); absent: LETTERS' own. */ readonly ask?: number; readonly paysM?: number }
  /** Who else has written, until it is over; and those before him, the last of them last. */
  readonly party?: Party
  readonly parties?: readonly PartyOutcome[]
  /** Where one of the men fell on a road between two areas (R394), metres of the island. */
  readonly fell?: readonly { readonly name: string; readonly x: number; readonly z: number }[]
  /** What the big night left lying about, till it is towed away (litter.ts, R409). */
  readonly litter?: readonly Litter[]
  /** R432: before whose gates the people of the evenings sat as that night began, and sit again (campsOut.ts). Absent: no night yet, or one from before 2026-12-27. */
  readonly camps?: readonly Camp[]
  /** What he has set for them by the roads (roadThings.ts), the oldest first. Absent: nothing. */
  readonly byRoad?: readonly RoadThing[]
  /** The men who came home with him from the night, and those who did not (crew.ts, R408). Absent: no night yet, or one from before it was kept. */
  readonly crew?: Crew
  /** What happened with him in it, for whoever was there (deeds.ts, R399); and of what one of them has spoken. */
  readonly deeds?: readonly Deed[]
  readonly seenWhy?: readonly DeedKind[]
  /** The stone for the men the last night cost, while it is offered or waits to be stood somewhere (R390, stone.ts). */
  readonly stone?: StoneAsked
  /** The days of his own he has held (R388, ownDay.ts), the oldest first, and the one that is named, last. */
  readonly ownDays?: readonly OwnDay[]
  /** How many of each heart's wishes are done, in order (WISHES). */
  readonly wishes: Readonly<Partial<Record<HeartId, number>>>
  /** The order a heart asks in where it is another than WISHES': what could not be had when its turn came waits (day.ts askable). */
  readonly order?: Readonly<Partial<Record<HeartId, readonly WishId[]>>>
  /** The hearts that ask for nothing just now, each till a tick: a while after its last wish was met (day.ts wishesMet). */
  readonly asks: Readonly<Partial<Record<HeartId, number>>>
  /** Months of the calendar gone by when he landed: the date runs on from the zoo's (isleDate). */
  readonly since: number
  /** The months gone by, the newest last, for the books. */
  readonly nights: readonly Night[]
  /** Pens shut until a tick of the island's clock, after an escape led home. */
  readonly shut: readonly { readonly area: HeartId; readonly pen: number; readonly until: number }[]
  /** What people say of the last escape, or of the night. */
  readonly talk: Talk | null
  /** The kinds of escape met, the zoo's before the island's, and how many were the island's; the last one's pen and the tick it was over. */
  readonly met: readonly CaseKind[]
  readonly outs: number
  /** How restless each animal is, where it is at all (running/unrest.ts), and since which tick the Threat window has named it; absent in a save from before 2026-12-27. */
  readonly unrest?: readonly { readonly area: HeartId; readonly pen: number; readonly at: number; readonly since?: number | undefined }[]
  /** The one that was owed him as the first of the island, once it has been chosen (areas/escapes.ts). */
  readonly first?: { readonly area: HeartId; readonly pen: number } | undefined
  /** The storms (running/storm.ts), counted from the landing; absent till a month begins. */
  readonly storms?: Storms | undefined
  readonly lastOut: { readonly area: HeartId; readonly pen: number } | null
  readonly lastOver: number
  /** The last of them, whole; absent before the first, and in a save from before 2026-12-31. */
  readonly ended?: Ended | undefined
  /** The big one (R274): the month it is to come in, from 1, once that is settled; and the one it came in. */
  readonly big: { readonly on: number; readonly came: number | null } | null
  /** The count that brings it (bigOne.ts bigSettled), which nobody is told of; absent till it has begun. */
  readonly nears?: number
  /** The day he first sat in a ride of his own, after that night (R405); absent till he has. */
  readonly sat?: number
  /** Whether one of them has told him of that seat, and since when he could have been (seatTold.ts); absent till then. */
  readonly seat?: SeatTold
  /** The day one of the men spoke to him of a pen's hatch (R429), of an island kept before 2026-12-30: nobody does any more, and nothing asks for it. */
  readonly hatch?: number
  /** What has been bred, and what is wanted (R290 to R293). */
  readonly bred: Bred
  /** The names of animals sold or dead, the latest last: no newcomer is given one for a long while (names.ts). */
  readonly gone?: readonly string[]
  /** Those of ours that got away and are out there (R331), the longest gone first, absent while there is none; and the last one's key. */
  readonly lost?: readonly Lost[]
  readonly lostKeys?: number
  /** What he gave in the zoo's last year, the first to turn up first; absent where he gave nothing. */
  readonly given?: readonly Given[]
}

/** Something that happened as the clock ran, for the screen to say where it happened. */
export type Happened =
  /** A month is over and the next begins. Nothing comes of it: it is for the books, and for whoever keeps the game. */
  | { readonly kind: 'month'; readonly day: number }
  /** The next letter is here. */
  | { readonly kind: 'post' }
  /** A plane is down, and so many more or fewer guests are on the island for it. */
  | { readonly kind: 'plane'; readonly n: number }
  /** The larger planes the hotel manager had ordered are paid for (R422), so many seats; `paidM` null: he let them go, for the money went elsewhere. */
  | { readonly kind: 'planes'; readonly seats: number; readonly paidM: number | null }
  /** A broken pen stands again. */
  | { readonly kind: 'mended'; readonly area: HeartId; readonly pen: number }
  | { readonly kind: 'born'; readonly area: HeartId; readonly range: number; readonly n: number; /** One of them is the young of somebody who has a name (R425). */ readonly calf?: Calf }
  | { readonly kind: 'starved'; readonly area: HeartId; readonly range: number; readonly n: number; readonly of: HunterKind }
  | { readonly kind: 'shot'; readonly area: HeartId; readonly range: number; readonly n: number; readonly paidM: number }
  | { readonly kind: 'moved'; readonly area: HeartId; readonly range: number; readonly to: number; readonly n: number }
  | { readonly kind: 'sold'; readonly area: HeartId; readonly range: number; readonly n: number; readonly paidM: number }
  /** An animal is out (the clock goes on a moment, then stands), and it is over; the big one has come. */
  | { readonly kind: 'out'; readonly area: HeartId; readonly pens: readonly number[] }
  | { readonly kind: 'back'; readonly area: HeartId; readonly result: EscapeResult }
  /** Something of what he gave in the zoo's last year has turned up; `name`: what the animal is called by now. */
  | { readonly kind: 'given'; readonly given: Given; readonly name: string }
  /** One went for its electric fence, and it held. */
  | { readonly kind: 'big' }
  /** Somebody has seen one of the lost; and those sent for one are back, with it or without (R331). */
  | { readonly kind: 'seen'; readonly key: number; readonly name: string; readonly at: SpotId }
  | { readonly kind: 'fetched'; readonly key: number; readonly name: string; readonly home: boolean; readonly area: HeartId; /** Its own pen stood empty, and it is in it. */ readonly pen: number | null }
  | { readonly kind: 'letter';readonly id: LetterId; readonly how: LetterOutcome['how'] | 'more'; readonly paidM: number; /** What it had asked. */ readonly ask: number }
  /** Somebody has written who wants something else than guests; and how it ended: `not`: whoever it was about is not where it could be. */
  /** A day of his own: its morning has come; or it is over, `guests` counted; or there is none, with nobody left to go round (R388). */
  | { readonly kind: 'ownDay'; readonly day: OwnDay }
  | { readonly kind: 'party'; readonly party: Party; readonly how: 'comes' | PartyOutcome['how'] | 'not' }
  /** A clutch lies on the lamp; `met`: a trait nobody had named till now shows in one of its shells. */
  | { readonly kind: 'laid'; readonly area: HeartId; readonly key: number; readonly species: SpeciesId; readonly parents: readonly [string, string]; readonly met?: Trait }
  /** Nobody chose, and the nurse did: so many went to other parks. */
  | { readonly kind: 'nurse'; readonly area: HeartId; readonly key: number; readonly n: number; readonly paidM: number }
  | { readonly kind: 'hatched'; readonly area: HeartId; readonly key: number; readonly who: number; readonly name: string; readonly species: SpeciesId; readonly genes: Genes; readonly parents: readonly [string, string] }
  /** A new order on the board. */
  | { readonly kind: 'order'; readonly key: number }
  /** A sample put in the drawer. */
  | { readonly kind: 'jar'; readonly jar: Jar }
  /** The one he wanted is here. */
  | { readonly kind: 'got'; readonly area: HeartId; readonly who: number; readonly name: string }
  | { readonly kind: 'grown'; readonly area: HeartId; readonly key: number; readonly name: string; readonly species: SpeciesId }
  /** One nobody had a use for has gone to a home of its own (homes.ts). */
  | { readonly kind: 'home'; readonly area: HeartId; readonly name: string; readonly species: SpeciesId; readonly to: number; readonly paidM: number }
  | { readonly kind: 'wish'; readonly heart: HeartId; readonly id: WishId; readonly paidM: number }

/** His areas in the island's order: the landing, then the rest by number and kind. */
export const inOrder = (isle: Pick<Isle, 'areas'>): readonly Area[] => [...isle.areas].sort((a, b) => areaOrder(a.id) - areaOrder(b.id))
/** The first of his of a kind. */
export const firstOf = (isle: Pick<Isle, 'areas'>, kind: Kind): Area | undefined => inOrder(isle).find((a) => kindOf(a.id) === kind)
/** What its ground is: how it looks, and what a range on it feeds. */
export const landOf = (a: Pick<Area, 'id' | 'land'>): AreaSpec['land'] => a.land ?? areaSpec(a.id).land
/** An area as it lies on the island, and all of them, the landing first; and the roads between them (squares/ways.ts). */
export const zoneOn = (a: Pick<Area, 'id' | 'squares' | 'heart' | 'land' | 'site'>): ZoneOn => (a.squares === undefined ? LANDING_ON : { id: a.id, squares: a.squares, halt: heartOf(a).halt, ...(a.land === undefined ? {} : { land: a.land }) })
const ons = new WeakMap<readonly Area[], readonly ZoneOn[]>()
export function zonesOn(isle: Pick<Isle, 'areas'>): readonly ZoneOn[] {
  let out = ons.get(isle.areas)
  if (out === undefined) ons.set(isle.areas, (out = isle.areas.map(zoneOn)))
  return out
}
const waysKnown = new WeakMap<readonly Area[], IsleWays>()
export function waysOn(isle: Pick<Isle, 'areas'>): IsleWays {
  let out = waysKnown.get(isle.areas)
  if (out === undefined) waysKnown.set(isle.areas, (out = waysOf(zonesOn(isle))))
  return out
}
/** His area on a place of the island, metres. */
export function areaUnder(isle: Pick<Isle, 'areas'>, p: { readonly x: number; readonly z: number }): Area | undefined {
  const q = squareAt(Math.floor(p.x / SQUARE_M), Math.floor(p.z / SQUARE_M))
  return q < 0 ? undefined : isle.areas[zonesOn(isle).findIndex((z) => z.squares.includes(q))]
}
/** What an area is called: as he named it, or as the plan has it. */
export const nameOf = (a: Pick<Area, 'id' | 'name'>): string => a.name ?? areaSpec(a.id).name
export const areaName = (isle: Pick<Isle, 'areas'>, id: HeartId): string => nameOf(areaOf(isle, id) ?? { id })
/** The same in the middle of a sentence. */
export const inWords = (name: string): string => name.replace(/^The /, 'the ')
export const areaOf = (isle: Pick<Isle, 'areas'>, id: HeartId): Area | undefined => isle.areas.find((a) => a.id === id)
export const withArea = (isle: Isle, area: Area): Isle => ({ ...isle, areas: isle.areas.map((a) => (a.id === area.id ? area : a)) })
/** A month of the island's, from 0, by the calendar: it runs on from the zoo's. */
export const isleDate = (isle: Pick<Isle, 'since'>, month: number): string => dateOf(isle.since + month)
/** The letter that is open, with what it asks and pays (ask.ts), or null: they have all been met, or the next is on its way. */
export function letterNow({ letter }: Pick<Isle, 'letter'>): (typeof LETTERS)[number] | null {
  const l = letter.waits || letter.at !== undefined ? undefined : LETTERS[letter.open]
  return l ? { ...l, ask: letter.ask ?? l.ask, paysM: letter.paysM ?? l.paysM } : null
}
/** The most guests there have been at once, as far as is known. */
export const mostEver = (isle: Pick<Isle, 'most' | 'guests' | 'nights'>): number => Math.max(isle.most ?? 0, isle.guests, ...isle.nights.map((n) => n.beds))
