/**
 * The night's picture on the land (src/contract/land.ts): what of the flat night's scenery stays inside the rim, everything
 * put at the height of the ground under it, the planting, and the frame's animals, lamps and eye at theirs. Absent
 * `BreachLevel.land` both functions give back what they were given.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { LandLevel } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { EntityView, FirstPersonView, LampView, MapGround, RailCap, SceneryView, Vec3 } from '../../contract/view.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { PLAYER } from '../data/breach.ts'
import { LAND } from '../data/land.ts'
import { ROOM } from '../data/room.ts'
import type { Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { groundOf, noise, sideOf, surfaceAt, type Ground } from '../land/ground.ts'
import { eyeOf } from '../land/sight.ts'
import { cellCentreWorld } from '../ids.ts'
import { entity, v3 } from './parkPlan.ts'

const within = (land: LandLevel, p: { readonly x: number; readonly z: number }): boolean =>
  p.x >= land.bounds.min.x && p.x <= land.bounds.max.x && p.z >= land.bounds.min.z && p.z <= land.bounds.max.z

/** Where a fence's foot stands on a line: on the higher ground of its two sides (the wall's top), or the floor where both sides are cut. */
function fenceFoot(g: Ground, p: Vec2, across: Vec2): number {
  return Math.max(surfaceAt(g, p.x + across.x * 0.8, p.z + across.z * 0.8), surfaceAt(g, p.x - across.x * 0.8, p.z - across.z * 0.8))
}

/** What of the flat night's scenery the land draws itself, or lays again where its own ways go: the paving and its rails, the river, the verges' and the meadow's planting, the forests, the walk's banners and rails. */
const LAID_AGAIN = /^(ground:site|pave:|rail:|tile:|meadow:|verge:|palm:|corner:|clump:|bank:|bankRail:|tree:|under:|banner:)/
/** What stands at its own height whatever the ground does. */
const AS_IT_WAS = /^(building:|site:|bunker|opening|door:|set:)/

export function landScenery(level: BreachLevel, flat: SceneryView): SceneryView {
  const { land } = level
  if (land === undefined) return flat
  const g = groundOf(land)
  const sunk = new Set(land.pits.flatMap((p) => (p.pen !== undefined && p.y < 0 ? [p.pen as number] : [])))
  const entities: EntityView[] = []
  for (const e of flat.entities) {
    if (LAID_AGAIN.test(e.key)) continue
    const pen = /^pen:(\d+):(ground|fence|gate|broken|debris)/.exec(e.key)
    if (pen !== null && sunk.has(Number(pen[1]))) {
      if (pen[2] !== 'ground') entities.push(...fenced(land, g, Number(pen[1]), e))
      continue
    }
    if (AS_IT_WAS.test(e.key) || e.asset.startsWith('opening.') || e.asset.startsWith('bunker.')) {
      entities.push(e)
      continue
    }
    // The keepers' rooms lie under the yards' floors, as deep below them as the flat night's below its ground.
    if (e.key.startsWith('room:')) {
      entities.push({ ...e, at: { ...e.at, y: e.at.y - LAND.cutMetres }, ...(e.asset === 'standin.room.mast' ? { asset: 'prop.mast' as const } : {}) })
      continue
    }
    if (e.length !== null) {
      // A run that stands along a line follows the ground a bay at a time.
      entities.push(...baysOf(e).map((b) => ({ ...b, at: { ...b.at, y: fenceFoot(g, b.at, across(b)) } })))
      continue
    }
    const eats = /^carcass:(\d+)$/.exec(e.key)
    const pack = eats === null ? undefined : level.packs.find((p) => (p.id as number) === Number(eats[1]))
    const at = pack?.at === undefined ? e.at : { ...e.at, x: pack.at.x + 1.6, z: pack.at.z }
    if (e.key.startsWith('pen:') && crowded(land, at)) continue
    entities.push({ ...e, at: { ...at, y: at.y + surfaceAt(g, at.x, at.z) } })
  }
  entities.push(...planting(land, g))
  for (const t of land.things) entities.push(entity(`land:thing:${t.id}`, t.asset, v3(t.at.x, surfaceAt(g, t.at.x, t.at.z), t.at.z), { facing: t.facing, ...(t.asset === 'prop.jeep' ? { clip: 'wreck' as const } : {}) }))
  return {
    ...flat,
    entities,
    land,
    railCaps: (flat.railCaps ?? []).flatMap((c) => capsOnLand(land, g, c)),
    cables: [],
    gatePosts: (flat.gatePosts ?? []).map((p) => ({ ...p, y: surfaceAt(g, p.x, p.z) })),
    ...(flat.life === undefined ? {} : { life: { ...flat.life, laid: [] } }),
  }
}

