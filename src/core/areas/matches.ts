/**
 * How far an area by night is the area as he left it: every thing of the day at its place, missing or moved, and every thing on the night's ground by what brought it there. The owner, 2026-12-27: ideally
 * everything is "1) something the map comes with, 2) something we built, 3) something that makes sense to be there because a dinosaur escape is chaoic". It counts, and forbids nothing (tools/areas/matches.ts
 * prints it for any night; matches.test.ts holds what he built to its place).
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { ParkState } from '../../contract/park.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { SCENERY } from '../data/scenery.ts'
import { growthOf } from '../frontback/growth.ts'
import { laidByDay } from '../frontback/meadow.ts'
import { elsewhere } from '../frontback/line.ts'
import { onGround } from '../frontback/night.ts'
import { linesHere, sideOf, xOf, yOf } from '../frontback/park.ts'
import { middleOf } from '../frontback/pieces.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { alongWay } from '../land/ground.ts'
import { dayHouses, standsOf } from './night.ts'
import type { Area } from './state.ts'

/** What brought a thing onto the night's ground: the land itself, he, or the escape (what an animal has done is its); `night`: none of these. */
export type From = 'land' | 'his' | 'escape' | 'night'
export interface Matched {
  readonly kind: string
  readonly at: Vec2
  /** `harmed`: an animal has been at it (land/place/harm.ts). */
  readonly how: 'same' | 'moved' | 'missing' | 'added' | 'harmed'
  /** How far it was moved, metres. */
  readonly by?: number
  /** Of an added thing: what brought it. */
  readonly from?: From
}

interface Thing { readonly kind: string; readonly at: Vec2 }
const centre = (c: number): Vec2 => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M })
/** Nearer than `same` metres it stands where it stood; farther than `moved` it is another. A house the night has only a door of is as near as its own squares. */
const NEAR = { same: 1.5, moved: 14, house: 18 } as const, HOUSES: ReadonlySet<string> = new Set(['station', 'control', 'shelter'])
/** So far a way's middle keeps off the middle of its square where it bends or goes round a viewing deck. */
const BEND = 12.5

/** What the day has standing and laid in an area; his tunnels as the staff paths they are by night until the horror level has tunnels itself (frontback/night.ts onGround). */
export function dayOf(area: Area): Thing[] {
  const site = onGround(area.site), laid = laidByDay(site, area.ride ?? [], dayHouses(area)), yardOrHalt = new Set(['lab', 'yard', 'visitorCenter'])
  const square = (corner: number, side: number): Vec2 => ({ x: (xOf(corner) + side / 2) * M, z: (yOf(corner) + side / 2) * M })
  return [
    ...site.pens.map((p) => ({ kind: 'pen', at: square(p.corner, sideOf(p)) })),
    ...site.buildings.filter((b) => !yardOrHalt.has(b.kind)).map((b) => ({ kind: b.kind, at: square(b.corner, 2) })),
    ...(laid.houses.some((h) => h.what === 'halt') ? [] : site.buildings.filter((b) => b.kind === 'visitorCenter').map((b) => ({ kind: 'visitorCenter', at: square(b.corner, 2) }))),
    ...laid.houses.map((h) => ({ kind: h.what, at: h.at })),
    ...standsOf(area).filter((s) => s.what !== 'net').map((s) => ({ kind: s.what, at: { x: (s.x + s.w / 2) * M, z: (s.y + s.d / 2) * M } })),
    ...(site.decor ?? []).map((p) => ({ kind: SCENERY[p.kind].place === 'works' ? 'roof' : `garden.${p.kind}`, at: middleOf(p) })),
    ...growthOf(site, area.ride ?? []).map((g) => ({ kind: 'clump', at: g.at })),
    ...laid.trees.map((at) => ({ kind: 'tree', at })),
    ...laid.lamps.map((l) => ({ kind: 'walk lamp', at: l.at })),
    ...laid.beside.map((b) => ({ kind: b.asset, at: b.at })),
    ...laid.walk.map((c) => ({ kind: 'walk', at: centre(c) })),
    ...laid.lane.filter((c) => !laid.walk.includes(c)).map((c) => ({ kind: 'lane', at: centre(c) })),
    ...laid.ride.map((at) => ({ kind: 'trail', at })),
    ...linesHere(site).flatMap((l) => l.posts.filter((p) => !elsewhere(p)).map((p) => ({ kind: 'gondola post', at: p.what === 'station' ? square(p.corner, 2) : centre(p.cell) }))),
    ...(site.coasters ?? []).map((c) => ({ kind: 'coaster', at: square(c.station.corner, 2) })),
  ]
}

