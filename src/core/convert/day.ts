/** The day of a zone as things, each with its own id and its place (kinds.ts). What is read is what the day itself is drawn from: its walks and lanes (frontback/meadow.ts), its houses (areas/night.ts), his garden and rides (frontback/ownPark.ts). */
import { emptyPens } from '../areas/empty.ts'
import { NOT_HIS } from '../areas/site.ts'
import type { Area } from '../areas/state.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { treesStanding } from '../frontback/hides.ts'
import { YAW, onPaving } from '../frontback/meadow.ts'
import { ridesOf } from '../frontback/rides.ts'
import { KIND, W, isLane, sideOf, xOf, yOf, type FbPark, type FbPen } from '../frontback/park.ts'
import { atan2 } from '../geom/exactMath.ts'
import type { Vec2 } from '../geom/vec2.ts'
import type { OwnLine } from '../../contract/ownPark.ts'
import type { DayHouse, ParkStand, PenDoor } from '../../contract/park.ts'
import type { PieceKind } from '../data/areas.ts'
import type { CourseOf, Day, DayKinds, DayThing, Kind, Sources } from './kinds.ts'

const centre = (c: number): Vec2 => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M })
const squareAt = (corner: number, side: number): Vec2 => ({ x: (xOf(corner) + side / 2) * M, z: (yOf(corner) + side / 2) * M })
const POINT = [0, 0] as const, CELL = [M, M] as const

/** One thing, its place first. */
function thing<K extends Kind>(kind: K, n: string | number, at: Vec2, is: DayKinds[K], { facing = 0, covers = POINT, course }: { readonly facing?: number; readonly covers?: readonly [number, number]; readonly course?: CourseOf<K> } = {}): DayThing {
  return { kind, id: `${kind}:${n}`, at, facing, covers, course, is } as unknown as DayThing
}

/** A house on the squares it takes: a heart's, a resort, his nursery, and what the cliffs have. */
const stand = (kind: 'resort' | 'nursery' | 'mast' | 'crag' | 'lookout' | 'net' | `heart.${PieceKind}`, { cells, x, y, w, d, turn, ...is }: ParkStand): DayThing =>
  thing(kind, is.key, { x: (x + w / 2) * M, z: (y + d / 2) * M }, is, { facing: YAW[turn], covers: [w * M, d * M], ...(kind === 'net' ? { course: cells as never } : {}) })
const house = ({ at, facing, cells, ...is }: DayHouse): DayThing => thing(is.what === 'yard' ? 'yard' : is.what === 'halt' ? 'halt' : 'arch', is.key, at, is, { facing, covers: cells.length === 0 ? POINT : [2 * M, 2 * M] })

const penAt = (p: FbPen): Vec2 => squareAt(p.corner, sideOf(p))
/** A square of tunnel has a name of its own, for a back area may lie on the same square above it. */
const staffId = (cell: number, way: 'tunnel' | 'back'): string => (way === 'tunnel' ? `${cell}.below` : `${cell}`)
/** A pen's keepers' door as the builder has it (frontback/staffWay.ts), facing out of the pen. */
const keepersDoor = ({ at, on, ...is }: PenDoor): DayThing => thing('keepersDoor', is.pen as number, at, { ...is, on: on === null ? null : `staff:${staffId(on, is.lies === 'in the pen' ? 'tunnel' : 'back')}` }, { facing: atan2(0 - is.out.x, 0 - is.out.z) })
const wearsOf = <T,>(wears: T | undefined): { readonly wears?: T } => (wears === undefined ? {} : { wears })
const lines = (kind: 'line' | 'passing', of: readonly OwnLine[] | undefined): DayThing[] => (of ?? []).map(({ posts, ...is }) => thing(kind, is.id, { x: posts[0]!.x, z: posts[0]!.z }, is, { course: posts }))

