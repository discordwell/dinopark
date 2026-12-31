/** Where a thing in hand could stand on an area's ground, before any way is laid to it: what the screen lights. */
import { NET, NURSERY, RESORT } from '../data/areas.ts'
import { BUILDING_SIDE, TUNNELS } from '../data/frontBack.ts'
import type { Genes } from '../data/genes.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { H, KIND, N, W, cellOf, endsOf, groundTakes, isSolid, ringOf, sideOf, squareCells, xOf, yOf, type Turn } from '../frontback/park.ts'
import { shadeOf } from './net.ts'
import { lifted } from '../frontback/actions.ts'
import { gateCells, lent } from './site.ts'
import type { Area } from './state.ts'

/** `genes`: the animal's own, whose pen may be smaller for it (R290). */
export type Part = { readonly pen: SpeciesId; readonly genes?: Genes | undefined } | { readonly resort: true } | { readonly nursery: true } | { readonly building: true } | { readonly lookout: true }
export const partSide = (p: Part): number => ('pen' in p ? sideOf({ species: p.pen, ...(p.genes ? { genes: p.genes } : {}) }) : 'resort' in p ? RESORT.side : 'nursery' in p ? NURSERY.side : 'lookout' in p ? NET.lookoutSide : BUILDING_SIDE)

const bares = new WeakMap<Area['site'], Map<number, Pick<Area['site'], 'kind' | 'owner'>>>()
/**
 * The ground as it lies once a pen or a house that is moved has been taken up, with what hung on it alone, as the act has it (frontback/actions.ts `lifted`): of a pen with a walk all round it one place in six that the
 * rules take lay dark, for its own old walk was in the way (tools/areas/hands.ts, 2026-12-31).
 */
function bareOf(area: Area, moved: number): Pick<Area['site'], 'kind' | 'owner'> {
  const { site } = area
  if (moved < 0 || !(site.pens.some((p) => p.id === moved) || site.buildings.some((b) => b.id === moved))) return site
  let of = bares.get(site)
  if (!of) bares.set(site, (of = new Map()))
  let bare = of.get(moved)
  if (!bare) of.set(moved, (bare = lifted(lent(area), moved)))
  return bare
}
/** Whether a square takes the part, for itself alone; `shut`: the squares of the riding trail and the gates. */
function takes(area: Area, part: Part, ignore: number): { readonly free: (c: number) => boolean; readonly shut: ReadonlySet<number> } {
  const { site } = area, { kind, owner } = bareOf(area, ignore), isPen = 'pen' in part, sky = 'resort' in part || 'nursery' in part || 'lookout' in part
  const shade = sky && area.sky ? shadeOf(area) : null
  const shut = new Set([...(area.ride ?? []), ...gateCells(area)])
  return { shut, free: (c) => !shut.has(c) && !shade?.[c] && (kind[c] === KIND.free || (ignore >= 0 && owner[c] === ignore)) && (sky ? site.terrain[c] === 'open' : groundTakes(site.terrain[c]!, isPen)) }
}
/** Every square under the part held at `corner` that does not take it: the one a refusal names is the first of them. */
export const blockedUnder = (area: Area, part: Part, corner: number, ignore = -1): number[] => {
  const { free } = takes(area, part, ignore)
  return (squareCells(corner, partSide(part)) ?? []).filter((c) => !free(c))
}

/** The corners the part fits at, turned this way; `ignore` is the id of a thing being moved. */
export function fitCorners(area: Area, part: Part, turn: Turn, ignore = -1): number[] {
  const { site } = area, { kind, owner } = bareOf(area, ignore)
  const side = partSide(part), isPen = 'pen' in part, { free, shut } = takes(area, part, ignore)
  const end = (c: number, own: ReadonlySet<number>): boolean => c >= 0 && !own.has(c) && !shut.has(c) && site.terrain[c] !== 'ridge' && (!isSolid(kind[c]!) || (ignore >= 0 && owner[c] === ignore))
  const out: number[] = []
  for (let corner = 0; corner < N; corner++) {
    const cells = squareCells(corner, side)
    if (!cells || !cells.every(free)) continue
    if (isPen && ringOf(corner, side).some((c) => kind[c] === KIND.pen && !(ignore >= 0 && owner[c] === ignore))) continue
    // A lookout looks where it faces, and its stairs are behind it.
    const own = new Set(cells), ends = endsOf(corner, side, turn), front = 'lookout' in part ? ends.back : ends.front
    // A pen with its back shut in is served from below, by whoever can have tunnels.
    if (!end(front, own) || (isPen && !TUNNELS.offered && !end(ends.back, own))) continue
    out.push(corner)
  }
  return out
}

/** Squares off the pointer a place may be for the hand to go to it. */
const SNAP = 2.6
/** The corner of a thing whose middle is on `cell`, kept on the ground. */
export function asCorner(side: number, cell: number): number {
  const clamp = (v: number, most: number): number => Math.max(0, Math.min(most, v)), half = (side - 1) >> 1
  return cellOf(clamp(xOf(cell) - half, W - side), clamp(yOf(cell) - half, H - side))
}
/** The corner the hand stands a thing at with the pointer on `cell`: its middle under the pointer, or the nearest place it fits at close by. */
export function cornerUnder(corners: readonly number[], side: number, cell: number): number {
  const want = { x: xOf(cell) - ((side - 1) >> 1), y: yOf(cell) - ((side - 1) >> 1) }
  let corner = asCorner(side, cell)
  if (corners.includes(corner)) return corner
  // Any square the thing would cover takes it, however wide it is: all of those are light.
  let top = Math.max(SNAP, side - ((side - 1) >> 1) - 0.8)
  for (const c of corners) { const d = Math.max(Math.abs(xOf(c) - want.x), Math.abs(yOf(c) - want.y)) + 0.01 * (Math.abs(xOf(c) - want.x) + Math.abs(yOf(c) - want.y)); if (d < top) { top = d; corner = c } }
  return corner
}

/** Every cell some place it fits at covers. */
export const fitCells = (corners: readonly number[], side: number): number[] => {
  const out = new Set<number>()
  for (const c of corners) for (const q of squareCells(c, side)!) out.add(q)
  return [...out]
}
