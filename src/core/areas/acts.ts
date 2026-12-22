/**
 * Every click on the island, as a pure function from an island to the next or to a refusal with its reason, and what
 * a click would do before it is made (`tryAct`), which the screen's hand and the scripted players both read.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { AREAS, CLOCK, DEARER, HEART, LETTERS, LOAN, LOTS, MOVE_IN, PLANES, RANGE, RESORT, RIDE, type AreaId, type HeartId } from '../data/areas.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { HUNTER, PREY, isHunterKind, type HunterKind, type PreyKind } from '../data/island.ts'
import type { Action, Laid, Refusal } from '../frontback/actions.ts'
import { KIND, inParcel, isSolid, squareCells, type FbGround, type Turn } from '../frontback/park.ts'
import { layGates } from '../frontback/grounds.ts'
import type { ZooAtTheMove } from '../island/state.ts'
import { goodName, isGrown, withYoung, youngPriceM } from './hatchery.ts'
import { RANGE_FENCE, atJeepGate, fenceSides, rectCells, reshaped, touching } from './range.ts'
import { readIsle, type IsleReading } from './reading.ts'
import { isLoop, rideGates } from './ride.ts'
import { dropGround, freeName, fromDraft, groundOf, layPath, newArea, noneLaid, onSite, resortDoor, gateCells, siteDraft } from './site.ts'
import { areaOf, withArea, type Area, type Isle, type Range, type Resort } from './state.ts'

export type AreaAct =
  | { readonly do: 'buy'; readonly area: AreaId }
  /** One of the zoo's own acts on an area's site: a pen, a building, a move, a sale, a fence, a name, a coat, a tower. */
  | { readonly do: 'site'; readonly area: HeartId; readonly action: Action }
  /** An animal of the zoo's out of its crate and into a pen. */
  | { readonly do: 'uncrate'; readonly area: HeartId; readonly crate: number; readonly corner: number; readonly turn: Turn }
  /** A pen's animal crated up, to stand in another area. */
  | { readonly do: 'crate'; readonly area: HeartId; readonly pen: number }
  | { readonly do: 'resort'; readonly area: HeartId; readonly corner: number; readonly turn: Turn; readonly moving?: number }
  | { readonly do: 'pullDown'; readonly area: HeartId; readonly resort: number }
  /** Open range: the rectangle from cell `from` to `to` fenced in (or given back), to a range or as a new one. */
  | { readonly do: 'range'; readonly area: HeartId; readonly range: number | null; readonly from: number; readonly to: number; readonly give?: true }
  | { readonly do: 'openUp'; readonly area: HeartId; readonly range: number }
  /** A lot of animals let loose on a range. */
  | { readonly do: 'lot'; readonly area: HeartId; readonly range: number; readonly kind: PreyKind | HunterKind }
  | { readonly do: 'keep'; readonly area: HeartId; readonly range: number; readonly n: number | null }
  | { readonly do: 'hunt'; readonly area: HeartId; readonly range: number; readonly on: boolean }
  /** The riding loop, whole, from gate to gate; null takes it up. */
  | { readonly do: 'ride'; readonly area: HeartId; readonly line: readonly number[] | null }
  /** The hatchery's young: one grown is sold or crated up to stand in any area; a name and a coat at any age. */
  | { readonly do: 'young'; readonly area: HeartId; readonly key: number; readonly to: 'sell' | 'crate' | { readonly name: string } | { readonly coat: string } }
  | { readonly do: 'planes' }
  /** A step of LOAN taken from the bank, or paid back. */
  | { readonly do: 'loan'; readonly take: boolean }

export type AreaRefusal =
  | Refusal
  | { readonly code: 'ride' | 'gate'; readonly cell: number }
  | { readonly code: 'not-ours' }
  | { readonly code: 'not-for-sale' }
  /** A range too small, or one more than the area may have. */
  | { readonly code: 'small'; readonly least: number; readonly have: number }
  | { readonly code: 'most' }
  /** Another kind lives there. */
  | { readonly code: 'other'; readonly kind: SpeciesId }
  /** The loop is not closed, or too short. */
  | { readonly code: 'open-loop' }
  /** The bank lends no more, or nothing is owed. */
  | { readonly code: 'bank' }
  /** Hunting only where the jeeps go. */
  | { readonly code: 'no-jeeps' }
  /** Still too small to leave the yard. */
  | { readonly code: 'young' }

