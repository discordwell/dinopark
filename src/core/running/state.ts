/**
 * The zoo that runs (R245, R246): what one clock carries from the first morning. The park itself stays the builder's
 * value (src/core/frontback); beside it stand the guests now inside, the keepers on their rounds, the day's count and
 * money, the party's ask, and what an animal that got out left the clock waiting for.
 *
 * A Run is changed in place, tick by tick, by step.ts and rounds.ts alone. It is a function of its seed and its log:
 * the same acts at the same ticks give the same zoo on every machine, so a save is the log (log.ts).
 */
import { book, type Books, type InLine, type OutLine } from './books.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { Today } from './back.ts'
import type { FirstPage } from './firstPage.ts'
import type { MoveState } from '../frontback/move.ts'
import type { GoneTo } from '../frontback/left.ts'
import type { FbPark } from '../frontback/park.ts'
import type { RideReading } from '../frontback/rideSight.ts'
import type { EscapeResult, Ended } from '../control/result.ts'
import type { Case, CaseKind } from '../control/state.ts'
import type { Lack } from '../frontback/rules.ts'
import type { Sight } from './sights.ts'
import type { Play } from './playground.ts'
import type { Stroll } from './stroll.ts'
import type { Storms } from './storm.ts'
import type { SceneryKind, Worth } from '../data/scenery.ts'

/** What a guest thinks, as a value; the words are src/core/view/runWords.ts's. */
export type Thought =
  /** Stood at a three-star platform. */
  | 'lovely'
  /** The animal they saw was hungry and hung back. */
  | 'hungry'
  /** Lanes or yards in the view. */
  | 'works'
  /** One more of a kind the zoo already has. */
  | 'same'
  /** Too tired to reach the pen they came for. */
  | 'far'
  /** Waited at a full platform and gave up. */
  | 'full'
  /** The pen is shut: its animal got out, or it is gone. */
  | 'shut'
  /** An animal is loose close by. */
  | 'scared'
  /** Off the gondola: what they saw from it; too tame for them, too wild, too dear; and tired of waiting for a cabin. */
  | 'rode'
  | 'tame'
  | 'wild'
  | 'dear'
  /** Something of the player's own by the walk, seen for the first time (R300). */
  | 'pretty'
  /** Done, and going home. */
  | 'home'

/** What sends a guest away from a pen unseen: each costs the pen its word (RUN_DRAW). */
export type GaveUp = 'far' | 'full' | 'shut'

export interface Party {
  readonly id: number
  readonly size: number
  /** The path cell it came in at and goes home to: the zoo's gate; on the island the road, or the door of the resort it sleeps in. */
  readonly home: number
  /** The path cell it stands on or is leaving. */
  at: number
  /** The cell it walks to; `at` while it stands. */
  to: number
  /** Ticks walked of the `of` this step takes. */
  step: number
  of: number
  /** 'rest': sitting down by the walk for a moment (R300). 'ride': in a gondola's cabin (R288). */
  doing: 'walk' | 'look' | 'wait' | 'rest' | 'ride'
  /** The tick the look or the wait ends. */
  until: number
  /** Its place at the platform or in the line for it. */
  slot: number
  /** The pen it walks to, looks at or waits for; -1 on its way home. */
  pen: number
  /** The pen it came for. */
  readonly came: number
  /** It came for the Maneater there and for nothing else (R451), and pays for it. */
  readonly thrill?: true | undefined
  /** While it looks at one on its way: the pen it goes on to. */
  theirs?: number | undefined
  /** Whether it has had, or missed, what it came for. */
  answered: boolean
  readonly seen: number[]
  /** The pieces of scenery it has used and the path cells it has walked today: it counts once at each. */
  readonly used: number[]
  readonly trod: number[]
  wants: number
  /** Cells it can still walk, and those walked since the gate or since it last sat down. */
  legs: number
  since: number
  /** The kinds of things worth seeing it has passed, the last piece of them, and whether it has bought at a stall by the walk. */
  readonly pretty: Worth[]
  piece: number
  /** The piece it sits on or by, while it rests. */
  seat: number
  bought: boolean
  spentM: number
  thought: Thought | null
  thoughtAt: number
  /** Off a ride and about its garden, while it rests (running/stroll.ts). */
  stroll?: Stroll | undefined
  /** Its children play at `seat`, or wait there for their turn, while it rests (running/playground.ts); and once they have had their turn, that they had it. */
  play?: Play | undefined
  played?: true | undefined
  /** The gondola it waits for or rides in (running/ride.ts): the posts it goes from and to, its cabin, the tick it got on. */
  ride?: PartyRide | undefined
  /** It would not wait for a cabin, and walks till this tick whatever the way. */
  walksTill?: number
  /** The gondola it found too full, and does not ask again. */
  missed?: number
  /** The gondola its thought is about. */
  about?: number
}

