/**
 * What the day draws keeps out of the way of the rides (R405; from the front seat one went through a fence, its post, a tree and a lamp that nobody had seen
 * across the track from above): a fence opens where a train or a cabin goes through it, and what the day itself has set beside a walk or in a wood is not set
 * where one passes. Drawn only: no rule reads it, and nothing the player laid himself is touched.
 */
import { BufferAttribute, BufferGeometry, Mesh, type Object3D } from 'three'
import { OPEN_DECK } from '../../assets/looks/brochure/index.ts'
import { TUNNEL_ART } from '../../assets/looks/brochure/tunnel/index.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView, RideRoom } from '../../contract/view.ts'
import { KIND, linesHere, type FbPark } from '../../core/frontback/park.ts'
import { grates } from '../../core/frontback/staffWay.ts'
import { slotsOf, type Slot } from './rideWays.ts'

const GRID = 12
/** Metres left between a ride and what steps aside for it, and the shortest bit of a fence that is still set. */
const SPARE = 0.35, BIT = 0.8
/** Half as thick as the post a fence ends at. */
const END = 0.5
/** In glass nothing stands from wall to wall. */
const IN_GLASS = TUNNEL_ART.halfM - 0.7
/** Metres to the top of a viewing deck with its roof, and without it; how far it reaches from its middle, and how deep it is; and the least it is drawn at. */
const DECK = { top: 8, rail: 4.6, long: 6.6, deep: 2.6, least: 0.45 } as const
/** The least of its size a tree or a lamp is still set at under a ride: lower than that there is none. */
const PRUNED = 0.5, OWN_LEAST = 0.3, HOUSE_LEAST = 0.55

/** The `u` for which `u * k` is within `half` of `c`. */
const within = (k: number, c: number, half: number): readonly [number, number] => {
  if (Math.abs(k) < 1e-6) return Math.abs(c) <= half ? [-Infinity, Infinity] : [Infinity, -Infinity]
  return k > 0 ? [(c - half) / k, (c + half) / k] : [(c + half) / k, (c - half) / k]
}
const high = (s: Slot): number => s.half.y * Math.abs(s.y.y) + s.half.x * Math.abs(s.x.y) + s.half.z * Math.abs(s.z.y)

const kept = new WeakMap<object, { readonly lines: FbPark['lines']; readonly terrain: FbPark['terrain']; readonly room: RideRoom }>(), NO_COASTERS = {}
/** The room of all rides that stand on a site; null where none does. */
export function rideRoomOf(park: FbPark): RideRoom | null {
  const { coasters, terrain } = park, lines = linesHere(park)
  if (!coasters?.length && !lines.length) return null
  const by = coasters?.length ? coasters : NO_COASTERS, known = kept.get(by)
  if (known && known.lines === lines && known.terrain === terrain) return known.room
  const room = made(park)
  kept.set(by, { lines, terrain, room })
  return room
}

