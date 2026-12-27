/**
 * A day of his own as its card and the page read it (areas/ownDay.ts, R388), pure: what it would be as it lies before him, which is whole from the first moment on;
 * what a click on the card or on the island makes of it; and every word that is said of it. Nothing here says that something is missing.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { attentionOf } from '../frontback/attention.ts'
import type { Lives, OwnDay, OwnDayAsked, OwnDayRefused } from '../areas/ownDay.ts'
import { drawsOn, goesM, livesAt, mayHaveDays, ownDayAhead, ownDayM, ownDayNow, ownDayOpen, ownDayRefused } from '../areas/ownDay.ts'
import { kinOf } from '../areas/bred.ts'
import { calledNow, inTheHall } from '../areas/given.ts'
import { readIsle } from '../areas/reading.ts'
import { asPen, looseIn, type Living } from '../areas/roamers.ts'
import { areaOf, nameOf, type Area, type Given, type Isle } from '../areas/state.ts'
import { OWN_DAY, type HeartId, type LetterId } from '../data/areas.ts'
import { bornCoat, type Genes } from '../data/genes.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { KIND, cellOf, isPath, penById, penEnds, xOf, yOf, type FbPen, type FbPiece } from '../frontback/park.ts'
import { middleOf } from '../frontback/pieces.ts'
import { rideById } from '../frontback/rides.ts'
import { ridesOpen } from '../running/evening.ts'
import { hidesWay, walkWay } from '../running/walkWay.ts'
import { CALLED } from './gardenWords.ts'
import { inARow } from './momentWords.ts'

export interface Beast extends Lives { readonly name: string; readonly species: SpeciesId; readonly coat?: string; readonly genes?: Genes }
export interface OwnDayView {
  readonly asked: OwnDayAsked
  readonly who: Beast
  /** Who goes round, in their order, each with what it costs. */
  readonly walk: readonly (Beast & { readonly float: boolean; readonly m: number })[]
  /** Everybody else of his, those of that area first and those he cares for most before the others. */
  readonly rest: readonly Beast[]
  readonly places: readonly { readonly id: number; readonly name: string }[]
  readonly rides: readonly { readonly id: number; readonly name: string }[]
  /** His areas, and whether one can go round there. */
  readonly areas: readonly { readonly id: HeartId; readonly name: string; readonly way: boolean }[]
  /** How many waters have lanterns. */
  readonly waters: number
  readonly days: readonly { readonly ahead: number; readonly day: number }[]
  /** How many more would come on it than on a day like today. */
  readonly more: number
  readonly costM: number
  readonly moreM: number
  readonly prices: { readonly foot: (s: SpeciesId) => number; readonly sky: number; readonly water: number; readonly ride: number }
  readonly refused: OwnDayRefused | null
  readonly named: OwnDay | null
  readonly same: boolean
  readonly way: readonly number[]
  /** What he has pointed at for them to go past, by its number in `asked.past`, and whether they do: `far` is more than one walk takes in, `cut` has no walk to it. */
  readonly stops: readonly { readonly id: number; readonly name: string; readonly is: 'past' | 'far' | 'cut' }[]
  /** The houses and stations that stand before the way as the evening is seen: a square of each, and how many squares of the way are gone behind it. */
  readonly hides: readonly { readonly what: string; readonly at: number; readonly squares: number }[]
}

