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

/** $M a month under nothing from where on a thing loses money: what is less is as good as nothing. */
const LOSES = 0.15
export const losesMoney = (b: Brings): boolean => !b.fixed && b.leavesM < -LOSES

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

/** The squares a thing stands on, or is seen from; none for one the zone's ground does not hold. */
export function cellsOf(a: Area, kind: HoldingKind, id: number): readonly number[] {
  const { site } = a, own = kind === 'net' ? a.sky?.lookouts[0]?.id : id
  if (kind === 'loop') return a.ride ?? []
  if (kind === 'young') return a.nursery ? squareCells(a.nursery.corner, NURSERY.side) ?? [] : heartOf(a).pieces.filter((p) => p.what === 'nursery').flatMap(pieceCells)
  return Array.from({ length: site.owner.length }, (_, c) => c).filter((c) => site.owner[c] === own)
}

const upkeep = (r: IsleReading): number => r.areas.reduce((n, a) => n + a.costsM, 0), net = (r: IsleReading): number => r.takesM - r.costsM
const kept = new WeakMap<Isle['areas'], { readonly planes: number; readonly town: boolean; readonly all: readonly Brings[] }>()
/** Every thing that can be sold or brings something, zone by zone, those that leave least first: about a thousandth of a second each, and remembered as long as nothing is changed. */
export function eachBrings(isle: Isle): readonly Brings[] {
  const known = kept.get(isle.areas)
  if (known && known.planes === isle.planes && known.town === isle.town) return known.all
  // What taking it away costs or brings back is none of a month's.
  const rich: Isle = { ...isle, cashM: 1e6 }, now = readIsle(isle)
  const all = isle.areas.flatMap((a) => thingsIn(a).flatMap(({ by, ...thing }): Brings[] => {
    let then: IsleReading
    if ('do' in by) { const out = tryAct(rich, by); if (!out.ok) return []; then = out.after } else then = readIsle({ ...isle, areas: isle.areas.map((x) => (x === a ? by : x)) })
    const costsM = upkeep(now) - upkeep(then), leavesM = net(now) - net(then)
    return [{ ...thing, bringsM: leavesM + costsM, costsM, leavesM }]
  }).sort((p, q) => p.leavesM - q.leavesM))
  kept.set(isle.areas, { planes: isle.planes, town: isle.town, all })
  return all
}
