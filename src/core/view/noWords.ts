/**
 * Why a press did nothing, and what would do instead (R380): one table for every refusal the rules know, said at the thing that was pressed
 * (src/game/builder/no.ts), in the words the hand has for it already. A button that only made a noise had brought a player near to closing
 * the game ("a refusing noise, no word why", day-4, 2026-12-26).
 */
import { rideById } from '../frontback/rides.ts'
import { LINE } from '../data/gondola.ts'
import type { Action, Refusal } from '../frontback/actions.ts'
import { coasterById } from '../frontback/coasterRead.ts'
import { runFor, trainsMost } from '../frontback/coaster.ts'
import { cabinsMost, lineById, ropeOf } from '../frontback/line.ts'
import { cheb, isLane, isPath, penById, penEnds, type FbPark } from '../frontback/park.ts'
import type { EveningRefused } from '../running/evening.ts'
import type { LastDayRefused } from '../running/lastDay.ts'
import { cashOf, type Run } from '../running/state.ts'
import { NOT_HERE } from './gardenWords.ts'
import { TOO_FAR } from './lineWords.ts'
import { glassSays, thingAt } from './lineView.ts'
import { NO_WHY, partNo } from './refusals.ts'

/** What there is to spend, and what the last whole month brought, its costs taken off; null while none is over. */
export interface Purse { readonly cashM: number; readonly monthM: number | null }
export const purseOf = (run: Run): Purse => { const d = run.past.at(-1); return { cashM: cashOf(run), monthM: d ? d.takenM - d.keptM - d.escapesM : null } }
/** What he can have in his hand within a month: what he has, what the last month left him, and what the post brings (running/rounds.ts dueM). The hand says of a price how far off it is by the same month. */
export const soonM = ({ cashM, monthM }: Purse, postM = 0): number => cashM + Math.max(0, monthM ?? 0) + postM

/** Where money is not what is asked about. */
export const NO_PURSE: Purse = { cashM: 0, monthM: null }

/** A sum as the garden's prices have it: "$1.8M", "$40K". */
const sum = (m: number): string => (m < 0.0995 ? `$${Math.max(1, Math.ceil(m * 1000 - 1e-6))}K` : `$${(Math.ceil(m * 10 - 1e-6) / 10).toFixed(1)}M`)
/** While an animal is out the zoo's letters and sums wait. */
export const NO_NOW = 'Catch the escaped animal first.'
export const NOTHING_BACK = 'Nothing to undo.'
/** The last thing he did today stands under something that came after it. */
export const BACK_STUCK = 'Too late to undo this.'
/** Beside a box for a name that has all the letters it may have, as one more is typed (day-4, D242). */
export const NAME_FULL = (most: number): string => `${most} letters at most.`
/** On the button that takes back what was just paid for; `m`: with its sign. */
export const UNDO = (m: string): string => `Undo ${m}`
/** Before a price that can be more, by the ways that go with it. */
export const FROM = (m: string): string => `from ${m}`
/** Beside or under a price that is more than he has. */
export const HAS = (m: string): string => `you have ${m}`
/** Beside a price he cannot pay, where the bank would lend what is wanting: land, a hotel, a coaster's plan, and nowhere else. Two of ten knew what it cost and what they had, and not how to get the rest (2026-12-30). */
export const BORROW = (m: number): string => `Borrow $${m}M`
/** What is missing for a price, by itself: beside the price on a button that cannot be paid yet. */
export const SHORT = (priceM: number, cashM: number): string => `${sum(priceM - cashM)} short`
/** And how fast it comes. */
export const shortOf = (priceM: number, { cashM, monthM }: Purse): string =>
  `${SHORT(priceM, cashM)}.${monthM === null ? '' : monthM >= 0.05 ? ` You earn ${sum(monthM)} a month.` : ' You lose money each month.'}`

