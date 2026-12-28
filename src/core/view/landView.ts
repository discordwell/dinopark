/**
 * The night's picture on the land (src/contract/land.ts): what of the flat night's scenery stays inside the rim, everything
 * put at the height of the ground under it, the planting, and the frame's animals, lamps and eye at theirs. Absent
 * `BreachLevel.land` both functions give back what they were given.
 */
import { gutters } from '../breach/stirs.ts'
import { darkKiosks } from '../breach/kiosks.ts'
import { lampPassed } from '../journey/passing.ts'
import { lampGives } from '../breach/felt.ts'
import { shakenTrees } from './feltView.ts'
import { TOWN_WALL, wallFoot } from '../breach/townWall.ts'
import type { BreachState } from '../../contract/breach.ts'
import type { LandLevel, LandWay } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, FirstPersonView, LampView, RailCap, SceneryView, Vec3 } from '../../contract/view.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { LAND } from '../data/land.ts'
import { SHUT_KIOSK, WORN, isWorn, lampTint } from '../data/corners.ts'
import { ROAD_LAMPS } from '../data/journey.ts'
import { WILD_PLACES } from '../data/wild.ts'
import { WALK_LAMP } from '../data/look.ts'
import { lampedAs } from '../journey/roadside.ts'
import { CELL_WORLD_METRES, SITE } from '../data/scale.ts'
import { takesCorner } from '../data/scenery.ts'
import { cornerPlant } from './cornerView.ts'
import type { Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { groundAt } from '../ground/world.ts'
import { alongWay, boxesOf, goesUp, groundOf, noise, offBox, pavedAt, sampleAt, sideOf, surfaceAt, surfaceKind, upLampOf, type Ground } from '../land/ground.ts'
import { treesOf } from '../land/forms.ts'
import { footOf, rested } from '../land/rests.ts'
import { ownRoofs } from './ownView.ts'
import { entity, v3 } from './parkPlan.ts'
import { houseNames } from './builtView.ts'
import { nameSpots } from './roomPieces.ts'
import { namesOverShut } from './dearView.ts'
import { penSignsOf } from './penSigns.ts'
import { signpostsOf } from './signposts.ts'
import { nameOnRibs, nameOverGate, namesAtTurns, namesOver, numbersOver, roadSignposts, smokeOver } from './roadView.ts'
import { townScene } from './townView.ts'

const within = (land: LandLevel, p: { readonly x: number; readonly z: number }): boolean =>
  p.x >= land.bounds.min.x && p.x <= land.bounds.max.x && p.z >= land.bounds.min.z && p.z <= land.bounds.max.z

/** Where a fence's foot stands on a line: on the higher ground of its two sides (the wall's top), or the floor where both sides are cut. */
function fenceFoot(g: Ground, p: Vec2, across: Vec2): number {
  const sides = [0.8, -0.8].map((by) => ({ x: p.x + across.x * by, z: p.z + across.z * by })).filter((q) => within(g.land, q))
  // The site's own edge has ground on its one side (till 2026-12-23 its rail stood at the walk's height, under banks three metres high: nothing seen stopped you).
  return Math.max(...(sides.length === 0 ? [p] : sides).map((q) => surfaceAt(g, q.x, q.z)))
}

/** What of the flat night's scenery the land draws itself, or lays again where its own ways go: the paving and its rails, the river, the verges' and the meadow's planting, the forests, the walk's banners and rails. */
const LAID_AGAIN = /^(ground:site|pave:|rail:|tile:|meadow:|verge:|palm:|corner:|clump:|bank:|bankRail:|tree:|under:|banner:)/
/** What stands at its own height whatever the ground does. */
const AS_IT_WAS = /^(building:|bunker|opening|door:|set:)/

export function landScenery(level: BreachLevel, flat: SceneryView): SceneryView {
  const { land } = level
  if (land === undefined) return flat
  const g = groundOf(land), over = (x: number, z: number): number => surfaceAt(g, x, z)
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
      if (e.key.startsWith('way:wall:')) {
        const [u, half] = [{ x: exact.cos(e.facing), z: -exact.sin(e.facing) }, e.length / 2]
        const { low, high } = wallFoot({ x: e.at.x - u.x * half, z: e.at.z - u.z * half }, { x: e.at.x + u.x * half, z: e.at.z + u.z * half }, (p) => surfaceAt(g, p.x, p.z))
        // On a bank it goes up with it, and a second course stands under it where the ground falls away.
        const top = Math.max(low, high + 2.6 - TOWN_WALL.high)
        entities.push(...(top - low > 0.3 ? [low, top] : [low]).map((y, i) => ({ ...e, key: `${e.key}:${i}`, at: { ...e.at, y } })))
        continue
      }
      // A run that stands along a line follows the ground a bay at a time.
      entities.push(...baysOf(e).map((b) => ({ ...b, at: { ...b.at, y: fenceFoot(g, b.at, across(b)) } })))
      continue
    }
    const eats = /^carcass:(\d+)$/.exec(e.key)
    const pack = eats === null ? undefined : level.packs.find((p) => (p.id as number) === Number(eats[1]))
    const at = pack?.at === undefined ? e.at : { ...e.at, x: pack.at.x + 1.6, z: pack.at.z }
    if (e.key.startsWith('pen:') && crowded(land, at)) continue
    entities.push(rested(over, { ...e, at }))
  }
  entities.push(...planting(land, g), ...leftStalls(level))
  const gone = new Set(land.gone ?? [])
  const signposts = level.road !== undefined ? roadSignposts(level.road, (p) => surfaceAt(g, p.x, p.z)) : level.paper === undefined ? undefined : signpostsOf(land, level.paper)
  const worn = wornOn(flat.corners), dark = darkKiosks(level)
  const variantOf = (t: LandLevel['things'][number]): { readonly variant?: number } => {
    const v = (isWorn(t.asset) && worn(t.at)?.stands ? WORN + worn(t.at)!.stands : 0) + (dark.has(t.id) ? SHUT_KIOSK : 0)
    return v === 0 ? {} : { variant: v }
  }
  entities.push(...edgesOf(land, g, flat.corners, level.cellWorldMetres))
  for (const t of land.things) if (signposts === undefined || t.asset !== 'prop.sign.pip') entities.push(knocked(t, over, entity(`land:thing:${t.id}`, t.asset, v3(t.at.x, 0, t.at.z), { facing: t.facing, ...(t.variant === undefined ? {} : { variant: t.variant }), ...variantOf(t), ...(t.asset === 'prop.jeep' ? { clip: 'wreck' as const } : {}) })))
  return {
    ...flat,
    entities: gone.size === 0 ? entities : entities.filter((e) => !gone.has(e.key)),
    land,
    ...(signposts === undefined ? {} : { signposts }),
    ...(level.road !== undefined || level.paper === undefined ? {} : { penSigns: penSignsOf(level, flat.entities) }),
    ...(level.road === undefined ? {} : { smoke: smokeOver(level.road), gateNames: [...namesOver(level.road, (p) => surfaceAt(g, p.x, p.z)), ...namesAtTurns(level.road, (p) => surfaceAt(g, p.x, p.z)), ...nameOnRibs(land, level.road, (p) => surfaceAt(g, p.x, p.z)), ...namesOverShut(level.road, (p) => surfaceAt(g, p.x, p.z)), ...numbersOver(level, level.road, (p) => surfaceAt(g, p.x, p.z))] }),
    ...(level.skyline === undefined ? {} : { skyline: level.skyline }),
    ...(level.road?.town === undefined ? {} : { town: townScene(level)! }),
    // And over an area's own gate, for whoever looks for the way out of it (far-1 sought it for a minute with the paper saying he stood at it).
    ...(level.onward !== true || level.way === undefined ? {} : { gateNames: [nameOverGate(level.way.town.gate, (p) => surfaceAt(g, p.x, p.z), level.rooms?.[0]?.hall)] }),
    ...(level.rooms === undefined || level.paper === undefined ? {} : { namesBelow: [...nameSpots(level), ...houseNames(level)] }),
    railCaps: (flat.railCaps ?? []).flatMap((c) => capsOnLand(land, g, c)),
    cables: [],
    gatePosts: (flat.gatePosts ?? []).map((p) => ({ ...p, y: surfaceAt(g, p.x, p.z) })),
    ...(flat.life === undefined ? {} : { life: { ...flat.life, laid: [] } }),
    ...(level.own === undefined ? {} : { own: level.own, roofs: [...(flat.roofs ?? []), ...ownRoofs(level.own)] }),
  }
}