export interface PartyRide {
  readonly line: number
  readonly from: number
  readonly to: number
  /** -1 while it waits, and once it is off again. */
  readonly cabin: number
  /** For the ride itself, not to get somewhere. */
  readonly tour: boolean
  readonly on: number
  /** The ride is over and not yet spoken of. */
  readonly done?: true
}

export interface Keeper {
  readonly id: number
  /** The yard (or the lab) it set out from. */
  readonly yard: number
  /** Which of the six (ROSTER), once each animal has one of its own (R410): he goes to his own and to nobody else's. Without it somebody of that yard, whom nobody knows by name. */
  readonly who?: number
  /** Lane cells to walk, and the pen fed on reaching each (or -1). */
  route: readonly { readonly cell: number; readonly feeds: number }[]
  i: number
  step: number
  feedUntil: number
}

/** What one pen did this month. */
export interface PenDay {
  /** Guests who stood at its platform, and those who came for it and gave up. */
  looked: number
  readonly gaveUp: Record<GaveUp, number>
  earnedM: number
  /** Its guests a month by its stars, summed over the month's ticks (divided by them: the month's mean promise). */
  promised: number
  /** Its stars, what it lacks and its platform's tower as the month last had them. */
  stars: 0 | 1 | 2 | 3
  lack: Lack
  tower: 3 | 5 | null
}

/** One month's count, for the books. What an ask is met by is `Run.came`. */
export interface DayTally {
  /** Which month, from 1. */
  readonly day: number
  /** Guests through the gate, and those of them the party counts (none while the Act shuts the park). */
  guests: number
  counted: number
  /** Taken at the gate and the stalls; paid to keepers and stations; paid for animals that got out. */
  takenM: number
  keptM: number
  escapesM: number
  readonly pens: Map<number, PenDay>
  /** How many thought what as they left a platform or turned back. */
  readonly thoughts: Partial<Record<Thought, number>>
  /** Guests each gondola took part of their way, by the pen they went to (-1: home). */
  carried?: Map<number, Map<number, number>>
  /** The most people there were in the zoo at one moment. */
  most?: number
  /** What its money was for (books.ts); absent for a month from before there were books. */
  by?: Books
}

/** What draws guests to a pen now: its promise reached so far, and the word of those who came for it (0 to 1). */
export interface Draw {
  now: number
  word: number
}

/** An animal out of its pen (or two): the clock goes on for a moment, then stands until a result comes (escapes.ts endEscape). */
export interface Escape {
  readonly case: Case
  readonly tick: number
}

/**
 * What an area of the island offers its guests, in place of the zoo's own pens (src/core/areas/walks.ts): the pens at the
 * island's numbers, its ranges and its riding loop.
 */
export interface Offers {
  readonly sights: readonly Sight[]
  /** For each cell of path, the door its guests sleep behind: a resort's, or the road's halt. */
  readonly homes: Int16Array
  /** What a gondola's fare is times here: one guest of the island's is many of the zoo's (data/areas.ts PEN.per). */
  readonly fares?: number
  /** What the gondolas from zone to zone show that have a station here, by their numbers (areas/farRead.ts). */
  readonly far?: ReadonlyMap<number, RideReading>
}

/** What people say of the last escape: its share of the draw as it was over, and the ticks it takes to be forgotten. */
export interface Talk {
  readonly share: number
  readonly from: number
  readonly ticks: number
  /** The animal it is about: its pen, and the name it had. */
  readonly pen: number
  readonly name: string
  /** How many guests it killed; or it was the island's big night; or all of them walked home behind their keepers. */
  readonly hurt?: number
  readonly night?: true
  readonly led?: true
}

/** What one month of the closing year offers (offers.ts). */
export interface Offer {
  /** Who asks: a rancher for the animal, a small zoo for it, two for its sign, a film crew or a class for its rail, a museum for its statue, people with tents for a place by its fence. */
  readonly kind: 'buyer' | 'company' | 'sign' | 'film' | 'class' | 'museum' | 'camp'
  readonly month: number
  /** The tick a month after it came: it is over then. */
  readonly until: number
  readonly pen: number
  readonly species: SpeciesId
  /** $M to the zoo. */
  readonly m: number
  /** How many of its kind came before it: another person asks. */
  readonly nth: number
  /** He said yes: the name the animal had then. */
  readonly taken?: string
}

