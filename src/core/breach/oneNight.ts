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
import { flatKept, landColliders, landOf, openUnder, withoutRest } from '../land/lay.ts'
import { printOf } from '../save.ts'
import { IGNORING } from './animals/step.ts'
import { withAid } from './aid.ts'
import { biteStage } from './biteStage.ts'
import { outOf } from './outPlace.ts'
import { beginsAtTheDoor } from './outThere.ts'
import { opensWithShutters, seated, startShutters } from './shutters.ts'
import { startMinds } from './animals/prowl.ts'
import { withHerds } from './animals/herd.ts'
import { prowlAsOn, prowlLevelOf } from './animals/prowlRounds.ts'
import { startCables } from './ride.ts'
import { startCoasters } from './train.ts'
import { glassPens, startGlass, tunnelTops, withTunnels } from './tunnels.ts'
import { spawnActors, startHeadline } from './animals/spawn.ts'
import { withBodies } from './bodies.ts'
import { landOpened, NOTHING_OPENED, toOpen, type Opened } from './opened.ts'
import { withHeights } from './heights.ts'
import { frameOf } from '../view/firstPersonView.ts'
import type { MapSource } from '../../contract/paper.ts'
import type { EntityView } from '../../contract/view.ts'
import { atan2 } from '../geom/exactMath.ts'
import type { Spot, Vec2 } from '../geom/vec2.ts'
import { heartOf, housesOf, layHouses } from './houses.ts'
import { withWay } from './mapNight.ts'
import { townWall } from './townWall.ts'
import { withFace } from './nightFace.ts'
import { whoWalks } from './hisHunters.ts'
import { withRoamers } from './roamers.ts'
import { withStrays } from './strays.ts'
import type { Laying } from '../../contract/journey.ts'
import type { ZoneHatch } from '../../contract/room.ts'
import { gateName } from '../data/journey.ts'
import { byRoad } from '../journey/byRoad.ts'
import { darkened, deadOf, thrownDown, stocked } from '../journey/worse.ts'
import { cableTops, withCableways, withPostsOf } from './cableways.ts'
import { withLift } from './liftLine.ts'
import { LIFT } from '../data/chair.ts'
import type { OwnPost } from '../../contract/ownPark.ts'
import { withFreeSeats } from './seatWay.ts'
import { WAY_OF } from '../data/waysIn.ts'
import { clearOfTrains, clearWalks, railTops, withCoasters, withoutRocks } from './coasters.ts'
import { withBuilt } from './ownFolk.ts'
import { ownAbout, ownLamps, ownOpened, ownStands, topsOf, withOwnPieces } from './ownScenery.ts'
import { withDecks } from './decks.ts'
import { withStiles } from './stiles.ts'
import { withFinds } from '../journey/finds.ts'
import { withPassing } from '../journey/passing.ts'
import { withPathLamps } from '../journey/pathLamps.ts'
import { withTide } from '../journey/tide.ts'

/** A thing of the rooms' above ground as its picture has it (view/roomView.ts draws it only near you), on flat ground yet. */
const standing = (asset: 'keeper.bed', at: Vec2, facing: number): EntityView => ({ key: `room:${asset}:${at.x},${at.z}`, asset, at: { x: at.x, y: 0, z: at.z }, facing, scale: 1, length: null, clip: null, clipTime: 0, tint: 'none' })

/** How many times a night is opened further. */
const OPENS = 6

/** The map's night with its rooms over what he built, his things in `cleared` lying down: what the rest of the night is laid on. */
const roomsLaid = (act: BreachAct, heart: ReturnType<typeof heartOf>, cleared: ReadonlySet<number>, how?: Laying, struck: Opened['struck'] = NOTHING_OPENED.struck): BreachAct =>
  withWay({ ...act, level: { ...withOwnPieces(act.level, act.park, cleared), heights: true, ...(heart === null ? {} : { houses: housesOf(heart) }) } }, 'map',
    { rooms: true, struck, ...(how === undefined ? {} : { halls: how.halls, hall: how.hall, plan: how.plan, wears: how.wears, late: how.late, silence: how.silence }) })

