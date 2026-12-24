/**
 * Unit `breach-core`. The one night (`&way=map&night=one`; R260 to R267; docs/design/round-13/one-night.md): what the night a
 * player sneaks through is, laid at once at its cut or at the door. In this order, each reading what stands before it:
 *
 * 1. the map's night (mapNight.ts) with a keeper room under every zone in place of its sensors (zones.ts);
 * 2. an area's ready-built heart where the park has one (houses.ts), and the land over the rest of it (src/core/land);
 * 3. how high everything stands (heights.ts), after which sight, light, shots and walks go by heights (src/core/ground);
 * 4. the hunters' rounds over all of it (animals/prowlRounds.ts), and every animal where its night begins;
 * 5. its face (nightFace.ts): no screen, your own hands and the revolver, voices, the printed map of this ground, the look of horror.
 *
 * Undo: not called; nothing else sets `BreachLevel.heights`, and every rule that reads it is as it was without.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { LandLevel } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { flatKept, landColliders, landOf } from '../land/lay.ts'
import { fnv1a } from '../save.ts'
import { IGNORING } from './animals/step.ts'
import { withAid } from './aid.ts'
import { startMinds } from './animals/prowl.ts'
import { prowlLevelOf } from './animals/prowlRounds.ts'
import { startCables } from './ride.ts'
import { startCoasters } from './train.ts'
import { spawnActors, startHeadline } from './animals/spawn.ts'
import { withBodies } from './bodies.ts'
import { landOpened, NOTHING_OPENED, toOpen, type Opened } from './opened.ts'
import { withHeights } from './heights.ts'
import { breachView } from '../view/firstPersonView.ts'
import type { MapSource } from '../../contract/paper.ts'
import type { EntityView } from '../../contract/view.ts'
import { atan2 } from '../geom/exactMath.ts'
import type { Spot, Vec2 } from '../geom/vec2.ts'
import { heartOf, housesOf, layHouses } from './houses.ts'
import { withWay } from './mapNight.ts'
import { townWall } from './townWall.ts'
import { withFace } from './nightFace.ts'
import { withStrays } from './strays.ts'
import { cableTops, withCableways } from './cableways.ts'
import { clearWalks, railTops, withCoasters } from './coasters.ts'
import { ownAbout, ownLamps, ownOpened, ownStands, topsOf, withOwnPieces } from './ownScenery.ts'

/** A thing of the rooms' above ground as its picture has it (view/roomView.ts draws it only near you), on flat ground yet. */
const standing = (asset: 'keeper.bed', at: Vec2, facing: number): EntityView => ({ key: `room:${asset}:${at.x},${at.z}`, asset, at: { x: at.x, y: 0, z: at.z }, facing, scale: 1, length: null, clip: null, clipTime: 0, tint: 'none' })

/** How many times a night is opened further. */
const OPENS = 6