/** What stands and lies on the night's ground, by the same names, and what brought it. */
function nightOf(level: BreachLevel, park: ParkState): (Thing & { readonly from: From })[] {
  const { land } = level, own = level.own, lies = (kind: 'walk' | 'road' | 'track' | 'drive', at: Vec2, id = ''): boolean => land?.ways.some((w) => w.kind === kind && w.id.startsWith(id) && alongWay(w, at.x, at.z).d < BEND) === true || land?.crossings.some((x) => alongWay({ at: [[x.a.x, x.a.z, 0], [x.b.x, x.b.z, 0]] }, at.x, at.z).d < BEND) === true
  const of = (from: From, kind: string, at: Vec2): Thing & { from: From } => ({ from, kind, at }), box = (min: Vec2, max: Vec2): Vec2 => ({ x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 })
  const cells = (cs: readonly number[]): Vec2 => { const all = cs.map(centre); return { x: all.reduce((s, p) => s + p.x, 0) / all.length, z: all.reduce((s, p) => s + p.z, 0) / all.length } }
  const laid = park.laid, houses = laid?.houses ?? []
  const clump = new Map<string, Vec2>()
  for (const g of laid?.growth ?? []) if (land?.stands.some((s) => s.id.startsWith(`grown:${g.cell}:`))) clump.set(String(g.cell), g.at)
  return [
    ...level.animals.map((a) => of('his', 'pen', cells(a.cells))),
    ...level.stations.map((s) => of('his', 'station', centre(s.cell))),
    ...(level.byRoad === true ? [] : [of('his', 'control', centre(level.bunker))]),
    ...(level.byRoad === true || level.noShelter === true ? [] : [of('his', 'shelter', centre(level.strongpoint))]),
    ...(houses.some((h) => h.what === 'halt') || park.visitorCenter === null ? [] : [of('his', 'visitorCenter', cells([park.visitorCenter, park.visitorCenter + 1, park.visitorCenter + 30, park.visitorCenter + 31]))]),
    ...houses.map((h) => of('his', h.what, h.at)),
    ...(park.stands ?? []).filter((s) => s.what !== 'net').map((s) => of('his', s.what, { x: (s.x + s.w / 2) * M, z: (s.y + s.d / 2) * M })),
    ...(own?.pieces ?? []).map((p) => of('his', SCENERY[p.kind].place === 'works' ? 'roof' : `garden.${p.kind}`, { x: p.x, z: p.z })),
    ...[...clump.values()].map((at) => of('land', 'clump', at)),
    ...(land?.stands ?? []).flatMap((s) => (s.id.startsWith('grown:') ? [] : s.id.startsWith('tree:day:') ? [of('land', 'tree', s.at)] : s.id.startsWith('bed:') ? [of('his', 'prop.flowerbed', s.at)]
      : s.id.startsWith('escape:') || s.id.startsWith('harm:') ? [of('escape', s.kind === 'place' ? s.place ?? 'place' : s.kind, s.at)] : land!.pits.some((p) => p.pen !== undefined && s.at.x > p.box.min.x && s.at.x < p.box.max.x && s.at.z > p.box.min.z && s.at.z < p.box.max.z) ? [of('land', `in a pen: ${s.kind}`, s.at)] : [of('night', s.kind, s.at)])),
    ...(land?.things ?? []).map((t) => of(t.id.startsWith('escape:') || t.id.endsWith(':marks') ? 'escape' : 'his', t.asset, t.at)),
    ...(land?.lamps ?? []).filter((l) => l.own === undefined).map((l) => (l.bite === true ? of('night', 'lamp over the bite', l.at) : of('his', 'walk lamp', l.at))),
    ...(laid?.walk ?? []).filter((c) => lies('walk', centre(c)) || (laid!.lane.includes(c) && lies('road', centre(c)))).map((c) => of('his', 'walk', centre(c))),
    ...(laid?.lane ?? []).filter((c) => !laid!.walk.includes(c) && (lies('road', centre(c)) || lies('drive', centre(c)))).map((c) => of('his', 'lane', centre(c))),
    ...(laid?.ride ?? []).filter((at) => lies('track', at, 'ride:')).map((at) => of('his', 'trail', at)),
    ...[...(park.own?.lines ?? []), ...(park.own?.passing ?? [])].filter((l) => l.id >= 0).flatMap((l) => l.posts.filter((p) => !p.away).map((p) => of('his', 'gondola post', p))),
    ...(own?.coasters === undefined ? [] : (park.coasters ?? []).map((c) => of('his', 'coaster', { x: c.station.x, z: c.station.z }))),
    // What has a wall or a place and is the night's alone.
    ...(land?.ways ?? []).filter((w) => w.kind === 'walk' && laid !== undefined && w.at.some(([x, z]) => !laid.walk.some((c) => Math.abs(centre(c).x - x) <= M / 2 + 0.1 && Math.abs(centre(c).z - z) <= M / 2 + 0.1))).map((w) => of('night', 'walk he never laid', { x: w.at[0]![0], z: w.at[0]![1] })),
    ...(land?.pits ?? []).filter((p) => p.pen === undefined).map((p) => of('night', p.id.startsWith('court:') ? 'court before a gate' : 'pit', box(p.box.min, p.box.max))),
    ...(land?.runs ?? []).map((r) => of('night', r.kind, box(r.a, r.b))),
    ...(level.rooms ?? []).flatMap((r) => [of('night', 'mast over a hall', r.mast.at), ...r.hatches.filter((h) => h.stall === undefined).map((h) => of('night', 'hatch', h.at))]),
    ...(level.way?.signs ?? []).map((s) => of('night', 'sign', s.at)), ...(level.way?.airfield.wrecks ?? []).map((w) => of('escape', 'helicopter down', w.at)),
    ...(level.loose ?? []).map((l) => of('escape', 'rounds lying loose', l.at)),
    ...(level.stiles ?? []).map((s) => of('night', 'stile', s.at)),
  ]
}