/** Whether a plant of a pen's own would grow out of something the land put there: a ramp, a rock, a hatch. */
function crowded(land: LandLevel, p: { readonly x: number; readonly z: number }): boolean {
  return land.ramps.some((r) => Math.abs(r.head[0] - p.x) + Math.abs(r.head[1] - p.z) < 7) || land.level.some((l) => Math.abs(l.x - p.x) + Math.abs(l.z - p.z) < 3.5)
}

/** The step across a thing that stands along its own X. */
const across = (e: Pick<EntityView, 'facing'>): Vec2 => ({ x: exact.sin(e.facing), z: exact.cos(e.facing) })

/** A run in bays of its asset's own length. */
function baysOf(e: EntityView): EntityView[] {
  const u = { x: exact.cos(e.facing), z: -exact.sin(e.facing) }
  const count = Math.max(1, Math.round(e.length! / assetSpec(e.asset).size[0]))
  return Array.from({ length: count }, (_, i) => {
    const along = ((i + 0.5) / count - 0.5) * e.length!
    return { ...e, key: `${e.key}:${i}`, at: v3(e.at.x + u.x * along, e.at.y, e.at.z + u.z * along), length: e.length! / count }
  })
}

/** A pen's fence in bays of its own length, each at the foot of its own ground; none on a side guests look in from, or where its wall fell. */
function fenced(land: LandLevel, g: Ground, pen: number, e: EntityView): EntityView[] {
  const pit = land.pits.find((p) => (p.pen as number | undefined) === pen)!
  // A pen whose fence lies broken has it lying all along its wall; one that stands has none on its guests' sides.
  const lies = /:(broken|debris)/.test(e.key)
  const open = lies ? [] : (land.haha.find((h) => (h.pen as number) === pen)?.sides ?? [])
  const fell = land.ramps.filter((r) => r.pit === pit.id && r.fallen === true)
  return (e.length === null ? [e] : baysOf(e))
    .filter((b) => !open.includes(sideOf(pit, b.at)) && !fell.some((r) => Math.abs(r.head[0] - b.at.x) + Math.abs(r.head[1] - b.at.z) < r.half + 1.5))
    .map((b) => ({ ...b, at: { ...b.at, y: fenceFoot(g, b.at, across(b)) } }))
}

/** A cap along what stops the walk, cut where its ground steps. */
function capsOnLand(land: LandLevel, g: Ground, c: RailCap): RailCap[] {
  const middle = { x: (c.a.x + c.b.x) / 2, z: (c.a.z + c.b.z) / 2 }
  if (!within(land, middle) || (c.a.x === c.b.x && (c.a.x <= 0 || c.a.x >= land.bounds.max.x)) || (c.a.z === c.b.z && (c.a.z <= 0 || c.a.z >= land.bounds.max.z))) return [c]
  const [dx, dz] = [c.b.x - c.a.x, c.b.z - c.a.z]
  const l = exact.hypot2(dx, dz)
  const n = Math.max(1, Math.round(l / 2))
  const across = { x: -dz / l, z: dx / l }
  const at = (t: number): Vec2 => ({ x: c.a.x + dx * t, z: c.a.z + dz * t })
  const out: RailCap[] = []
  let from = 0
  let foot = fenceFoot(g, at(0.5 / n), across)
  for (let i = 1; i <= n; i++) {
    const next = i === n ? NaN : fenceFoot(g, at((i + 0.5) / n), across)
    if (Math.abs(next - foot) < 0.05) continue
    out.push({ ...c, a: at(from / n), b: at(i / n), foot })
    from = i
    foot = next
  }
  return out
}

