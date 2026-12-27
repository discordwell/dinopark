/**
 * Who writes with a wish for something else than guests, and when (R378, parties.ts). Everything they ask can be had as they ask it: the way to do it is found first, and the
 * letter is written from it, with what it costs.
 */
import { AGAIN, FRIEND_SEES, GREAT, GREAT_PAYS, LETTER_ONCE, PARTY, RESORT, RIDE, SETS, type AgainKey, type GreatKey, type PartyKind, type SeenHow } from '../data/areas.ts'
import { attentionOf } from '../frontback/attention.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { stepsWithFood } from '../frontback/facing.ts'
import { TURNS, cheb, endsOf, penEnds, sideOf, squareCells, type Turn } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { tryAct, type AreaAct } from './acts.ts'
import type { Passed } from './day.ts'
import { fitCorners } from './fits.ts'
import { lent } from './site.ts'
import { nextWho, oneRail, seenSo, standing, statueFor, without, type Standing } from './parties.ts'
import { ridesOver, setsAct, type Sets } from './setBy.ts'
import { lookedAt, readIsle, viewCells, type IsleReading } from './reading.ts'
import { isFriend } from './given.ts'
import { movedPaysM, setPaysM } from './worth.ts'
import { letterNow, type Area, type Crate, type Friend, type Isle, type Party, type Said } from './state.ts'