export type AreaOutcome =
  | { readonly ok: true; readonly isle: Isle; readonly priceM: number; readonly laid: Laid }
  | { readonly ok: false; readonly refusal: AreaRefusal }

const no = (refusal: AreaRefusal): AreaOutcome => ({ ok: false, refusal })

/** The landing: the island as the player finds it, its price paid, the zoo's animals in crates by the plane. */
export function landIsle(seed: number, zoo: Pick<ZooAtTheMove, 'cashM' | 'crates'>): Isle {
  return {
    seed, day: 0, cashM: Math.max(MOVE_IN.leastM, zoo.cashM - MOVE_IN.landingM), loanM: 0, guests: 0, planes: 0,
    areas: [newArea(seed, 'landing', 0)],
    crates: zoo.crates.map((c, i) => ({ key: i + 1, species: c.species, name: c.name, ...(c.coat ? { coat: c.coat } : {}) })),
    nextCrate: zoo.crates.length + 1,
    letter: { open: 0, by: LETTERS[0]!.months * CLOCK.days, late: false, decided: [] },
    wishes: { landing: 0 }, months: [], sofar: { takesM: 0, costsM: 0 },
  }
}

/** The most the bank lends now: more for each letter met. */
export const loanMostM = (isle: Isle): number => LOAN.mostM[Math.min(LOAN.mostM.length - 1, isle.letter.decided.filter((d) => d.how !== 'missed').length)]!

/** Every name an animal on the island wears, in its pen or its crate. */
export const namesWorn = (isle: Isle): Set<string> => new Set([...isle.areas.flatMap((a) => [...a.site.pens.map((p) => p.name), ...(a.brood?.young.map((y) => y.name) ?? [])]), ...isle.crates.map((c) => c.name)])

/** What a lot costs: the egg's price a head. */
export const lotPriceM = (kind: PreyKind | HunterKind): number => LOTS.find((l) => l.kind === kind)!.heads * (isHunterKind(kind) ? HUNTER[kind].eggM : PREY[kind].eggM)

/** What an animal costs now, and a resort: dearer for each the island has (DEARER). */
export const animalPriceM = (isle: Isle, species: SpeciesId): number =>
  Math.round(FB_SPECIES[species].priceM * (1 + DEARER.animal * (isle.areas.reduce((n, a) => n + a.site.pens.filter((p) => p.species === species).length, 0) + isle.crates.filter((c) => c.species === species).length)))
export const resortPriceM = (isle: Isle): number => RESORT.priceM + DEARER.resortM * isle.areas.reduce((n, a) => n + a.resorts.filter((r) => !r.given).length, 0)

const NO_CASH = (priceM: number, cashM: number): AreaRefusal => ({ code: 'cash', priceM, cashM })