/** The planting of each thicket: rosettes round a taller clump, turned and sized each its own way. */
function planting(land: LandLevel, g: Ground): EntityView[] {
  return land.stands.flatMap((s) => {
    if (s.kind === 'tree') return [entity(`land:${s.id}`, noise(s.at.x, s.at.z) > 0.45 ? 'plant.sea-almond' : 'plant.areca', v3(s.at.x, surfaceAt(g, s.at.x, s.at.z) - 0.1, s.at.z), { facing: s.yaw, scale: 0.85 + 0.3 * noise(s.at.z, s.at.x) })]
    if (s.kind === 'bed') return [entity(`land:${s.id}`, 'prop.flowerbed', v3(s.at.x, surfaceAt(g, s.at.x, s.at.z) - 0.06, s.at.z), { facing: s.yaw })]
    if (s.kind !== 'thicket') return []
    const r = (k: number): number => noise(s.at.x * 3.1 + k * 7.7, s.at.z * 2.3 + k * 5.3)
    const put = (k: number, asset: 'plant.rosette', x: number, z: number, scale: number): EntityView =>
      entity(`land:${s.id}:${k}`, asset, v3(x, surfaceAt(g, x, z) - 0.08, z), { facing: r(k) * 6.28, scale, variant: Math.floor(r(k + 9) * 3.99) })
    const ring = Math.max(3, Math.round(s.radius * 2.4))
    const out = [put(0, 'plant.rosette', s.at.x, s.at.z, 1.3 + s.radius * 0.32)]
    for (let k = 1; k <= ring; k++) {
      const a = (k / ring) * 6.28 + r(k + 20)
      const d = s.radius * (0.62 + 0.25 * r(k + 30))
      out.push(put(k, 'plant.rosette', s.at.x + exact.cos(a) * d, s.at.z + exact.sin(a) * d, 0.85 + 0.5 * r(k + 40)))
    }
    return out
  })
}

/** The height a thing of the frame at `p` stands at: the ground seen from above. */
export const liftAt = (level: BreachLevel, p: { readonly x: number; readonly z: number }): number => (level.land === undefined ? 0 : surfaceAt(groundOf(level.land), p.x, p.z))

const up = (p: Vec3, by: number): Vec3 => (by === 0 ? p : { x: p.x, y: p.y + by, z: p.z })

const hatchOf = (level: BreachLevel, key: string) => level.room!.hatches[Number(key.split(':')[2])]!

/**
 * The room's pieces above ground in the accepted art in place of the prototype's grey ones (docs/art/looks/brochure.md "Rooms
 * and hatches"): the hatch, its lid and wheel to the pen and its block to the fence, whose lid stands ajar by the kit's own share, and the keepers' gate with its pen's portrait.
 */
const ART = {
  'standin.room.hatch': (_: BreachLevel, e: EntityView): EntityView => ({ ...e, asset: 'zone.hatch', facing: e.facing + Math.PI, ...(e.clip === 'open' ? { clip: 'open', clipTime: 0.05 } : { clip: 'turn', clipTime: e.clipTime }) }),
  'standin.room.wicket': (level: BreachLevel, e: EntityView): EntityView => {
    const species = level.animals.find((a) => a.pen === hatchOf(level, e.key).pen)!.species
    return { ...e, asset: 'gate.wicket', variant: PORTRAITS[species] ?? 200, ...(e.clip === 'open' ? { clipTime: Math.min(0.6, (1 - Math.abs(2 * e.clipTime - 1)) * 1.2) } : {}) }
  },
} as const
const PORTRAITS: Readonly<Partial<Record<string, number>>> = { gallimimus: 200, stegosaurus: 201, triceratops: 202, diplodocus: 203, dilophosaurus: 204, velociraptor: 205, tyrannosaurus: 206 }

/** The flat night's walk lamps, whose places the land gives its own. */
const WALK_LAMPS = /^lamp:\d+$/

/** Where the eye's own effects are reckoned from the eye already, so the ground lifts nothing. */
const FROM_EYE = /:(muzzle|tracer|spark|blood)$/