/** On the small buttons of a card that are at their end: the same whether they are pointed at, pressed, or refused by the rules. */
export const MOST = {
  oneCabin: 'At least one cabin.',
  cabins: (n: number): string => `Too short for more than ${n} ${n === 1 ? 'cabin' : 'cabins'}.`,
  oneTrain: 'At least one train.',
  trains: (n: number): string => `Too short for more than ${n} ${n === 1 ? 'train' : 'trains'}.`,
  free: 'Already free.',
  turn: 'No room to turn it.',
  end: 'This end must meet the station.',
} as const

/** Why the posters for a night by lamplight are not hung so; for want of money the button itself says it. */
export const EVENING_NO: Readonly<Record<Exclude<EveningRefused, 'cash'>, string>> = {
  closed: 'It is for the zoo’s last year.', planned: 'One is planned already.', late: NO_WHY.late, months: NO_WHY.closed, lastDay: 'Farewell parade that month. Choose another.', pen: NO_WHY.gone, ride: NO_WHY.rideClosed,
}

/** Why the town's last day is not to be so; for want of money the button itself says it. */
export const LAST_DAY_NO: Readonly<Record<Exclude<LastDayRefused, 'cash'>, string>> = {
  closed: 'It is for the zoo’s last year.', early: 'The town asks for it from the fourth month on.', held: 'The town has said goodbye already.', late: NO_WHY.late, months: NO_WHY.closed,
  evening: 'A late opening is planned that month. Choose another.', nobody: NO_WHY.nobody, way: NO_WHY.parade, who: 'One of them is not here any more.', ride: NO_WHY.rideClosed,
  many: NO_WHY.full,
}

type Lay = Extract<Action, { readonly type: 'line'; readonly do: 'lay' }>
/** What of a standing gondola this would change: a tower made low, or something taken out of it. */
const changes = (park: FbPark, a: Action | null): 'low' | 'out' | null => {
  const lay = a?.type === 'line' && a.do === 'lay' && a.id !== null ? (a as Lay) : null, was = lay && lineById(park, lay.id!)
  if (!lay || !was) return null
  if (lay.posts.length < was.posts.length) return 'out'
  return lay.posts.some((p, i) => { const q = was.posts[i]; return p.what === 'mast' && q?.what === 'mast' && !p.high && q.high }) ? 'low' : null
}

type By<C extends Refusal['code']> = (r: Extract<Refusal, { readonly code: C }>, at: { readonly park: FbPark; readonly action: Action | null; readonly purse: Purse }) => string
/** What stands there, by its name: the button that was pressed may be far from it. */
const taken = (park: FbPark, cell: number): string => { const thing = thingAt(park, cell); return thing ? NO_WHY.inTheWay(thing) : NO_WHY.taken }
/** Where nothing may be planted for those who pass: in a pen that is before a gate, or where a ride's glass runs. */
export const nearWay = (park: FbPark, cell: number): string => {
  const pen = penById(park, park.owner[cell]!), ends = pen && penEnds(pen), whose = pen || isPath(park.kind[cell]!) || isLane(park.kind[cell]!) ? undefined : park.pens.find((p) => { const { front, back } = penEnds(p); return front === cell || (back === cell && !p.tunnel) })
  return NO_WHY.near(whose ? `${whose.name}’s gate` : isLane(park.kind[cell]!) ? 'the staff path' : !ends ? 'the path' : [ends.front, ends.back].some((e) => e >= 0 && cheb(e, cell) <= 1) ? 'the gate' : 'the glass tunnel')
}