export function areaAct(isle: Isle, a: AreaAct): AreaOutcome {
  const pay = (next: Isle, priceM: number, laid: Laid = noneLaid): AreaOutcome =>
    priceM > isle.cashM + 1e-9 && priceM > 0 ? no(NO_CASH(priceM, isle.cashM)) : { ok: true, isle: { ...next, cashM: isle.cashM - priceM }, priceM, laid }
  if (a.do === 'loan') {
    if (a.take ? isle.loanM + LOAN.stepM > loanMostM(isle) : isle.loanM < LOAN.stepM) return no({ code: 'bank' })
    return pay({ ...isle, loanM: isle.loanM + (a.take ? LOAN.stepM : -LOAN.stepM) }, a.take ? -LOAN.stepM : LOAN.stepM)
  }
  if (a.do === 'planes') {
    const next = PLANES.bigger[isle.planes]
    return next ? pay({ ...isle, planes: isle.planes + 1 }, next.priceM) : no({ code: 'most' })
  }
  if (a.do === 'buy') {
    const spec = AREAS.find((s) => s.id === a.area)!
    if (areaOf(isle, a.area)) return no({ code: 'same' })
    if (spec.priceM === null || !(a.area in HEART)) return no({ code: 'not-for-sale' })
    const id = a.area as HeartId
    let area = newArea(isle.seed, id, Math.floor(isle.day / CLOCK.days))
    // The animals that come with it are named as no other on the island is.
    const worn = namesWorn(isle)
    area = { ...area, site: { ...area.site, pens: area.site.pens.map((p, i) => { const name = freeName(worn, isle.seed + i * 7 + 11); worn.add(name); return { ...p, name } }) } }
    return pay({ ...isle, areas: [...isle.areas, area], wishes: { ...isle.wishes, [id]: 0 } }, spec.priceM)
  }
  const area = areaOf(isle, a.area)
  if (!area) return no({ code: 'not-ours' })
  const done = (next: Area, priceM: number, laid?: Laid): AreaOutcome => pay(withArea(isle, next), priceM, laid)
  switch (a.do) {
    case 'site': {
      const out = onSite(area, a.action)
      if (!out.ok) return no(out.refusal)
      // A new animal's name is one no other on the island wears.
      let next = out.area
      if (a.action.type === 'pen') {
        const id = area.site.nextId, name = freeName(namesWorn(isle), isle.seed + id * 3 + a.area.length)
        next = { ...next, site: { ...next.site, pens: next.site.pens.map((p) => (p.id === id ? { ...p, name } : p)) } }
      }
      return done(next, out.priceM + (a.action.type === 'pen' ? animalPriceM(isle, a.action.species) - FB_SPECIES[a.action.species].priceM : 0), out.laid)
    }
    case 'uncrate': {
      const crate = isle.crates.find((c) => c.key === a.crate)
      if (!crate) return no({ code: 'unknown', id: a.crate })
      const out = onSite(area, { type: 'pen', species: crate.species, corner: a.corner, turn: a.turn, fence: 'wire' })
      if (!out.ok) return no(out.refusal)
      const id = area.site.nextId
      const next: Area = { ...out.area, site: { ...out.area.site, pens: out.area.site.pens.map((p) => (p.id === id ? { ...p, name: crate.name, ...(crate.coat ? { coat: crate.coat } : {}) } : p)) } }
      // Its animal is ours already: only the pen's ways and the crate's opening are paid for.
      const priceM = out.priceM - FB_SPECIES[crate.species].priceM + MOVE_IN.crateM
      // The hatchery keeps count of those it raised that stand in another area.
      const home = crate.raised && crate.at && crate.at !== a.area ? areaOf(isle, crate.at) : undefined
      const placed = withArea(home?.brood ? withArea(isle, { ...home, brood: { ...home.brood, away: home.brood.away + 1 } }) : isle, next)
      return pay({ ...placed, crates: isle.crates.filter((c) => c.key !== crate.key) }, priceM, out.laid)
    }
    case 'crate': {
      const pen = area.site.pens.find((p) => p.id === a.pen)
      if (!pen) return no({ code: 'unknown', id: a.pen })
      const out = onSite(area, { type: 'sell', id: pen.id })
      if (!out.ok) return no(out.refusal)
      const crate = { key: isle.nextCrate, species: pen.species, name: pen.name, ...(pen.coat ? { coat: pen.coat } : {}), ...(area.id === 'landing' ? {} : { at: area.id }) }
      return pay({ ...withArea(isle, out.area), crates: [...isle.crates, crate], nextCrate: isle.nextCrate + 1 }, MOVE_IN.crateM)
    }
    case 'young': {
      const y = area.brood?.young.find((q) => q.key === a.key)
      if (!y) return no({ code: 'unknown', id: a.key })
      if (typeof a.to === 'object') {
        const to = a.to
        if ('name' in to) { const name = goodName(to.name); return name ? done(withYoung(area, y.key, (q) => ({ ...q, name }))!, 0) : no({ code: 'name' }) }
        return to.coat === (y.coat ?? '') ? no({ code: 'same' }) : done(withYoung(area, y.key, (q) => ({ ...q, coat: to.coat }))!, 0)
      }
      if (!isGrown(y)) return no({ code: 'young' })
      const brood = area.brood!, left = { ...brood, young: brood.young.filter((q) => q !== y) }
      if (a.to === 'sell') return done({ ...area, brood: { ...left, sold: [...brood.sold, { species: y.species, days: 0 }] } }, -youngPriceM(brood, y.species))
      const crate = { key: isle.nextCrate, species: y.species, name: y.name, ...(y.coat ? { coat: y.coat } : {}), at: area.id, raised: true as const }
      return pay({ ...withArea(isle, { ...area, brood: left }), crates: [...isle.crates, crate], nextCrate: isle.nextCrate + 1 }, 0)
    }
    case 'resort': return resort(area, a, resortPriceM(isle), done)
    case 'pullDown': {
      const r = area.resorts.find((x) => x.id === a.resort)
      if (!r) return no({ code: 'unknown', id: a.resort })
      if (r.given) return no({ code: 'fixed' })
      const draft = siteDraft(area)
      dropGround(draft, r.id)
      return done({ ...area, site: fromDraft(area, draft), resorts: area.resorts.filter((x) => x.id !== r.id) }, -RESORT.priceM / 2)
    }
    case 'range': return fence(area, a, done)
    case 'openUp': {
      const r = area.ranges.find((x) => x.id === a.range)
      if (!r) return no({ code: 'unknown', id: a.range })
      const draft = siteDraft(area)
      dropGround(draft, r.id)
      const back = (r.prey ? r.prey.n * PREY[r.prey.kind].eggM : 0) + (r.pack ? r.pack.n * HUNTER[r.pack.kind].eggM : 0)
      return done({ ...area, site: fromDraft(area, draft), ranges: area.ranges.filter((x) => x.id !== r.id) }, -back / 2)
    }
    case 'lot': {
      const r = area.ranges.find((x) => x.id === a.range)
      if (!r) return no({ code: 'unknown', id: a.range })
      const heads = LOTS.find((l) => l.kind === a.kind)!.heads
      const lives = isHunterKind(a.kind) ? r.pack : r.prey
      if (lives && lives.kind !== a.kind) return no({ code: 'other', kind: lives.kind })
      const n = (lives?.n ?? 0) + heads
      const next: Range = isHunterKind(a.kind) ? { ...r, pack: { kind: a.kind, n } } : { ...r, prey: { kind: a.kind, n } }
      return done(withRange(area, next), lotPriceM(a.kind))
    }
    case 'keep': {
      const r = area.ranges.find((x) => x.id === a.range)
      if (!r) return no({ code: 'unknown', id: a.range })
      const n = a.n === null ? null : Math.max(0, Math.floor(a.n))
      return n === r.keep ? no({ code: 'same' }) : done(withRange(area, { ...r, keep: n }), 0)
    }
    case 'hunt': {
      const r = area.ranges.find((x) => x.id === a.range)
      if (!r) return no({ code: 'unknown', id: a.range })
      if (r.hunted === a.on) return no({ code: 'same' })
      if (a.on && !atJeepGate(area, groundOf(area, r.id)!)) return no({ code: 'no-jeeps' })
      return done(withRange(area, { ...r, hunted: a.on }), 0)
    }
    case 'ride': {
      if (!rideGates(area.id)) return no({ code: 'unknown', id: -1 })
      if (a.line === null) return area.ride ? done({ ...area, ride: null }, 0) : no({ code: 'same' })
      const line = a.line
      if (!isLoop(area, line)) return no({ code: 'open-loop' })
      if (line.length < RIDE.least) return no({ code: 'small', least: RIDE.least, have: line.length })
      // Only the new cells are paid for.
      const had = new Set(area.ride ?? [])
      return done({ ...area, ride: line }, line.filter((c) => !had.has(c)).length * RIDE.cellM)
    }
  }
}