/** No house at the airfield where he built none: its square is open ground. */
const withoutShelter = (level: BreachLevel): BreachLevel => ({
  ...level, noShelter: true, grid: level.grid.map((k, c) => (c === level.strongpoint ? 'open' : k)),
  geometry: { ...level.geometry, colliders: level.geometry.colliders.filter((c) => !c.id.startsWith('strongpoint')), safeZones: level.geometry.safeZones.filter((z) => z.kind !== 'strongpoint') },
})

/** R339, R341: an area he comes to by road has no chair of his; the later he comes the fewer of its lamps burn. */
function comeTo(all: BreachAct, how: Laying | undefined): BreachAct {
  const his = all.park.noShelter === true && all.level.byRoad !== true ? { ...all, level: withoutShelter(all.level) } : all
  return how === undefined ? his : { ...his, level: darkened(how.chair === true ? his.level : byRoad(his.level, all.park), how.late) }
}

/** The one night's ground with everything that stands on it, at its height: the map's night with its rooms, the heart's houses, the land, and what the player built for pleasure. */
function laidOut(act: BreachAct, heart: ReturnType<typeof heartOf>, how?: Laying): { readonly roomed: BreachAct; readonly tall: BreachLevel; /** The same without the last of his ways (LandWay.rest), where it has such. */ readonly bare?: () => BreachLevel } {
  // R341: his statues lie where he comes late.
  const cleared = new Set<number>((how?.late ?? 0) === 0 ? [] : thrownDown(act.park))
  let open: Opened = NOTHING_OPENED
  /** No bridge is down (land/place/harm.ts): with one down something was shut off, or held him. */
  let mended = false
  /** What he built, as it stands tonight: on the high land with the cable to its hall. */
  let park = act.park
  /** The night's own things, before anything is dug. */
  const built = (): { readonly roomed: BreachAct; readonly housed: BreachLevel; readonly frame: readonly EntityView[] } => {
    const lit = comeTo(roomsLaid(act, heart, cleared, how, open.struck), how)
    // R402: the high land's own way to its hall, hung from there to near its gate.
    park = how !== undefined && how.plan === undefined && WAY_OF[how.hall] === 'cable' ? withLift(lit.level, act.park, how.lift) : act.park
    const roomed = park === act.park ? lit : { ...lit, level: withPostsOf(lit.level, park) }
    // The heart's houses, and the walk's bodies laid again round them.
    const round = heart === null ? roomed.level : withBodies(layHouses(roomed.level, heart), park, act.risk)
    // Its gate stands in a wall, the town's on the landing alone and an area's on the journey (R339), whose gate leads to a road; 597: on the journey it stood free till 2026-12-27.
    const walled: BreachLevel = { ...round, geometry: { ...round.geometry, colliders: [...round.geometry.colliders, ...townWall(round, act.park, how?.silence === 'nobody')] } }
    // R446: where the man is eaten before the door, for the land to be laid round it.
    const housed: BreachLevel = how === undefined || (how.chair === true && how.opens !== undefined) ? { ...walled, opening: { ...walled.opening, out: outOf(walled) } } : walled
    // What the night's frame draws standing still beside its scenery, on flat ground yet: the stations and their boxes, the shelter, the airfield's radio, the town's gate.
    const frame = frameOf(roomed, []).entities.filter((e) => /^(station:|building:strongpoint|way:(checkpoint|gate|radio|wreck)|lamp:station:)/.test(e.key))
    // And the lamp posts by the hatches.
    for (const h of (roomed.level.rooms ?? []).flatMap((r) => r.hatches)) if (h.bed !== undefined) frame.push(standing('keeper.bed', h.bed, atan2(h.at.x - h.bed.x, h.at.z - h.bed.z)))
    return { roomed, housed, frame }
  }
  /** And the land dug round them. */
  const dug = (own: ReturnType<typeof built>): ReturnType<typeof built> & { readonly land: LandLevel } => {
    const { housed } = own
    const whole = landOf(housed, park, [...open.raised, ...glassPens(park).filter((p) => !open.raised.has(p))], mended, open.levelled, how?.laidBy)
    const laid = how === undefined ? whole : clearOfTrains(housed, park, openUnder(whole))
    // 446: the lamp he sees the bite under, from the tunnel's door, is one of the night's.
    const lamps = [...ownLamps(housed), ...(how === undefined || how.chair === true ? [{ at: housed.opening.out?.lamp.at ?? biteStage(housed).post.at, on: true, bite: true as const }] : [])]
    return { ...own, land: lamps.length === 0 ? laid : { ...laid, lamps: [...laid.lamps, ...lamps] } }
  }
  /** Everything stood on it, but what is opened. */
  const stood = ({ housed, frame, land: whole }: ReturnType<typeof dug>): { readonly tall: BreachLevel; readonly traps: readonly Spot[] } => {
    const land = landOpened(whole, open)
    const kept = housed.geometry.colliders.filter((c) => !open.solids.has(c.id))
    const grounded: BreachLevel = { ...housed, land, geometry: { ...housed.geometry, colliders: [...kept.filter((c) => flatKept(housed, land, c)), ...landColliders(housed, land)] } }
    // What the player built for pleasure (R287): at the heights it stands at, and torn open where it stood across the only way.
    const his = ownStands(grounded, park, open.own)
    const { level: tall, traps } = ownOpened(clearWalks(withDecks(withHeights(withTunnels(withCoasters(withCableways(his, park, [...topsOf(his), ...tunnelTops(his, park), ...railTops(his, park), ...cableTops(park, his.cellWorldMetres, his.grid)]), park), park), park, act.risk, frame), park)))
    return { tall, traps }
  }
  let ground = dug(built())
  let { tall, traps } = stood(ground)
  // What is dug has its steps and its ramp up out of it; where his things left no ground for them, those lie down and the night is dug again.
  for (const metres of [8, 15]) {
    const about = ownAbout(tall, traps, metres)
    if (about.length === 0) continue
    for (const id of about) cleared.add(id)
    ground = dug(built())
    ;({ tall, traps } = stood(ground))
  }
  // Whatever still shuts a place off or holds him is opened, and what that opens is asked again.
  for (let n = 0; n < OPENS; n++) {
    const more = toOpen(tall, park, act.risk, open)
    if (more === null) break
    if (!mended && ground.land?.harm?.some((h) => h.what === 'bridge') === true) {
      mended = true
      ground = dug(ground)
      ;({ tall } = stood(ground))
      continue
    }
    const hung = more.struck !== open.struck, again = more.raised.size > open.raised.size || more.levelled.size > open.levelled.size
    open = more
    if (hung) ground = dug(built())
    else if (again) ground = dug(ground)
    ;({ tall } = stood(ground))
  }
  const { roomed } = ground, bare = ground.land === undefined ? undefined : withoutRest(ground.land)
  return { roomed, tall: withFreeSeats(tall), ...(bare === undefined ? {} : { bare: () => withFreeSeats(stood({ ...ground, land: bare }).tall) }) }
}