/** A house before the way, as a sentence begins with it. */
function houseOf(a: Area, id: number): string {
  const ride = rideById(a.site, id), house = a.site.buildings.find((b) => b.id === id)
  const hotel = a.resorts.find((r) => r.id === id)
  return hotel ? hotel.name ?? 'The resort' : ride ? `The station of ${ride.name}` : a.nursery?.id === id ? 'The nursery' : house?.kind === 'station' ? 'The guard station' : house?.kind === 'yard' || house?.kind === 'lab' ? 'The keepers’ yard' : 'A house'
}
/** The square in the middle of all that is this one's. */
function middleOfHouse(site: Area['site'], id: number): number {
  const all = [...site.owner.keys()].filter((c) => site.owner[c] === id && site.kind[c] === KIND.building), mid = (of: (c: number) => number): number => (Math.min(...all.map(of)) + Math.max(...all.map(of))) >> 1
  return cellOf(mid(xOf), mid(yOf))
}
/** The square a piece of his garden stands on, and those beside it: from there it is gone past (running/walkWay.ts). */
function round(piece: FbPiece): number[] { const { x, z } = middleOf(piece), i = Math.floor(x / M), j = Math.floor(z / M); return [-1, 0, 1].flatMap((dj) => [-1, 0, 1].map((di) => cellOf(i + di, j + dj))) }
/** Each thing he has pointed at, in his order. */
function stopsOf(a: Area, past: readonly number[], met: readonly number[]): OwnDayView['stops'] {
  return past.flatMap((id): OwnDayView['stops'][number][] => {
    const pen = penById(a.site, id), ride = rideById(a.site, id), piece = a.site.decor?.find((d) => d.id === -id)
    const name = pen ? `${pen.name}’s rail` : ride?.name ?? (piece && CALLED(piece))
    return name === undefined ? [] : [{ id, name, is: met.includes(id) ? 'past' : (pen ? [penEnds(pen).front] : piece ? round(piece) : ride!.stops.map((s) => s.door)).some((c) => c >= 0 && isPath(a.site.kind[c]!)) ? 'far' : 'cut' }]
  })
}
const beast = (area: HeartId, p: Living): Beast => { const coat = p.coat ?? bornCoat(p.genes); return { area, pen: p.id, name: p.name, species: p.species, ...(coat ? { coat } : {}), ...(p.genes ? { genes: p.genes } : {}) } }
/** How much of him is in one of them. */
const much = (isle: Isle, a: Area, p: FbPen): number =>
  (isle.bred.got.some((g) => g.who === p.who) ? 40 : 0) + (p.named ? 6 : 0) + (p.coat || p.look ? 4 : 0) + (kinOf(isle.bred, p.who)?.of ? 5 : 0) + (p.zoo ? 3 : 0) + (a.site.decor?.some((d) => d.of?.pen === p.id) ? 5 : 0) + attentionOf(a.site.attention[p.id])
/** All of them, the one he cares for most first. */
function dearest(isle: Isle): readonly { readonly a: Area; readonly p: FbPen; readonly much: number }[] {
  return isle.areas.flatMap((a) => [...a.site.pens.map((p) => ({ a, p, much: much(isle, a, p) })), ...looseIn(a).map((l) => { const p = asPen(l); return { a, p, much: much(isle, a, p) + attentionOf(l.who.care) } })]).sort((x, y) => y.much - x.much || x.p.id - y.p.id)
}
/** TIGER'S DAY; and ROSS' DAY. */
const dayOf = (name: string): string => `${name}${/s$/i.test(name) ? '’' : '’s'} day`.slice(0, OWN_DAY.nameMax)

/** What lies before him when he has changed nothing: for the one he cares for most, where it lives, with up to three who live there, itself last, on their own feet. */
function proposed(isle: Isle): OwnDayAsked | null {
  const all = dearest(isle), first = all.find(({ a }) => walkWay(a.site)) ?? all[0]
  if (!first) return null
  const { a, p } = first, with_ = all.filter((x) => x.a === a && x.p !== p).slice(0, 2).map((x) => ({ area: a.id, pen: x.p.id, float: false })).reverse()
  return { name: dayOf(p.name), words: '', area: a.id, who: { area: a.id, pen: p.id }, walk: [...with_, { area: a.id, pen: p.id, float: false }], past: [], sky: [], water: [], ride: null, ahead: 3 }
}
const asAsked = (d: OwnDay, day: number): OwnDayAsked =>
  ({ name: d.name, words: d.words, area: d.area, who: { area: d.who.area, pen: d.who.pen }, walk: d.walk.map(({ area, pen, float }) => ({ area, pen, float })), past: d.past, sky: d.sky, water: d.water, ride: d.ride, ahead: d.on - day })
const alike = (a: OwnDayAsked, b: OwnDayAsked): boolean => JSON.stringify([a.name, a.words, a.area, a.who.area, a.who.pen, a.walk.map((w) => [w.area, w.pen, w.float]), a.past, a.sky, a.water, a.ride, a.ahead]) === JSON.stringify([b.name, b.words, b.area, b.who.area, b.who.pen, b.walk.map((w) => [w.area, w.pen, w.float]), b.past, b.sky, b.water, b.ride, b.ahead])

