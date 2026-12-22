/**
 * Round eleven, the built world (src/contract/levels.ts; docs/design/round-11/world-levels.md). The switch: `withLevels`
 * lays the compact park's houses on the room's night, as the test door's `&world=levels` asks (with `&way=map&room=1`) and
 * nothing else does. What it changes: the ground of the zone is taken from whatever the night had laid there (the pens and
 * their fences stay), the houses' colliders are laid with their heights, the pens' keeper's gates and hatches go where the
 * houses have them, and the zone's own pairs walk rounds through it.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { PackId, SiteCell } from '../../contract/ids.ts'
import type { BreachLevel, LevelPack } from '../../contract/level.ts'
import type { LevelsWorld, Round, RoundStop } from '../../contract/levels.ts'
import type { RoomHatch, RoomLevel } from '../../contract/room.ts'
import { COMPACT_LEVELS } from '../data/levels/compact.ts'
import { KEEPER_GATE } from '../data/room.ts'
import { GROUND } from '../data/breach.ts'
import { add, scale, sub, type Bounds, type Vec2 } from '../geom/vec2.ts'
import type { Collider } from '../geom/shapes.ts'
import { cellCentreWorld, cellOfWorld } from '../ids.ts'
import * as exact from '../geom/exactMath.ts'
import { builtColliders, builtNav, inArea, wayBetween } from '../../level/built.ts'
import { feedingSpot, feetAtStart, indexInPack } from './animals/spawn.ts'
import { withBodies } from './bodies.ts'
import { roundOf, fitOf } from './rounds.ts'
import { withRoom } from './room.ts'

const C = COMPACT_LEVELS
const yawTo = (from: Vec2, to: Vec2): number => exact.atan2(-(to.x - from.x), -(to.z - from.z)) + 0
const within = (p: Vec2, b: Bounds): boolean => p.x >= b.min.x && p.x <= b.max.x && p.z >= b.min.z && p.z <= b.max.z

/** The room's hatches and keeper's gates where the houses have them. */
export function gatesForHouses(room: RoomLevel): RoomLevel {
  const lo = sub(room.room.at, room.room.half)
  const hi = add(room.room.at, room.room.half)
  return {
    ...room,
    hatches: room.hatches.map((h): RoomHatch => {
      const to = C.gates[h.pen as number]
      if (to === undefined) return h
      const step = KEEPER_GATE.stepMetres
      return {
        ...h,
        at: to.hatch,
        facing: yawTo(to.hatch, to.gate),
        mouth: { x: Math.min(hi.x, Math.max(lo.x, to.hatch.x)), z: Math.min(hi.z, Math.max(lo.z, to.hatch.z)) },
        gate: { at: to.gate, facing: yawTo(to.gate, add(to.gate, to.out)), inside: add(to.gate, scale(to.out, -step)), outside: add(to.gate, scale(to.out, step)) },
      }
    }),
  }
}

/** The middle of a collider. */
function middleOf(c: Collider): Vec2 {
  const s = c.shape
  return s.kind === 'circle' ? s.center : s.kind === 'box' ? scale(add(s.min, s.max), 0.5) : scale(add(s.a, s.b), 0.5)
}

/** What of the night's own stays on the ground the houses take: the pens' fences and gates, the site's edge, the guard's post, the tunnel, the town's gate. */
const STAYS = /^(fence|gate|site|bunker|way:booth|way:gate)[:]/

/** The night's colliders less what stood on the houses' ground, and the river less the bed the river house stands on. */
function clearedOf(world: LevelsWorld, colliders: readonly Collider[]): Collider[] {
  return colliders.flatMap((c): Collider[] => {
    if (c.id.startsWith('water:') && c.shape.kind === 'box') {
      const { min, max } = c.shape
      const d = C.dry
      if (max.z <= d.min.z || min.z >= d.max.z || max.x <= d.min.x || min.x >= d.max.x) return [c]
      return [{ ...c, id: `${c.id}:w`, shape: { kind: 'box', min, max: { x: d.min.x, z: max.z } } }, { ...c, id: `${c.id}:e`, shape: { kind: 'box', min: { x: d.max.x, z: min.z }, max } }]
    }
    if (STAYS.test(c.id) || !world.area.some((b) => within(middleOf(c), b))) return [c]
    return []
  })
}

/** Whether a drawn or laid thing of the night's own at `p` gives way to the houses. */
export const givesWay = (level: Pick<BreachLevel, 'levels'>, p: Vec2): boolean => inArea(level, p)

