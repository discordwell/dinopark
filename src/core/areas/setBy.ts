/**
 * What somebody who writes a second time asks for (R395): a thing of the player's own hand beside an animal of his. So many lamps, trees or benches by its pen, its likeness where
 * people come off the plane, a ride that goes past it. Nothing of his has to be moved for it, and where each thing stands is his. Functions of the island alone; who writes and what
 * comes of it are partyAsks.ts and parties.ts.
 */
import { SETS } from '../data/areas.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { INK_COMES, SCENERY, SPOT, type SceneryKind } from '../data/scenery.ts'
import type { Put } from '../frontback/actions.ts'
import { readCoasters } from '../frontback/coasterRead.ts'
import { readLines, ropeOf } from '../frontback/line.ts'
import { buildingsOf, cellOf, sideOf, xOf, yOf, type FbPark, type FbPen, type FbPiece } from '../frontback/park.ts'
import { SH, SW, middleOf, refusedAt, spotAt } from '../frontback/pieces.ts'
import { hypot2 } from '../geom/exactMath.ts'
import type { AreaAct } from './acts.ts'
import { lent } from './site.ts'
import { areaOf, type Area, type Isle, type Party } from './state.ts'

/** So many of a kind by its pen, or by the arrivals hall; or a ride past it. */
export interface Sets { readonly piece: SceneryKind | 'ride'; readonly n: number; readonly at: 'pen' | 'landing' }
export interface At { readonly area: Area; readonly pen: FbPen }

interface Box { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number }
const boxOf = (corner: number, side: number): Box => ({ x0: xOf(corner) * M, z0: yOf(corner) * M, x1: (xOf(corner) + side) * M, z1: (yOf(corner) + side) * M })
const off = (b: Box, p: { readonly x: number; readonly z: number }): number => hypot2(Math.max(b.x0 - p.x, 0, p.x - b.x1), Math.max(b.z0 - p.z, 0, p.z - b.z1))
/** The ground it has to stand by: which area, round what, and how far off it counts. */
function groundOf(isle: Isle, at: At, s: Sets): { readonly area: Area; readonly box: Box; readonly within: number } | null {
  if (s.at === 'pen') return { area: at.area, box: boxOf(at.pen.corner, sideOf(at.pen)), within: SETS.byPenM }
  const landing = areaOf(isle, 'landing'), hall = landing && buildingsOf(landing.site, 'visitorCenter')[0]
  return landing && hall ? { area: landing, box: boxOf(hall.corner, 2), within: SETS.byHallM } : null
}
/** Whether a statue is of this animal, wherever it was cast. */
export const isStatueOf = (p: FbPiece, here: Area, at: At): boolean => p.of !== undefined && p.of.species === at.pen.species && ((here.id === at.area.id && p.of.pen === at.pen.id) || p.of.name === at.pen.name)

/** Whether any ride that is open goes past an animal, near enough for those who sit in it. `shut`: one that is not open yet counts too. */
export function ridePast(area: Area, pen: number, day: number, shut = false): boolean {
  if (!area.site.coasters?.length && !area.site.lines?.length) return false
  const site = lent(area, day), sees = (marks: readonly { readonly mark: string; readonly thing?: { readonly pen: number | null } }[] | undefined): boolean => marks?.some((m) => m.mark === 'sight' && m.thing?.pen === pen) === true
  return (site.coasters ?? []).some((c) => (shut || c.open !== undefined) && sees(readCoasters(site).get(c.id)?.marks)) || (site.lines ?? []).some((l) => (shut || l.open === true) && sees(readLines(site).get(l.id)?.marks))
}

/** The squares any ride of an area goes over, and those beside them. */
export function ridesOver(area: Area, day: number): readonly number[] {
  if (!area.site.coasters?.length && !area.site.lines?.length) return []
  const site = lent(area, day), out = new Set<number>()
  // Both in squares: the points of a track, and a cable from post to post a square at a time.
  const cables = (site.lines ?? []).flatMap((l) => ropeOf(site, l).spans.flatMap((s) => Array.from({ length: Math.ceil(s.long) + 1 }, (_, i) => { const k = Math.min(1, i / Math.max(1, s.long)); return { x: s.a.x + (s.b.x - s.a.x) * k, y: s.a.y + (s.b.y - s.a.y) * k } })))
  for (const p of [...(site.coasters ?? []).flatMap((c) => readCoasters(site).get(c.id)?.run.points ?? []), ...cables]) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const c = cellOf(Math.floor(p.x) + dx, Math.floor(p.y) + dy); if (c >= 0) out.add(c) }
  return [...out]
}