/** Null while there can be none: he owns too little, or today's has begun. */
export function ownDayView(isle: Isle, tick: number, picked: OwnDayAsked | null): OwnDayView | null {
  const named = ownDayAhead(isle)
  if (!mayHaveDays(isle) || (named && !ownDayOpen(isle, tick))) return null
  const base = picked ?? (named ? asAsked(named, isle.day) : proposed(isle)), area = base && (areaOf(isle, base.area) ?? null)
  if (!base || !area) return null
  const { site } = area, all = dearest(isle), here = (w: Lives): boolean => livesAt(isle, w) !== undefined
  const stands = (id: number): boolean => penById(site, id) !== undefined || rideById(site, id) !== undefined, rides = ridesOpen(site)
  const walk = base.walk.filter(here), whom = here(base.who) ? base.who : walk.at(-1) ?? { area: all[0]!.a.id, pen: all[0]!.p.id }
  const can = Array.from({ length: OWN_DAY.ahead[1] + 1 }, (_, n) => n).filter((n) => ownDayRefused(isle, tick, { ...base, who: whom, ahead: n }) !== 'when')
  const asked: OwnDayAsked = { ...base, who: { area: whom.area, pen: whom.pen }, walk, sky: base.sky.filter(stands), ride: rides.some((r) => r.id === base.ride) ? base.ride : null, ahead: can.includes(base.ahead) ? base.ahead : can[0] ?? base.ahead }
  const costM = ownDayM(isle, asked), read = readIsle(isle), goers = asked.walk.map((w) => ({ ...beast(w.area, livesAt(isle, w)!), float: w.float, m: goesM(isle, livesAt(isle, w)!.species, w.float) }))
  const more = read.wanted * drawsOn({ walk: goers, sky: asked.sky, water: asked.water, ride: asked.ride })
  const way = walkWay(site, asked.past), before = way ? hidesWay(site, way.cells) : []
  const inIt = new Set(asked.walk.map((w) => `${w.area}:${w.pen}`)), cost = ownDayM(isle, { walk: [], sky: [], water: [], ride: null }), each = (d: Partial<OwnDayAsked>): number => ownDayM(isle, { walk: [], sky: [], water: [], ride: null, ...d }) - cost
  return {
    asked, who: beast(whom.area, livesAt(isle, whom)!), walk: goers,
    rest: all.filter(({ a, p }) => !inIt.has(`${a.id}:${p.id}`)).sort((x, y) => Number(y.a === area) - Number(x.a === area)).map(({ a, p }) => beast(a.id, p)),
    places: asked.sky.map((id) => ({ id, name: penById(site, id)?.name ?? rideById(site, id)!.name })), rides, waters: asked.water.length, areas: isle.areas.map((a) => ({ id: a.id, name: nameOf(a), way: a === area || walkWay(a.site) !== null })),
    days: can.map((ahead) => ({ ahead, day: isle.day + ahead + 1 })), more: Math.round(more),
    costM, moreM: costM - (named?.paidM ?? 0), prices: { foot: (s) => goesM(isle, s, false), sky: each({ sky: [0] }), water: each({ water: [0] }), ride: each({ ride: 0 }) },
    refused: ownDayRefused(isle, tick, asked), named, same: named !== null && alike(asked, asAsked(named, isle.day)), way: way?.cells ?? [],
    stops: stopsOf(area, asked.past, way?.met ?? []), hides: before.map((h) => ({ what: houseOf(area, h.id), at: middleOfHouse(site, h.id), squares: h.cells.length })),
  }
}

