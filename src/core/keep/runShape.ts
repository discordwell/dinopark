/** The shapes (shape.ts) of the zoo's clock as it is kept, with everybody on their feet; the island's areas walk by the same. How to change one: keep.ts. */
import { BOOK_LINES, type BookLine, type Books } from '../running/books.ts'
import type { Cause, Fault } from '../data/breaks.ts'
import type { Aim, Case, CaseKind, Death, Order, TimedOrder } from '../control/state.ts'
import type { Fight } from '../control/escape.ts'
import type { EscapeResult, Ended, Went } from '../control/result.ts'
import { LANDING, type MoveLineId } from '../data/theMove.ts'
import { SCENERY_DOES } from '../data/scenery.ts'
import type { Carried, MoveState } from '../frontback/move.ts'
import { N } from '../frontback/park.ts'
import type { DayTally, Draw, Evening, Further, GaveUp, Gone, Keeper, LastDay, Offer, Party, PartyRide, PenDay, Run, Sealed, Stage, Talk, Thought, Want } from '../running/state.ts'
import type { FirstPage, OnPage } from '../running/firstPage.ts'
import type { Play } from '../running/playground.ts'
import type { Stroll } from '../running/stroll.ts'
import type { Storm, Storms } from '../running/storm.ts'
import type { HeartId } from '../data/areas.ts'
import { MONTH_TICKS } from '../running/clock.ts'
import { cameDated, sealedDated, wantDated } from './dated.ts'
import { goneTo, parkShape, species } from './parkShape.ts'
import { bool, cellsOf, either, flag, later, list, mapOf, maybe, namesOf, notKept, num, oneOf, orNull, recordOf, str, thing, whole, type Maybe, type Shape } from './shape.ts'

const thought = namesOf<Thought>({ lovely: 1, hungry: 1, works: 1, same: 1, far: 1, full: 1, shut: 1, scared: 1, rode: 1, tame: 1, wild: 1, dear: 1, pretty: 1, home: 1 })

export const cause = namesOf<Cause>({ storm: 1, hungry: 1, stirred: 1, cabins: 1, maneater: 1, wire: 1, first: 1 })
export const caseKind = namesOf<CaseKind>({ first: 1, hunter: 1, runner: 1, pair: 1, large: 1, rain: 1, two: 1 })
export const caseShape: Shape<Case> = thing<Case>({ kind: caseKind, pens: whole(num), rain: bool, seed: num, road: maybe(num), enters: maybe(num), empty: flag, whys: maybe(list(cause)) })
const spot = thing<{ readonly x: number; readonly y: number }>({ x: num, y: num })
const aim: Shape<Aim> = {
  is: 'animal or spot',
  read: (raw, on) => (typeof raw === 'object' && raw !== null && 'beast' in raw ? { beast: num.read(raw.beast, on) } : { spot: spot.read((raw as { spot?: unknown } | null)?.spot, on) }),
  write: (a) => a,
}
const order: Shape<Order> = either<'kind', Order>('kind', {
  send: thing<Extract<Order, { kind: 'send' }>>({ kind: oneOf('send'), unit: num, aim }),
  arms: thing<Extract<Order, { kind: 'arms' }>>({ kind: oneOf('arms'), arms: oneOf('stun', 'lethal'), unit: maybe(num) }),
  gate: thing<Extract<Order, { kind: 'gate' }>>({ kind: oneOf('gate'), gate: num, shut: bool }),
  clear: thing<Extract<Order, { kind: 'clear' }>>({ kind: oneOf('clear'), at: spot }),
})
/** `area`: the shape of a storm's zone; the zoo's storms have none. */
export const stormsShape = (area: Maybe<HeartId>): Shape<Storms> => thing<Storms>({ n: num, since: num, now: maybe(thing<Storm>({ pen: num, area, on: num, told: num, went: flag, shut: flag })) })
export const fightShape: Shape<Fight> = thing<Fight>({ orders: list(thing<TimedOrder>({ tick: num, order })), tick: num })
export const resultShape: Shape<EscapeResult> = thing<EscapeResult>({
  pen: num, billM: num, rounds: oneOf('stun', 'lethal'), team: num, killed: num, kind: caseKind, rain: bool, seconds: num, menHurt: num,
  animals: list(thing<EscapeResult['animals'][number]>({ pen: num, name: str, fate: oneOf('home', 'carried', 'shot', 'dead', 'gone'), led: flag, hurt: bool, at: maybe(num), killed: maybe(num), putDown: flag, why: maybe(cause), species: maybe(species) })),
  deaths: maybe(list(thing<Death>({ pen: num, fault: namesOf<Fault>({ hard: 1, moderate: 1, little: 1 }), team: maybe(num), seconds: maybe(num), darts: flag, metres: maybe(num) }))),
  went: maybe(list(thing<Went>({ kind: oneOf('team', 'keepers'), building: num, road: flag, men: num, down: num, fired: num, took: list(num), brought: list(num) }))),
  // Until 2026-12-27 nobody died of one, and it counted those who were hurt.
}, (raw) => ('killed' in raw ? raw : { ...raw, killed: raw.hurt }))
export const ended = maybe(thing<Ended>({ on: str, when: str, result: resultShape, told: maybe(thing<NonNullable<Ended['told']>>({ share: num, months: num })) }))