/** How many of what they ask for stand there now. */
export function setBy(isle: Isle, at: At, s: Sets): number {
  if (s.piece === 'ride') return ridePast(at.area, at.pen.id, isle.day) ? 1 : 0
  const g = groundOf(isle, at, s)
  return (g?.area.site.decor ?? []).filter((p) => p.kind === s.piece && off(g!.box, middleOf(p)) <= g!.within && (p.kind !== 'statue' || isStatueOf(p, g!.area, at))).length
}

/** The squares of an area on which it would count, by their middles; none in an area it is not asked for in. */
export function countsOn(isle: Isle, at: At, s: Sets, area: Area): number[] {
  const g = s.piece === 'ride' ? null : groundOf(isle, at, s)
  return g?.area.id !== area.id ? [] : [...area.site.kind.keys()].filter((c) => off(g.box, { x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M }) <= g.within)
}

/** Those still wanting set down where there is room for them, in one act; null where there is not room for all. Nearest to the fence first, and never two side by side while there is room apart. */
export function setsAct(isle: Isle, at: At, s: Sets): AreaAct | null {
  const g = groundOf(isle, at, s), kind = s.piece
  if (!g || kind === 'ride') return null
  const left = s.n - setBy(isle, at, s), r = Math.ceil(g.within / SPOT.metres), x0 = Math.floor(g.box.x0 / SPOT.metres) - r, y0 = Math.floor(g.box.z0 / SPOT.metres) - r, x1 = Math.ceil(g.box.x1 / SPOT.metres) + r, y1 = Math.ceil(g.box.z1 / SPOT.metres) + r
  const spots: { readonly spot: number; readonly far: number; readonly x: number; readonly z: number }[] = []
  for (let y = Math.max(0, y0); y < Math.min(SH, y1); y++) for (let x = Math.max(0, x0); x < Math.min(SW, x1); x++) {
    const spot = spotAt(x, y), m = middleOf({ kind, spot, turn: at.pen.turn }), far = off(g.box, m)
    if (far <= g.within) spots.push({ spot, far, ...m })
  }
  spots.sort((a, b) => a.far - b.far || a.spot - b.spot)
  let site: FbPark = lent(g.area, isle.day)
  const put: Put[] = [], stand: { readonly x: number; readonly z: number }[] = []
  for (const apart of [SETS.apartM, 0]) for (const p of spots) {
    if (put.length >= left) break
    if (apart > 0 && stand.some((q) => hypot2(q.x - p.x, q.z - p.z) < apart)) continue
    if (refusedAt(site, { kind, spot: p.spot, turn: at.pen.turn })) continue
    const { species, name, coat, genes } = at.pen, one: Put = { kind, spot: p.spot, turn: at.pen.turn, look: 0, ink: INK_COMES[kind] ?? 0, ...(kind !== 'statue' ? {} : g.area.id === at.area.id ? { of: at.pen.id } : { model: { species, name, ...(coat ? { coat } : {}), ...(genes ? { genes } : {}) } }) }
    put.push(one)
    stand.push(p)
    site = { ...site, decor: [...(site.decor ?? []), { id: -put.length, kind, spot: p.spot, turn: one.turn, look: 0, ink: 0, day: isle.day }] }
  }
  return put.length >= left ? { do: 'site', area: g.area.id, action: { type: 'decor', put, take: [] } } : null
}
/** What those still wanting cost, $M. */
export const setsM = (isle: Isle, at: At, s: Sets): number => (s.piece === 'ride' ? 0 : Math.max(0, s.n - setBy(isle, at, s)) * SCENERY[s.piece].priceM)
/** Whether it is one who asks for something to be done, with a row of its own till it stands: to be seen as it is not seen now, or something set by it. */
export const isDone = (p: Pick<Party, 'kind'>): boolean => p.kind === 'sees' || p.kind === 'sets'
