/**
 * What there is to read of those who write and want something else than more guests (core/areas/parties.ts, R378): who it is, what he wants of which animal and by when, what it costs and what it
 * pays, each in one sentence and once (R442). Nobody explains himself, nobody thanks (R443): who comes is seen standing there. `a` and `b` are the player's own animals by name.
 */
import { lastDayOf, type Missing } from '../areas/parties.ts'
import type { Sets } from '../areas/setBy.ts'
import type { Friend, Party, PartyOutcome, Said } from '../areas/state.ts'
import type { AgainKey, GreatKey, HeartId, SeenHow } from '../data/areas.ts'
import { monthNamed } from '../running/clock.ts'

/** How many of them stand at the rail or before what was set for them (day-4, D143). `small`: of those, the children. */
export interface Heads { readonly all: number; readonly small?: number }
interface Writer { readonly from: string; readonly stand?: Heads }

/** Who writes. A kept game has them by their place here: one may have another name, and none may be taken out. */
const SEES: Readonly<Record<SeenHow, readonly Writer[]>> = {
  water: [{ from: 'A painter' }, { from: 'A man who writes books' }, { from: 'An old sea captain' }],
  window: [{ from: 'A keeper who has retired' }, { from: 'Two sisters' }, { from: 'A judge' }],
  rail: [{ from: 'A photographer' }, { from: 'Class 5a' }, { from: 'A man from the radio' }],
  loop: [{ from: 'A riding school' }, { from: 'A man of eighty' }, { from: 'A tailor of riding coats' }],
}
const RAIL: readonly Writer[] = [
  { from: 'A sculptor', stand: { all: 1 } }, { from: 'A string quartet', stand: { all: 4 } }, { from: 'A father', stand: { all: 2, small: 1 } }, { from: 'A house that makes coats', stand: { all: 13 } },
]
export const QUIET: readonly Writer[] = [{ from: 'The bird counters' }, { from: 'A film star' }, { from: 'Thirty bad sleepers' }]
/** Those whose wish he has met write once more about the same animal (R395, data/areas.ts AGAIN), for something he sets with his own hands; these come and look at it. */
const AGAIN_STAND: Partial<Readonly<Record<AgainKey, Heads>>> = {
  'water:0': { all: 1 }, 'water:2': { all: 1 }, 'window:0': { all: 1 }, 'window:1': { all: 2 }, 'rail:0': { all: 1 }, 'rail:1': { all: 41, small: 40 }, 'rail:2': { all: 1 }, 'loop:0': { all: 12, small: 11 },
  'loop:1': { all: 2 }, 'day:0': { all: 1 }, 'day:1': { all: 4 }, 'day:2': { all: 2, small: 1 }, 'day:3': { all: 9 }, 'quiet:0': { all: 5 },
}
/** The three great houses (data/areas.ts GREAT). */
const GREAT_FROM: Readonly<Record<GreatKey, Writer>> = {
  television: { from: 'The television people', stand: { all: 7 } }, airline: { from: 'The airline' }, cruise: { from: 'The cruise line', stand: { all: 11 } },
}
/** Who wrote first, by the same key. */
function firstOf(key: AgainKey): Writer {
  const [how, i] = key.split(':') as [SeenHow | 'day' | 'quiet', string]
  return (how === 'day' ? RAIL : how === 'quiet' ? QUIET : SEES[how])[Number(i)]!
}
const saidBy = (said: Said): Writer => {
  const [what, ...rest] = said.split(':'), key = rest.join(':')
  if (what === 'great') return GREAT_FROM[key as GreatKey]
  const stand = AGAIN_STAND[key as AgainKey]
  return { from: firstOf(key as AgainKey).from, ...(stand ? { stand } : {}) }
}

/**
 * Those he met in the zoo's last year (runWords.ts OFFER_SAYS) and who have turned up here since (givenWords.ts), about the animal they came for: its rail for a day, and in
 * which ways they want to see it (data/areas.ts FRIEND_SEES). By who asked first of his kind, and who after.
 */