/** One he made something of that was given or sold away (R391): the pen it had, its name, to whom and on which day; `told`: word of how it lives there has come. */
export interface Gone { readonly pen: number; readonly species: SpeciesId; readonly name: string; readonly to: GoneTo; readonly on: number; readonly told?: true }

/** A night by lamplight he has put on, or will (evening.ts). */
export interface Evening {
  /** The day it is on and the day its posters went up, as the park counts them, and its month of the closing year (of one called before that, the months it was called ahead). */
  readonly on: number
  readonly hung: number
  readonly month: number
  /** The animal on the posters, and the ride that runs late, or null. */
  readonly pen: number
  readonly name: string
  readonly species: SpeciesId
  readonly ride: number | null
  readonly rideName: string | null
  /** Who came that day; null until it is over. */
  readonly guests: number | null
}

/** One of his that goes round on the town's last day: on a float, or on its own feet. */
export interface Walks {
  readonly pen: number
  readonly name: string
  readonly species: SpeciesId
  readonly float: boolean
}
/** The town's last day as he has named it (lastDay.ts), with what is on it; nothing on it is the goodbye that costs nothing. */
export interface LastDay {
  /** The day it is on and the day it was named, as the park counts them, and its month of the closing year. */
  readonly on: number
  readonly hung: number
  readonly month: number
  /** Who goes round, the first first. */
  readonly walk: readonly Walks[]
  /** The pens and rides with rockets over them. */
  readonly sky: readonly number[]
  /** On the island: what he wants the way to go past (areas/ownDay.ts). */
  readonly past?: readonly number[]
  /** And the squares of water with lanterns on them. */
  readonly water?: readonly number[]
  /** The ride that goes last, and the pen whose picture is on its front. */
  readonly ride: number | null
  readonly rideName: string | null
  readonly face: number | null
  readonly paidM: number
  /** Who came that day; null until it is over. */
  readonly guests: number | null
}

/** What a party would come to see (further.ts, R406). */
export type Want =
  /** So many kinds of animal. */
  | { readonly kind: 'kinds'; readonly n: number }
  /** Water, shade and a scratching post at the rail of one of them, or of every one. */
  | { readonly kind: 'close' }
  | { readonly kind: 'each' }
  /** Another of its kind where the animal of this pen sees it. */
  | { readonly kind: 'kin'; readonly pen: number }
  /** So many kinds from one ride. */
  | { readonly kind: 'ride'; readonly n: number }
  /** So many people in the zoo at one moment, in the month they come. */
  | { readonly kind: 'inside'; readonly n: number }
/** The second half of an ask that was met before its own date (R406): the money now, or more of it if there is what they would like by then. */
export interface Further {
  readonly round: number
  /** The letter's own month, at the end of which they come and look. */
  readonly by: number
  readonly want: Want
  /** $M with the next post; and in its place, once they have come, if it was there and if it was not. */
  readonly nowM: number
  readonly moreM: number
  readonly elseM: number
  /** He has asked them to come. */
  readonly goes: boolean
  /** They have been: whether it was there. */
  readonly shown?: boolean
}

/** A letter not opened yet: the round it opens (the one past the zoo's last is the closure's), and the tick it opens itself. */
export interface Sealed {
  readonly round: number
  readonly opensAt: number
}