function made(park: FbPark): RideRoom {
  const slots = slotsOf(park), grid = new Map<number, Slot[]>(), at = (x: number, z: number): number => Math.floor(x / GRID) * 4096 + Math.floor(z / GRID)
  for (const s of slots) { const k = at(s.at.x, s.at.z), of = grid.get(k); if (of) of.push(s); else grid.set(k, [s]) }
  const near = function* (x: number, z: number, r: number): Generator<Slot> {
    for (let i = Math.floor((x - r) / GRID); i <= Math.floor((x + r) / GRID); i++) for (let j = Math.floor((z - r) / GRID); j <= Math.floor((z + r) / GRID); j++) yield* grid.get(i * 4096 + j) ?? []
  }
  const wide = (s: Slot): number => (s.glass ? IN_GLASS : s.half.x + SPARE)
  /** Metres from a place on the plan to a slot, 0 inside it. */
  const off = (s: Slot, x: number, z: number, side = wide(s)): number => {
    const dx = x - s.at.x, dz = z - s.at.z, l = Math.hypot(s.z.x, s.z.z) || 1, ahead = Math.abs((dx * s.z.x + dz * s.z.z) / l), across = Math.abs((dx * s.z.z - dz * s.z.x) / l)
    return Math.hypot(Math.max(0, ahead - s.half.z), Math.max(0, across - side))
  }
  /** The lowest a ride goes within so many metres of a place, over the ground; Infinity where none does. */
  const lowest = (x: number, z: number, r: number): number => {
    let low = Infinity
    for (const s of near(x, z, r + IN_GLASS + 2)) if (off(s, x, z) < r) low = Math.min(low, s.at.y - high(s) - SPARE)
    return low
  }
  const strikes: RideRoom['strikes'] = (x, z, r, low, top) => {
    for (const s of near(x, z, r + IN_GLASS + 2)) if (s.at.y - high(s) - SPARE < top && s.at.y + high(s) + SPARE > low && off(s, x, z) < r) return true
    return false
  }
  /** The runs of a fence, along it from its middle, that no ride goes through. */
  const open = (x: number, z: number, facing: number, long: number, top: number): readonly (readonly [number, number])[] | null => {
    const ax = Math.cos(facing), az = -Math.sin(facing), gaps: [number, number][] = []
    for (const s of near(x, z, long / 2 + IN_GLASS + 2)) {
      if (s.at.y - high(s) > top + SPARE) continue
      const dx = s.at.x - x, dz = s.at.z - z, l = Math.hypot(s.z.x, s.z.z) || 1, zx = s.z.x / l, zz = s.z.z / l
      // From where to where along its line the fence is within the box, by its length and by its width. One box follows the other a little way off.
      const ahead = within(zx * ax + zz * az, dx * zx + dz * zz, s.half.z + 0.4), across = within(zz * ax - zx * az, dx * zz - dz * zx, wide(s))
      const a = Math.max(ahead[0], across[0]) - END, b = Math.min(ahead[1], across[1]) + END
      if (b - a > 2 * END && b > -long / 2 && a < long / 2) gaps.push([a, b])
    }
    if (!gaps.length) return null
    gaps.sort((a, b) => a[0] - b[0])
    const out: [number, number][] = []
    let from = -long / 2
    for (const [a, b] of gaps) { if (a - from >= BIT) out.push([from, a]); from = Math.max(from, b) }
    if (long / 2 - from >= BIT) out.push([from, long / 2])
    return out
  }
  const seen = new WeakMap<EntityView, readonly EntityView[]>()
  const HOUSE = /^(building|station)\./, FENCE = /^fence\./, STEPS = /^(plant|prop|corner|garden)\./
  return {
    key: `${(park.coasters ?? []).map((c) => JSON.stringify(c.track)).join()}|${linesHere(park).map((l) => `${JSON.stringify(l.posts)}${l.ring}`).join()}`,
    strikes,
    clears: (all) => all.flatMap((e) => { let as = seen.get(e); if (!as) seen.set(e, (as = cleared(e))); return as }),
  }
  function cleared(e: EntityView): readonly EntityView[] {
      const { size, pivot } = assetSpec(e.asset)
    if (FENCE.test(e.asset) && pivot === 'span') {
      const long = e.length ?? size[0] * e.scale, runs = open(e.at.x, e.at.z, e.facing, long, e.at.y + size[1])
      return runs ? runs.map(([a, b], i) => ({ ...e, key: `${e.key}:open${i}`, at: { ...e.at, x: e.at.x + Math.cos(e.facing) * ((a + b) / 2), z: e.at.z - Math.sin(e.facing) * ((a + b) / 2) }, length: b - a })) : [e]
    }
    if (e.asset === 'platform.viewing') {
      const ax = Math.cos(e.facing) * DECK.long * e.scale, az = -Math.sin(e.facing) * DECK.long * e.scale, low = Math.min(...[-1, -0.5, 0, 0.5, 1].map((k) => lowest(e.at.x + ax * k, e.at.z + az * k, DECK.deep * e.scale)))
      return [low < DECK.top * e.scale ? { ...e, key: `${e.key}:open`, variant: OPEN_DECK, scale: Math.max(DECK.least, Math.min(e.scale, low / DECK.rail)) } : e]
    }
    if (HOUSE.test(e.asset)) {
      // A house is drawn larger than it is by the rules, which let a cable over it: under one it is drawn no larger than fits.
      const fits = lowest(e.at.x, e.at.z, (Math.min(size[0], size[2]) / 2) * e.scale * 0.95) / (size[1] * e.scale)
      return [fits < 1 ? { ...e, key: `${e.key}:low`, scale: e.scale * Math.max(HOUSE_LEAST, fits) } : e]
    }
    if (!STEPS.test(e.asset)) return [e]
    const own = e.asset.startsWith('garden.'), plant = own || !e.asset.startsWith('prop.'), r = (plant ? (size[0] + size[2]) / 4 : Math.max(size[0], size[2]) / 2) * e.scale * 0.95
    if (!strikes(e.at.x, e.at.z, r, e.at.y, e.at.y + size[1] * e.scale)) return [e]
    const fits = lowest(e.at.x, e.at.z, r) / (e.at.y + size[1] * e.scale), as = Math.max(OWN_LEAST, Math.min(1, fits))
    // What he set there himself stays, clipped as low as it must be, and what stands on a roof with that.
    return own || (plant && fits >= PRUNED && fits < 1) ? [{ ...e, key: `${e.key}:low`, at: { ...e.at, y: e.at.y * as }, scale: e.scale * as }] : []
  }
}

