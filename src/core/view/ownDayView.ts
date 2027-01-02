/**
 * A day of his own as its card and the page read it (areas/ownDay.ts, R388), pure: what it would be as it lies before him, which is whole from the first moment on;
 * what a click on the card or on the island makes of it; and every word that is said of it. Nothing here says that something is missing.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { attentionOf } from '../frontback/attention.ts'
import type { Lives, OwnDay, OwnDayAsked, OwnDayRefused } from '../areas/ownDay.ts'
import { drawsOn, goesM, livesAt, mayHaveDays, ownDayAhead, ownDayM, ownDayNow, ownDayOpen, ownDayRefused } from '../areas/ownDay.ts'
import { kinOf } from '../areas/bred.ts'
import { readIsle } from '../areas/reading.ts'
import { asPen, looseIn, type Living } from '../areas/roamers.ts'
import { areaOf, isleDate, letterNow, nameOf, type Area, type Isle } from '../areas/state.ts'
import { OWN_DAY, type HeartId } from '../data/areas.ts'
import { bornCoat, type Genes } from '../data/genes.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { KIND, cellOf, isPath, penById, penEnds, xOf, yOf, type FbPen, type FbPiece } from '../frontback/park.ts'
import { middleOf } from '../frontback/pieces.ts'
import { rideById } from '../frontback/rides.ts'
import { monthNamed } from '../running/clock.ts'
import { ridesOpen } from '../running/evening.ts'
import { hidesWay, walkWay } from '../running/walkWay.ts'
import { CALLED } from './gardenWords.ts'
import { LAST_DAY_WORDS } from './lastDayView.ts'
import { inARow } from './momentWords.ts'
import { NO_WHY } from './refusals.ts'

export interface Beast extends Lives { readonly name: string; readonly species: SpeciesId; readonly coat?: string; readonly genes?: Genes }
export interface OwnDayView {
  readonly asked: OwnDayAsked
  readonly who: Beast
  /** Who goes round, in their order, each with what it costs, and what a float for it costs more than its own feet. */
  readonly walk: readonly (Beast & { readonly float: boolean; readonly m: number; readonly floatM: number; /** And how many more guests come for it. */ readonly floatMore: number })[]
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
  /** Somebody waits for a number of guests, and counts none of those (D324; two bought one for it, 2027-01-02). */
  readonly uncounted: boolean
  readonly costM: number
  readonly moreM: number
  /** `base`: the parade itself, before anybody is in it. */
  readonly prices: { readonly base: number; readonly foot: (s: SpeciesId) => number; readonly sky: number; readonly water: number; readonly ride: number }
  readonly refused: OwnDayRefused | null
  readonly named: OwnDay | null
  /** Until when it can be changed. */
  readonly till: string
  readonly same: boolean
  readonly way: readonly number[]
  /** What he has pointed at for them to go past, by its number in `asked.past`, and whether they do: `far` is more than one walk takes in, `cut` has no walk to it. */
  readonly stops: readonly { readonly id: number; readonly name: string; readonly is: 'past' | 'far' | 'cut' }[]
  /** The houses and stations that stand before the way as the evening is seen: a square of each, and how many squares of the way are gone behind it. From him alone: no fewer guests come for it. */
  readonly hides: readonly { readonly what: string; readonly at: number; readonly squares: number }[]
}