/** The one night's ground with everything that stands on it, at its height: the map's night with its rooms, the heart's houses, the land, and what the player built for pleasure. */
function laidOut(act: BreachAct, heart: ReturnType<typeof heartOf>): { readonly roomed: BreachAct; readonly tall: BreachLevel } {
  const cleared = new Set<number>()
  let open: Opened = NOTHING_OPENED
  /** The night's own things and the land dug round them. */
  const dug = (): { readonly roomed: BreachAct; readonly housed: BreachLevel; readonly land: LandLevel | null } => {
    const begun: BreachAct = { ...act, level: { ...withOwnPieces(act.level, act.park, cleared), heights: true, ...(heart === null ? {} : { houses: housesOf(heart) }) } }
    const roomed = withWay(begun, 'map', { rooms: true })
    // The heart's houses, and the walk's bodies laid again round them.
    const round = heart === null ? roomed.level : withBodies(layHouses(roomed.level, heart), act.park, act.risk)
    const housed: BreachLevel = { ...round, geometry: { ...round.geometry, colliders: [...round.geometry.colliders, ...townWall(round, act.park)] } }
    const laid = landOf(housed, act.park, [...open.raised])
    return { roomed, housed, land: laid === null || housed.own === undefined ? laid : { ...laid, lamps: [...laid.lamps, ...ownLamps(housed)] } }
  }
  /** Everything stood on it, but what is opened. */
  const stood = ({ roomed, housed, land: whole }: ReturnType<typeof dug>): { readonly tall: BreachLevel; readonly traps: readonly Spot[] } => {
    const land = whole === null ? null : landOpened(whole, open)
    const kept = housed.geometry.colliders.filter((c) => !open.solids.has(c.id))
    const grounded: BreachLevel = { ...housed, ...(land === null ? {} : { land }), geometry: { ...housed.geometry, colliders: land === null ? kept : [...kept.filter((c) => flatKept(housed, land, c)), ...landColliders(housed, land)] } }
    // What the player built for pleasure (R287): at the heights it stands at, and torn open where it stood across the only way.
    const his = ownStands(grounded, act.park, open.own)
    // What the night's frame draws standing still beside its scenery, on flat ground yet: the stations and their boxes, the shelter, the airfield's radio, the town's gate.
    const frame = breachView(roomed, []).entities.filter((e) => /^(station:|building:strongpoint|way:(checkpoint|gate|radio|wreck)|lamp:station:)/.test(e.key))
    // And the lamp posts by the hatches.
    for (const h of (roomed.level.rooms ?? []).flatMap((r) => r.hatches)) if (h.bed !== undefined) frame.push(standing('keeper.bed', h.bed, atan2(h.at.x - h.bed.x, h.at.z - h.bed.z)))
    const { level: tall, traps } = ownOpened(clearWalks(withHeights(withCoasters(withCableways(his, act.park, [...topsOf(his), ...railTops(his, act.park), ...cableTops(act.park, his.cellWorldMetres)]), act.park), act.park, act.risk, frame)))
    return { tall, traps }
  }
  let ground = dug()
  let { tall, traps } = stood(ground)
  // What is dug has its steps and its ramp up out of it; where his things left no ground for them, those lie down and the night is dug again.
  for (const metres of [8, 15]) {
    const about = ownAbout(tall, traps, metres)
    if (about.length === 0) continue
    for (const id of about) cleared.add(id)
    ground = dug()
    ;({ tall, traps } = stood(ground))
  }
  // Whatever still shuts a place off or holds him is opened, and what that opens is asked again.
  for (let n = 0; n < OPENS; n++) {
    const more = toOpen(tall, act.park, act.risk, open)
    if (more === null) break
    const again = more.raised.size > open.raised.size
    open = more
    if (again) ground = dug()
    ;({ tall } = stood(ground))
  }
  const { roomed } = ground
  return { roomed, tall }
}

/** The ground alone of the one night on a cut, for the day to show (view/dayRelief.ts). */
export const landUnder = (act: BreachAct): LandLevel | undefined => laidOut(act, heartOf(act.level, act.park)).tall.land

/** `built`: the builder's park the night was cut from, for the names and coats on the printed map. `heart`: what of a ready-built heart stands (null: a night without, for the tools and tests). */
export function withOneNight(act: BreachAct, { built, heart = heartOf(act.level, act.park) }: { readonly built?: MapSource | undefined; readonly heart?: ReturnType<typeof heartOf> } = {}): BreachAct {
  const { roomed, tall } = laidOut(act, heart)
  // Those that got away by day are out in it too (R331), once the ground and the rounds of the rest are laid.
  const level: BreachLevel = withAid(withStrays({ ...tall, ...prowlLevelOf(tall, act.park) }, act.park))
  const actors = spawnActors(level)
  const fresh = { actors, attention: actors.map(() => IGNORING), headline: startHeadline(level) }
  const { breach: b } = roomed
  const breach: BreachState = { ...b, ...fresh, prowl: startMinds(level, b.tick)!, save: { ...b.save, snapshot: { ...b.save.snapshot, ...fresh } } }
  const cables = startCables(level, b.tick), coasters = startCoasters(level, b.tick)
  const night = withFace({ ...roomed, level, breach: { ...breach, ...(cables === undefined ? {} : { cables }), ...(coasters === undefined ? {} : { coasters }) } }, built)
  return { ...night, ground: fnv1a(JSON.stringify(night.level)) }
}