/** What happened, for the screen and the sound; kept for a while and never read by a rule. */
export type RunEvent =
  /** `grantM`: what the party pays with the next post once its ask is met. */
  | { readonly kind: 'letter'; readonly round: number; readonly grantM: number }
  /** A letter lies there, not opened (R308). */
  | { readonly kind: 'sealed'; readonly round: number }
  /** A new kind for the garden, with the morning (R309). */
  | { readonly kind: 'shed'; readonly piece: SceneryKind }
  /** The coaster can be laid from now on (R324). */
  | { readonly kind: 'coaster' }
  /** `paysM`: what the next post brings, or after a bridge what it brings once the ask is met. */
  | { readonly kind: 'stamp'; readonly stamp: 'met' | 'late' | 'bridge' | 'missed'; readonly round: number; readonly counted: number; readonly demand: number; readonly byDay: number; readonly paysM: number }
  /** Money that comes with the post: what a party pays. And the lanes the lab lays to pens that stood before there were any, out of the letter's money. */
  | { readonly kind: 'party'; readonly round: number; readonly m: number; /** For the second half of its ask, as it was seen. */ readonly again?: Further }
  /** They have come and looked, on the evening of the letter's own day. */
  | { readonly kind: 'further'; readonly further: Further }
  | { readonly kind: 'lanes'; readonly pens: readonly number[]; readonly m: number }
  /** With the Ministry's news: what the land bought in the last days before it had cost. */
  | { readonly kind: 'landBack'; readonly m: number }
  /** A month is over and the next begins. Nothing comes of it: it is for the books, and for whoever keeps the game. */
  | { readonly kind: 'month'; readonly day: number }
  | { readonly kind: 'pay'; readonly cell: number; readonly m: number }
  | { readonly kind: 'gaveUp'; readonly pen: number; readonly why: GaveUp }
  | { readonly kind: 'out'; readonly pen: number }
  | { readonly kind: 'back'; readonly result: EscapeResult }
  | { readonly kind: 'news'; readonly news: 'closure' | 'noDice' | 'nothingGreat' | 'lease' | 'resorts' }
  | { readonly kind: 'offer'; readonly offer: Offer }
  /** Nobody answered, and the month it was for is over. */
  | { readonly kind: 'offerOver'; readonly offer: Offer }
  /** Word of one that went away: how it lives there. */
  | { readonly kind: 'fares'; readonly gone: Gone }
  /** What was promised of one of his has been fetched, and paid for (offers.ts giftGoes). */
  | { readonly kind: 'fetched'; readonly offer: Offer }
  /** A night by lamplight is over, and so many came. */
  | { readonly kind: 'evening'; readonly evening: Evening }
  /** The town's last day is over. */
  | { readonly kind: 'lastDay'; readonly day: LastDay }
  /** DinoTopia's next animal, after the first; null: they have more, and we have no room. */
  | { readonly kind: 'sale'; readonly species: SpeciesId | null; /** The very first, a month's turn, or room where there was none. */ readonly why: 'first' | 'month' | 'room' }
  | { readonly kind: 'cut' }

export type Timed<T> = T & { readonly tick: number }

/** Where the run stands in the game: the parties' rounds, the year the zoo has to close, or gone from the zoo. */
export type Stage = 'rounds' | 'closing' | 'moved'

