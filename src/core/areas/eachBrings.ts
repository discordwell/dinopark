/**
 * What each thing on the island is worth to it in a month, by the island's own reckoning: read again as it would be without it (acts.ts tryAct, reading.ts). Taken at its own door it would
 * not be true: a small animal's guests pay less at its rail than it eats, and for their rooms three times that, so whoever sold it for "losing money" was the poorer for it; and a hotel
 * takes its share of all the rooms let, though the guests would find as many without it (2026-12-29: 12 of 31 animals would have been called losers, and none of three half-empty hotels).
 */
import { NURSERY, heartOf, type HeartId } from '../data/areas.ts'
import { squareCells } from '../frontback/park.ts'
import { ridesOf } from '../frontback/rides.ts'
import { tryAct, type AreaAct } from './acts.ts'
import { readIsle, type IsleReading } from './reading.ts'
import { pieceCells } from './site.ts'
import type { Area, Isle } from './state.ts'

export type HoldingKind = 'pen' | 'resort' | 'range' | 'ride' | 'loop' | 'net' | 'young' | 'station'
/** `id`: its own on the site; 0 where a zone has but one of the kind. */
export interface Holding { readonly area: HeartId; readonly kind: HoldingKind; readonly id: number }
export interface Brings extends Holding {
  /** $M a month the island would lack without it, the lease's share off; what it costs to keep; and the one less the other. */
  readonly bringsM: number
  readonly costsM: number
  readonly leavesM: number
  /** It came with the ground, or cannot be sold: that it costs more than it brings is nothing he can end. */
  readonly fixed: boolean
}

/** Millions as the table writes them, to a tenth. */
export const asWritten = (m: number): number => Math.round(m * 10) / 10
/** Whether a thing loses money: from −0.1 on as it is written. Millie stood there with −0.1 in black, and was not counted (e 56 of the fourth jobs, 2026-12-30). */
export const losesMoney = (b: Brings): boolean => !b.fixed && asWritten(b.bringsM) - asWritten(b.costsM) < -0.05

interface Gone extends Holding { readonly fixed: boolean; /** The act that takes it away, or the zone without it where no one act does. */ readonly by: AreaAct | Area }
function thingsIn(a: Area): Gone[] {
  const sells = (id: number): AreaAct => ({ do: 'site', area: a.id, action: { type: 'sell', id } }), it = (kind: HoldingKind, id: number, by: Gone['by'], fixed = false): Gone => ({ area: a.id, kind, id, by, fixed })
  const { site, brood, nursery, sky } = a
  return [
    ...site.pens.map((p) => it('pen', p.id, sells(p.id))),
    ...a.resorts.map((h) => (h.given ? it('resort', h.id, { ...a, resorts: a.resorts.filter((x) => x !== h) }, true) : it('resort', h.id, { do: 'pullDown', area: a.id, resort: h.id }))),
    ...ridesOf(site).filter((l) => l.open).map((l) => it('ride', l.id, sells(l.id))),
    ...(a.ride ? [it('loop', 0, { do: 'ride', area: a.id, line: null })] : []),
    ...a.ranges.map((r) => it('range', r.id, { ...a, ranges: a.ranges.filter((x) => x !== r) })),
    ...(sky && sky.flyers.length + sky.lookouts.length ? [it('net', 0, { ...a, sky: { ...sky, flyers: [], lookouts: [] } })] : []),
    ...(brood?.young.length ? [it('young', nursery?.id ?? 0, { ...a, brood: { ...brood, young: [] } }, true)] : []),
    ...site.buildings.filter((b) => b.kind === 'station').map((b) => it('station', b.id, sells(b.id))),
  ]
}

/** The squares a thing stands on, or is seen from; none for one the zone's ground does not hold. Of a net those of the lookout `id`, 0: the first. */
export function cellsOf(a: Area, kind: HoldingKind, id: number): readonly number[] {
  const { site } = a, own = kind === 'net' ? id || a.sky?.lookouts[0]?.id : id
  if (kind === 'loop') return a.ride ?? []
  if (kind === 'young') return a.nursery ? squareCells(a.nursery.corner, NURSERY.side) ?? [] : heartOf(a).pieces.filter((p) => p.what === 'nursery').flatMap(pieceCells)
  return Array.from({ length: site.owner.length }, (_, c) => c).filter((c) => site.owner[c] === own)
}

const alone = new WeakMap<Isle['areas'], Map<string, Brings | undefined>>()
/** One of them alone, for its own card: remembered as long as nothing is changed, for a card is drawn anew each frame. */
export function bringsOf(isle: Isle, { area, kind, id }: Holding): Brings | undefined {
  const of = alone.get(isle.areas) ?? new Map<string, Brings | undefined>(), key = `${area}|${kind}|${id}|${isle.planes}|${isle.town}`
  alone.set(isle.areas, of)
  if (!of.has(key)) { const a = isle.areas.find((x) => x.id === area), t = a && thingsIn(a).find((x) => x.kind === kind && x.id === id); of.set(key, a && t && worthOf(isle, readIsle(isle), a, t)) }
  return of.get(key)
}
const upkeep = (r: IsleReading): number => r.areas.reduce((n, a) => n + a.costsM, 0), net = (r: IsleReading): number => r.takesM - r.costsM
const kept = new WeakMap<Isle['areas'], { readonly planes: number; readonly town: boolean; readonly all: readonly Brings[] }>()
/** The island as it reads with a thing gone; none where it cannot be taken away. */
function readGone(isle: Isle, a: Area, by: Gone['by']): IsleReading | undefined {
  if (!('do' in by)) return readIsle({ ...isle, areas: isle.areas.map((x) => (x === a ? by : x)) })
  // What taking it away costs or brings back is none of a month's.
  const out = tryAct({ ...isle, cashM: 1e6 }, by)
  return out.ok ? out.after : undefined
}
export function readWithout(isle: Isle, { area, kind, id }: Holding): IsleReading | undefined {
  const a = isle.areas.find((x) => x.id === area), t = a && thingsIn(a).find((x) => x.kind === kind && x.id === id)
  return a && t && readGone(isle, a, t.by)
}
/** What a month has less of without it; none where it cannot be taken away. */
function worthOf(isle: Isle, now: IsleReading, a: Area, { by, ...thing }: Gone): Brings | undefined {
  const then = readGone(isle, a, by)
  if (!then) return undefined
  const costsM = upkeep(now) - upkeep(then), leavesM = net(now) - net(then)
  return { ...thing, bringsM: leavesM + costsM, costsM, leavesM }
}
/** Every thing that can be sold or brings something, zone by zone, those that leave least first: about a thousandth of a second each, and remembered as long as nothing is changed. */
export function eachBrings(isle: Isle): readonly Brings[] {
  const known = kept.get(isle.areas)
  if (known && known.planes === isle.planes && known.town === isle.town) return known.all
  const now = readIsle(isle), all = isle.areas.flatMap((a) => thingsIn(a).flatMap((t) => worthOf(isle, now, a, t) ?? []).sort((p, q) => p.leavesM - q.leavesM))
  kept.set(isle.areas, { planes: isle.planes, town: isle.town, all })
  return all
}
