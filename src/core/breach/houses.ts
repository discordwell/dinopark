/**
 * Unit `breach-core`. An area's ready-built heart laid on the one night (src/contract/houses.ts; notes/design/round-13/night-rules.md,
 * heart-houses.md): houses with rooms, floors, stairs and decks, written by hand. An area of the island has the pieces its player
 * saw by day (`ParkState.stands`), each on its own cells and the way it faced, and what each is at night is written once, in its
 * own frame (src/core/data/houses/hearts), so a resort the player built has its rooms too; the compact park has a heart of its
 * own (src/core/data/houses/compact.ts). `heartOf` says which a park has, before its zones are laid, so its hatches go where the
 * houses have them (zones.ts); `layHouses` then takes the ground from whatever the night had laid there (the pens and their
 * fences stay) and stands the houses' solids on it. Its rounds are walked by the park's own pairs (animals/prowlRounds.ts).
 */
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ParkStand, ParkState } from '../../contract/park.ts'
import type { Heart, House, HousesLevel, PieceNight } from '../../contract/houses.ts'
import { COMPACT_HEART } from '../data/houses/compact.ts'
import { nightOfPiece } from '../data/houses/hearts/index.ts'
import { GROUND } from '../data/breach.ts'
import { add, scale, type Bounds, type Vec2 } from '../geom/vec2.ts'
import type { Collider } from '../geom/shapes.ts'
import { cellCentreWorld } from '../ids.ts'
import { builtColliders, inArea, placed, turnOf } from '../../level/built.ts'
import { penSquare } from './roomPlace.ts'

const HEARTS: readonly Heart[] = [COMPACT_HEART]
const within = (p: Vec2, b: Bounds): boolean => p.x >= b.min.x && p.x <= b.max.x && p.z >= b.min.z && p.z <= b.max.z

/** Which corner of its cells a piece's own frame starts at and how far that frame is turned, so that its +z looks where the piece faced by day. */
function frameOf(s: ParkStand, m: number): Pick<House, 'at' | 'turn'> {
  const [x0, z0, x1, z1] = [s.x * m, s.y * m, (s.x + s.w) * m, (s.y + s.d) * m]
  switch (s.turn) {
    case 'south': return { at: { x: x0, z: z0 }, turn: 0 }
    case 'west': return { at: { x: x1, z: z0 }, turn: 1 }
    case 'north': return { at: { x: x1, z: z1 }, turn: 2 }
    case 'east': return { at: { x: x0, z: z1 }, turn: 3 }
  }
}

/** A piece's night stood where the piece stands: its houses, ways in, rounds, stalls and mast in the world. */
function stood(s: ParkStand, night: PieceNight, m: number): Heart {
  const f = frameOf(s, m)
  const at = (p: Vec2): Vec2 => placed(f, p)
  const step = (d: Vec2): Vec2 => placed({ at: { x: 0, z: 0 }, turn: f.turn }, d)
  const box = (b: Bounds): Bounds => {
    const [p, q] = [at(b.min), at(b.max)]
    return { min: { x: Math.min(p.x, q.x), z: Math.min(p.z, q.z) }, max: { x: Math.max(p.x, q.x), z: Math.max(p.z, q.z) } }
  }
  // A resort has a manager and no keeper: its rooms and one pair that walks them, and no hatch.
  const own = !s.key.startsWith('resort')
  return {
    pens: {}, gates: {},
    area: [{ min: { x: s.x * m, z: s.y * m }, max: { x: (s.x + s.w) * m, z: (s.y + s.d) * m } }],
    doors: night.doors.map((d) => ({ at: at(d.at), out: step(d.out) })),
    houses: night.houses.map((h) => ({ key: `${s.key}:${h.key}`, plan: h.plan, at: at(h.at), turn: ((h.turn + f.turn) % 4) as House['turn'], ...(s.name === undefined ? {} : { name: s.name }) })),
    rounds: (night.rounds ?? []).slice(0, own ? undefined : 1).map((r) => ({ ...r, stops: r.stops.map((p) => ({ ...p, at: { ...at(p.at), y: p.at.y }, looks: p.looks.map((l) => l + turnOf(f)) })) })),
    feeds: own ? (night.feeds ?? []).map((p) => ({ ...at(p), y: p.y })) : [],
    stalls: own ? (night.stalls ?? []).map((x) => ({ ...x, key: `${s.key}:${x.key}`, box: box(x.box), ...(x.walks === undefined ? {} : { walks: box(x.walks) }), gate: at(x.gate), out: step(x.out), hatch: at(x.hatch), ...(x.faces === undefined ? {} : { faces: step(x.faces) }), bed: at(x.bed) })) : [],
    cartridges: own ? (night.cartridges ?? []).map((c) => ({ ...c, at: at(c.at) })) : [],
    pits: (night.pits ?? []).map((p) => ({ ...p, box: box(p.box), ...(p.slopes === undefined ? {} : { slopes: p.slopes.map((q) => ({ ...q, head: at(q.head), foot: at(q.foot) })) }) })),
    ...(own && night.mast !== undefined ? { mast: at(night.mast) } : {}),
  }
}

