/**
 * The town's last day as its card and the page read it (running/lastDay.ts, R382), pure: who could go round and what each costs, over what rockets
 * could go up, which rides could go last, which months there are and how many more would come; and every word that is said of it.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { bornCoat, type Genes } from '../data/genes.ts'
import { LAST_DAY, RUN_CLOSING } from '../data/running.ts'
import { attentionOrder } from '../frontback/attention.ts'
import { penById } from '../frontback/park.ts'
import { rideById } from '../frontback/rides.ts'
import { ridesOpen } from '../running/evening.ts'
import { NOTHING_ON_IT, drawsMore, lastDayAhead, lastDayM, lastDayNow, lastDayOpen, lastDayRefused, walkM, type LastDayAsked, type LastDayRefused } from '../running/lastDay.ts'
import { sightsOf } from '../running/sights.ts'
import { cashOf, type LastDay, type Run } from '../running/state.ts'
import { walkWay } from '../running/walkWay.ts'

export interface LastDayView {
  /** All he has, the one he cares for most first; where in the line it goes, from 1, or null where it stays in its pen; and what it costs on foot and on a float. */
  readonly who: readonly { readonly pen: number; readonly name: string; readonly species: SpeciesId; readonly coat?: string; readonly genes?: Genes; readonly at: number | null; readonly float: boolean; readonly footM: number; readonly floatM: number }[]
  /** What rockets could go up over. */
  readonly sky: readonly { readonly id: number; readonly name: string; readonly on: boolean }[]
  readonly rides: readonly { readonly id: number; readonly name: string }[]
  /** The months there are, and how many more would come than on a day like today. */
  readonly months: readonly { readonly ahead: number; readonly month: number; readonly more: number }[]
  /** What is picked now: as he picked it, less what is gone. */
  readonly asked: LastDayAsked
  readonly costM: number
  /** What it costs more than what is paid already: below nought, so much comes back. */
  readonly moreM: number
  readonly haveM: number
  readonly refused: LastDayRefused | null
  /** The day that is named already, and whether the card shows it as it is. */
  readonly named: LastDay | null
  readonly same: boolean
  /** The squares they go over, and how many of his rails they go past. */
  readonly way: readonly number[]
  readonly past: number
}

/** What the assistant would put on it, for him to change: the three he cares for most on their own feet, and the first of them last. */
function proposed(run: Run): Omit<LastDayAsked, 'ahead'> {
  const best = attentionOrder(run.park).flatMap(({ pen }) => (penById(run.park, pen) ? [pen] : [])).slice(0, 3)
  return { walk: best.reverse().map((pen) => ({ pen, float: false })), sky: [], ride: null, face: null }
}
const alike = (a: LastDayAsked, d: LastDay, today: number): boolean =>
  d.on === today + a.ahead && a.ride === d.ride && (a.ride === null || a.face === d.face) && a.sky.join() === d.sky.join() && a.walk.map((w) => `${w.pen}${w.float}`).join() === d.walk.map((w) => `${w.pen}${w.float}`).join()

