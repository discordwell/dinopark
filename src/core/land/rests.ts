/**
 * How a thing rests on uneven ground (2026-12-25; a playtester: "boulders and a hay wagon hang in the air over the bank", "a dead log floats"): with the whole of
 * its foot. Set at the height of the ground under its middle, whatever stood on a bank hung over it on the one side. It leans with the ground as far as its kind
 * leans, and what is left it goes into the earth by. What of it stops a body leans with it since R374 (lay.ts landColliders): kept level, a planter's upper end lay under his step and he walked through it. Pure.
 */
import type { AssetName } from '../../contract/asset-names.ts'
import type { LandStand } from '../../contract/land.ts'
import type { Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'

type HeightAt = (x: number, z: number) => number

/** The height of its foot's middle, and its lean as an entity has it (EntityView.tilt, .roll). */
export interface Lie { readonly y: number; readonly tilt: number; readonly roll: number }

interface Foot {
  /** Half its foot across and along, metres. */
  readonly half: Vec2
  /** How far it leans, the rise of a slope (1: one in one), and how deep a side of it goes in. */
  readonly leans: number
  readonly sinks: number
  /** It has no body and is moved off a drop's edge, so far at most. */
  readonly moves?: number
}

/** What was dropped or thrown down lies as the ground lies; what was set up by hand leans a little, and is dug in. */
const FEET: Partial<Readonly<Record<AssetName, Foot>>> = {
  'prop.carcass': { half: { x: 1, z: 1.1 }, leans: 0.9, sinks: 0.3, moves: 3 },
  'prop.debris': { half: { x: 1.3, z: 1 }, leans: 0.9, sinks: 0.3, moves: 3 },
  'prop.handlamp': { half: { x: 0.15, z: 0.15 }, leans: 0.9, sinks: 0.05, moves: 3 },
  'prop.spoor': { half: { x: 1.6, z: 1.6 }, leans: 0.9, sinks: 0, moves: 3 },
  'prop.trodden': { half: { x: 0.8, z: 1 }, leans: 1.2, sinks: 0 },
  'prop.print': { half: { x: 0.2, z: 0.25 }, leans: 1.2, sinks: 0 },
  'prop.jeep': { half: { x: 0.9, z: 1.9 }, leans: 0.8, sinks: 0.3 },
  'prop.crate': { half: { x: 0.6, z: 0.6 }, leans: 0.7, sinks: 0.3 },
  'prop.left': { half: { x: 0.5, z: 0.5 }, leans: 0.7, sinks: 0.1 },
  // Built, and level: leaning as a bank leans they lay about "like stranded boats" (far-6, 1904 to 2038). What of one the bank takes is in the earth.
  'prop.flowerbed': { half: { x: 2, z: 0.7 }, leans: 0.1, sinks: 0.55 },
  'prop.bench': { half: { x: 0.9, z: 0.35 }, leans: 0.14, sinks: 0.25 },
  'prop.ices': { half: { x: 1.1, z: 0.9 }, leans: 0.05, sinks: 0.4 },
  'prop.bin': { half: { x: 0.3, z: 0.3 }, leans: 0.14, sinks: 0.25 },
  'prop.flags': { half: { x: 0.3, z: 0.3 }, leans: 0, sinks: 0.4 },
  'prop.parasol': { half: { x: 0.8, z: 0.8 }, leans: 0.08, sinks: 0.3 },
  'prop.sign.exhibit': { half: { x: 0.8, z: 0.25 }, leans: 0.06, sinks: 0.5 },
  'prop.lamp': { half: { x: 0.3, z: 0.3 }, leans: 0, sinks: 0.4 },
  'plant.sea-almond': { half: { x: 0.45, z: 0.45 }, leans: 0, sinks: 0.5 },
  'plant.areca': { half: { x: 0.4, z: 0.4 }, leans: 0, sinks: 0.5 },
}
export const footOf = (asset: AssetName): Foot | undefined => FEET[asset]

/** How far a stand's foot leans with its ground: a trunk lies as the bank lies, a pile a little; masonry and iron stand upright. */
const LEANS: Partial<Readonly<Record<LandStand['kind'], number>>> = { log: 1, rock: 0.35, stack: 0.2, crates: 0.16, slab: 0.16 }
/** What people set down by the road stands as they set it. */
const LOOK_LEANS = { long: 0.6, block: 0.22, round: 0.14, wild: 0, mark: 0, lamp: 0 } as const

/** How a stand of the land lies: how much higher than at its middle it is drawn at a place of the world. A flower bed is one of the look's own things, and sinks as they do. */
export function standLies(ground: HeightAt, s: LandStand): (x: number, z: number) => number {
  const bed = s.kind === 'bed' && s.look === undefined ? FEET['prop.flowerbed']! : undefined
  const lie = lieOn(ground, s.at, s.yaw, bed ?? { half: { x: (s.half ?? 0) + s.radius * 0.8, z: s.radius * 0.8 }, leans: s.look === undefined ? (LEANS[s.kind] ?? 0) : LOOK_LEANS[s.look.piece], sinks: 0 })
  const [b, c, d] = [exact.tan(lie.tilt), exact.cos(s.yaw), exact.sin(s.yaw)], a = exact.tan(lie.roll) / exact.cos(lie.tilt), down = bed === undefined ? 0 : lie.y - ground(s.at.x, s.at.z)
  return (x, z) => { const [dx, dz] = [x - s.at.x, z - s.at.z]; return down + a * (dx * c - dz * d) + b * (dx * d + dz * c) }
}

/** The same of one of the park's own things (`rested`): how high its foot is drawn under a place of the world. */
export function thingLies(ground: HeightAt, asset: AssetName, at: Vec2, facing: number): (x: number, z: number) => number {
  const lie = lieOn(ground, at, facing, FEET[asset]!), [b, c, d] = [exact.tan(lie.tilt), exact.cos(facing), exact.sin(facing)], a = exact.tan(lie.roll) / exact.cos(lie.tilt)
  return (x, z) => { const [dx, dz] = [x - at.x, z - at.z]; return lie.y + a * (dx * c - dz * d) + b * (dx * d + dz * c) }
}

const AT = [-1, 0, 1] as const

/** How a foot lies at a place, turned by `facing` as an entity is. */
export function lieOn(ground: HeightAt, at: Vec2, facing: number, { half, leans, sinks }: Foot): Lie {
  const [c, s] = [exact.cos(facing), exact.sin(facing)]
  const under = AT.flatMap((i) => AT.map((j) => { const [x, z] = [i * half.x, j * half.z]; return { i, j, y: ground(at.x + x * c + z * s, at.z - x * s + z * c) } }))
  const middle = under.reduce((n, p) => n + p.y, 0) / 9
  // The plane that lies nearest all nine, no steeper than it leans.
  let [a, b] = [under.reduce((n, p) => n + p.i * p.y, 0) / (6 * half.x), under.reduce((n, p) => n + p.j * p.y, 0) / (6 * half.z)]
  const steep = Math.sqrt(a * a + b * b)
  if (steep > leans) [a, b] = [(a * leans) / steep, (b * leans) / steep]
  const least = under.reduce((n, p) => Math.min(n, p.y - a * p.i * half.x - b * p.j * half.z), Infinity)
  const tilt = exact.atan(b)
  return { y: Math.max(least, middle - sinks), tilt, roll: exact.atan(a * exact.cos(tilt)) }
}

/** The nearest place to `at`, no farther than `far`, whose ground is no drop: where all of a foot lies on it. */
export function offTheEdge(ground: HeightAt, at: Vec2, half: Vec2, far: number): Vec2 {
  const reach = Math.max(half.x, half.z)
  const rough = (p: Vec2): number => {
    const ys = AT.flatMap((i) => AT.map((j) => ground(p.x + i * reach, p.z + j * reach)))
    return Math.max(...ys) - Math.min(...ys)
  }
  let best = { at, rough: rough(at) }
  for (let r = 0.8; best.rough > reach * 0.9 && r <= far; r += 0.7) for (let k = 0; k < 12; k++) {
    const p = { x: at.x + r * exact.cos((k * Math.PI) / 6), z: at.z + r * exact.sin((k * Math.PI) / 6) }, own = rough(p)
    if (own < best.rough - 0.1) best = { at: p, rough: own }
  }
  return best.at
}

/** A thing set down on the ground: itself with its place, its height over that ground kept, and its lean. */
export function rested<T extends { readonly asset: AssetName; readonly at: { readonly x: number; readonly y: number; readonly z: number }; readonly facing: number }>(ground: HeightAt, e: T): T & { readonly tilt?: number; readonly roll?: number } {
  const foot = FEET[e.asset]
  if (foot === undefined) return { ...e, at: { ...e.at, y: e.at.y + ground(e.at.x, e.at.z) } }
  const at = foot.moves === undefined ? e.at : offTheEdge(ground, e.at, foot.half, foot.moves), { y, tilt, roll } = lieOn(ground, at, e.facing, foot)
  return { ...e, at: { x: at.x, y: e.at.y + y, z: at.z }, ...(Math.abs(tilt) + Math.abs(roll) < 0.004 ? {} : { tilt, roll }) }
}