/** The heart of an island's area, from the pieces that stand on it; null where none of them has a night of its own. */
function heartOfPieces(stands: readonly ParkStand[], m: number): Heart | null {
  const parts = stands.flatMap((s) => {
    const night = nightOfPiece(s)
    return night === undefined ? [] : [stood(s, night, m)]
  })
  if (parts.length === 0) return null
  const mast = parts.find((p) => p.mast !== undefined)?.mast
  const pits = parts.flatMap((p) => p.pits ?? [])
  return {
    pens: {}, gates: {}, area: parts.flatMap((p) => p.area), doors: parts.flatMap((p) => p.doors), houses: parts.flatMap((p) => p.houses),
    rounds: parts.flatMap((p) => p.rounds), feeds: parts.flatMap((p) => p.feeds), stalls: parts.flatMap((p) => p.stalls ?? []), cartridges: parts.flatMap((p) => p.cartridges ?? []), ...(pits.length === 0 ? {} : { pits }), ...(mast === undefined ? {} : { mast }),
  }
}

/** The heart laid for this park: by the pieces that stand on it, or known by where its pens stand; null for a park with none. */
export function heartOf(level: BreachLevel, park: Pick<ParkState, 'stands'>): Heart | null {
  return heartOfPieces(park.stands ?? [], level.cellWorldMetres) ?? HEARTS.find((h) => Object.entries(h.pens).every(([pen, at]) => {
    const cells = level.animals.find((a) => (a.pen as number) === Number(pen))?.cells
    if (cells === undefined) return false
    const { min } = penSquare(cells, level.cellWorldMetres)
    return min.x === at.x && min.z === at.z
  })) ?? null
}

/** What the level says of it. */
export const housesOf = ({ area, doors, houses, rounds, feeds, gates, mast, stalls, cartridges, pits }: Heart): HousesLevel => ({ area, doors, houses, rounds, feeds, gates, ...(cartridges === undefined ? {} : { cartridges }), ...(pits === undefined ? {} : { pits }), ...(mast === undefined ? {} : { mast }), ...(stalls === undefined ? {} : { stalls }) })

/** The middle of a collider. */
function middleOf(c: Collider): Vec2 {
  const s = c.shape
  return s.kind === 'circle' ? s.center : s.kind === 'box' ? scale(add(s.min, s.max), 0.5) : scale(add(s.a, s.b), 0.5)
}

/** What of the night's own stays on the ground the houses take: the pens' fences and gates, the hatches, a mast, the site's edge, the guard's post, the tunnel, the airfield's own, the town's gate. */
const STAYS = /^(fence|gate|hatch|mast|site|bunker|strongpoint|way:booth|way:wreck|way:gate):/

/** The night's colliders less what stood on the houses' ground, and the river less the bed a house stands on. */
function clearedOf(heart: Heart, colliders: readonly Collider[]): Collider[] {
  return colliders.flatMap((c): Collider[] => {
    if (c.id.startsWith('water:') && c.shape.kind === 'box') {
      const { min, max } = c.shape
      const d = heart.dry
      if (d === undefined) return [c]
      if (max.z <= d.min.z || min.z >= d.max.z || max.x <= d.min.x || min.x >= d.max.x) return [c]
      return [{ ...c, id: `${c.id}:w`, shape: { kind: 'box', min, max: { x: d.min.x, z: max.z } } }, { ...c, id: `${c.id}:e`, shape: { kind: 'box', min: { x: d.max.x, z: min.z }, max } }]
    }
    return STAYS.test(c.id) || !heart.area.some((b) => within(middleOf(c), b)) ? [c] : []
  })
}

/** The level with its heart's houses standing: no station, name or walk lamp of the night's own on their ground, which is paved and level. */
export function layHouses(level: BreachLevel, heart: Heart): BreachLevel {
  const houses = housesOf(heart)
  const m = level.cellWorldMetres
  const covered = (cell: number): boolean => inArea({ houses }, cellCentreWorld(cell as SiteCell, m))
  const { way } = level
  return {
    ...level,
    houses,
    // The heart's rooms are its refuge (09), and nothing lit in it says where to go.
    stations: level.stations.filter((s) => !covered(s.cell)),
    ...(way === undefined ? {} : {
      way: {
        ...way,
        signs: (way.signs ?? []).filter((x) => x.place === 'town' || !inArea({ houses }, x.at)),
        named: (way.named ?? []).filter((x) => x.kind === 'town' || x.kind === 'checkpoint' || !inArea({ houses }, x.at)),
        ...(way.lamps === undefined ? {} : { lamps: way.lamps.filter((c) => !covered(c)) }),
      },
    }),
    grid: level.grid.map((k, c) => (covered(c) && !['heldPen', 'emptyPen', 'gate', 'bunker'].includes(k) ? 'path' : k)),
    geometry: {
      ...level.geometry,
      groundSpeed: level.geometry.groundSpeed.map((s, c) => (covered(c) ? GROUND.firm : s)),
      safeZones: level.geometry.safeZones.filter((z) => z.kind !== 'station' || !covered(z.cell)),
      colliders: [...clearedOf(heart, level.geometry.colliders), ...builtColliders(heart.houses)],
    },
  }
}
