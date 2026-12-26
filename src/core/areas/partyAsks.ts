/**
 * Who writes with a wish for something else than guests, and when (R378, parties.ts). Everything they ask can be had as they ask it: the way to do it is found first, and the
 * letter is written from it, with what it costs.
 */
import { FRIEND_SEES, PARTY, RESORT, RIDE, type PartyKind, type SeenHow } from '../data/areas.ts'
import { attentionOf } from '../frontback/attention.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { stepsWithFood } from '../frontback/facing.ts'
import { TURNS, cheb, endsOf, penEnds, sideOf, squareCells, type Turn } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { tryAct, type AreaAct } from './acts.ts'
import type { Passed } from './day.ts'
import { fitCorners } from './fits.ts'
import { lent } from './site.ts'
import { oneRail, seenSo, standing, without, type Standing } from './parties.ts'
import { lookedAt, readIsle, viewCells, type IsleReading } from './reading.ts'
import { isFriend } from './given.ts'
import { letterNow, type Area, type Crate, type Friend, type Isle, type Party } from './state.ts'

export interface WayTo { readonly act: AreaAct; readonly priceM: number; readonly by: NonNullable<Party['way']> }
/** Places tried whole for one way, after the ground alone has said that they may do. */
const TRIED = 16
const LENT = 1e4
/** The cheapest click that makes it stand so, or null where none was found: one of the animals moved, a resort moved, or a new one. */
export function wayTo(isle: Isle, p: Pick<Party, 'who' | 'how'>, seed: number): WayTo | null {
  const rich: Isle = { ...isle, cashM: LENT }, rng = createRng(isle.seed).fork(`way:${seed}`), about = p.who.map((w) => standing(isle, w))
  if (about.includes(null)) return null
  let best: WayTo | null = null
  const tries = (acts: readonly AreaAct[], by: NonNullable<Party['way']>): void => {
    for (const act of acts.map((act) => ({ act, at: rng.next() })).sort((x, y) => x.at - y.at).slice(0, TRIED).map((x) => x.act)) { const t = tryAct(rich, act); if (t.ok && (!best || t.priceM < best.priceM) && seenSo(t.isle, p)) best = { act, priceM: t.priceM, by } }
  }
  // One of the animals moved, in its own area or by road into another. (A loop drawn anew past it is his own to find.)
  for (const { area, pen } of about as Standing[]) for (const into of isle.areas) {
    tries(spotsFor(isle, p, { who: pen.who! }, into).map(({ corner, turn }): AreaAct => (area.id === into.id ? { do: 'site', area: into.id, action: { type: 'move', id: pen.id, corner, turn } } : { do: 'rehouse', area: into.id, from: area.id, pen: pen.id, corner, turn })), 'animal')
  }
  const { area } = about[0]!
  for (const moving of [...area.resorts.filter((r) => !r.given).map((r) => r.id), undefined]) {
    if (moving === undefined && best) break
    tries(spotsFor(isle, p, { resort: moving }, area).map(({ corner, turn }): AreaAct => ({ do: 'resort', area: area.id, corner, turn, ...(moving === undefined ? {} : { moving }) })), moving === undefined ? 'built' : 'resort')
  }
  return best
}

export interface Spot { readonly corner: number; readonly turn: Turn }
/**
 * Every place of an area where what is in the hand would let them see what they want, by the ground alone: one of the animals they name, by its number among the kin, or a
 * resort (one that stands, by its id, or a new one). What the hand lights, and what the letter's price is found from.
 */
