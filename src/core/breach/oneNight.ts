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
import { decodeSave } from '../save.ts'
import { IGNORING } from './animals/step.ts'
import { startMinds } from './animals/prowl.ts'
import { prowlLevelOf } from './animals/prowlRounds.ts'
import { startCables } from './ride.ts'
import { spawnActors, startHeadline } from './animals/spawn.ts'
import { withBodies } from './bodies.ts'
import { withHeights } from './heights.ts'
import type { MapSource } from '../../contract/paper.ts'
import type { Spot } from '../geom/vec2.ts'
import { heartOf, housesOf, layHouses } from './houses.ts'
import { withWay } from './mapNight.ts'
import { withFace } from './nightFace.ts'
import { withStrays } from './strays.ts'
import type { Laying } from '../../contract/journey.ts'
import type { LaidWith } from '../save.ts'
import { roadNight } from '../journey/road.ts'
import { GATE_NAMES } from '../data/journey.ts'
import { byRoad } from '../journey/byRoad.ts'
import { darkened, deadOf, thrownDown } from '../journey/worse.ts'
import { cableTops, withCableways } from './cableways.ts'
import { ownAbout, ownLamps, ownOpened, ownStands, topsOf, withOwnPieces } from './ownScenery.ts'

/** The one night's ground with everything that stands on it, at its height: the map's night with its rooms, the heart's houses, the land, and what the player built for pleasure. */
function laidOut(act: BreachAct, heart: ReturnType<typeof heartOf>, how?: Laying): { readonly roomed: BreachAct; readonly tall: BreachLevel } {
  // R341: his statues lie where he comes late.
  const cleared = new Set<number>((how?.late ?? 0) === 0 ? [] : thrownDown(act.park))
  const lay = (): { readonly roomed: BreachAct; readonly tall: BreachLevel; readonly traps: readonly Spot[] } => {
    const begun: BreachAct = { ...act, level: { ...withOwnPieces(act.level, act.park, cleared), heights: true, ...(heart === null ? {} : { houses: housesOf(heart) }) } }
    const all = withWay(begun, 'map', { rooms: true, ...(how === undefined ? {} : { halls: how.halls, late: how.late }) })
    // R339, R341: an area he comes to by road has no chair of his; the later he comes the fewer of its lamps burn.
    const roomed = how === undefined ? all : { ...all, level: darkened(how.chair === true ? all.level : byRoad(all.level, act.park), how.late) }
    // The heart's houses, and the walk's bodies laid again round them.
    const housed = heart === null ? roomed.level : withBodies(layHouses(roomed.level, heart), act.park, act.risk)
    const laid = landOf(housed, act.park)
    const land = laid === null || housed.own === undefined ? laid : { ...laid, lamps: [...laid.lamps, ...ownLamps(housed)] }
    const grounded: BreachLevel = land === null ? housed : { ...housed, land, geometry: { ...housed.geometry, colliders: [...housed.geometry.colliders.filter((c) => flatKept(housed, land, c)), ...landColliders(housed, land)] } }
    // What the player built for pleasure (R287): at the heights it stands at, and torn open where it stood across the only way.
    const his = ownStands(grounded)
    const { level: tall, traps } = ownOpened(withHeights(withCableways(his, act.park, [...topsOf(his), ...cableTops(act.park, his.cellWorldMetres)]), act.park, act.risk))
    return { roomed, tall, traps }
  }
  let { roomed, tall, traps } = lay()
  // What is dug has its steps and its ramp up out of it; where his things left no ground for them, those lie down and the night is dug again.
  for (const metres of [8, 15]) {
    const about = ownAbout(tall, traps, metres)
    if (about.length === 0) continue
    for (const id of about) cleared.add(id)
    ;({ roomed, tall, traps } = lay())
  }
  return { roomed, tall }
}

/** The ground alone of the one night on a cut, for the day to show (view/dayRelief.ts). */
export const landUnder = (act: BreachAct): LandLevel | undefined => laidOut(act, heartOf(act.level, act.park)).tall.land

/** `built`: the builder's park the night was cut from, for the names and coats on the printed map. `heart`: what of a ready-built heart stands (null: a night without, for the tools and tests). `how`: as a leg of the journey (R339). */
export function withOneNight(act: BreachAct, { built, heart = heartOf(act.level, act.park), how }: { readonly built?: MapSource | undefined; readonly heart?: ReturnType<typeof heartOf>; readonly how?: Laying | undefined } = {}): BreachAct {
  const { roomed, tall } = laidOut(act, heart, how)
  // Those that got away by day are out in it too (R331), once the ground and the rounds of the rest are laid; on the journey they are on its roads (R343).
  const walked: BreachLevel = { ...tall, ...prowlLevelOf(tall, act.park) }
  const level: BreachLevel = how === undefined ? withStrays(walked, act.park) : { ...walked, onward: true, lie: deadOf(walked, how.late), way: { ...walked.way!, signs: (walked.way!.signs ?? []).map((s) => (s.place === 'town' ? { ...s, name: GATE_NAMES.road } : s)) } }
  const actors = spawnActors(level)
  const fresh = { actors, attention: actors.map(() => IGNORING), headline: startHeadline(level) }
  const { breach: b } = roomed
  const breach: BreachState = { ...b, ...fresh, prowl: startMinds(level, b.tick)!, save: { ...b.save, snapshot: { ...b.save.snapshot, ...fresh } } }
  const cables = startCables(level, b.tick)
  return withFace({ ...roomed, level, breach: cables === undefined ? breach : { ...breach, cables }, laidOn: { level: act.level, ...(built === undefined ? {} : { built: { pens: built.pens, grounds: built.grounds, terrain: built.terrain, kind: Array.from(built.kind) } }), ...(how === undefined ? {} : { how }) } }, built)
}

/** A night whose save left out what was laid on it (`BreachAct.laidOn`): laid again on the level it has, its state as it was saved. */
export function oneNightAgain(saved: BreachAct, { built, how, road }: LaidWith): BreachAct {
  if (road !== undefined) return { ...roadNight(road, saved), breach: saved.breach, ...(saved.journey === undefined ? {} : { journey: saved.journey }) }
  const actors = spawnActors(saved.level)
  const cut: BreachAct = { ...saved, breach: { ...saved.breach, actors, attention: actors.map(() => IGNORING), headline: startHeadline(saved.level) } }
  return { ...withOneNight(cut, { built, how }), breach: saved.breach }
}

/** A night as `encodeSave` wrote it, laid again as it was left; null where this build cannot open it. */
export function nightLeft(text: string): BreachAct | null {
  const opened = decodeSave(text, oneNightAgain)
  return opened.ok && opened.game.act === 'breach' ? opened.game : null
}