/** A thing as it rests on the ground, or lies on its side where the escape knocked it over. */
const knocked = (t: LandLevel['things'][number], over: (x: number, z: number) => number, e: EntityView): EntityView =>
  (t.roll === undefined ? rested(over, e) : { ...e, roll: t.roll, at: { ...e.at, y: over(e.at.x, e.at.z) + (t.up ?? 0) } })

type WornCell = NonNullable<SceneryView['corners']>['walk'][number]
const wornCells = new WeakMap<NonNullable<SceneryView['corners']>, ReadonlyMap<number, WornCell>>()
/** R350: the square of a corner a thing beside a walk stands on; undefined where the walk is as walks come. */
export function wornOn(corners: SceneryView['corners']): (at: { readonly x: number; readonly z: number }) => WornCell | undefined {
  if (corners === undefined) return () => undefined
  let cells = wornCells.get(corners)
  if (cells === undefined) wornCells.set(corners, (cells = new Map(corners.walk.map((w) => [w.cell as number, w] as const))))
  const all = cells
  return (at) => all.get(Math.floor(at.z / CELL_WORLD_METRES) * SITE.width + Math.floor(at.x / CELL_WORLD_METRES))
}

/** What grows along the walk's edge in a corner, where the day has it: the low of it, which nobody runs into. */
function edgesOf(land: LandLevel, g: Ground, corners: SceneryView['corners'], m: number): EntityView[] {
  return (corners?.walk ?? []).flatMap((w) => {
    const alongX = w.joins === 10, alongZ = w.joins === 5
    if (w.edge === 0 || (!alongX && !alongZ)) return []
    const c = { x: ((w.cell % SITE.width) + 0.5) * m, z: (Math.floor(w.cell / SITE.width) + 0.5) * m }
    return [-1, 1].flatMap((edge) => [0, 1, 2, 3].flatMap((k) => {
      const t = ((k + 0.5) / 4 - 0.5) * m, at = { x: c.x + (alongX ? t : edge * 6.6), z: c.z + (alongX ? edge * 6.6 : t) }
      if (crowded(land, at) || pavedAt(g, at.x, at.z, 0.6) || land.stands.some((s) => Math.abs(s.at.x - at.x) + Math.abs(s.at.z - at.z) < 2)) return []
      return cornerPlant(`land:edge:${w.cell}:${edge}:${k}`, w.edge, v3(at.x, surfaceAt(g, at.x, at.z) - 0.05, at.z), k + (edge > 0 ? 4 : 0), w.cell, true)
    }))
  })
}

