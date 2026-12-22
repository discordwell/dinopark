/**
 * The hatchery (R277, R278): two of a kind that can see each other, both fed, lay an egg a season while no hunter of
 * another kind can see either; an egg lies a day under the lamps; the young one grows in the nursery yard, where
 * guests come for it and stay when a grown one of its kind calls to it from its own fence; and grown, it is sold or
 * crated up to stand in any area. Who sees whom is sight.ts. `readBrood` reads an area as it stands; `broodStep` moves
 * it on by a part of a day (HATCHERY.hours); both are functions of the island alone.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { HATCHERY, HEART, PEN } from '../data/areas.ts'
import { coatOf, coatParts, isMixed } from '../data/coatMix.ts'
import { FB_SPECIES, NAME_MAX, NOVELTY } from '../data/frontBack.ts'
import type { ParkReading } from '../frontback/rules.ts'
import { sideOf, squareCells, type FbPen } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { screens, sees } from './sight.ts'
import { freeName, groundOf, pieceCells } from './site.ts'
import type { Area, Brood, Egg, Happened, Young } from './state.ts'

export const isHunter = (s: SpeciesId): boolean => FB_SPECIES[s].tags.includes('hunter')

/** One pen as a parent: who it pairs with, or why it has nobody. */
export interface ParentReading {
  readonly pen: number
  readonly mate: number | null
  /** Another of its kind stands here with no mate, and the two cannot see each other. */
  readonly unseen: number | null
  /** The hunter of another kind that can see it: a pen's id, or a range's. */
  readonly hunter: number | null
  readonly seesYard: boolean
}
export interface PairReading {
  readonly pens: readonly [number, number]
  readonly species: SpeciesId
  readonly lays: boolean
  /** A hunter sees one of them; one of them is not fed; every nest is taken; or no lamp is free for an egg. */
  readonly why: 'hunter' | 'hungry' | 'nests' | 'lamps' | null
  /** Days until its next egg, while it lays. */
  readonly inDays: number
}
export interface YoungReading {
  readonly young: Young
  /** 0 as it hatches, 1 once it is grown. */
  readonly age: number
  readonly grown: boolean
  /** The pen of its kind that calls to it over the yard. */
  readonly calls: number | null
  /** It keeps to the hut from this hunter of another kind, a pen's id or a range's, that looks into the yard. */
  readonly hides: number | null
  readonly guests: number
  readonly sellsM: number
}
export interface BroodReading {
  readonly parents: readonly ParentReading[]
  readonly pairs: readonly PairReading[]
  readonly young: readonly YoungReading[]
  readonly eggs: readonly { readonly egg: Egg; /** 0 laid, 1 ready to hatch. */ readonly warm: number }[]
  /** The hunter that looks into the yard, whoever is in it. */
  readonly watched: number | null
  readonly room: number
  /** Guests a day who come for the young. */
  readonly wanted: number
}

/** The nursery yard's cells, where the area has one. */
export const yardCells = (area: Pick<Area, 'id'>): number[] => HEART[area.id].pieces.filter((p) => p.what === 'nursery').flatMap(pieceCells)

const penCells = (p: Pick<FbPen, 'corner' | 'species'>): number[] => squareCells(p.corner, sideOf(p.species)) ?? []

/** Everything in the area that hunts, with the ground it stands on. */
export function huntersOf(area: Area): { readonly id: number; readonly species: SpeciesId; readonly cells: readonly number[] }[] {
  return [
    ...area.site.pens.filter((p) => isHunter(p.species)).map((p) => ({ id: p.id, species: p.species, cells: penCells(p) })),
    ...area.ranges.flatMap((r) => (r.pack ? [{ id: r.id, species: r.pack.kind as SpeciesId, cells: groundOf(area, r.id)?.cells ?? [] }] : [])),
  ]
}

/** What a buyer pays for a grown one now, $M: less for each of its kind sold of late. */
export const youngPriceM = (brood: Brood, species: SpeciesId): number =>
  Math.round(brood.sold.reduce((m, s) => (s.species === species ? m * HATCHERY.sellLess : m), FB_SPECIES[species].priceM * HATCHERY.sellShare[isHunter(species) ? 'hunter' : 'grazer']) * 10) / 10