const withRange = (area: Area, r: Range): Area => ({ ...area, ranges: area.ranges.map((x) => (x.id === r.id ? r : x)) })

function resort(area: Area, a: Extract<AreaAct, { do: 'resort' }>, buildM: number, done: (next: Area, priceM: number, laid?: Laid) => AreaOutcome): AreaOutcome {
  const was = a.moving === undefined ? null : area.resorts.find((r) => r.id === a.moving) ?? null
  if (a.moving !== undefined && !was) return no({ code: 'unknown', id: a.moving })
  if (was?.given) return no({ code: 'fixed' })
  const draft = siteDraft(area)
  if (was) dropGround(draft, was.id)
  const cells = a.corner < 0 ? null : squareCells(a.corner, RESORT.side)
  const ridden = new Set(area.ride ?? []), gates = new Set(gateCells(area))
  if (!cells) return no({ code: 'off-site' })
  for (const c of cells) {
    if (ridden.has(c)) return no({ code: 'ride', cell: c })
    if (gates.has(c)) return no({ code: 'gate', cell: c })
    if (draft.terrain[c] !== 'open') return no({ code: 'ground', cell: c })
    if (draft.kind[c] !== KIND.free) return no({ code: 'occupied', cell: c })
  }
  const id = was?.id ?? draft.nextId++
  const r: Resort = { id, corner: a.corner, side: RESORT.side, turn: a.turn, given: false }
  const door = resortDoor(r)
  if (door < 0 || !inParcel(draft, door) || draft.terrain[door] === 'ridge' || isSolid(draft.kind[door]!) || ridden.has(door)) return no({ code: 'door-blocked', cell: door })
  for (const c of cells) { draft.kind[c] = KIND.building; draft.owner[c] = id }
  const way = layPath(draft, door)
  if (!way) return no({ code: 'no-path', cell: door })
  draft.grounds.push({ id, use: 'safari', species: 'gallimimus', head: 0, name: 'resort', cells, fence: 'wire', front: door, back: -1 })
  const resorts = was ? area.resorts.map((x) => (x.id === id ? r : x)) : [...area.resorts, r]
  return done({ ...area, site: fromDraft(area, draft), resorts }, (was ? 1 : buildM) + way.priceM, { path: way.cells, lane: [], pathM: way.priceM, laneM: 0 })
}