/** The ways across a land's zones, as lines. */
const acrossOf = new WeakMap<LandLevel, readonly Pick<LandWay, 'at'>[]>()
/** Whether a plant of a pen's own would grow out of something the land put there: a ramp, a rock, a hatch; or stand in the way one goes across. */
function crowded(land: LandLevel, p: { readonly x: number; readonly z: number }): boolean {
  let across = acrossOf.get(land)
  if (across === undefined) acrossOf.set(land, (across = land.zones.flatMap((z) => z.ways.flatMap((w) => (w.at.length > 1 ? [{ at: w.at.map((q) => [q.x, q.z, 0] as const) }] : [])))))
  const boxes = boxesOf(across)
  if (across.some((w, i) => !offBox(boxes, i, p.x, p.z, 1.1) && alongWay(w, p.x, p.z).d < 1.1)) return true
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
function fenced(land: LandLevel, g: Ground, pen: number, e: EntityView): EntityView[] {
  const pit = land.pits.find((p) => (p.pen as number | undefined) === pen)!
  // A pen whose fence lies broken has it lying all along its wall; one that stands has none on its guests' sides.
  const lies = /:(broken|debris)/.test(e.key)
  const sides = land.haha.find((h) => (h.pen as number) === pen)
  const open = lies ? [] : (sides?.sides ?? [])
  const fell = land.ramps.filter((r) => r.pit === pit.id && r.fallen === true)
  // Where a feed chute goes through it, it stands in two lengths.
  const chute = land.runs.find((r) => r.kind === 'chute' && r.id === `chute:${pen}` && !land.crossings.some((c) => c.id === r.id))
  return (e.length === null ? [e] : parted(e, chute).flatMap(baysOf))
    .filter((b) => !open.includes(sideOf(pit, b.at)) && !fell.some((r) => Math.abs(r.head[0] - b.at.x) + Math.abs(r.head[1] - b.at.z) < r.half + 1.5))
    .map((b) => (b.length === null && footOf(b.asset)?.moves !== undefined ? rested((x, z) => surfaceAt(g, x, z), b) : { ...b, at: { ...b.at, y: fenceFoot(g, b.at, across(b)) } }))
}

/** A cap along what stops the walk, cut where its ground steps. */
function capsOnLand(land: LandLevel, g: Ground, c: RailCap): RailCap[] {
  const middle = { x: (c.a.x + c.b.x) / 2, z: (c.a.z + c.b.z) / 2 }
  if (!within(land, { x: middle.x, z: middle.z }) && !(Math.abs(middle.x) < 1 || Math.abs(middle.z) < 1 || Math.abs(middle.x - land.bounds.max.x) < 1 || Math.abs(middle.z - land.bounds.max.z) < 1)) return [c]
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
    if (Math.abs(next - foot) < 0.2) continue
    out.push({ ...c, a: at(from / n), b: at(i / n), foot })
    from = i
    foot = next
  }
  return out
}