const FRIENDS: Partial<Readonly<Record<Friend['kind'], readonly (Required<Writer> & { readonly sees: readonly SeenHow[] })[]>>> = {
  sign: [{ from: 'The two from the engagement', stand: { all: 2 }, sees: ['water', 'window'] }],
  film: [{ from: 'The film crew', stand: { all: 9 }, sees: ['rail'] }, { from: 'The band with the record', stand: { all: 4 }, sees: ['loop'] }],
  museum: [{ from: 'The town museum', stand: { all: 1 }, sees: [] }],
  class: [{ from: 'Class 3b', stand: { all: 27, small: 26 }, sees: ['rail', 'loop'] }, { from: 'The old couple with their chairs', stand: { all: 2 }, sees: ['water', 'window'] }],
  camp: [{ from: 'The forty with their tents', stand: { all: 40 }, sees: ['loop', 'rail'] }, { from: 'The choir', stand: { all: 16 }, sees: ['water'] }],
}
function writerOf(p: Pick<Party, 'kind' | 'nth' | 'how' | 'friend' | 'said'>): Writer {
  if (p.said) return saidBy(p.said)
  const met = p.friend && FRIENDS[p.friend.kind], one = met && met[Math.min(p.friend!.nth, met.length - 1)]!
  if (one && (p.kind === 'rail' || (p.how && one.sees.includes(p.how)))) return p.kind === 'rail' ? one : { from: one.from }
  const all = p.kind === 'sees' ? SEES[p.how!] : p.kind === 'rail' ? RAIL : QUIET
  return all[p.nth % all.length]!
}
export const PARTY_FROM = (p: Pick<Party, 'kind' | 'nth' | 'how' | 'friend' | 'said'>): string => writerOf(p).from
/** What he wants, as he asks for it: the same words his row has till it is done. `since`: the months of the calendar before the island's first (Isle.since). */
export const PARTY_ASKS = (p: Party, names: readonly string[], since: number): string => (p.kind === 'rail' ? `${names[0]}’s rail to themselves in ${monthNamed(since + p.by)}.` : `${PARTY_SHORT(p, names, 0, since)}.`)
/**
 * What of it is no money and can be seen (R419), said before the money: the plane's tail, a film of it at dusk, those who come and stand there, or a picture that he keeps. Null where a day of
 * his is paid for: he had that himself.
 */
export type Gives = 'tail' | 'film' | 'come' | 'print'
export function givesOf(p: Pick<Party, 'kind' | 'nth' | 'how' | 'friend' | 'said'>): Gives | null {
  if (p.said === 'great:airline') return 'tail'
  if (p.said === 'great:television') return 'film'
  return p.kind === 'sees' ? 'print' : p.kind === 'sets' ? (writerOf(p).stand ? 'come' : 'print') : null
}
const THE = (from: string): string => from.replace(/^An? /, 'The ')
const NUMBER = ['', '', 'Both', 'All three', 'All four', 'All five', 'All six', 'All seven', 'All eight', 'All nine']
export function PARTY_GIVES(p: Pick<Party, 'kind' | 'nth' | 'how' | 'friend' | 'said'>, names: readonly string[]): string | null {
  const a = names[0] ?? '', { from, stand } = writerOf(p)
  switch (givesOf(p)) {
    case 'tail': return `The tail of their plane in ${a}’s colours`
    case 'film': return `A film of ${a}`
    case 'come': return stand!.all === 1 ? `${THE(from)} comes to look` : `${NUMBER[stand!.all] ?? `All ${stand!.all}`} of them come to look`
    case 'print': return `A picture of ${names[1] ? `${a} and ${names[1]}` : a}, to keep`
    default: return null
  }
}
export const PRINT_HANGS = 'It hangs on your wall.'
/** Under the picture he is given, and on his wall. */
export const PRINT_SAYS = (from: string, names: readonly string[], date: string): string => `${names.filter(Boolean).join(' and ')}, ${date}. From ${low(from).replace(/^an? /, 'the ')}`
/** At the end of a month: whom the television people, served in it, film just now; a click on that shows it. `day`: which month, as the island counts them, from one. `who`: the animal, by its number among the kin. */
export const DUSK_FILM = (parties: readonly PartyOutcome[], day: number, name: (who: number) => string): readonly { readonly text: string; readonly who: number }[] =>
  parties.filter((p) => p.how === 'met' && p.day === day && p.said === 'great:television' && p.who.length > 0).map((p) => ({ who: p.who[0]!, text: `${name(p.who[0]!)} is on television now: click to watch.` }))
/** Of those who have a rail for a month, how many stand at it. */
export const PARTY_STANDS = (p: Party): Heads => writerOf(p).stand ?? { all: 6 }
/** And of those who have turned up for an animal he gave them once, on the day their letter says that they are here. */
export const FRIENDS_STAND = (g: Friend): Heads | null => { const met = FRIENDS[g.kind], one = met?.[Math.min(g.nth, met.length - 1)]; return g.kind === 'sign' || g.kind === 'class' || g.kind === 'camp' ? one?.stand ?? null : null }
/** Those who come to look at what he set for them, for a day or two after: how many stand there. */
export const CAME_TO_SEE = (said: PartyOutcome['said']): Heads | null => (said && (said.startsWith('again:') || said.startsWith('great:')) ? saidBy(said as Said).stand ?? null : null)