const ride = thing<PartyRide>({ line: num, from: num, to: num, cabin: num, tour: bool, on: num, done: flag })
const party = thing<Party>({
  id: num, size: num, home: num, at: num, to: num, step: num, of: num, doing: oneOf('walk', 'look', 'wait', 'rest', 'ride'), until: num, slot: num, pen: num, came: num, thrill: flag, theirs: maybe(num), answered: bool, seen: list(num), used: list(num), trod: list(num), wants: num, legs: num, since: num,
  pretty: list(oneOf(...SCENERY_DOES.worth)), piece: num, seat: num, bought: bool, spentM: num, thought: later(orNull(thought), null), thoughtAt: num, ride: maybe(ride), walksTill: maybe(num), missed: maybe(num), about: maybe(num), stroll: maybe(thing<Stroll>({ from: num, pieces: list(num) })), play: maybe(thing<Play>({ out: num, from: num, to: num, places: list(num) })), played: flag,
})
const keeper = thing<Keeper>({ id: num, yard: num, who: maybe(num), route: whole(thing<Keeper['route'][number]>({ cell: num, feeds: num })), i: num, step: num, feedUntil: num })
const penDay = thing<PenDay>({
  looked: num, gaveUp: thing<Record<GaveUp, number>>({ far: num, full: num, shut: num }), earnedM: num, promised: num, stars: oneOf(0, 1, 2, 3), lack: later(orNull(oneOf('path', 'bowl', 'eye')), null), tower: later(orNull(oneOf(3, 5)), null),
})
/** A month's money by its lines. */
export const books = recordOf(namesOf<BookLine>(BOOK_LINES), num) as Shape<Books>
const tally = thing<DayTally>({
  day: num, guests: num, counted: num, takenM: num, keptM: num, escapesM: num, pens: mapOf(num, penDay), thoughts: recordOf(thought, num) as Shape<DayTally['thoughts']>, carried: maybe(mapOf(num, mapOf(num, num))), most: maybe(num), by: maybe(books),
})
export const talk = thing<Talk>({ share: num, from: num, ticks: num, pen: num, name: str, hurt: maybe(num), night: flag, led: flag })
export const offerKind = namesOf<Offer['kind']>({ buyer: 1, company: 1, sign: 1, film: 1, class: 1, museum: 1, camp: 1 })
const offer = thing<Offer>({ kind: offerKind, month: num, until: num, pen: num, species, m: num, nth: num, taken: maybe(str) })
const sealed = thing<Sealed>({ round: num, opensAt: num }, sealedDated)
const wants: Shape<Want> = either<'kind', Want>('kind', {
  kinds: thing<Extract<Want, { kind: 'kinds' }>>({ kind: oneOf('kinds'), n: num }),
  close: thing<Extract<Want, { kind: 'close' }>>({ kind: oneOf('close') }),
  each: thing<Extract<Want, { kind: 'each' }>>({ kind: oneOf('each') }),
  kin: thing<Extract<Want, { kind: 'kin' }>>({ kind: oneOf('kin'), pen: num }),
  ride: thing<Extract<Want, { kind: 'ride' }>>({ kind: oneOf('ride'), n: num }),
  inside: thing<Extract<Want, { kind: 'inside' }>>({ kind: oneOf('inside'), n: num }),
})
const want: Shape<Want> = { ...wants, read: (raw, on) => wants.read(wantDated(raw, on.from), on) }
const further = thing<Further>({ round: num, by: num, want, nowM: num, moreM: num, elseM: num, goes: bool, shown: maybe(bool) })
const page = thing<FirstPage>({ on: num, of: maybe(thing<OnPage>({ pen: num, name: str, species, line: str })), printed: maybe(num), own: flag })