/** Metres round a hatch that nothing of the day's grows in while he looks out of it (R429): from above nobody saw it, and one leaf there was half of all he saw. */
const ROUND_LID = 4.5
/** A ride's room, or none, and that round his hatch. What lies flat before him is let be: clearInside asks of it from 0.8 m up. */
export const roundLid = (room: RideRoom | null, at: { readonly x: number; readonly z: number }): RideRoom => ({
  key: `${room?.key ?? ''}@${at.x},${at.z}`,
  strikes: (x, z, r, low, top) => (low < 0.8 && Math.hypot(x - at.x, z - at.z) < ROUND_LID + r) || room?.strikes(x, z, r, low, top) === true,
  clears: (all) => room?.clears(all) ?? all,
})

/** Metres across a flat thing in a pen may be and still be a flower, and not its ground. */
const FLOWER = 6
/** Metres about the middle of a grate that stay clear of what grows. */
const BY_GRATE = 3.4
/** What a pen's inside leaves room for: the rides, and the grates over the tunnels below it. */
export function insideRoom(park: FbPark, rides: RideRoom | null): RideRoom | null {
  const lie = grates(park).filter((g) => park.kind[g.cell] === KIND.pen)
  if (!lie.length) return rides
  return {
    key: `${rides?.key ?? ''}#${lie.map((g) => `${g.x},${g.z}`).join()}`,
    strikes: (x, z, r, low, top) => rides?.strikes(x, z, r, low, top) === true || lie.some((g) => Math.hypot(g.x - x, g.z - z) < r + BY_GRATE),
    clears: (all) => rides?.clears(all) ?? all,
  }
}
/** The pens' insides as they were first made, by what is drawn of them now. */
const whole = new WeakMap<Object3D, { readonly of: BufferGeometry; readonly key: string }>()
/**
 * Takes out of the pens' insides whatever grows or lies where a ride goes through them: each plant, rock and log is a part of one mesh (`userData.parts`, where
 * each begins), and one that reaches into a ride's room, or stands behind its glass, is left out whole. Asked after the pieces are placed and before their shadows are cast.
 */
export function clearInside(root: Object3D, room: RideRoom | null): void {
  for (const o of root.children) if (o.name === 'ground.exhibit') o.traverse((m) => {
    if (!(m instanceof Mesh)) return
    const was = whole.get(m), of = was?.of ?? (m.geometry as BufferGeometry), key = room?.key ?? ''
    const parts = of.userData.parts as readonly number[] | undefined
    if (!parts || (was?.key ?? '') === key) return
    whole.set(m, { of, key })
    if (was && m.geometry !== was.of) m.geometry.dispose()
    m.geometry = room ? without(of, parts, m, room) : of
  })
}
function without(of: BufferGeometry, parts: readonly number[], mesh: Mesh, room: RideRoom): BufferGeometry {
  mesh.updateWorldMatrix(true, false)
  const p = of.getAttribute('position'), e = mesh.matrixWorld.elements, end = p.count, keeps: [number, number][] = [[0, parts[0] ?? end]]
  let gone = 0
  parts.forEach((a, i) => {
    const b = parts[i + 1] ?? end
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, low = Infinity, top = -Infinity
    for (let k = a; k < b; k++) {
      const x = p.getX(k), y = p.getY(k), z = p.getZ(k), wx = e[0]! * x + e[4]! * y + e[8]! * z + e[12]!, wy = e[1]! * x + e[5]! * y + e[9]! * z + e[13]!, wz = e[2]! * x + e[6]! * y + e[10]! * z + e[14]!
      x0 = Math.min(x0, wx); x1 = Math.max(x1, wx); z0 = Math.min(z0, wz); z1 = Math.max(z1, wz); low = Math.min(low, wy); top = Math.max(top, wy)
    }
    // What lies flat is let be, but for a flower on the floor of the glass.
    const wide = Math.min(x1 - x0, z1 - z0), flat = top - low < 0.25 && low < 0.3, struck = b > a && (flat ? wide < FLOWER && room.strikes((x0 + x1) / 2, (z0 + z1) / 2, wide / 2, 0.8, 1.6) : room.strikes((x0 + x1) / 2, (z0 + z1) / 2, wide / 2, low, top))
    if (struck) gone += b - a
    else { const last = keeps.at(-1)!; if (last[1] === a) last[1] = b; else keeps.push([a, b]) }
  })
  if (!gone) return of
  const out = new BufferGeometry()
  out.userData = { ...of.userData }
  for (const [name, a] of Object.entries(of.attributes)) {
    const from = a as BufferAttribute, n = from.itemSize, array = new (from.array.constructor as Float32ArrayConstructor)((end - gone) * n)
    let to = 0
    for (const [s, t] of keeps) { array.set(from.array.subarray(s * n, t * n) as Float32Array, to); to += (t - s) * n }
    out.setAttribute(name, new BufferAttribute(array, n, from.normalized))
  }
  out.boundingSphere = of.boundingSphere?.clone() ?? null
  out.boundingBox = of.boundingBox?.clone() ?? null
  return out
}