/** Another area for it: the way, the places and the ride are that one's; who goes stays, for they come over by road. */
const moved = (a: OwnDayAsked, area: HeartId): OwnDayAsked => (a.area === area ? a : { ...a, area, past: [], sky: [], water: [], ride: null })
const at = (id: string): Lives => { const [area, pen] = id.split(':'); return { area: area as HeartId, pen: Number(pen) } }
const same = (a: Lives, b: Lives): boolean => a.area === b.area && a.pen === b.pen
const toggled = (all: readonly number[], n: number): number[] => (all.includes(n) ? all.filter((x) => x !== n) : [...all, n])
/** What a click makes of it. `id`: an animal as `area:pen`, or the number of a pen, a ride, a piece or a square; what is written, as it is written. */
export function ownDayPicks(v: Pick<OwnDayView, 'asked' | 'who' | 'walk' | 'rest' | 'areas'>, action: string, id: string): OwnDayAsked {
  const a = v.asked, n = Number(id)
  switch (action) {
    // A name he has written stays; the one it came with goes with whom it is for, and so does where it is held, if one can go round there.
    case 'whom': { const whom = at(id), named = [...v.walk, ...v.rest].find((b) => same(b, whom)); return { ...(v.areas.some((x) => x.id === whom.area && x.way) ? moved(a, whom.area) : a), who: whom, ...(named && a.name === dayOf(v.who.name) ? { name: dayOf(named.name) } : {}), walk: [...a.walk.filter((w) => !same(w, whom)), a.walk.find((w) => same(w, whom)) ?? { ...whom, float: false }].slice(-OWN_DAY.walkers) } }
    // Whoever joins goes before the one it is for, as long as that one goes last.
    case 'who': {
      const w = at(id), last = a.walk.at(-1), one = { ...w, float: false }
      return { ...a, walk: a.walk.some((x) => same(x, w)) ? a.walk.filter((x) => !same(x, w)) : last && same(last, a.who) ? [...a.walk.slice(0, -1), one, last] : [...a.walk, one] }
    }
    case 'how': { const w = at(id); return { ...a, walk: a.walk.map((x) => (same(x, w) ? { ...x, float: !x.float } : x)) } }
    case 'up': { const w = at(id), i = a.walk.findIndex((x) => same(x, w)), next = [...a.walk]; if (i > 0) next.splice(i - 1, 0, ...next.splice(i, 1)); return { ...a, walk: next } }
    case 'past': return { ...a, past: toggled(a.past, n) }
    case 'sky': return { ...a, sky: toggled(a.sky, n) }
    case 'water': return { ...a, water: toggled(a.water, n) }
    case 'ride': return { ...a, ride: id === '' || a.ride === n ? null : n }
    case 'area': return moved(a, id as HeartId)
    case 'when': return { ...a, ahead: n }
    case 'name': return { ...a, name: id.slice(0, OWN_DAY.nameMax) }
    case 'words': return { ...a, words: id.slice(0, OWN_DAY.wordsMax) }
    default: return a
  }
}
const people = (n: number): string => n.toLocaleString('en-US')
const great = (s: string): string => `${s.charAt(0).toUpperCase()}${s.slice(1)}`
const T = {
  /** The button that opens it, under the clock. */
  button: 'A day of your own',
  title: 'A day of your own',
  for: 'For',
  name: 'Its name',
  words: 'A line of your own, if you like',
  who: 'Who goes round',
  where: 'Where',
  hint: { who: 'Click any of yours, here or on the island.', past: 'Click what they shall go past: a pen, a ride, a statue.', sky: 'Click a pen or a ride. Rockets go up over it.', water: 'Click any water. Lanterns go out on it.' },
  tools: { who: 'Who goes', past: 'Past what', sky: 'Rockets', water: 'Lanterns' },
  /** What a thing he has pointed at does to the way, beside its name and over it on the island. */
  stop: { past: (name: string): string => `Past ${name}`, far: (name: string): string => `${great(name)}: too far for one walk`, cut: (name: string): string => `${great(name)}: no walk leads there` },
  /** What stands before the way, on the card; and over it on the island. */
  hides: (what: string, squares: number): string => `${what} stands before ${squares === 1 ? 'one square' : `${squares} squares`} of the way: nobody sees them there. Point at something else, and they may go another way.`,
  behind: 'Behind this nobody sees them',
  each: (m: string): string => `${m} each`,
  free: 'free',
  foot: 'On foot',
  float: 'On a float',
  last: 'last of all',
  sooner: (name: string): string => `${name} one place sooner`,
  ride: 'The last ride',
  noRide: 'None',
  when: 'When',
  in: (ahead: number, day: number): string => (ahead === 0 ? 'Tonight' : ahead === 1 ? 'Tomorrow' : `Day ${day}`),
  /** What it brings, and that it is no business. */
  brings: (more: number): string => `About ${people(more)} more come for it by boat, and go home at night. It will not pay for itself.`,
  go: (m: string): string => `Hold it: ${m}`,
  change: (m: number, sum: string): string => (Math.abs(m) < 0.05 ? 'Change it' : m > 0 ? `Change it, ${sum} more` : `Change it, ${sum} back`),
  off: (m: string): string => `Call it off, ${m} back`,
  isSo: 'It is so already.',
  till: 'Until noon of that day you can change it.',
  /** Under the clock, once it is named. */
  named: (d: OwnDay, today: boolean): string => (today ? `${d.name} is today. They go round at a quarter past six.` : `${d.name} is on day ${d.on + 1}.`),
} as const
export const OWN_DAY_WORDS = T
export const OWN_DAY_NO: Readonly<Record<Exclude<OwnDayRefused, 'cash'>, string>> = {
  few: `It is for whoever owns ${OWN_DAY.areas} parts of the island.`, held: 'Today’s has begun.', when: 'It takes two days for everybody to hear of it, and six at the most.', name: 'It has no name yet.', nobody: 'Somebody has to go round.',
  way: 'No path here is long enough to go round on. Another part of the island has one, or a longer walk would do.', who: 'One of them is not here any more.', ride: 'That ride does not run.', many: 'There is no room for more on one evening. Take another off first.',
}
/** What the assistant says on its morning, and when it is over: once each. */
export const OWN_DAY_SAYS = {
  today: (d: OwnDay): string => `${d.name}. At a quarter past six ${d.walk.length === 1 ? `${d.walk[0]!.name} goes` : 'they go'} round.${d.words ? ` It says on every wall: “${d.words}”` : ''}`,
  /** Nobody is left to go round, or no way to go. */
  off: (d: OwnDay): string => `Nobody can go round today, so there is no ${d.name}. What was paid for it is yours again.`,
  /** `picture`: one was taken; `wall`: it hangs on the nurse's wall too, where he comes by (D325: "looked for it in both hotels, not there"). The words are the coordinating session's, 2026-12-27. */
  over: (d: OwnDay, picture = true, wall = false): string => `${people(d.guests ?? 0)} people were here for ${d.name}.${picture ? ` The picture hangs in the hotel${wall ? ', and one on your wall' : ''}.` : ''}`,
} as const
/**
 * Those who have written to him and were given what they asked for: they are in the crowd, and as it goes by each says one thing. Whoever never wrote is not there, and nobody
 * announces them.
 */