export interface Run {
  readonly seed: number
  tick: number
  /** An area of the island: what it offers. Null in the zoo, whose pens say it (sights.ts `sightsIn`). */
  offers: Offers | null
  /** The park as the last act left it. Its cash is that moment's: `cashOf` adds what has come and gone since. */
  park: FbPark
  /** What he has clicked since this morning, for Z (back.ts); it goes with no save. */
  did?: Today
  /** $M come in and gone out since the last act. */
  flowM: number
  stage: Stage
  /** The round whose letter is the closure's instead, or null: every round, and the night at the end. */
  readonly endsAt: number | null
  /** The year the zoo has to close (move.ts), from its news on. */
  move: MoveState | null
  parties: Party[]
  nextParty: number
  /** Guests the draw owes the gate, a fraction of a party among them. */
  owed: number
  /** The same of those who come for a Maneater alone (R451). */
  thrills: number
  readonly draw: Map<number, Draw>
  /** Pens shut until a tick. */
  readonly shut: Map<number, number>
  keepers: Keeper[]
  nextKeeper: number
  /** The guests the party counts who came in the last month, up to this tick: what every ask is met by; and of them, how many came at each tick of a month, for those a month ago to go out of it again. */
  came: number
  readonly cameAt: Uint16Array
  /** The month that runs. */
  today: DayTally
  /** Every month before this one, oldest first. */
  readonly past: DayTally[]
  /** Post without a letter since the zoo's last ask; and the lines of the closing year this month has still to say (RUN_WHEN.news). */
  quiet?: number | undefined
  toSay?: readonly ('noDice' | 'nothingGreat' | 'lease' | 'resorts')[] | undefined
  /** Ticks the men have been at each broken pen (rounds.ts mends); absent while none is. */
  mending?: ReadonlyMap<number, number> | undefined
  /** Parties that crossed each path cell this month. */
  readonly passed: Uint16Array
  /** Guests who sat on, bought at or first saw each piece of the player's scenery this month, by its id. */
  readonly used: Map<number, number>
  escape: Escape | null
  /** The kinds of escape met so far, oldest first; the pen of the last, and the tick it was over. */
  readonly met: CaseKind[]
  lastOut: number
  lastOver: number
  /** The last of them, whole; absent before the first, and in a save from before 2026-12-31. */
  ended?: Ended | undefined
  /** The day the first can come; null before the first round with keepers. */
  firstEscapeOn: number | null
  talk: Talk | null
  /** How restless each animal is, by its pen (unrest.ts); since which tick the Threat window has named it; and the pen of the one that was owed him as the first. */
  unrest: ReadonlyMap<number, number>
  named?: ReadonlyMap<number, number> | undefined
  first?: number | undefined
  /** The storms (storm.ts); absent until the first escape is behind him or is to be one. */
  storms?: Storms | undefined
  /** The closing year's month: its offer while it stands, and every one there has been, DinoTopia's sales among them. */
  offer: Offer | null
  readonly offered: Offer[]
  /** Those of months gone by that wait for a yes or a no yet (offers.ts isPatient), the oldest first; absent while there is none. */
  waiting?: readonly Offer[] | undefined
  /** Those he made something of that are gone, the oldest first; absent until one is. */
  gone?: readonly Gone[] | undefined
  /** The animals DinoTopia has had for sale, oldest first. */
  readonly sales: SpeciesId[]
  /** Guests come for a star of the films from a tick on: the share more its pen draws. */
  readonly fame: Map<number, { readonly share: number; readonly from: number }>
  /** The tick until which people camp by a fence; the month the town was told goodbye, or null. */
  campers: number
  goodbye: number | null
  /** The nights by lamplight he has put on, the oldest first; absent until there is one. */
  evenings?: readonly Evening[] | undefined
  /** The town's last day, once he has named it: planned, today's, or over. `goodbye` is its month. */
  lastDay?: LastDay | undefined
  /** The tick the next post comes, while a stamp waits for it; null otherwise. */
  letterAt: number | null
  /** A letter that has come and is not opened yet (R308): it asks for nothing till the player opens it, or till the morning of `opensOn`, when it opens itself. */
  sealed: Sealed | null
  /** What the party whose ask he met before its day would come to see; absent where nobody asks, and once it is paid. */
  further?: Further | undefined
  /** The morning on which the keepers asked who goes to whom (carers.ts, R410), and whether that is settled; absent until they have. */
  carers?: { readonly on: number; readonly over?: true } | undefined
  /** The town's paper wants one of them on its first page, or has had it there (firstPage.ts, R411); absent until it writes. */
  page?: FirstPage | undefined
  /** The day the coaster came (11 section 2b); absent until it has. */
  coaster?: number
  /** The day the round's letter came: the calendar's first. */
  openedOn: number
  /** The cut has come (04 8.3): the night is ahead and the clock is over. */
  cut: boolean
  readonly events: Timed<RunEvent>[]
  /** How many events there have been: a reader who has seen `n` reads the last `told - n`. */
  told: number
}

/** The cash at this tick. */
export const cashOf = (run: Run): number => run.park.cashM + run.flowM

export const emptyDay = (day: number): DayTally => ({
  day, guests: 0, counted: 0, takenM: 0, keptM: 0, escapesM: 0, pens: new Map(), thoughts: {},
})

export function penDay(tally: DayTally, pen: number): PenDay {
  let p = tally.pens.get(pen)
  if (!p) tally.pens.set(pen, (p = { looked: 0, gaveUp: { far: 0, full: 0, shut: 0 }, earnedM: 0, promised: 0, stars: 0, lack: null, tower: null }))
  return p
}

/** How many events a run keeps for the screen to read. */
const EVENTS_KEPT = 400
export function tell(run: Run, event: RunEvent): void {
  run.events.push({ ...event, tick: run.tick })
  run.told++
  if (run.events.length > EVENTS_KEPT * 2) run.events.splice(0, run.events.length - EVENTS_KEPT)
}

/** Money in on the clock, counted in the month. */
export function pay(run: Run, m: number, cell: number, line: InLine): void {
  run.flowM += m
  run.today.takenM += m
  book(run.today, line, m)
  tell(run, { kind: 'pay', cell, m })
}
/** Money out: the bills run out tick by tick, and nothing is told of it. `by`: the same by its lines. */
export function spend(run: Run, m: number, by: Readonly<Partial<Record<OutLine, number>>>): void {
  if (m <= 0) return
  run.flowM -= m
  run.today.keptM += m
  for (const [line, part] of Object.entries(by) as [OutLine, number][]) book(run.today, line, part)
}