/** Null while it cannot be named or changed: before the fourth month of the closing year, and once it has begun. */
export function lastDayView(run: Run, picked: Partial<LastDayAsked>): LastDayView | null {
  const { park } = run, named = lastDayAhead(run)
  if (run.stage !== 'closing' || !run.move || run.move.month < LAST_DAY.from || (run.goodbye !== null && !lastDayOpen(run)) || !park.pens.length) return null
  const base: Omit<LastDayAsked, 'ahead'> = named ? { walk: named.walk.map(({ pen, float }) => ({ pen, float })), sky: named.sky, ride: named.ride, face: named.face } : proposed(run)
  const rides = ridesOpen(park), here = (id: number): boolean => penById(park, id) !== undefined
  const ride = picked.ride === undefined ? base.ride : picked.ride, walk = (picked.walk ?? base.walk).filter((w) => here(w.pen)), face = picked.face === undefined ? base.face : picked.face
  const free = { walk, sky: (picked.sky ?? base.sky).filter((id) => here(id) || rideById(park, id) !== undefined), ride: rides.some((r) => r.id === ride) ? ride : null, face: null as number | null }
  // Nobody chosen for its front: whoever walks last.
  if (free.ride !== null) free.face = face !== null && here(face) ? face : walk.at(-1)?.pen ?? park.pens[0]!.id
  const can = LAST_DAY.told.map((_, ahead) => ahead).filter((ahead) => !['late', 'months'].includes(lastDayRefused(run, { walk: [], sky: [], ride: null, face: null, ahead }) ?? ''))
  const wish = picked.ahead ?? (named ? named.on - park.day : 1), ahead = can.includes(wish) ? wish : can[0] ?? 0, asked = { ...free, ahead }
  const costM = lastDayM(park, asked), moreM = costM - (named?.paidM ?? 0), way = walkWay(park), draws = sightsOf(park).reduce((n, s) => n + s.guests, 0)
  const order = attentionOrder(park).map((a) => a.pen), pens = [...park.pens].sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99))
  return {
    who: pens.map((p) => { const i = asked.walk.findIndex((w) => w.pen === p.id); const coat = p.coat ?? bornCoat(p.genes); return { pen: p.id, name: p.name, species: p.species, ...(coat ? { coat } : {}), ...(p.genes ? { genes: p.genes } : {}), at: i < 0 ? null : i + 1, float: asked.walk[i]?.float ?? false, footM: walkM(p.species, false), floatM: walkM(p.species, true) } }),
    sky: [...pens.map((p) => ({ id: p.id, name: p.name })), ...rides].map((x) => ({ ...x, on: asked.sky.includes(x.id) })),
    rides, asked, costM, moreM, haveM: cashOf(run), refused: lastDayRefused(run, asked), named, same: named !== null && alike(asked, named, park.day), way: way?.cells ?? [], past: way?.past.length ?? 0,
    months: can.map((n) => ({ ahead: n, month: run.move!.month + n + 1, more: Math.round(draws * (RUN_CLOSING.goodbye + drawsMore(costM, named && n + park.day > named.hung ? n + park.day - named.hung : n))) })),
  }
}
/** What a click on the card makes of what is picked: an animal put in the line or taken out of it (`who`), on foot or on a float (`how`), one place sooner (`up`), a place in the sky, the ride, whose picture is on its front, the month; anything else, nothing on it. */
export function lastDayPicks({ asked }: LastDayView, action: string, id: string): LastDayAsked {
  const n = Number(id), { walk, sky } = asked, i = walk.findIndex((w) => w.pen === n)
  switch (action) {
    case 'who': return { ...asked, walk: i < 0 ? [...walk, { pen: n, float: false }] : walk.filter((w) => w.pen !== n), ...(i >= 0 && walk.length === 1 ? { sky: [], ride: null, face: null } : {}) }
    case 'how': return { ...asked, walk: walk.map((w) => (w.pen === n ? { ...w, float: !w.float } : w)) }
    case 'up': { const next = [...walk]; next.splice(i - 1, 0, ...next.splice(i, 1)); return { ...asked, walk: next } }
    case 'sky': return { ...asked, sky: sky.includes(n) ? sky.filter((s) => s !== n) : [...sky, n] }
    case 'ride': return { ...asked, ride: id === '' ? null : n }
    case 'face': return { ...asked, face: n }
    case 'month': return { ...asked, ahead: n }
    default: return { ...asked, ...NOTHING_ON_IT }
  }
}
/** What stands for it under the clock: whether it can be named or changed now, and the day that is named. */
export function lastDayLine(run: Run): { readonly can: boolean; readonly says: string | null } {
  const d = lastDayAhead(run), can = lastDayView(run, {}) !== null
  return { can, says: d ? (lastDayNow(run) ? T.today(d) : T.named(d)) : can ? T.does(run.move!.said.includes('lease')) : null }
}

const people = (n: number): string => n.toLocaleString('en-US')
/** Names one after another: "A, B and C". */
const names = (of: readonly string[]): string => (of.length < 2 ? of.join('') : `${of.slice(0, -1).join(', ')} and ${of.at(-1)}`)
const millions = (m: number): string => `$${m.toFixed(1)}M`