/** What comes of each field of a zone's site. */
const OF_SITE: Sources<FbPark> = {
  pens: ({ park, laid, corners }) => park.pens.flatMap((p) => [thing('pen', p.id, penAt(p), { pen: p, ...wearsOf(corners?.pens.find((q) => (q.pen as number) === p.id)) }, { facing: YAW[p.turn], covers: [sideOf(p) * M, sideOf(p) * M] }), ...(laid.penDoors ?? []).filter((d) => (d.pen as number) === p.id).map(keepersDoor)]),
  grounds: ({ park, area }) => emptyPens(area.site).filter((g) => !park.pens.some((p) => p.id === g.id)).map((g) => thing('emptyPen', g.id, penAt(g.empty.pen), g, { facing: YAW[g.empty.pen.turn], covers: [sideOf(g.empty.pen) * M, sideOf(g.empty.pen) * M] })),
  // The yards are among the houses; the house at the head of a zone's walk is its halt, but on the landing.
  buildings: ({ area }) => area.site.buildings.flatMap((b) => (b.kind === 'lab' || b.kind === 'yard' || (b.kind === 'visitorCenter' && area.id !== 'landing') ? [] : [thing(b.kind, b.id, squareAt(b.corner, 2), b, { facing: YAW[b.turn], covers: [2 * M, 2 * M] })])),
  kind: ({ laid, corners }) => {
    const wears = new Map(corners?.walk.map(({ cell, ...of }) => [cell as number, of])), doors = new Set<number>(laid.doors)
    return [
      ...laid.walk.map((c, i) => thing('walk', c, centre(c), { joins: laid.joins[i]!, ...wearsOf(wears.get(c)) }, { covers: CELL })),
      ...(laid.tunnels ?? []).map(({ cell, ...is }) => thing('staff', staffId(cell, 'tunnel'), centre(cell), { way: 'tunnel', ...is }, { covers: CELL })),
      ...laid.lane.map((c) => thing('staff', staffId(c, 'back'), centre(c), { way: 'back', ...(doors.has(c) ? { door: true as const } : {}) }, { covers: CELL })),
      ...(laid.bridges ?? []).map(({ cell, ...is }) => thing('bridge', cell, centre(cell), is, { covers: CELL })),
      ...laid.lamps.map((l) => thing('lamp', l.cell, l.at, {}, { facing: l.facing })),
      ...laid.beside.map(({ at, facing, ...is }) => thing('beside', is.key, at, is, { facing })),
    ]
  },
  terrain: ({ area, laid }) => {
    const trees = new Map<number, number>(), { site } = area, joined = new Map<number, number>(laid.walk.map((c, i) => [c, laid.joins[i]!])), ridden = new Set(ridesOf(site).map((l) => l.id))
    return [
      ...laid.growth.map(({ cell, at, yaw, ...is }) => thing('clump', cell, at, is, { facing: yaw })),
      ...laid.trees.map(({ byWalk, ...at }) => { const c = Math.floor(at.z / M) * W + Math.floor(at.x / M), n = trees.get(c) ?? 0; trees.set(c, n + 1); return thing('tree', `${c}.${n}`, at, byWalk === true ? { built: 'beside a walk' } : {}) }),
      // The day draws a wood's trees wherever it has not laid a pen over them (game/builder/fbScene.ts), and rock where a coaster's foot stands on it as well (island 3, 2027-01-01).
      ...site.terrain.flatMap((t, c) => (t !== 'forest' || site.kind[c] === KIND.free || site.kind[c] === KIND.pen && !area.ranges.some((r) => r.id === site.owner[c]) || site.owner[c] === NOT_HIS ? [] : treesStanding(site, c).flatMap(({ x, z }, n) => {
        const joins = joined.get(c)
        if (joins !== undefined && !onPaving(c, joins, x, z)) return []
        return [thing('tree', `${c}:${n}`, { x, z }, { built: joins !== undefined ? 'on a walk' : isLane(site.kind[c]!) ? 'by a staff way' : 'on a range or under a ride' })]
      }))),
      ...site.terrain.flatMap((t, c) => (site.owner[c] === NOT_HIS ? [] : t === 'water' ? [thing('river', c, centre(c), {}, { covers: CELL })] : t === 'ridge' && area.sky === null && (site.kind[c] === KIND.free || ridden.has(site.owner[c]!)) ? [thing('ridge', c, centre(c), site.kind[c] === KIND.free ? {} : { built: 'under a ride' }, { covers: CELL })] : [])),
    ]
  },
  decor: ({ own }) => (own?.pieces ?? []).map(({ x, z, turn, ...is }) => thing(`garden.${is.kind}`, is.id, { x, z }, is, { facing: YAW[turn] })),
  lines: ({ own }) => [...lines('line', own?.lines), ...(own?.tunnels ?? []).map(({ path, ...is }) => thing('glass', `${is.ride}.${is.pen}`, path[0]!, is, { course: path }))],
  farLines: ({ own }) => lines('passing', own?.passing),
  coasters: ({ coasters }) => (coasters ?? []).map(({ station: { x, z, turn, out }, path, long, chains, posts, trains, answers, ...is }) => thing('coaster', is.id, { x, z }, is, { facing: YAW[turn], covers: [2 * M, 2 * M], course: { out, path, long, chains, posts, trains, answers } })),
  // What was counted, paid, said or planned.
  stands: 'no thing', mapSeed: 'no thing', owner: 'no thing', pathParent: 'no thing', laneParent: 'no thing', cashM: 'no thing', day: 'no thing', round: 'no thing', deadline: 'no thing', bridged: 'no thing', late: 'no thing', grantShare: 'no thing',
  nextId: 'no thing', record: 'no thing', breakouts: 'no thing', over: 'no thing', project: 'no thing', letter: 'no thing', nearSpot: 'no thing', bought: 'no thing', landOn: 'no thing', landNamed: 'no thing', attention: 'no thing', best: 'no thing',
  attack: 'no thing', broken: 'no thing', fallen: 'no thing', sale: 'no thing', ahead: 'no thing', gone: 'no thing', lineBack: 'no thing', coasterBack: 'no thing', chalk: 'no thing', sold: 'no thing', drawings: 'no thing', about: 'no thing',
  sightlines: 'no thing', squares: 'no thing', crated: 'no thing', brought: 'no thing', shed: 'no thing', asked: 'no thing', nextPiece: 'no thing', keepersM: 'no thing', opened: 'no thing',
  // His tunnels lie among the staff ways of `kind`.
  below: 'no thing', walks: 'no thing', byHand: 'no thing',
  // The zoo's alone, and never on the island.
  herd: 'no thing', plots: 'no thing',
}