export function readBrood(area: Area, site: ParkReading): BroodReading | null {
  const brood = area.brood
  if (!brood) return null
  const shut = screens(area), yard = yardCells(area), hunters = huntersOf(area)
  const pens = area.site.pens.map((pen) => ({ pen, cells: penCells(pen), kept: site.pens.find((r) => r.pen.id === pen.id)?.kept ?? false }))
  const hunterOf = (species: SpeciesId, cells: readonly number[]): number | null => hunters.find((h) => h.species !== species && sees(shut, h.cells, cells))?.id ?? null
  const watchers = hunters.filter((h) => sees(shut, h.cells, yard))

  // Pairs that court already stay together while they see each other; then each pen takes the first of its kind it sees.
  const mates = new Map<number, number>()
  const at = new Map(pens.map((p) => [p.pen.id, p]))
  const pairs: (readonly [number, number])[] = []
  const pair = (a: number, b: number): void => { mates.set(a, b); mates.set(b, a); pairs.push([a, b]) }
  const canPair = (a: number, b: number): boolean => {
    const p = at.get(a), q = at.get(b)
    return !!p && !!q && !mates.has(a) && !mates.has(b) && p.pen.species === q.pen.species && sees(shut, p.cells, q.cells)
  }
  for (const c of brood.courting) if (canPair(c.a, c.b)) pair(c.a, c.b)
  pens.forEach((p, i) => { for (const q of pens.slice(i + 1)) if (canPair(p.pen.id, q.pen.id)) { pair(p.pen.id, q.pen.id); break } })

  const parents = pens.map((p): ParentReading => {
    const mate = mates.get(p.pen.id) ?? null
    return {
      pen: p.pen.id, mate,
      unseen: mate !== null ? null : pens.find((q) => q !== p && q.pen.species === p.pen.species && !mates.has(q.pen.id))?.pen.id ?? null,
      hunter: hunterOf(p.pen.species, p.cells), seesYard: sees(shut, p.cells, yard),
    }
  })
  const parentOf = new Map(parents.map((p) => [p.pen, p]))
  let taken = 0
  const pairRows = pairs.map((ids): PairReading => {
    const [a, b] = ids
    const why = parentOf.get(a)!.hunter !== null || parentOf.get(b)!.hunter !== null ? 'hunter' as const
      : !at.get(a)!.kept || !at.get(b)!.kept ? 'hungry' as const : taken >= HATCHERY.nests ? 'nests' as const : brood.eggs.length >= HATCHERY.lamps ? 'lamps' as const : null
    if (why === null) taken++
    const days = brood.courting.find((c) => c.a === a && c.b === b)?.days ?? HATCHERY.soonDays
    return { pens: ids, species: at.get(a)!.pen.species, lays: why === null, why, inDays: HATCHERY.seasonDays - days }
  })

  // Guests see the small ones first: one that is grown takes no guests from a younger of its kind.
  const count = new Map<SpeciesId, number>(), place = new Map<number, number>()
  for (const y of [...brood.young].sort((a, b) => Number(isGrown(a)) - Number(isGrown(b)) || a.key - b.key)) { const n = count.get(y.species) ?? 0; place.set(y.key, n); count.set(y.species, n + 1) }
  const young = brood.young.map((y): YoungReading => {
    const age = Math.min(1, y.days / HATCHERY.growDays), grown = age >= 1
    const nth = place.get(y.key)!
    const hides = watchers.find((h) => h.species !== y.species)?.id ?? null
    const calls = hides !== null ? null : parents.find((p) => p.seesYard && at.get(p.pen)!.pen.species === y.species)?.pen ?? null
    const guests = hides !== null ? 0 : (FB_SPECIES[y.species].crowd / PEN.per) * HATCHERY.draw * HATCHERY.sameKind[Math.min(nth, HATCHERY.sameKind.length - 1)]! * (grown ? HATCHERY.grownDraw : 1) * (calls !== null ? HATCHERY.calls : 1)
    return { young: y, age, grown, calls, hides, guests, sellsM: youngPriceM(brood, y.species) }
  })
  return {
    parents, pairs: pairRows, young, eggs: brood.eggs.map((egg) => ({ egg, warm: Math.min(1, egg.days / HATCHERY.hatchDays) })),
    watched: watchers[0]?.id ?? null, room: HATCHERY.room - brood.young.length, wanted: young.reduce((n, y) => n + y.guests, 0),
  }
}