export interface WayTo { readonly act: AreaAct; readonly priceM: number; readonly by: NonNullable<Party['way']> }
/** Places tried whole for one way, after the ground alone has said that they may do. */
const TRIED = 16
const LENT = 1e4
/** The cheapest click that makes it stand so, or null where none was found: one of the animals moved, a resort moved, or a new one. */
export function wayTo(isle: Isle, p: Pick<Party, 'who' | 'how' | 'sets'>, seed: number): WayTo | null {
  if (p.sets) return setsWay(isle, p, seed)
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

/** From the second week on (R395). */
const isLate = (isle: Isle): boolean => isle.day + 1 >= LETTER_ONCE.from
/** The cheapest click by which it stands as one of them asks who wants something set there; for a ride, the pen moved beside one. */
function setsWay(isle: Isle, p: Pick<Party, 'who' | 'sets'>, seed: number): WayTo | null {
  const at = standing(isle, p.who[0]!), rich: Isle = { ...isle, cashM: LENT }
  if (!at || !p.sets) return null
  const tried = (act: AreaAct | null, by: NonNullable<Party['way']>): WayTo | null => { const t = act && tryAct(rich, act); return t?.ok && seenSo(t.isle, p) ? { act: act!, priceM: t.priceM, by } : null }
  if (p.sets.piece !== 'ride') return tried(setsAct(isle, at, p.sets), 'set')
  const { area, pen } = at, rng = createRng(isle.seed).fork(`ride:${seed}`), beside = new Set(ridesOver(area, isle.day)), side = sideOf(pen)
  const near = TURNS.flatMap((turn) => fitCorners(area, { pen: pen.species, genes: pen.genes }, turn, pen.id).filter((corner) => (squareCells(corner, side) ?? []).some((c) => beside.has(c))).map((corner) => ({ corner, turn, at: rng.next() })))
  let best: WayTo | null = null
  for (const { corner, turn } of near.sort((x, y) => x.at - y.at).slice(0, TRIED)) { const w = tried({ do: 'site', area: area.id, action: { type: 'move', id: pen.id, corner, turn } }, 'animal'); if (w && (!best || w.priceM < best.priceM)) best = w }
  return best
}
/**
 * Who writes for something he is to set by his own hand: by turns one of the great houses, about whoever he has done most with, and one whose wish he has met before, about the
 * same animal. Null where nobody is left, or nothing could be had as they would ask it.
 */
function asksToSet(isle: Isle): Party | null {
  const day = isle.day + 1, past = isle.parties ?? [], wrote = new Set(past.map((p) => p.said)), all = known(isle), n = past.filter((p) => p.kind === 'sets').length
  const make = (a: Standing, said: Said, sets: Sets, paysM: (priceM: number) => number, ride?: string): Party | null => {
    const p = { who: [a.pen.who!], sets }
    if (seenSo(isle, p)) return null
    const way = setsWay(isle, p, n * 31 + a.pen.id)
    return way && { kind: 'sets', nth: n, on: day, by: day + SETS.days, paysM: Math.round(paysM(way.priceM)), costM: way.priceM, way: way.by, said, ...p, ...(ride ? { ride } : {}) }
  }
  const great = (): Party | null => {
    for (const key of Object.keys(GREAT) as GreatKey[]) {
      if (wrote.has(`great:${key}`)) continue
      // A ride past somebody is a pen moved or a track laid; the others are a thing or five from the garden's list.
      const { piece, n: many, at, paysM } = GREAT[key], full = paysM * Math.min(GREAT_PAYS.most, Math.max(1, isle.guests / GREAT_PAYS.at)), pays = (m: number): number => (piece === 'ride' ? movedPaysM : setPaysM)(isle, m, full - m)
      for (const a of all.slice(0, 6)) {
        // Of a ride they speak by its name: one that stands where the animal lives, and goes by without it.
        const ride = piece === 'ride' ? [...(a.area.site.coasters ?? []).filter((c) => c.open !== undefined), ...(a.area.site.lines ?? []).filter((l) => l.open)].at(-1)?.name : undefined
        if (piece === 'ride' && !ride) continue
        const p = make(a, `great:${key}`, { piece, n: many, at }, pays, ride)
        if (p) return p
      }
    }
    return null
  }
  const again = (): Party | null => {
    for (const was of past) {
      if (was.how !== 'met' || !was.said || !(was.said in AGAIN) || day < was.day + SETS.after || wrote.has(`again:${was.said as AgainKey}`)) continue
      const key = was.said as AgainKey, a = was.who.length ? standing(isle, was.who[0]!) : all[0]
      const p = a && a.pen.who !== undefined && !a.area.site.broken.includes(a.pen.id) ? make(a, `again:${key}`, { ...AGAIN[key], at: 'pen' }, (m) => setPaysM(isle, m, SETS.overM + SETS.guestM * isle.guests)) : null
      if (p) return p
    }
    return null
  }
  return n % 2 ? again() ?? great() : great() ?? again()
}

/** What one guest leaves here in a day, $M. */
const perGuest = (read: IsleReading): number => (read.guests > 0 ? read.takesM / read.guests : 0)
const half = (m: number): number => Math.round(m * 2) / 2

/** Who writes this morning with a wish of this kind; null where nothing of his is as they would need it. */
function asksFor(isle: Isle, kind: PartyKind): Party | null {
  const day = isle.day + 1, all = known(isle), read = readIsle(isle), letter = letterNow(isle), n = isle.parties?.length ?? 0, nth = (isle.parties ?? []).filter((p) => p.kind === kind).length, back = friends(isle), late = isLate(isle)
  if (kind === 'sees') {
    let left = ASKED
    const top = all.slice(0, 7)
    /** Somebody who wants `a` seen so, with one of `others` where it takes two. */
    const sees = (a: Standing, how: SeenHow, others: readonly Standing[], friend?: Friend): Party | null => {
      // Nobody writes the same letter twice: a tailor's coat had to be seen again nine days later (R395).
      const who = friend ? nth : nextWho(isle, how)
      if (who === null) return null
      for (const b of how === 'water' || how === 'loop' ? [null] : others.filter((x) => x.pen.species !== a.pen.species)) {
        const p = { who: [a.pen.who!, ...(b ? [b.pen.who!] : [])], how }
        if (seenSo(isle, p) || statueFor(isle, p)) continue
        if (left-- <= 0) return null
        const way = wayTo(isle, p, n * 97 + left)
        if (way) return { kind, nth: who, on: day, by: day + PARTY.sees.days, paysM: Math.round(movedPaysM(isle, way.priceM, PARTY.sees.overM + PARTY.sees.guestM * isle.guests)), costM: way.priceM, way: way.by, ...p, ...(friend ? { friend } : {}) }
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
    // The one letter that counts guests late in the island's life lies there for two weeks: nobody waits for its last day.
    if (letter && !last && !late) return null
    const fewer = ({ area, pen }: Standing): number => { const a = read.areas.find((x) => x.area.id === area.id)!; return Math.round(read.guests - without(read, { area: a, guests: a.pens.find((x) => x.pen === pen.id)!.guests })) }
    // Somebody he has met, about the one he knows; else, of those he has done most with, the one that most would stay away for.
    const met = back.map((f) => ({ ...f, fewer: fewer(f.at) })).find((f) => f.fewer > 0)
    const who = nextWho(isle, 'day')
    const top = met ?? (who === null ? [] : all).slice(0, 5).map((at) => ({ at, fewer: fewer(at), friend: undefined })).sort((x, y) => y.fewer - x.fewer).find((x) => x.fewer >= PARTY.rail.guests)
    if (!top) return null
    const costM = half(top.fewer * perGuest(read))
    return { kind, nth: top.friend ? nth : who!, on: day, by, paysM: Math.round(costM * PARTY.rail.pays + (last ? letter.paysM * PARTY.rail.letter : PARTY.rail.overM)), who: [top.at.pen.who!], costM, fewer: top.fewer, ...(top.friend ? { friend: top.friend } : {}) }
  }
  // Two quiet days that end with the letter's last: whoever wants both has to be there first. Late, with no such letter near its end, the day after tomorrow and the next.
  const ends = letter !== null && isle.letter.by >= day + PARTY.quiet.days && isle.letter.by <= day + ASK_AHEAD
  const who = nextWho(isle, 'quiet')
  if ((!ends && !late) || who === null) return null
  const most = Math.round((isle.guests * PARTY.quiet.share) / 5) * 5, fewer = Math.round(isle.guests - most), costM = Math.round(fewer * perGuest(read) * PARTY.quiet.days)
  return fewer < 10 ? null : { kind, nth: who, on: day, by: ends ? isle.letter.by - PARTY.quiet.days + 1 : day + 2, paysM: Math.round(costM + (ends ? PARTY.quiet.letter * letter.paysM : PARTY.late.quietM)), who: [], costM, fewer, most }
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
  // Those who come at noon are not of these turns; and nobody wants a day of him twice running.
  const n = (isle.parties ?? []).filter((p) => p.kind !== 'sets').length
  for (let i = 0; i < PARTY.turns.length; i++) {
    const kind = PARTY.turns[(n + i) % PARTY.turns.length]!, party = kind !== 'sees' && last?.kind === kind ? null : asksFor(isle, kind)
    if (party) return { isle: { ...isle, party }, happened: [{ kind: 'party', party, how: 'comes' }] }
  }
  return none
}
/** The noon plane of the later weeks: somebody he has met is on it, or a letter from one of the great houses (R395). */
export function partyNoon(isle: Isle): Passed {
  const last = isle.parties?.at(-1), party = isle.party || !isLate(isle) || (last && isle.day + 1 <= last.day) ? null : asksToSet(isle)
  return party ? { isle: { ...isle, party }, happened: [{ kind: 'party', party, how: 'comes' }] } : { isle, happened: [] }
}