export function spotsFor(isle: Isle, p: Pick<Party, 'who' | 'how'>, hand: { readonly who: number; readonly crate?: Crate } | { readonly resort: number | undefined }, into: Area): readonly Spot[] {
  // One in its crate has no pen yet: it is asked as if it had one on the way here (day-4, D138: he crated Stabby for the photographer, and no ground was lit).
  const box = 'who' in hand ? hand.crate : undefined, boxed: Standing | null = box ? { area: into, pen: { id: -1, species: box.species, corner: 0, turn: 'south', fence: 'wire', name: box.name, ...(box.genes ? { genes: box.genes } : {}), ...(box.who === undefined ? {} : { who: box.who }) } } : null
  const [a, b] = p.who.map((w) => (boxed && boxed.pen.who === w ? boxed : standing(isle, w)))
  if (!a || (p.who.length > 1 && !b)) return []
  if ('who' in hand) {
    const goes = a.pen.who === hand.who ? a : b?.pen.who === hand.who ? b : null, other = goes === a ? b ?? null : a
    if (!goes) return []
    const { pen } = goes, near = other !== null && other.area.id === into.id, on = (corner: number): readonly number[] => squareCells(corner, sideOf(pen)) ?? []
    let may: ((corner: number, turn: Turn) => boolean) | null = null
    if (p.how === 'rail') { if (near && penEnds(other.pen).front >= 0) may = (corner, turn) => oneRail({ ...pen, corner, turn }, other.pen) }
    else if (p.how === 'loop') { const line = into.ride; if (line) may = (corner) => on(corner).some((c) => line.some((l) => cheb(c, l) <= RIDE.sightCells)) }
    // Before a window that has the other thing in it already.
    else if (p.how === 'water' || near) {
      const before = new Set(readIsle(isle).areas.find((x) => x.area.id === into.id)?.resorts.filter((r) => r.joined && (p.how === 'water' ? r.views.includes('water') : r.sees.includes(other!.pen.id))).flatMap((r) => viewCells(r.resort)))
      if (before.size) may = (corner) => on(corner).some((c) => before.has(c))
    }
    const does = may
    return does ? TURNS.flatMap((turn) => fitCorners(into, { pen: pen.species, genes: pen.genes }, turn, goes.area.id === into.id ? pen.id : -1).filter((corner) => does(corner, turn)).map((corner) => ({ corner, turn }))) : []
  }
  if (p.how === 'rail' || p.how === 'loop' || a.area.id !== into.id || (b && b.area.id !== into.id)) return []
  const looks = lookedAt(into)
  return TURNS.flatMap((turn) => fitCorners(into, { resort: true }, turn, hand.resort ?? -1).filter((corner) => {
    let sees = false, besides = false
    for (const c of viewCells({ corner, side: RESORT.side, turn })) for (const v of looks(c)) { if (v.pen === a.pen.id) sees = true; if (p.how === 'water' ? v.view === 'water' : v.pen === b!.pen.id) besides = true }
    return sees && besides
  }).map((corner) => ({ corner, turn })))
}

/** Whether, with one of the two they name standing in an area, there is ground there for the other as they want it that keepers reach. */
export function besideIt(isle: Isle, p: Pick<Party, 'who' | 'how'>, first: number, into: Area): boolean {
  const other = p.who.find((w) => w !== first), crate = other === undefined ? undefined : isle.crates.find((c) => c.who === other), pen = other === undefined ? undefined : standing(isle, other)?.pen
  const species = crate?.species ?? pen?.species, walk = species && stepsWithFood(lent(into))
  return !!walk && spotsFor(isle, p, { who: other!, ...(crate ? { crate } : {}) }, into).some(({ corner, turn }) => { const n = walk[endsOf(corner, sideOf(crate ? { species: crate.species, ...(crate.genes ? { genes: crate.genes } : {}) } : pen!), turn).back] ?? -1; return n >= 0 && n <= FB_SPECIES[species].reach })
}

/** His animals that have a name to be asked for by, those he has done most with first and the zoo's before others; the last few asked for are left alone. */
function known(isle: Isle): Standing[] {
  const late = new Set((isle.parties ?? []).slice(-3).flatMap((p) => p.who))
  return isle.areas.flatMap((area) => area.site.pens.filter((p) => p.who !== undefined && !late.has(p.who) && !area.site.broken.includes(p.id)).map((pen) => ({ area, pen, worth: attentionOf(area.site.attention[pen.id]) + (pen.zoo ? 3 : 0) })))
    .sort((x, y) => y.worth - x.worth || x.pen.id - y.pen.id)
}

/** Those he said yes to in the zoo who have turned up here (given.ts) and not written yet, each with the animal it was about, where that is in its pen. */
function friends(isle: Isle): { readonly at: Standing; readonly friend: Friend; readonly sees: readonly SeenHow[] }[] {
  const wrote = (g: Friend): boolean => isle.parties?.some((p) => p.friend?.kind === g.kind && p.friend.nth === g.nth) === true
  return (isle.given ?? []).filter(isFriend).flatMap((g) => {
    const by = g.kind in FRIEND_SEES ? FRIEND_SEES[g.kind as keyof typeof FRIEND_SEES] : null, at = g.came && g.who !== undefined && by && !wrote(g) ? standing(isle, g.who) : null
    return at && !at.area.site.broken.includes(at.pen.id) ? [{ at, friend: { kind: g.kind, nth: g.nth }, sees: by![Math.min(g.nth, by!.length - 1)]! }] : []
  })
}

/** What one guest leaves here in a day, $M. */
const perGuest = (read: IsleReading): number => (read.guests > 0 ? read.takesM / read.guests : 0)
const half = (m: number): number => Math.round(m * 2) / 2