/** The part of a day each step moves a brood on by. */
export const STEP = 1 / HATCHERY.hours.length
/** One step of a brood's life. `worn` holds every name on the island, and takes the names given here. */
export function broodStep(area: Area, read: BroodReading, seed: number, worn: Set<string>, happened: Happened[]): Area {
  const was = area.brood!
  const pen = (id: number): FbPen => area.site.pens.find((p) => p.id === id)!
  let next = was.next
  const eggs: Egg[] = [], laid: Egg[] = []
  const courting = read.pairs.map((p) => {
    const [a, b] = p.pens, days = HATCHERY.seasonDays - p.inDays + (p.lays ? STEP : 0)
    if (days < HATCHERY.seasonDays) return { a, b, days }
    const key = next++, rng = createRng(seed).fork(`egg:${area.id}:${key}`)
    // It has its body from one parent and its back from the other, as the draw falls.
    const [one, other] = rng.next() < 0.5 ? [pen(a), pen(b)] : [pen(b), pen(a)]
    const from = (q: FbPen): string | null => { const c = coatParts(q.coat); return isMixed(q.coat) && rng.next() < 0.5 ? c.back : c.body }
    const coat = coatOf({ body: from(one), back: from(other) })
    laid.push({ key, species: p.species, days: 0, parents: [one.name, other.name], ...(coat ? { coat } : {}) })
    happened.push({ kind: 'laid', area: area.id, species: p.species, parents: [pen(a).name, pen(b).name] })
    return { a, b, days: 0 }
  })
  const young: Young[] = was.young.map((y) => {
    if (y.days < HATCHERY.growDays && y.days + STEP >= HATCHERY.growDays) happened.push({ kind: 'grown', area: area.id, key: y.key, name: y.name, species: y.species })
    return { ...y, days: y.days + STEP }
  })
  for (const e of was.eggs) {
    // With the yard full an egg waits under its lamp.
    if (e.days + STEP < HATCHERY.hatchDays || young.length >= HATCHERY.room) { eggs.push({ ...e, days: Math.min(HATCHERY.hatchDays, e.days + STEP) }); continue }
    const name = freeName(worn, seed + e.key * 5 + 3)
    worn.add(name)
    young.push({ key: e.key, species: e.species, name, days: 0, parents: e.parents, ...(e.coat ? { coat: e.coat } : {}) })
    happened.push({ kind: 'hatched', area: area.id, key: e.key, name, species: e.species, parents: e.parents, ...(e.coat ? { coat: e.coat } : {}) })
  }
  const sold = was.sold.map((s) => ({ ...s, days: s.days + STEP })).filter((s) => s.days < HATCHERY.sellDays)
  return { ...area, brood: { courting, eggs: [...eggs, ...laid], young, sold, away: was.away, next } }
}

/**
 * What a pen's guests are multiplied by for its coat: the second of a kind draws less because guests have seen one, and
 * nobody has seen one of two colours that no other of its kind here wears. It draws as the first does.
 */
export function coatShare(area: Area, pen: Pick<FbPen, 'id' | 'species' | 'coat'>, nth: number): number {
  if (nth < 2 || !isMixed(pen.coat)) return 1
  if (area.site.pens.some((p) => p.id !== pen.id && p.species === pen.species && p.coat === pen.coat && p.id < pen.id)) return 1
  return 1 / NOVELTY[Math.min(nth, NOVELTY.length) - 1]!
}

/** What a player does with a young one, by its key; null where it cannot be done. */
export function withYoung(area: Area, key: number, change: (y: Young) => Young | null): Area | null {
  const y = area.brood?.young.find((q) => q.key === key)
  const to = y && change(y)
  return to ? { ...area, brood: { ...area.brood!, young: area.brood!.young.map((q) => (q.key === key ? to : q)) } } : null
}
export const isGrown = (y: Young): boolean => y.days >= HATCHERY.growDays
export const goodName = (name: string): string | null => { const n = name.trim(); return n && n.length <= NAME_MAX ? n : null }