/** What is planted whole: the trees, each its own size, and the walk's raised beds (the ferns and reeds grow out of the land's own picture). */
function planting(land: LandLevel, g: Ground): EntityView[] {
  const over = (x: number, z: number): number => surfaceAt(g, x, z)
  return land.stands.flatMap((s) => {
    if (s.kind === 'tree') { const { asset, variant, scale } = treesOf(land).get(s.id)!; return [rested(over, entity(`land:${s.id}`, asset, v3(s.at.x, -0.1, s.at.z), { facing: s.yaw, scale, variant }))] }
    if (s.kind === 'bed' && s.look === undefined) return [rested(over, entity(`land:${s.id}`, 'prop.flowerbed', v3(s.at.x, -0.06, s.at.z), { facing: s.yaw }))]
    return []
  })
}

const trees = new WeakMap<LandLevel, ReadonlyMap<string, EntityView>>()
/** The trees of a land by the key each is drawn with. */
function plantedOn(land: LandLevel): ReadonlyMap<string, EntityView> {
  let all = trees.get(land)
  if (all === undefined) trees.set(land, (all = new Map(planting(land, groundOf(land)).map((e) => [e.key, e]))))
  return all
}

/** R370: in a stall whose own is out tonight, the floor it tore up as it went, and what is left of its tie by the half door. */
function leftStalls(level: BreachLevel): EntityView[] {
  return (level.rooms ?? []).flatMap((r) => r.hatches).flatMap((h, i): EntityView[] => {
    if (h.whose?.out !== true || h.bed === undefined) return []
    const { inside } = h.gate, y = groundAt(level, h.bed), to = exact.atan2(inside.x - h.bed.x, inside.z - h.bed.z), k = 0.55
    return [
      entity(`built:stall:${i}:torn`, 'prop.spoor', v3(h.bed.x + (inside.x - h.bed.x) * k, y + 0.03, h.bed.z + (inside.z - h.bed.z) * k), { facing: to, variant: 3 }),
      entity(`built:stall:${i}:boards`, 'prop.debris', v3(h.bed.x + (inside.x - h.bed.x) * 0.12, y, h.bed.z + (inside.z - h.bed.z) * 0.12), { facing: to + 0.6 }),
    ]
  })
}