/** The pens' fences are as high as they are drawn: over them, from a deck, one sees and falls. */
const FENCE_METRES = 2.6
const heighted = (c: Collider): Collider => (/^(fence|gate|water):/.test(c.id) ? { ...c, band: { from: 0, to: c.id.startsWith('water:') ? 1 : FENCE_METRES } } : c)

/** A round's stops joined by the ways its animals walk between them. */
function walked(level: BreachLevel, pack: LevelPack, speed: number, stops: readonly RoundStop[]): Round {
  const nav = builtNav(level, fitOf(pack.species))
  const way = stops.flatMap((from, i): Round['way'][number][] => {
    const to = stops[(i + 1) % stops.length]!
    const w = wayBetween(nav, from, to)
    if (w.metres === Infinity) throw new Error(`levels: pack ${pack.id} cannot walk from ${from.at.x},${from.at.z},${from.feet} to ${to.at.x},${to.at.z},${to.feet}`)
    return [{ at: from.at, feet: from.feet, ...(from.wait > 0 ? { stop: from } : {}) }, ...w.way.slice(1, -1).map((p) => ({ at: p.at, feet: p.feet }))]
  })
  return { pack: pack.id, speed, way }
}

export function withLevels(act: BreachAct): BreachAct {
  const roomed = withRoom(act, gatesForHouses)
  if (roomed.level.room === undefined) return act
  const was = roomed.level
  const m = was.cellWorldMetres
  const bare: LevelsWorld = { area: C.area, houses: C.houses, rounds: [] }
  const covered = (cell: number): boolean => inArea({ levels: bare }, cellCentreWorld(cell as SiteCell, m))
  const packs = was.packs.map((p): LevelPack => {
    const f = C.feeding.find((x) => x.pack === (p.id as number))
    return f === undefined ? p : { ...p, at: f.at, cell: cellOfWorld(f.at, m)!, behaviour: 'feeding' }
  })
  const laid: BreachLevel = {
    ...was,
    packs,
    levels: bare,
    // No station and no sensor stands on the houses' ground: its rooms are the refuge (09), and nothing lit says where to go.
    stations: was.stations.filter((s) => !covered(s.cell)),
    // Nor any name of the night's own over it, but the town's on its gate.
    ...(was.way === undefined ? {} : { way: { ...was.way, signs: (was.way.signs ?? []).filter((x) => x.place === 'town' || !inArea({ levels: bare }, x.at)), named: (was.way.named ?? []).filter((x) => x.kind === 'town' || x.kind === 'checkpoint' || !inArea({ levels: bare }, x.at)), ...(was.way.lamps === undefined ? {} : { lamps: was.way.lamps.filter((c) => !covered(c)) }) } }),
    // A sensor's box on that ground goes out past the wall: under the room's night no sensor is asked for.
    relays: was.relays.map((r) => (inArea({ levels: bare }, r.box) ? { ...r, box: C.sensorGoes } : r)),
    grid: was.grid.map((k, c) => (covered(c) && !['heldPen', 'emptyPen', 'gate', 'bunker'].includes(k) ? 'path' : k)),
    geometry: {
      ...was.geometry,
      groundSpeed: was.geometry.groundSpeed.map((s, c) => (covered(c) ? GROUND.firm : s)),
      safeZones: was.geometry.safeZones.filter((z) => z.kind !== 'station' || !covered(z.cell)),
      colliders: [...clearedOf(bare, was.geometry.colliders).map(heighted), ...builtColliders(C.houses)],
    },
  }
  const rounds = C.rounds.map((r) => walked(laid, packs.find((p) => (p.id as number) === r.pack)!, r.speed, r.stops))
  const level: BreachLevel = { ...laid, levels: { ...bare, rounds } }
  const moved = new Set<PackId>([...rounds.map((r) => r.pack), ...packs.filter((p) => C.feeding.some((f) => f.pack === (p.id as number))).map((p) => p.id)])
  const place = <S extends Pick<BreachState, 'actors' | 'tick'>>(s: S): S => ({
    ...s,
    actors: s.actors.map((a) => {
      const pack = a.pack !== null && moved.has(a.pack) ? packs.find((p) => p.id === a.pack) : undefined
      return pack === undefined ? a : { ...a, at: feedingSpot(level, pack, indexInPack(level, a), s.tick), ...feetAtStart(level, pack, indexInPack(level, a), s.tick) }
    }),
  })
  const b = place(roomed.breach)
  const breach: BreachState = { ...b, save: { ...b.save, snapshot: place(b.save.snapshot) } }
  return { ...roomed, level: withBodies(level, act.park, act.risk), breach }
}

export { roundOf }