/** And of each field of the zone itself. */
const OF_ZONE: Sources<Omit<Area, 'site'>> = {
  heart: ({ stands, houses }) => [...stands.flatMap((s) => (ownKind(s) === null ? [stand(`heart.${s.what as PieceKind}`, s)] : [])), ...houses.map(house)],
  resorts: ({ stands }) => stands.flatMap((s) => (ownKind(s) === 'resort' ? [stand('resort', s)] : [])),
  nursery: ({ stands }) => stands.flatMap((s) => (ownKind(s) === 'nursery' ? [stand('nursery', s)] : [])),
  sky: ({ stands }) => stands.flatMap((s) => { const kind = ownKind(s); return kind === null || kind === 'resort' || kind === 'nursery' ? [] : [stand(kind, s)] }),
  ranges: ({ area }) => area.ranges.map((r) => { const g = area.site.grounds.find((q) => q.id === r.id)!; return thing('range', r.id, centre(g.front >= 0 ? g.front : g.cells[0]!), r, { course: g.cells as never }) }),
  // The arches of the trail are among the houses.
  ride: ({ laid }) => (laid.ride.length === 0 ? [] : [thing('trail', 0, laid.ride[0]!, {}, { course: laid.ride })]),
  id: 'no thing', name: 'no thing', squares: 'no thing', land: 'no thing', shot: 'no thing', since: 'no thing', brood: 'no thing', small: 'no thing',
}
/** What of `standsOf` came with no heart. */
function ownKind({ key, what }: ParkStand): 'resort' | 'nursery' | 'mast' | 'crag' | 'lookout' | 'net' | null {
  if (key === 'ownNursery') return 'nursery'
  return what === 'resort' || what === 'mast' || what === 'crag' || what === 'lookout' || what === 'net' ? what : null
}

/** Every thing of a zone's day. What cannot be read is told in `failed`, and the rest is there: a night is never lost for one thing of it. */
export function thingsOf(day: Day): { readonly things: readonly DayThing[]; readonly failed: readonly string[] } {
  const things: DayThing[] = [], failed: string[] = [...day.unread]
  for (const [field, from] of [...Object.entries(OF_SITE), ...Object.entries(OF_ZONE), ['crates', ({ crates }: Day) => crates.map(({ crate, x, z }) => thing('crate', crate.key, { x, z }, crate))] as const]) {
    if (from === 'no thing') continue
    try { things.push(...(from as (d: Day) => readonly DayThing[])(day)) } catch (e) { failed.push(`${field} of the day: ${String(e)}`) }
  }
  return { things, failed }
}