/** A house before the way, by its name within a sentence. */
function houseOf(a: Area, id: number): string {
  const ride = rideById(a.site, id), kind = a.site.buildings.find((b) => b.id === id)?.kind, hotel = a.resorts.find((r) => r.id === id)
  return hotel ? hotel.name ?? 'the hotel' : ride ? `the station of ${ride.name}` : a.nursery?.id === id ? 'the nursery' : kind === 'station' ? 'the security station' : kind === 'yard' || kind === 'lab' ? 'the keeper yard' : 'a building'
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
    const name = pen ? `${pen.name}’s pen` : ride?.name ?? (piece && CALLED(piece))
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
/** TIGER'S PARADE; and ROSS' PARADE. */
const dayOf = (name: string): string => `${name}${/s$/i.test(name) ? '’' : '’s'} parade`.slice(0, OWN_DAY.nameMax)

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
  const costM = ownDayM(isle, asked), read = readIsle(isle), goers = asked.walk.map((w) => { const { species } = livesAt(isle, w)!; return { ...beast(w.area, livesAt(isle, w)!), float: w.float, m: goesM(isle, species, w.float), floatM: goesM(isle, species, true) - goesM(isle, species, false) } })
  const drawn = (all: typeof goers): number => read.wanted * drawsOn({ walk: all, sky: asked.sky, water: asked.water, ride: asked.ride }), more = drawn(goers)
  const with_ = (i: number, float: boolean): typeof goers => goers.map((g, k) => (k === i ? { ...g, float } : g))
  const way = walkWay(site, asked.past), before = way ? hidesWay(site, way.cells) : []
  const inIt = new Set(asked.walk.map((w) => `${w.area}:${w.pen}`)), cost = ownDayM(isle, { walk: [], sky: [], water: [], ride: null }), each = (d: Partial<OwnDayAsked>): number => ownDayM(isle, { walk: [], sky: [], water: [], ride: null, ...d }) - cost
  return {
    asked, who: beast(whom.area, livesAt(isle, whom)!), walk: goers.map((g, i) => ({ ...g, floatMore: Math.round(drawn(with_(i, true)) - drawn(with_(i, false))) })),
    rest: all.filter(({ a, p }) => !inIt.has(`${a.id}:${p.id}`)).sort((x, y) => Number(y.a === area) - Number(x.a === area)).map(({ a, p }) => beast(a.id, p)),
    places: asked.sky.map((id) => ({ id, name: penById(site, id)?.name ?? rideById(site, id)!.name })), rides, waters: asked.water.length, areas: isle.areas.map((a) => ({ id: a.id, name: nameOf(a), way: a === area || walkWay(a.site) !== null })),
    days: can.map((ahead) => ({ ahead, day: isle.since + isle.day + ahead + 1 })), more: Math.round(more), uncounted: letterNow(isle) !== null,
    costM, moreM: costM - (named?.paidM ?? 0), prices: { base: cost, foot: (s) => goesM(isle, s, false), sky: each({ sky: [0] }), water: each({ water: [0] }), ride: each({ ride: 0 }) },
    refused: ownDayRefused(isle, tick, asked), named, till: T.till(monthNamed(isle.since + (named?.on ?? isle.day + asked.ahead) + 1)), same: named !== null && alike(asked, asAsked(named, isle.day)), way: way?.cells ?? [],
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
/** By the name he gave it, and that it is a parade where the name does not say so. */
const calledDay = (d: Pick<OwnDay, 'name'>): string => (/parade/i.test(d.name) ? d.name : `Parade “${d.name}”`)
const great = (s: string): string => `${s.charAt(0).toUpperCase()}${s.slice(1)}`
const T = {
  /** The button that opens it, under the clock. */
  title: 'Evening parade',
  for: 'For',
  name: 'Name',
  words: 'Your words (optional)',
  who: 'In the parade',
  where: 'Where',
  hint: { who: 'Click animals, here or on the island.', past: 'Click pens, rides or statues to walk past.', sky: 'Click pens or rides for fireworks.', water: 'Click water for floating lanterns.' },
  tools: { who: 'Animals', past: 'Route', sky: 'Fireworks', water: 'Lanterns' },
  /** What a thing he has pointed at does to the way, beside its name and over it on the island. */
  stop: { past: (name: string): string => `Passes ${name}`, far: (name: string): string => `${great(name)}: too far`, cut: (name: string): string => `${great(name)}: no path there` },
  /** Under "Route", where he can still lay it another way: how much of it he will not see, and for what (D320). */
  hides: (all: OwnDayView['hides']): string => { const n = all.reduce((m, h) => m + h.squares, 0); return `${n === 1 ? '1 square of the route is' : `${n} squares of the route are`} hidden from you by ${inARow(all.map((h) => h.what))}.` },
  /** Over a house that stands before the way. */
  behind: 'Blocks your view',
  /** Beside who goes: what the parade costs before anybody is in it. One who added up its prices missed $10M (2026-12-29). */
  base: (m: string): string => `${m} plus each animal`,
  foot: LAST_DAY_WORDS.foot,
  float: LAST_DAY_WORDS.float,
  sooner: (name: string): string => `Move ${name} up`,
  ride: 'Ride at the end',
  noRide: 'None',
  when: 'When',
  in: (ahead: number, month: number): string => (ahead === 0 ? 'This month' : monthNamed(month)),
  /** What it brings, and that it is no business. */
  brings: (more: number): string => `About +${people(more)} guests. Costs more than it earns.`,
  go: (m: string): string => `Plan the parade ${m}`,
  change: (m: number, sum: string): string => (Math.abs(m) < 0.05 ? 'Change' : m > 0 ? `Change for ${sum} more` : `Change, ${sum} back`),
  off: (m: string): string => `Cancel, ${m} back`,
  isSo: 'Nothing changed yet.',
  till: LAST_DAY_WORDS.till,
  /** Under the clock, once it is named; `date`: its month. */
  named: (d: OwnDay, now: boolean, date: string): string => `${calledDay(d)} ${now ? 'this month, at dusk' : `in ${date}`}`,
} as const
export const OWN_DAY_WORDS = T
/** Of a letter that waits for guests, wherever those who have come for an evening stand beside it: they go home after it. */
export const HOME_AFTER = 'Evening guests do not count for the goal.'
export const OWN_DAY_NO: Readonly<Record<Exclude<OwnDayRefused, 'cash'>, string>> = {
  few: `Needs ${OWN_DAY.areas} zones.`, held: NO_WHY.late, when: NO_WHY.late, name: NO_WHY.name, nobody: NO_WHY.nobody, way: NO_WHY.parade, who: NO_WHY.gone, ride: NO_WHY.rideClosed, many: NO_WHY.full,
}
/** What the assistant says as its month begins, and when it is over: once each. */
export const OWN_DAY_SAYS = {
  now: (d: OwnDay): string => `${calledDay(d)} this month, at dusk.`,
  /** Nobody is left to go round, or no way to go. */
  off: 'Parade canceled and refunded: no animals, or paths too short.',
  /** `picture`: one was taken, and where it hangs (D325: "looked for it in both hotels, not there"). */
  over: (d: OwnDay, picture = true): string => `${people(d.guests ?? 0)} guests came to the parade${picture ? '; the photo hangs in the hotel' : ''}.`,
} as const
/** Which evening a photograph is of: what is written under it begins with this. */
export const ownDayIs = (isle: Pick<Isle, 'since'>, d: Pick<OwnDay, 'name' | 'on'>): string => `${d.name}, ${isleDate(isle, d.on)}.`
/** Under its photograph. */
export const ownDayPrint = (isle: Pick<Isle, 'since'>, d: OwnDay, guests: number): string => `${ownDayIs(isle, d)} ${people(guests)} guests.${d.words ? ` “${d.words}”` : ''}`
/** What stands for it under the clock; null where there is nothing to say and nothing to open. */
export function ownDayLine(isle: Isle, tick: number): { readonly can: boolean; readonly says: string | null } | null {
  const d = ownDayAhead(isle)
  return mayHaveDays(isle) ? { can: !d || ownDayOpen(isle, tick), says: d ? T.named(d, ownDayNow(isle) !== null, isleDate(isle, d.on)) : null } : null
}