function fence(area: Area, a: Extract<AreaAct, { do: 'range' }>, done: (next: Area, priceM: number, laid?: Laid) => AreaOutcome): AreaOutcome {
  const was = a.range === null ? null : area.ranges.find((r) => r.id === a.range) ?? null
  if (a.range !== null && !was) return no({ code: 'unknown', id: a.range })
  if (!was && area.ranges.length >= RANGE.most) return no({ code: 'most' })
  if (a.from < 0 || a.to < 0) return no({ code: 'off-site' })
  const rect = rectCells(a.from, a.to)
  const before = was ? groundOf(area, was.id)!.cells : []
  const cells = a.give ? reshaped(area, a.range, [], rect) : reshaped(area, a.range, rect)
  if (cells.length < RANGE.least) return no({ code: 'small', least: RANGE.least, have: cells.length })
  if (was && cells.length === before.length && cells.every((c, i) => c === before[i])) return no({ code: 'same' })
  const draft = siteDraft(area)
  if (was) dropGround(draft, was.id)
  const id = was?.id ?? draft.nextId++
  for (const c of cells) { draft.kind[c] = KIND.pen; draft.owner[c] = id }
  const cash = draft.cashM
  // At the jeep yard's gate the guests come by jeep; any other range has a gate of its own on the path.
  const kind0 = draft.kind.slice()
  const front = atJeepGate(area, { cells }) ? -1 : layGates(draft, cells, false).front
  const pathM = cash - draft.cashM
  const laidCells = draft.kind.reduce<number[]>((out, k, c) => (k !== kind0[c] ? [...out, c] : out), [])
  const ground: FbGround = { id, use: was?.hunted ? 'hunt' : 'safari', species: 'gallimimus', head: 0, name: 'range', cells, fence: RANGE_FENCE, front, back: -1 }
  draft.grounds.push(ground)
  const jeeps = atJeepGate(area, ground)
  const next: Range = was ? { ...was, hunted: was.hunted && jeeps } : { id, prey: null, pack: null, keep: null, hunted: false }
  const priceM = Math.max(0, fenceSides(cells) - fenceSides(before)) * RANGE.fenceM + pathM
  return done({ ...area, site: fromDraft(area, draft), ranges: was ? area.ranges.map((r) => (r.id === id ? next : r)) : [...area.ranges, next] }, priceM, { path: laidCells, lane: [], pathM, laneM: 0 })
}

/** Whether another range shares a fence with this one. */
export const hasNeighbour = (area: Area, id: number): boolean => {
  const g = groundOf(area, id)
  return !!g && area.ranges.some((r) => r.id !== id && touching(g, groundOf(area, r.id)!))
}

/** What a click would do, before it is made: the hand's numbers (04 3.8, for the island). */
export type Tried =
  | {
      readonly ok: true
      readonly isle: Isle
      readonly priceM: number
      readonly laid: Laid
      readonly before: IsleReading
      readonly after: IsleReading
      /** Guests a month who would want to come, more or fewer; who would come; rooms; and the month's money. */
      readonly wanted: number
      readonly guests: number
      readonly rooms: number
      readonly netM: number
    }
  | { readonly ok: false; readonly refusal: AreaRefusal }

export function tryAct(isle: Isle, a: AreaAct): Tried {
  const out = areaAct(isle, a)
  if (!out.ok) return out
  const before = readIsle(isle), after = readIsle(out.isle)
  return {
    ok: true, isle: out.isle, priceM: out.priceM, laid: out.laid, before, after,
    wanted: after.wanted - before.wanted, guests: after.guests - before.guests, rooms: after.rooms - before.rooms,
    netM: after.takesM - after.costsM - (before.takesM - before.costsM),
  }
}