/** The ground alone of the one night on a cut, for the day to show (view/dayRelief.ts), and on the high land the posts of its old cable (R402, liftLine.ts), where that is no line of his. */
export function groundUnder(cut: BreachAct, how?: Laying): { readonly land: LandLevel | undefined; readonly cable: readonly OwnPost[] | undefined } {
  const act = withoutRocks(cut), { tall } = laidOut(act, heartOf(act.level, act.park), how)
  return { land: tall.land, cable: tall.own?.lines?.find((l) => l.line.id === LIFT.id)?.line.posts }
}
export const landUnder = (cut: BreachAct, how?: Laying): LandLevel | undefined => groundUnder(cut, how).land
/** The hatches of a night on a cut and nothing else of it, for the day to show (areas/hatches.ts): they are chosen before any ground is dug. `stalled` false: a night in which none of his is brought to a stall. */
export function hatchesUnder(cut: BreachAct, how: Laying, stalled = true): readonly ZoneHatch[] {
  const act = withoutRocks(cut), heart = heartOf(act.level, act.park), as = stalled || !heart?.stalls ? heart : { ...heart, stalls: heart.stalls.map((s) => ({ ...s, who: 'sleepers' as const })) }
  return (roomsLaid(act, as, new Set(), how).level.rooms ?? []).flatMap((r) => r.hatches)
}