const T = {
  /** The button under the clock, and the card's title. */
  title: 'One last day for the town',
  /** `found`: the island is named, and whoever has said goodbye stays away. */
  does: (found: boolean): string => `Everyone comes once more${found ? ', and few after' : ''}. The council counts them.`,
  named: (d: LastDay): string => `The town’s last day is in month ${d.month + 1}.${d.paidM > 0 ? ` ${millions(d.paidM)} is paid.` : ''}`,
  today: (d: LastDay): string => (d.walk.length ? 'Today is the town’s last day. They go round at a quarter past six.' : 'Today is the town’s last day.'),
  /** On the card. */
  one: 'ONE LAST DAY',
  month: (month: number): string => `month ${month}`,
  who: 'Who goes round',
  how: (past: number): string => `They go round on your paths, past ${past} of your rails. The last one stops, and stays with the town for the evening.`,
  foot: 'On foot',
  float: 'On a float',
  sooner: (name: string): string => `${name} one place sooner`,
  last: 'goes last',
  nobody: 'Nobody goes round. The town comes to say goodbye, as towns do.',
  sky: 'Rockets over',
  each: (m: string): string => `${m} each`,
  ride: 'The last ride',
  noRide: 'None',
  face: 'On its front',
  when: 'When',
  in: (ahead: number, month: number): string => (ahead === 0 ? 'Today' : ahead === 1 ? 'Next month' : `Month ${month}`),
  more: (n: number): string => `+${people(n)} guests`,
  council: 'The council counts that day: how many come at once, and how many came to say goodbye. What is on it brings some more, and so does telling the town early. A little of the money comes back so.',
  give: (m: string): string => `Give them this day ${m}`,
  free: 'Say goodbye. Nothing to pay',
  change: (m: number): string => (m > 0.05 ? `Change it, ${millions(m)} more` : m < -0.05 ? `Change it, ${millions(-m)} back` : 'Change it'),
  isSo: 'It is named so already.',
  off: (m: string): string => `Call it off${m ? `, ${m} back` : ''}`,
  /** Until when it can still be changed. */
  till: 'Until noon of that day you can change it.',
  /** The page while they go round. */
  walks: 'The town’s last day',
  along: 'Go along',
  /** In place of it while the last ride runs. */
  goes: (ride: string): string => `The last ride: ${ride}`,
  pause: 'Pause',
  goOn: 'Go on',
  panels: 'Show the panels',
  /** On the page that asks before he leaves. */
  leaves: 'The town’s last day',
  leavesSo: (d: LastDay): string => `It is in month ${d.month + 1}. If we go now there is none${d.paidM > 0 ? `, and the ${millions(d.paidM)} for it comes back` : ''}.`,
  leavesToday: (d: LastDay): string => `It is tonight. If we go now nobody goes round, and the ${millions(d.paidM)} for it comes back.`,
} as const
export const LAST_DAY_WORDS = T

/** The assistant's: that the town asks for it; on its morning; and what it came to. */
export const LAST_DAY_SAYS = {
  asks: 'The town asks for one last day with all of them, before we go. It can be a small one, and it can be one they tell their children about. You say in which month.',
  today: (d: LastDay): string => (d.walk.length ? `Today is the town’s last day with us. At a quarter past six ${d.walk.length === 1 ? `${d.walk[0]!.name} goes` : 'they go'} round. We take down the platforms by the way for that, so that everybody sees.` : 'Today is the town’s last day with us. Everybody is coming.'),
  over: (d: LastDay, best: boolean): string => `${people(d.guests ?? 0)} came to say goodbye${d.walk.length ? ` to ${names(d.walk.map((w) => w.name))}` : ''}.${best ? ' We have never had so many.' : ''}`,
} as const

/** On the last card: who went round, and who came. */
export const lastDayTold = (d: LastDay | undefined): string =>
  (d && d.guests !== null && d.walk.length ? `The town’s last day, in month ${d.month + 1}: ${people(d.guests)} people. ${d.walk.length > 1 ? `${names(d.walk.slice(0, -1).map((w) => w.name))} went round, and ${d.walk.at(-1)!.name} last.` : `${d.walk[0]!.name} went round.`}` : '')
/** Under its photograph. */
export const lastDayPrint = (d: LastDay, guests: number): string => `Our last day with the town, month ${d.month + 1}. ${people(guests)} people, and ${names(d.walk.map((w) => w.name))}.`