/** The height a thing of the frame at `p` stands at: the ground seen from above. */
export const liftAt = (level: BreachLevel, p: { readonly x: number; readonly z: number }): number => (level.land === undefined ? 0 : surfaceAt(groundOf(level.land), p.x, p.z))

/** What stands still in the frame, on its ground: worked out once for as long as it stands where it stood. */
const stood = new WeakMap<BreachLevel, Map<string, { readonly from: Vec3; readonly facing: number; readonly on: Pick<EntityView, 'at' | 'tilt' | 'roll'> }>>()
function set(level: BreachLevel, e: EntityView): EntityView {
  if (footOf(e.asset) === undefined) return { ...e, at: up(e.at, liftAt(level, e.at)) }
  let all = stood.get(level)
  if (all === undefined) stood.set(level, (all = new Map()))
  let was = all.get(e.key)
  if (was === undefined || was.from.x !== e.at.x || was.from.y !== e.at.y || was.from.z !== e.at.z || was.facing !== e.facing) {
    const { at, tilt, roll } = rested((x, z) => liftAt(level, { x, z }), e)
    all.set(e.key, (was = { from: e.at, facing: e.facing, on: { at, ...(tilt === undefined ? {} : { tilt, roll }) } }))
  }
  return { ...e, ...was.on }
}

const up = (p: Vec3, by: number): Vec3 => (by === 0 ? p : { x: p.x, y: p.y + by, z: p.z })

/** The flat night's walk lamps, whose places the land gives its own. */
const WALK_LAMPS = /^lamp:\d+$/

/** Where the eye's own effects are reckoned from the eye already, so the ground lifts nothing. */
const FROM_EYE = /:(muzzle|tracer|spark|blood)$/

/** What gives its own height already: the keeper rooms' pieces, above and below (roomView.ts), the houses with what moves in them (builtView.ts), what the player built (ownView.ts), the small ones that run across (stirs.ts), what is seen from under a lid (lidView.ts), and her dinner (dinnerView.ts). */
const OWN_HEIGHT = /^(zone\d|room:|way:sign:|built:|mover:|own:|stir:|jeep:|lid:|dinner:|find:|tide:|field:|dear:|home:|unasked:|stile:|lamp:(bed|hatch|mast|built|own):)/

/** The light of a corner's lamp, where its glass has a colour. */
function tinted(l: LandLevel['lamps'][number], worn: ReturnType<typeof wornOn>, own: BreachLevel['own']): Pick<LampView, 'tint'> {
  const his = l.own === undefined ? undefined : own?.pieces.find((p) => p.id === l.own), wears = his !== undefined && !takesCorner(his) ? 0 : (worn(l.at)?.lamps ?? 0)
  const tint = wears === 0 ? null : lampTint(wears)
  return tint === null ? {} : { tint }
}

/** Whether the land's lamp `i` burns this tick. */
export function lampBurns(level: BreachLevel, b: BreachState, i: number): boolean {
  const l = level.land!.lamps[i]!
  return l.on && !gutters(b, i) && !lampPassed(level, b, i) && !lampGives(b, l.at)
}