const WROTE: Readonly<Record<Given['kind'], (name: string) => readonly [from: string, says: string]>> = {
  sign: (n) => ['The two from the rail', `We got married because of ${n}.`],
  class: (n) => ['Class 3b', `${n}! ${n}! Over here!`],
  film: (n) => ['The film crew', `Stay on ${n}. Do not stop.`],
  camp: () => ['The forty with the tents', 'We would sleep out here again.'],
  museum: () => ['The museum', 'We have nothing like this in our halls.'],
  buyer: (n) => ['The rancher', `${n} is well. I came to tell you.`],
  company: (n) => ['The small zoo', `${n} is not alone any more. Thank you.`],
  park: (n) => ['A keeper from the other park', `I look after ${n} now. Ask me anything.`],
  order: (n) => ['Those who wrote for one', `We wanted to see where ${n} comes from.`],
}
const ASKED: Readonly<Record<LetterId, readonly [from: string, says: string]>> = {
  council: ['Island council', 'It is good for the island. Even we can see that.'], tourism: ['Tourist Board', 'Nobody will believe my pictures.'], paper: ['The Sunday paper', 'There is our front page.'], investors: ['The investors', 'I forgot to count.'],
  airline: ['The pilot', 'I flew them all here. I am staying.'], television: ['The television people', 'We are live. Say nothing. Only look.'], cruise: ['The captain', 'I stopped the ship for this.'], record: ['The Book of Records', 'There is no page for this one.'],
}
export function writersThere(isle: Isle, most = 5): readonly { readonly from: string; readonly says: string }[] {
  const given = inTheHall(isle).map((g) => WROTE[g.kind](calledNow(isle, g))), letters = isle.letter.decided.filter((l) => l.how === 'met').map((l) => ASKED[l.id]).reverse()
  return [...given, ...letters].slice(0, most).map(([from, says]) => ({ from, says }))
}
/** Which day a photograph is of: what is written under it begins with this. */
export const ownDayIs = (d: Pick<OwnDay, 'name' | 'on'>): string => `${d.name}, day ${d.on + 1}.`
/** Under its photograph. */
export const ownDayPrint = (d: OwnDay, guests: number): string => `${ownDayIs(d)} ${people(guests)} people, and ${inARow(d.walk.map((w) => w.name))}.${d.words ? ` “${d.words}”` : ''}`
/** What stands for it under the clock; null where there is nothing to say and nothing to open. */
export function ownDayLine(isle: Isle, tick: number): { readonly can: boolean; readonly says: string | null } | null {
  const d = ownDayAhead(isle)
  return mayHaveDays(isle) ? { can: !d || ownDayOpen(isle, tick), says: d ? T.named(d, ownDayNow(isle) !== null) : null } : null
}