/** Who writes this morning with a wish of this kind; null where nothing of his is as they would need it. */
function asksFor(isle: Isle, kind: PartyKind): Party | null {
  const day = isle.day + 1, all = known(isle), read = readIsle(isle), letter = letterNow(isle), n = isle.parties?.length ?? 0, nth = (isle.parties ?? []).filter((p) => p.kind === kind).length, back = friends(isle)
  if (kind === 'sees') {
    let left = ASKED
    const top = all.slice(0, 7)
    /** Somebody who wants `a` seen so, with one of `others` where it takes two. */
    const sees = (a: Standing, how: SeenHow, others: readonly Standing[], friend?: Friend): Party | null => {
      for (const b of how === 'water' || how === 'loop' ? [null] : others.filter((x) => x.pen.species !== a.pen.species)) {
        const p = { who: [a.pen.who!, ...(b ? [b.pen.who!] : [])], how }
        if (seenSo(isle, p)) continue
        if (left-- <= 0) return null
        const way = wayTo(isle, p, n * 97 + left)
        if (way) return { kind, nth, on: day, by: day + PARTY.sees.days, paysM: Math.round(way.priceM + PARTY.sees.overM + PARTY.sees.guestM * isle.guests), costM: way.priceM, way: way.by, ...p, ...(friend ? { friend } : {}) }
      }
      return null
    }
    // Somebody he has met before a stranger.
    for (const { at, friend, sees: hows } of back) for (const how of hows) { const p = sees(at, how, top, friend); if (p) return p }
    // By turns, and what cannot be had one way the next.
    for (let k = 0; k < SEEN.length; k++) for (const [i, a] of top.entries()) { const p = sees(a, SEEN[(nth + k) % SEEN.length]!, top.slice(i + 1)); if (p) return p }
    return null
  }
  if (kind === 'rail') {
    // On the letter's own last day: while one lies open they write only as that is near, so that a yes is a day taken from it (D107: "an easy yes"). With none, the day after tomorrow.
    const last = letter !== null && isle.letter.by > day && isle.letter.by <= day + ASK_AHEAD, by = last ? isle.letter.by : day + 2
    if (letter && !last) return null
    const fewer = ({ area, pen }: Standing): number => { const a = read.areas.find((x) => x.area.id === area.id)!; return Math.round(read.guests - without(read, { area: a, guests: a.pens.find((x) => x.pen === pen.id)!.guests })) }
    // Somebody he has met, about the one he knows; else, of those he has done most with, the one that most would stay away for.
    const met = back.map((f) => ({ ...f, fewer: fewer(f.at) })).find((f) => f.fewer > 0)
    const top = met ?? all.slice(0, 5).map((at) => ({ at, fewer: fewer(at), friend: undefined })).sort((x, y) => y.fewer - x.fewer).find((x) => x.fewer >= PARTY.rail.guests)
    if (!top) return null
    const costM = half(top.fewer * perGuest(read))
    return { kind, nth, on: day, by, paysM: Math.round(costM * PARTY.rail.pays + (last ? letter.paysM * PARTY.rail.letter : PARTY.rail.overM)), who: [top.at.pen.who!], costM, fewer: top.fewer, ...(top.friend ? { friend: top.friend } : {}) }
  }
  // Two quiet days that end with the letter's last: whoever wants both has to be there first.
  if (!letter || isle.letter.by < day + PARTY.quiet.days || isle.letter.by > day + ASK_AHEAD) return null
  const most = Math.round((isle.guests * PARTY.quiet.share) / 5) * 5, fewer = Math.round(isle.guests - most), costM = Math.round(fewer * perGuest(read) * PARTY.quiet.days)
  return fewer < 10 ? null : { kind, nth, on: day, by: isle.letter.by - PARTY.quiet.days + 1, paysM: Math.round(costM + PARTY.quiet.letter * letter.paysM), who: [], costM, fewer, most }
}
/** How they want to see what is his, in turn. */
const SEEN = ['rail', 'water', 'loop', 'window'] as const
/** So many wishes of a morning are gone after with the places for them, before nobody writes. */
const ASKED = 40
/** Days off a letter's last day may be for a party to want just that one. */
const ASK_AHEAD = 4

/** The morning's post: somebody who wants something else, when it is time for one and no letter comes besides. */
export function partyComes(isle: Isle): Passed {
  const none: Passed = { isle, happened: [] }
  if (isle.party || isle.day < PARTY.first || isle.letter.from === isle.day || isle.areas.reduce((n, a) => n + a.site.pens.length, 0) < PARTY.animals) return none
  const last = isle.parties?.at(-1)
  if (last && isle.day + 1 < last.day + PARTY.every) return none
  const n = isle.parties?.length ?? 0
  for (let i = 0; i < PARTY.turns.length; i++) {
    const party = asksFor(isle, PARTY.turns[(n + i) % PARTY.turns.length]!)
    if (party) return { isle: { ...isle, party }, happened: [{ kind: 'party', party, how: 'comes' }] }
  }
  return none
}