/** The frame on the land. `flat` has its animals (and their eyes) and its camera at their heights already (firstPersonView). */
export function landFrame(level: BreachLevel, b: BreachState, flat: FirstPersonView, corners?: SceneryView['corners']): FirstPersonView {
  const { land } = level, worn = wornOn(corners)
  if (land === undefined) return flat
  const here = (p: { readonly x: number; readonly z: number }): number => liftAt(level, p)
  const entities = flat.entities.flatMap((e): EntityView[] => {
    if (assetSpec(e.asset).pivot === 'eye' || e.key.startsWith('actor:') || FROM_EYE.test(e.key) || OWN_HEIGHT.test(e.key)) return [e]
    if (!within(land, e.at)) return [e]
    // The lamps are the land's own; a station stands where the rim takes it in.
    if (e.asset === 'prop.lamp' && !/^(lamp:station:|way:town:)/.test(e.key)) return []
    // The jobs' boxes the land took away stand nowhere.
    if (/^(relay|beacon):/.test(e.key) && level.relays[Number(e.key.split(':')[1])]?.lamps.length === 0) return []
    // R335: the big one goes over bridges.
    return [e.key === 'headline' ? { ...e, at: up(e.at, b.headline.feet ?? here(e.at)) } : set(level, e)]
  })
  const lamps: LampView[] = [
    ...flat.lamps.filter((l) => !WALK_LAMPS.test(l.key)),
    ...land.lamps.flatMap((l, i): LampView[] => (l.bite === true ? [] : [{ key: `lamp:land:${i}`, at: v3(l.at.x, here(l.at) + assetSpec('prop.lamp').size[1], l.at.z), lightY: here(l.at) + LAND.lamp.head, colour: 0xffd7a0, on: lampBurns(level, b, i), lead: i, ...tinted(l, worn, level.own) }])),
    ...land.stands.flatMap((s): LampView[] => {
      const lit = s.kind === 'place' ? WILD_PLACES[s.place!].lamp : undefined
      if (lit !== undefined) {
        const [c, d] = [exact.cos(s.yaw), exact.sin(s.yaw)], [x, y, z] = lit.at, at = v3(s.at.x + x * c + z * d, here(s.at) + y, s.at.z - x * d + z * c)
        return [{ key: `lamp:wild:${s.id}`, at, lightY: at.y, colour: lit.colour, on: true, light: { power: lit.power, pool: 'sodium', mark: `by.${lit.known}` } }]
      }
      const name = s.lamp === true ? lampedAs(s) : null
      if (name === null) return []
      const [x, y, z] = ROAD_LAMPS[name], [c, d] = [exact.cos(s.yaw), exact.sin(s.yaw)], at = v3(s.at.x + x * c + z * d, here(s.at) + y, s.at.z - x * d + z * c)
      return [{ key: `lamp:mark:${s.id}`, at, lightY: at.y, colour: 0xffd7a0, on: true, light: { power: 4.5, pool: 'sodium', mark: `by.${name}` } }]
    }),
    // 631, 643: and by each way out of a pen the same one.
    ...[...land.ways.filter(goesUp).map((w) => ({ key: `lamp:${w.id}`, ...upLampOf(w), high: LAND.up.lamp.high })), ...(land.outs ?? []).map((o, i) => ({ key: `lamp:out:${o.pen}:${i}`, post: o.post, glass: o.glass, high: o.high }))].map(({ key, post, glass, high }): LampView => {
      const y = here(post) + high
      return { key, at: v3(glass.x, y, glass.z), lightY: y, colour: 0x9fe8b4, on: true, light: { power: LAND.up.lamp.power, pool: 'exit', mark: 'stairs' } }
    }),
  ]
  // One the player set stands as he drew it (game/scene/ownGarden.ts); its light is a lamp's. The one over the opening's bite is that scene's (view/opening.ts).
  const posts = land.lamps.flatMap((l, i) => (l.own === undefined && l.bite !== true ? [set(level, entity(`lamp:land:${i}`, 'prop.lamp', v3(l.at.x, 0, l.at.z), { clip: lampBurns(level, b, i) ? 'on' : 'dead', ...(worn(l.at)?.lamps ? { variant: WORN + worn(l.at)!.lamps } : {}), ...(l.look === undefined ? {} : { variant: WALK_LAMP.bare, facing: l.along ?? 0 }) }))] : []))
  return {
    ...flat,
    entities: [...entities, ...posts, ...shakenTrees(level, b, (id) => plantedOn(land).get(id))],
    lamps,
    ...(flat.mends === undefined ? {} : { mends: flat.mends.map((p) => up(p, here(p))) }),
  }
}