const NO: { readonly [C in Refusal['code']]: By<C> } = {
  cash: (r, { purse }) => shortOf(r.priceM, { ...purse, cashM: r.cashM }),
  'not-yet': () => 'Not available yet.',
  'off-site': () => NO_WHY.land,
  'parcel-closed': (r, { park }) => partNo(park, r) ?? NO_WHY.landYet,
  ground: () => NO_WHY.ground,
  wood: () => NO_WHY.wood,
  occupied: (r, { park }) => taken(park, r.cell),
  'touches-pen': () => NO_WHY.pens,
  'front-blocked': () => NO_WHY.front,
  'back-blocked': () => NO_WHY.back,
  // A station has no way round of its own: it is set where its door is free.
  'door-blocked': (_, { action }) => (action?.type === 'line' || action?.type === 'coaster' ? NO_WHY.doorway : NO_WHY.door),
  'no-path': () => NO_WHY.path,
  'no-lane': () => NO_WHY.staffPath,
  fixed: () => 'This cannot be moved or sold.',
  unknown: () => NO_WHY.gone,
  'not-a-station': () => 'Needs a security station.',
  same: (_, { park, action }) => {
    if (action?.type === 'land') return 'You own every plot.'
    if (action?.type === 'line' && action.do === 'set' && action.set.cabins !== undefined) {
      const l = lineById(park, action.id), most = l ? cabinsMost(l, ropeOf(park, l).long) : 1
      return action.set.cabins < 1 ? MOST.oneCabin : MOST.cabins(most)
    }
    if (action?.type === 'coaster' && action.do === 'set' && action.set.trains !== undefined) {
      const c = coasterById(park, action.id), run = c && runFor(c), most = run ? trainsMost(run) : 1
      return action.set.trains < 1 ? MOST.oneTrain : MOST.trains(most)
    }
    if ((action?.type === 'line' || action?.type === 'coaster') && action.do === 'back') return NOTHING_BACK
    return NO_WHY.done
  },
  name: () => NO_WHY.name,
  over: () => 'Nothing more is built here.',
  out: () => 'It escaped: catch it first.',
  'not-broken': () => 'Nothing is broken.',
  lacks: (r) => (r.lack === 'path' ? 'Needs a path to its front.' : 'Needs a keeper yard nearby.'),
  'walls-in': () => 'It would leave no room for the next one.',
  'no-view': (r) => (r.want === 3 ? 'Needs 3 animals of one theme in view.' : 'Needs 5 animals of one theme in view.'),
  span: (_, { park, action }) => (changes(park, action) === 'out' ? `Cable too long without this pylon: ${LINE.reach} squares at most.` : `${TOO_FAR(LINE.reach, (park.about?.herds.length ?? 0) > 0)} Add a pylon between.`),
  house: (r, { park, action }) => { const how = changes(park, action), it = thingAt(park, r.cell) ?? 'a building'; return how === 'low' ? `Cabins would hit ${it}: keep this pylon high.` : how === 'out' ? `Cabins would hit ${it} without this pylon.` : `Cabins would hit ${it}. Use a high pylon.` },
  tall: () => NO_WHY.over,
  'half-line': () => NO_WHY.apart,
  'under-line': (_, { park }) => NO_WHY.under(ride(park, 'lines')),
  low: (r, { park, action }) => { const own = action?.type === 'coaster' && 'id' in action && park.owner[r.cell] === action.id; return `Too low over ${own ? 'its own track' : (r.by === undefined ? null : rideById(park, r.by)?.name) ?? thingAt(park, r.cell) ?? (action?.type === 'line' ? 'the station path' : 'its own track')}: needs ${Math.ceil(r.needM)} m.` },
  post: () => NO_WHY.support,
  steep: () => 'Too steep. Change the piece beside it too.',
  'half-track': () => NO_WHY.finish,
  'under-track': (_, { park }) => NO_WHY.under(ride(park, 'coasters')),
  turn: () => NO_WHY.turn,
  glass: (r, { park }) => glassSays(park, r),
  way: (r, { park }) => nearWay(park, r.cell),
  wants: (r) => NOT_HERE[r.what],
}
/** The one ride there is of a sort, by its name. */
const ride = (park: FbPark, of: 'lines' | 'coasters'): string => { const all = park[of] ?? []; return all.length === 1 ? all[0]!.name : of === 'lines' ? 'A gondola' : 'A coaster' }

/** What is said of a refusal at the thing pressed: a whole sentence or two, for every one there is. */
export const noSays = (park: FbPark, action: Action | null, r: Refusal, purse: Purse): string => (NO[r.code] as By<Refusal['code']>)(r, { park, action, purse })