/** So many of a thing, as a sentence has them, in the words of the garden's list. */
const THINGS: Readonly<Record<Sets['piece'], readonly [string, string]>> = {
  flowers: ['bed of flowers', 'beds of flowers'], hedge: ['hedge', 'hedges'], trees: ['tree', 'trees'], bench: ['bench', 'benches'], lamp: ['lamp', 'lamps'], swing: ['swing', 'swings'], seesaw: ['see-saw', 'see-saws'], sandpit: ['sandpit', 'sandpits'], wall: ['piece of wall', 'pieces of wall'], stall: ['stall', 'stalls'], fountain: ['fountain', 'fountains'],
  arch: ['arch over a walk', 'arches over a walk'], topiary: ['bush of the topiary', 'bushes of the topiary'], statue: ['statue', 'statues'], roof: ['roof', 'roofs'], rack: ['rack', 'racks'], pool: ['pool', 'pools'], shade: ['shade tree', 'shade trees'], post: ['post to scratch on', 'posts to scratch on'], stone: ['stone', 'stones'], ride: ['ride', 'rides'],
  easel: ['painter’s deck', 'painters’ decks'], telescope: ['telescope', 'telescopes'], bandstand: ['bandstand', 'bandstands'], kites: ['kite meadow', 'kite meadows'], phone: ['phone box', 'phone boxes'], tap: ['tap', 'taps'], shelter: ['shelter', 'shelters'], cycles: ['bicycle rack', 'bicycle racks'], fireplace: ['fireplace', 'fireplaces'],
}
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const thingsOf = (s: Sets): string => (s.n === 1 ? `${/^[aeiou]/.test(THINGS[s.piece][0]) ? 'an' : 'a'} ${THINGS[s.piece][0]}` : `${COUNT[s.n] ?? s.n} ${THINGS[s.piece][1]}`)
/** Where it has to stand to count. */
const whereOf = (s: Sets, a: string): string => { const of = s.piece === 'statue' ? `of ${a} ` : ''; return s.at === 'landing' ? `${of}near the arrivals hall` : inPen(s) ? `for ${a}` : of ? `${of}by its pen` : `by ${a}’s pen` }
const inPen = (s: Sets): boolean => s.piece === 'shade' || s.piece === 'post'

const sum = (m: number): string => `$${m < 10 ? m.toFixed(1) : Math.round(m)}M`
/** Within a sentence. */
const low = (from: string): string => `${from.charAt(0).toLowerCase()}${from.slice(1)}`