/** Every thing of the day against the night, and what the night has besides. */
export function matchesOf(area: Area, { level, park }: { readonly level: BreachLevel; readonly park: ParkState }): Matched[] {
  const out: Matched[] = [], left = new Map<string, (Thing & { readonly from: From })[]>()
  for (const t of nightOf(level, park)) left.set(t.kind, [...(left.get(t.kind) ?? []), t])
  const waits: Thing[] = []
  /** Takes the nearest of its kind within so many metres. */
  const take = (t: Thing, within: number): number | null => {
    const all = left.get(t.kind) ?? [], near = all.reduce((b, x, i) => { const d = distance(x.at, t.at); return d < b.d ? { d, i } : b }, { d: Infinity, i: -1 })
    if (near.d > within) return null
    all.splice(near.i, 1)
    return near.d
  }
  for (const t of dayOf(area)) if (take(t, HOUSES.has(t.kind) ? NEAR.house : NEAR.same) === null) waits.push(t); else out.push({ ...t, how: 'same' })
  // The trees that were torn out and lie across a walk.
  let felled = (level.land?.harm ?? []).filter((h) => h.what === 'tree').length
  for (const t of waits) if (t.kind === 'tree' && felled > 0) { felled--; out.push({ ...t, how: 'harmed' }) } else { const by = take(t, NEAR.moved); out.push(by === null ? { ...t, how: 'missing' } : { ...t, how: 'moved', by }) }
  for (const all of left.values()) for (const t of all) out.push({ kind: t.kind, at: t.at, how: 'added', from: t.from })
  return out
}
