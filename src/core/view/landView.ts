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
import { LAND } from '../data/land.ts'
import type { Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { groundOf, noise, sampleAt, sideOf, surfaceAt, surfaceKind, type Ground } from '../land/ground.ts'
import { cellCentreWorld } from '../ids.ts'
import { entity, v3 } from './parkPlan.ts'
import { roomKeycaps } from './roomView.ts'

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
    if (AS_IT_WAS.test(e.key) || OWN_HEIGHT.test(e.key) || e.asset.startsWith('opening.') || e.asset.startsWith('bunker.')) {
      entities.push(e)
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

/** What of the day's scenery gives way to the land: the lawn, the river, the walks and the keepers' lanes and all that is laid along them, the pens' plain floors; the land draws each itself or lays it again. */
const DAY_LAID_AGAIN = /^(ground$|walk:|lane:|barrier:|rail:|left:|sapling:|meadow:\d|pen:\d+:(exhibit|ground)|ground:\d+:tile|station:\d+:pad)/
/** What lies past the site's edge, and buildings on their own level ground. */
const DAY_AS_IT_WAS = /^(arrival:|suburb|verge:|building:)/

/**
 * The day's scenery on the land (R263: what the night has of banks, cuts and walls the day shows as the player builds), for the
 * builder's picture (src/game/builder/topDownScene.ts): what the land draws itself taken out, the rest at the ground's height, a
 * pen's fence off its guests' sides, and the walk's pieces, lamps and trees where the land has them.
 */
export function dayOnLand(land: LandLevel, entities: readonly EntityView[]): EntityView[] {
  const g = groundOf(land)
  const sunk = new Set(land.pits.flatMap((p) => (p.pen !== undefined && p.y < 0 ? [p.pen as number] : [])))
  return entities.flatMap((e): EntityView[] => {
    if (DAY_LAID_AGAIN.test(e.key) || e.asset === 'ground.water' || e.asset === 'ground.forest' || e.asset === 'ground.ridge' || /^terrain:\d+:tree/.test(e.key)) return []
    if (DAY_AS_IT_WAS.test(e.key) || !within(land, e.at)) return [e]
    const pen = /^pen:(\d+):fence/.exec(e.key)
    if (pen !== null && sunk.has(Number(pen[1]))) return fenced(land, g, Number(pen[1]), e, true)
    const gate = /^pen:(\d+):gate/.test(e.key)
    // The flowers of the meadow grow where the land left grass.
    if (e.asset === 'plant.meadow' && (sampleAt(g, e.at.x, e.at.z).out < 1.5 || surfaceKind(g, e.at, surfaceAt(g, e.at.x, e.at.z)) !== 'grass')) return []
    return [{ ...e, at: { ...e.at, y: e.at.y + (gate ? fenceFoot(g, e.at, across(e)) : surfaceAt(g, e.at.x, e.at.z)) } }]
  })
}

/** What the land lays along its walks and over its banks that is an asset of its own, as the day draws it: beside `dayOnLand`'s. */
export function dayPieces(land: LandLevel): EntityView[] {
  const g = groundOf(land)
  return [
    ...planting(land, g),
    ...land.things.map((t) => entity(`land:thing:${t.id}`, t.asset, v3(t.at.x, surfaceAt(g, t.at.x, t.at.z), t.at.z), { facing: t.facing })),
    ...land.lamps.map((l, i) => entity(`land:lamp:${i}`, 'prop.lamp', v3(l.at.x, surfaceAt(g, l.at.x, l.at.z), l.at.z))),
  ]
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

/** A run of fence, or the two lengths of it either side of a chute that goes through it. */
function parted(e: EntityView, chute: LandLevel['runs'][number] | undefined): EntityView[] {
  if (chute === undefined) return [e]
  const u = { x: exact.cos(e.facing), z: -exact.sin(e.facing) }
  const [dx, dz] = [(chute.a.x + chute.b.x) / 2 - e.at.x, (chute.a.z + chute.b.z) / 2 - e.at.z]
  const along = dx * u.x + dz * u.z
  if (Math.abs(dx * u.z - dz * u.x) > 0.6 || Math.abs(along) > e.length! / 2) return [e]
  const half = exact.hypot2(chute.b.x - chute.a.x, chute.b.z - chute.a.z) / 2 + 0.2
  return ([[-e.length! / 2, along - half, 'a'], [along + half, e.length! / 2, 'b']] as const).filter(([from, to]) => to - from > 0.8)
    .map(([from, to, end]) => ({ ...e, key: `${e.key}:${end}`, at: v3(e.at.x + (u.x * (from + to)) / 2, e.at.y, e.at.z + (u.z * (from + to)) / 2), length: to - from }))
}

/** A pen's fence in bays of its own length, each at the foot of its own ground; none on a side guests look in from, or where its wall fell. */
function fenced(land: LandLevel, g: Ground, pen: number, e: EntityView, day = false): EntityView[] {
  const pit = land.pits.find((p) => (p.pen as number | undefined) === pen)!
  // A pen whose fence lies broken has it lying all along its wall; one that stands has none on its guests' sides.
  const lies = /:(broken|debris)/.test(e.key)
  const sides = land.haha.find((h) => (h.pen as number) === pen)
  const open = lies ? [] : ((day ? sides?.looks : sides?.sides) ?? [])
  const fell = day ? [] : land.ramps.filter((r) => r.pit === pit.id && r.fallen === true)
  // Where a feed chute goes through it, it stands in two lengths.
  const chute = land.runs.find((r) => r.kind === 'chute' && r.id === `chute:${pen}` && !land.crossings.some((c) => c.id === r.id))
  return (e.length === null ? [e] : parted(e, chute).flatMap(baysOf))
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

/** What is planted whole: the trees, each its own size, and the walk's raised beds (the ferns and reeds grow out of the land's own picture). */
function planting(land: LandLevel, g: Ground): EntityView[] {
  return land.stands.flatMap((s) => {
    if (s.kind === 'tree') return [entity(`land:${s.id}`, noise(s.at.x, s.at.z) > 0.45 ? 'plant.sea-almond' : 'plant.areca', v3(s.at.x, surfaceAt(g, s.at.x, s.at.z) - 0.1, s.at.z), { facing: s.yaw, scale: 0.85 + 0.3 * noise(s.at.z, s.at.x) })]
    if (s.kind === 'bed') return [entity(`land:${s.id}`, 'prop.flowerbed', v3(s.at.x, surfaceAt(g, s.at.x, s.at.z) - 0.06, s.at.z), { facing: s.yaw })]
    return []
  })
}

/** The height a thing of the frame at `p` stands at: the ground seen from above. */
export const liftAt = (level: BreachLevel, p: { readonly x: number; readonly z: number }): number => (level.land === undefined ? 0 : surfaceAt(groundOf(level.land), p.x, p.z))

const up = (p: Vec3, by: number): Vec3 => (by === 0 ? p : { x: p.x, y: p.y + by, z: p.z })

/** The flat night's walk lamps, whose places the land gives its own. */
const WALK_LAMPS = /^lamp:\d+$/

/** Where the eye's own effects are reckoned from the eye already, so the ground lifts nothing. */
const FROM_EYE = /:(muzzle|tracer|spark|blood)$/

/** What gives its own height already: the keeper rooms' pieces, above and below (roomView.ts), and the houses (builtView.ts). */
const OWN_HEIGHT = /^(zone\d|room:|built:|lamp:(bed|mast|built):)/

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
    if (assetSpec(e.asset).pivot === 'eye' || e.key.startsWith('actor:') || FROM_EYE.test(e.key) || OWN_HEIGHT.test(e.key)) return [e]
    if (!within(land, e.at)) return [e]
    // The lamps are the land's own; a station stands where the rim takes it in.
    if (e.asset === 'prop.lamp' && !e.key.startsWith('lamp:station:')) return []
    // The jobs' boxes the land took away stand nowhere.
    if (/^(relay|beacon):/.test(e.key) && level.relays[Number(e.key.split(':')[1])]?.lamps.length === 0) return []
    return [{ ...e, at: up(e.at, here(e.at)) }]
  })
  const lamps: LampView[] = [
    ...flat.lamps.filter((l) => !WALK_LAMPS.test(l.key)),
    ...land.lamps.map((l, i): LampView => ({ key: `lamp:land:${i}`, at: v3(l.at.x, here(l.at) + assetSpec('prop.lamp').size[1], l.at.z), lightY: here(l.at) + LAND.lamp.head, colour: 0xffd7a0, on: l.on, lead: i })),
  ]
  const posts = land.lamps.map((l, i) => entity(`lamp:land:${i}`, 'prop.lamp', v3(l.at.x, here(l.at), l.at.z), { clip: l.on ? 'on' : 'dead' }))
  return {
    ...flat,
    ...(flat.hud.map === null ? {} : { hud: { ...flat.hud, map: { ...flat.hud.map, ground: paperGround(level, flat.hud.map.ground) } } }),
    entities: [...entities, ...posts],
    lamps,
    // The keeper rooms' stand at their things' own heights already.
    keycaps: roomKeycaps(level, b) !== null ? (flat.keycaps ?? []) : (flat.keycaps ?? []).map((k) => (k.at === null ? k : { ...k, at: up(k.at, here(k.at)) })),
    ...(flat.mends === undefined ? {} : { mends: flat.mends.map((p) => up(p, here(p))) }),
  }
}