/** The letter that counts guests, where a day asked for falls on its own: whose it is, how many, by which night. */
export interface Counts { readonly from: string; readonly ask: number; readonly by: number }
/** What it costs him, in plain figures. */
export function PARTY_COSTS(p: Party, letter: Counts | null, since: number): string {
  // Where two are to be seen together, a statue of the one will stand in for it (parties.ts statueFor).
  const statue = p.who.length > 1 ? ', and a statue instead pays half' : ''
  switch (p.kind) {
    case 'sets': return p.sets!.piece === 'ride' ? `The pen moved beside a ride is about ${sum(p.costM)}.`
      : `${inPen(p.sets!) ? 'Inside its fence' : p.sets!.at === 'landing' ? 'Anywhere near the arrivals hall' : 'Within a square and a half of its fence'}, ${p.costM < 0.05 ? 'for nothing' : `about ${sum(p.costM)}`}.`
    case 'sees': return p.how === 'rail' ? `One moved beside the other is about ${sum(p.costM)}${statue}.`
      : p.how === 'loop' ? `The pen moved beside the loop is about ${sum(p.costM)}.`
      : `${p.way === 'animal' ? 'An animal moved' : p.way === 'resort' ? 'A resort moved' : 'A resort built'} for it is about ${sum(p.costM)}${statue}.`
    // A second sentence only where the month is the last one of somebody else's letter: it is the one or the other.
    case 'rail': return `${p.fewer} fewer ${p.fewer === 1 ? 'guest' : 'guests'} that month, about ${sum(p.costM)} less.${letter?.by === p.by ? ` ${letter.from}: ${letter.ask} guests by the end of it.` : ''}`
    case 'quiet': return `${p.fewer} ${p.fewer === 1 ? 'guest goes' : 'guests go'} home, about ${sum(p.costM)} less in two months.${letter && letter.by <= lastDayOf(p) ? ` ${letter.from}: ${letter.ask} guests by ${monthNamed(since + letter.by)}.` : ''}`
  }
}
/** Yes and no to one who asks for a month. */
export const PARTY_YES = (p: Party, since: number): string => `${p.kind === 'quiet' ? 'Keep it quiet' : `${monthNamed(since + p.by)} is theirs`} +${sum(p.paysM)}`
export const PARTY_NO = (p: Party): string => (p.kind === 'quiet' ? 'We stay open' : 'Not that month')
/** Its row among what is asked for. */
export function PARTY_SHORT(p: Party, names: readonly string[], now: number, since: number): string {
  const [a, b] = names, by = monthNamed(since + p.by), last = monthNamed(since + lastDayOf(p))
  switch (p.kind) {
    case 'sets': return p.sets!.piece === 'ride' ? `A ride that goes past ${a}, by ${by}` : `${thingsOf(p.sets!).replace(/^./, (c) => c.toUpperCase())} ${whereOf(p.sets!, a!)}, by ${by}`
    case 'sees': return `${p.how === 'water' ? `${a} and water, out of one window` : p.how === 'window' ? `${a} and ${b}, out of one window` : p.how === 'loop' ? `The riding loop past ${a}` : `${a} and ${b}, seen from one rail`}, by ${by}`
    case 'rail': return now === p.by ? `${a}’s rail is theirs this month` : `${a}’s rail is theirs in ${by}`
    case 'quiet': return now < p.by ? `No more than ${p.most} guests in ${by} and ${last}` : `No more than ${p.most} guests to the end of ${last}`
  }
}
/** Where it did not come to be. */
export const PARTY_ENDS = {
  /** `why`: what was still missing, in the words its row had (day-7, D370: "Never told why not"). */
  missed: (from: string, why: string): string => `${from} went home without it${why && `: ${why}`}.`,
  gone: (from: string, a: string): string => `${from} had the rail, ${a} was not there, and nothing is paid.`,
} as const
/** The assistant, once for each who writes, as one of the things it is about comes to hand where it would do. */
export const PARTY_GROUND = (from: string): string => `On the violet ground ${low(from)} would have it.`
/** In the hand, of the one they have written about, by the place it is held over; and where no ground here would do (day-4, D138: "the hover never said if it would do"). */
export const PARTY_HAND = {
  does: (from: string): string => `${from} would have it so`,
  not: (from: string): string => `Not as ${low(from)} wants it: on the violet it is`,
  none: (from: string): string => `No ground here is as ${low(from)} wants it`,
} as const
/** With one of the things somebody asks for in the hand: how many there would be with it; and where it does not count, where it would. */
export const PARTY_COUNTS = (p: Party, has: number): string => (p.sets!.n === 1 ? `${PARTY_FROM(p)} would have it so: +${sum(p.paysM)}` : `For ${low(PARTY_FROM(p))}: ${Math.min(has, p.sets!.n)} of ${p.sets!.n}`)
export const PARTY_VIOLET = (p: Party): string => `Not for ${low(PARTY_FROM(p))} there: on the violet it counts`
/** With one in the hand that would not count anywhere he looks now: it is asked for in another part of the island (`where`: "the landing"), or it is of somebody else (D317). */
export const PARTY_ELSEWHERE = (p: Party, a: string, where: string): string => `For ${low(PARTY_FROM(p))} it has to stand ${p.sets!.at === 'landing' ? 'near the arrivals hall' : `by ${a}’s pen`}, at ${where}`
export const PARTY_OF_OTHER = (p: Party, a: string): string => `${PARTY_FROM(p)} asked for one of ${a}`
/** While a loop or a ride is drawn that does not go by yet. */
export const PARTY_PAST = (from: string, a: string): string => `${from} would have it go past ${a}`
/** In its row: what is still missing (day-4, D151: "the two stand side by side and nothing happens, do not know what is missing"). `name`: by its number among the kin; `area`: the heart's name. */
export function PARTY_MISSING(m: Missing, name: (who: number) => string, area: (id: HeartId) => string): string {
  switch (m.what) {
    case 'crate': return `${name(m.who)} is in no pen yet`
    case 'loose': return `${name(m.who)} runs free: this wants it in a pen`
    case 'apart': return `${name(m.who)} is in ${area(m.area)}`
    case 'far': return `Their rails are ${m.squares} squares apart: ${m.most} at most`
    case 'window': return m.wants === 'water' ? `A window has ${name(m.has!)} in it, and no water` : m.has === null ? `No window has ${name(m.wants)} in it` : `A window has ${name(m.has)} in it, not ${name(m.wants)}`
    case 'loop': return `The loop does not go by ${name(m.who)}`
    case 'sets': return m.n === 1 ? '' : `${m.has} of ${m.n} so far`
  }
}
/** And of a statue that stands there for one of the two and does not do yet (day-7, D359: "his card says nothing about whether it does"). */
export const PARTY_STATUE = (s: { readonly of: number; readonly by: number; readonly squares: number | null; readonly most: number }, name: (who: number) => string): string =>
  (s.squares === null ? `No window has ${name(s.by)} and ${name(s.of)}’s statue in it` : `${name(s.of)}’s statue is ${s.squares} squares from ${name(s.by)}’s rail: ${s.most} at most`)
/** On its card while its rail is somebody's. */
export const PARTY_HAS = (from: string): string => `${from} has the rail this month, and nobody else.`
/** On the strip while the island is quiet. */
export const PARTY_QUIET = (wants: number): string => `${wants} want to come`