/** The eye's height on the land over the flat night's (PLAYER.eyeHeight): what the frame's camera and what hangs on it go up by. */
export function eyeLift(level: BreachLevel, b: Pick<BreachState, 'player'>): number {
  if (level.land === undefined) return 0
  return b.player.underground !== null ? -LAND.cutMetres : eyeOf(level, b.player).y - PLAYER.eyeHeight
}

const paperMemo = new WeakMap<BreachLevel, readonly MapGround[]>()

/** The map's cells with no water of the flat night's inside the rim: the land's own stream is drawn there. */
function paperGround(level: BreachLevel, flat: readonly MapGround[]): readonly MapGround[] {
  let ground = paperMemo.get(level)
  if (ground === undefined) {
    const m = level.cellWorldMetres
    const { min, max } = level.land!.bounds
    ground = flat.map((k, i) => {
      const p = cellCentreWorld(i as SiteCell, m)
      return k === 'water' && p.x > min.x && p.x < max.x && p.z > min.z && p.z < max.z ? 'meadow' : k
    })
    paperMemo.set(level, ground)
  }
  return ground
}

/** The frame on the land. `flat` has its animals (and their eyes) and its camera at their heights already (firstPersonView). */
export function landFrame(level: BreachLevel, b: BreachState, flat: FirstPersonView): FirstPersonView {
  const { land } = level
  if (land === undefined) return flat
  const here = (p: { readonly x: number; readonly z: number }): number => liftAt(level, p)
  const entities = flat.entities.flatMap((e): EntityView[] => {
    if (assetSpec(e.asset).pivot === 'eye' || e.key.startsWith('actor:') || FROM_EYE.test(e.key)) return [e]
    if (e.key.startsWith('room:')) {
      const drawn = ART[e.asset as keyof typeof ART]
      if (drawn !== undefined) return [drawn(level, { ...e, at: up(e.at, here(e.key.startsWith('room:wicket') ? hatchOf(level, e.key).gate.inside : e.at)) })]
      if (e.at.y < -ROOM.floorDepthMetres / 4) return [{ ...e, at: up(e.at, -LAND.cutMetres) }]
      return [{ ...e, at: up(e.at, here(e.at)) }]
    }
    if (!within(land, e.at)) return [e]
    // The lamps are the land's own; a station stands where the rim takes it in.
    if (e.asset === 'prop.lamp' && !e.key.startsWith('lamp:station:')) return []
    // The jobs' boxes the land took away stand nowhere.
    if (/^(relay|beacon):/.test(e.key) && level.relays[Number(e.key.split(':')[1])]?.lamps.length === 0) return []
    return [{ ...e, at: up(e.at, here(e.at)) }]
  })
  const lamps: LampView[] = [
    ...flat.lamps.filter((l) => !WALK_LAMPS.test(l.key)).map((l) => {
      if (l.key.startsWith('lamp:room:')) return { ...l, at: up(l.at, -LAND.cutMetres), ...(l.lightY === undefined ? {} : { lightY: l.lightY - LAND.cutMetres }) }
      return l
    }),
    ...land.lamps.map((l, i): LampView => ({ key: `lamp:land:${i}`, at: v3(l.at.x, here(l.at) + assetSpec('prop.lamp').size[1], l.at.z), lightY: here(l.at) + LAND.lamp.head, colour: 0xffd7a0, on: l.on, lead: i })),
  ]
  const posts = land.lamps.map((l, i) => entity(`lamp:land:${i}`, 'prop.lamp', v3(l.at.x, here(l.at), l.at.z), { clip: l.on ? 'on' : 'dead' }))
  return {
    ...flat,
    ...(flat.hud.map === null ? {} : { hud: { ...flat.hud, map: { ...flat.hud.map, ground: paperGround(level, flat.hud.map.ground) } } }),
    entities: [...entities, ...posts],
    lamps,
    keycaps: (flat.keycaps ?? []).map((k) => (k.at === null ? k : { ...k, at: up(k.at, b.player.underground !== null ? -LAND.cutMetres : here(k.at)) })),
    ...(flat.mends === undefined ? {} : { mends: flat.mends.map((p) => up(p, here(p))) }),
  }
}