/** Whether a cable goes down to the hall of a high land on a cut (R402): for his map, which is printed before he comes there. It is hung before any ground is dug. */
export function cableUnder(cut: BreachAct, how: Laying): boolean {
  const act = withoutRocks(cut)
  return withLift(comeTo(roomsLaid(act, heartOf(act.level, act.park), new Set(), how), how).level, act.park, how.lift) !== act.park
}

/** `built`: the builder's park the night was cut from, for the names and coats on the printed map. `heart`: what of a ready-built heart stands (null: a night without, for the tools and tests). `how`: as a leg of the journey (R339). */
export function withOneNight(cut: BreachAct, { built, heart: given, how }: { readonly built?: MapSource | undefined; readonly heart?: ReturnType<typeof heartOf>; readonly how?: Laying | undefined } = {}): BreachAct {
  const act = withoutRocks(cut), heart = given === undefined ? heartOf(act.level, act.park) : given
  // 354: only an area's gate on the journey has its lit name.
  const { roomed, tall: laid, bare } = laidOut(act, heart, how), set = (of: BreachLevel): BreachLevel => { const over = how?.his === undefined || how.area === undefined ? of : whoWalks(of, how.his, how.area); return withTide(withBuilt(withFinds(how === undefined ? over : withStiles(over), how?.finds ?? []))) }, tall = set(laid)
  // Those that got away by day are out in it too (R331), once the ground and the rounds of the rest are laid; on the journey they are on its roads (R343).
  const walked: BreachLevel = withHerds(withRoamers({ ...tall, ...(bare === undefined ? prowlLevelOf(tall, act.park) : prowlAsOn(set(bare()), tall, act.park)) }, act.park), act.park)
  const level: BreachLevel = how === undefined ? withAid(withStrays(walked, act.park)) : { ...withAid(how.chair === true ? walked : stocked(walked, how.late)), onward: true, lie: deadOf(walked, how.late), way: { ...walked.way!, signs: (walked.way!.signs ?? []).map((s) => (s.place === 'town' ? { ...s, name: gateName('road') } : s)) } }
  const actors = spawnActors(level)
  const fresh = { actors, attention: actors.map(() => IGNORING), headline: startHeadline(level) }
  const { breach: begun } = roomed
  // R446: he sits at the desk, and the shutters are coming down.
  const b: BreachState = begun.opening === null || !opensWithShutters(level) ? begun : begun.opening.beat === 'map' ? { ...begun, opening: beginsAtTheDoor(begun.opening.sinceCut) } : { ...begun, opening: startShutters(), player: seated(level, begun.player), save: { ...begun.save, snapshot: { ...begun.save.snapshot, player: seated(level, begun.save.snapshot.player) } } }
  const breach: BreachState = { ...b, ...fresh, prowl: startMinds(level, b.tick)!, save: { ...b.save, snapshot: { ...b.save.snapshot, ...fresh } } }
  const cables = startCables(level, b.tick), coasters = startCoasters(level, b.tick), glass = startGlass(level)
  let night = withFace({ ...roomed, level, breach: { ...breach, ...(cables === undefined ? {} : { cables }), ...(coasters === undefined ? {} : { coasters }), ...(glass === undefined ? {} : { glass }) } }, built)
  // R446: nobody was taken in the room; he who was before the door does not answer.
  if (night.level.opening.out !== undefined) night = { ...night, level: { ...night.level, rollCall: night.level.rollCall.map((l) => l.replace(/, taken in the command center\.$/, ', no answer.')) } }
  const seen = how === undefined ? night :{ ...night, level: withPassing(withPathLamps(night.level), how.passing ?? []) }
  return { ...seen, ground: printOf(seen.level) }
}
