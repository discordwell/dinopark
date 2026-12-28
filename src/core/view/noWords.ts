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
import { isLane, type FbPark } from '../frontback/park.ts'
import type { EveningRefused } from '../running/evening.ts'
import type { LastDayRefused } from '../running/lastDay.ts'
import { cashOf, type Run } from '../running/state.ts'
import { COASTER_REFUSED } from './coasterWords.ts'
import { NOT_HERE } from './gardenWords.ts'
import { LINE_REFUSED, TOO_FAR } from './lineWords.ts'
import { glassSays, thingAt } from './lineView.ts'
import { IN_THE_WAY, REFUSED_WHY } from './runWords.ts'
import { capital } from './tunnelWords.ts'

/** What there is to spend, and what the last whole month brought, its costs taken off; null while none is over. */
export interface Purse { readonly cashM: number; readonly monthM: number | null }
export const purseOf = (run: Run): Purse => { const d = run.past.at(-1); return { cashM: cashOf(run), monthM: d ? d.takenM - d.keptM - d.escapesM : null } }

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
  closed: 'It is for the zoo’s last year.', planned: 'One is planned already.', late: 'Too late for this month.', months: 'The zoo is closed by then.', lastDay: 'Farewell parade that month. Choose another.', pen: 'It is not here any more.', ride: 'That ride is not open.',
}

/** Why the town's last day is not to be so; for want of money the button itself says it. */
export const LAST_DAY_NO: Readonly<Record<Exclude<LastDayRefused, 'cash'>, string>> = {
  closed: 'It is for the zoo’s last year.', early: 'The town asks for it from the fourth month on.', held: 'The town has said goodbye already.', late: 'Too late for this month.', months: 'The zoo is closed by then.',
  evening: 'A late opening is planned that month. Choose another.', nobody: 'Add an animal first.', way: 'No path is long enough for a parade.', who: 'One of them is not here any more.', ride: 'That ride is not open.',
  many: 'Full: remove one first.',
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
const named = (park: FbPark, cell: number): string => capital(thingAt(park, cell) ?? 'something')

const NO: { readonly [C in Refusal['code']]: By<C> } = {
  cash: (r, { purse }) => shortOf(r.priceM, { ...purse, cashM: r.cashM }),
  'not-yet': () => 'Not available yet.',
  'off-site': () => REFUSED_WHY['off-site'],
  'parcel-closed': () => REFUSED_WHY['parcel-closed'],
  ground: (r, { park }) => (thingAt(park, r.cell) ? IN_THE_WAY.stands(named(park, r.cell)) : REFUSED_WHY.ground),
  occupied: (r, { park }) => IN_THE_WAY.stands(named(park, r.cell)),
  'touches-pen': (r, { park }) => IN_THE_WAY.touches(thingAt(park, r.cell) ?? 'another pen'),
  'front-blocked': () => REFUSED_WHY['front-blocked'],
  'back-blocked': () => REFUSED_WHY['back-blocked'],
  'door-blocked': (_, { action }) => (action?.type === 'line' || action?.type === 'coaster' ? LINE_REFUSED['door-blocked']! : REFUSED_WHY['door-blocked']),
  'no-path': (_, { action }) => (action?.type === 'line' || action?.type === 'coaster' ? LINE_REFUSED['no-path']! : REFUSED_WHY['no-path']),
  'no-lane': () => REFUSED_WHY['no-lane'],
  fixed: () => 'This cannot be moved or sold.',
  unknown: () => 'It is gone.',
  'not-a-station': () => 'Only a guard station takes it.',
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
    return 'Already done.'
  },
  name: () => 'Enter a name.',
  over: () => 'Nothing more is built here.',
  out: () => 'It escaped: catch it first.',
  'not-broken': () => 'Nothing is broken.',
  lacks: (r) => (r.lack === 'path' ? 'Needs a path to its front.' : 'Needs a keeper yard nearby.'),
  'walls-in': () => 'It would leave no room for the next one.',
  'no-view': (r) => (r.want === 3 ? 'Needs 3 animals of one theme in view.' : 'Needs 5 animals of one theme in view.'),
  span: (_, { park, action }) => (changes(park, action) === 'out' ? `Cable too long without this pylon: ${LINE.reach} squares at most.` : `${TOO_FAR((park.about?.herds.length ?? 0) > 0)} Add a pylon between.`),
  house: (r, { park, action }) => { const how = changes(park, action), it = thingAt(park, r.cell) ?? 'a building'; return how === 'low' ? `Cabins would hit ${it}: keep this pylon high.` : how === 'out' ? `Cabins would hit ${it} without this pylon.` : `Cabins would hit ${it}. Use a high pylon.` },
  tall: () => LINE_REFUSED.tall!,
  'half-line': () => LINE_REFUSED['half-line']!,
  'under-line': (r, { park }) => `${ride(park, 'lines')} goes over here, too low for that${r.cell >= 0 ? '' : ' to stand'}.`,
  low: (r, { park, action }) => { const own = action?.type === 'coaster' && 'id' in action && park.owner[r.cell] === action.id; return `Too low over ${own ? 'its own track' : (r.by === undefined ? null : rideById(park, r.by)?.name) ?? thingAt(park, r.cell) ?? (action?.type === 'line' ? 'the station path' : 'its own track')}: needs ${Math.ceil(r.needM)} m.` },
  post: () => COASTER_REFUSED.post!,
  steep: () => 'Too steep. Change the piece beside it too.',
  'half-track': () => COASTER_REFUSED['half-track']!,
  'under-track': (_, { park }) => `${ride(park, 'coasters')} runs through here.`,
  turn: () => LINE_REFUSED.turn!,
  glass: (r, { park }) => glassSays(park, r),
  way: (r, { park }) => (isLane(park.kind[r.cell]!) ? NOT_HERE.lane : NOT_HERE.way),
  wants: (r) => NOT_HERE[r.what],
}
/** The one ride there is of a sort, by its name. */
const ride = (park: FbPark, of: 'lines' | 'coasters'): string => { const all = park[of] ?? []; return all.length === 1 ? all[0]!.name : of === 'lines' ? 'A gondola' : 'A coaster' }

/** What is said of a refusal at the thing pressed: a whole sentence or two, for every one there is. */
export const noSays = (park: FbPark, action: Action | null, r: Refusal, purse: Purse): string => (NO[r.code] as By<Refusal['code']>)(r, { park, action, purse })