const moveLine = namesOf<MoveLineId>({ goodNews: 1, badNews: 1, clock: 1, noDice: 1, nothingGreat: 1, lease: 1, resorts: 1 })
const evening = thing<Evening>({ on: num, hung: num, month: num, pen: num, name: str, species, ride: orNull(num), rideName: orNull(str), guests: orNull(num) })
const lastDay = thing<LastDay>({
  on: num, hung: num, month: num, walk: list(thing<LastDay['walk'][number]>({ pen: num, name: str, species, float: bool })), sky: list(num), past: maybe(list(num)), water: maybe(list(num)), ride: orNull(num), rideName: orNull(str), face: orNull(num), paidM: num, guests: orNull(num),
})
/** The year the zoo has to close, without the zoo: that is the run's own (keep.ts puts it back). */
export type YearLeft = Omit<MoveState, 'park'>
const year = thing<YearLeft>({
  month: num, said: list(moveLine), paid: orNull(num), moved: orNull(thing<Carried>({ month: num, forced: bool, cashM: num, councilM: later(num, LANDING.usualM), animals: list(species), waited: num, heard: list(moveLine) })), late: flag,
})

/** What of a zoo's clock is kept. What has happened is not: the screen has shown it, and no rule reads it. */
export type RunKept = Omit<Run, 'move' | 'offers' | 'events' | 'told' | 'did'> & { readonly year: YearLeft | null }

const walking = {
  seed: num, tick: num, flowM: num, endsAt: orNull(num), parties: list(party), nextParty: num, owed: num, thrills: later(num, 0), draw: mapOf(num, thing<Draw>({ now: num, word: num })), shut: mapOf(num, num), keepers: list(keeper), nextKeeper: num,
  came: later(num, 0), cameAt: later(cellsOf(Uint16Array, MONTH_TICKS), () => new Uint16Array(MONTH_TICKS)), today: tally, past: list(tally), passed: cellsOf(Uint16Array, N), used: mapOf(num, num), escape: orNull(thing<NonNullable<Run['escape']>>({ case: caseShape, tick: num })), talk: later(orNull(talk), null), mending: maybe(mapOf(num, num)),
}
export const runShape: Shape<RunKept> = thing<RunKept>({
  ...walking, park: parkShape, stage: namesOf<Stage>({ rounds: 1, closing: 1, moved: 1 }), year: orNull(year),
  met: list(caseKind), lastOut: num, lastOver: num, ended, firstEscapeOn: orNull(num), offer: later(orNull(offer), null), offered: list(offer), waiting: maybe(list(offer)), gone: maybe(list(thing<Gone>({ pen: num, species, name: str, to: goneTo, on: num, told: flag }))),
  unrest: later(mapOf(num, num), () => new Map()), named: maybe(mapOf(num, num)), first: maybe(num), storms: maybe(stormsShape(notKept)), sales: list(species), fame: mapOf(num, thing<{ readonly share: number; readonly from: number }>({ share: num, from: num })), campers: num, goodbye: orNull(num), letterAt: orNull(num), sealed: orNull(sealed), further: maybe(further), evenings: maybe(list(evening)), lastDay: maybe(lastDay), carers: maybe(thing<NonNullable<Run['carers']>>({ on: num, over: flag })), page: maybe(page), coaster: maybe(num), openedOn: num, cut: bool,
  quiet: maybe(num), toSay: maybe(list(oneOf('noDice', 'nothingGreat', 'lease', 'resorts'))),
}, cameDated)

/** One area's guests and keepers on their feet; the rest of its run is the island's to say. */
export type WalkKept = Pick<Run, keyof typeof walking>
export const walkShape: Shape<WalkKept> = thing<WalkKept>(walking)
