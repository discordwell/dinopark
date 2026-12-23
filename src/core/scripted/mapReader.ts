/**
 * Unit `scripted`, lane/way, 2026-12-19: how a scripted player finds its way under the map's night (R173; 08 sections 2
 * to 4) as a person must: it does not know where it stands or which way it faces, only what the map last told it. It
 * stands and holds the map up until the circle is as tight as it waits for (MAP_READERS), takes the circle's middle for
 * where it is and the fan's middle line for where it faces, walks a leg on that belief, and reads again: at a leg's end,
 * when an objective is new, when it is stuck, when it has not read for a while. Its goals are what the map shows: the
 * two rings, then the jobs' rings, the town's gate once it opens; racks only where it has seen them or (a profile that
 * clicks) where the map shows them.
 * Fights, racks and the rest are the bot's own (breachBot.ts); only its sense of place is the map's.
 */
import { fromGateFrame } from '../breach/gateLeave.ts'
import { TOWN_GATE } from '../data/mapNight.ts'
import { usableOf } from '../breach/usable.ts'
import type { BreachState, FirstPersonInput } from '../../contract/breach.ts'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { BreachProfile } from '../data/bot.ts'
import { BEARINGS, MAP_LIE, MAP_READERS, WAY_MEASURE, type MapReader } from '../data/mapNight.ts'
import { MAP, PLAYER } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, forward, sub, add, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld, cellOfWorld } from '../ids.ts'
import { drawnBearings } from '../breach/mapNight.ts'
import { wrapAngle } from '../breach/player.ts'
import { offLine } from '../journey/roadLine.ts'
import type { RoadLevel } from '../../contract/journey.ts'
import { costTo, inSight } from './feet.ts'

/** What the map-reading player holds in its head between ticks (BotMind.way). */
export interface WayMind {
  /** Where it believes it stands, less where it stands, as of its last reading (dead reckoning keeps it fixed). */
  readonly offset: Vec2
  /** The yaw it believes it faces, less the true yaw, as of its last reading. */
  readonly yawOff: number
  /** Metres walked since its last reading. */
  readonly walked: number
  /** Where it stood last tick (to count `walked`). */
  readonly last: Vec2
  /** The tick it began the reading it is in; -1 when not reading. */
  readonly readingSince: number
  /**
   * The reading it is in reads to the standing tightest (BEARINGS.tightestStanding), as long as that takes. R198 (ruling E,
   * 2026-12-20): the map shows the same error until it is looked at longer, so a second look as short as the first tells
   * it nothing new. 'stuck': walking on its last reading got it nowhere (stuck, or long without a reading); it ends knowing
   * where it stands. 'arrived': by its belief it stands at its goal and does not see it; it ends believing the map.
   */
  readonly readTight?: 'stuck' | 'arrived'
  /** The tick it last finished a reading; -1 before any. */
  readonly readAt: number
  /** The racks it knows: seen with its own eyes, or shown on the map by a click. */
  readonly racks: readonly SiteCell[]
  /** It has clicked for the points of interest (a profile that does, once). */
  readonly clicked: boolean
  /**
   * The tick it last had to lower its map before the reading was done: knocked down (R81; under the map's night, a hurt) or
   * let go on a growl (R183 (1)); -1 never. It tries again MapReader.knockedWaitSeconds after.
   */
  readonly knockedAt: number
  /** It has pressed the radio. */
  readonly radioed: boolean
  /** The job it chose to walk to; it keeps to it until its ring is crossed, as a person keeps to the way it chose. */
  readonly aim?: SiteCell
}

export const freshWayMind = (b: BreachState): WayMind => ({ offset: { x: 0, z: 0 }, yawOff: 0, walked: 0, last: b.player.at, readingSince: -1, readAt: -1, knockedAt: -1, racks: [], clicked: false, radioed: false })

/** The state as the player believes it: where it is and which way it faces, by its last reading. For walking only. */
export function believed(b: BreachState, mind: WayMind | undefined): BreachState {
  if (mind === undefined) return b
  return { ...b, player: { ...b.player, at: add(b.player.at, mind.offset), yaw: wrapAngle(b.player.yaw + mind.yawOff) } }
}

/** The reader a profile is (MAP_READERS; a profile it does not name reads as the skilled one). */
export const readerOf = (profile: BreachProfile): MapReader => (MAP_READERS as Readonly<Record<string, MapReader>>)[profile] ?? MAP_READERS.skilled

/** The goal under the map's night, from the map alone, as the player believes it stands: a point, its cell, and why. */
export interface WayGoal {
  readonly at: Vec2
  readonly cell: SiteCell
  readonly why: 'relay' | 'gate' | 'look'
}

/** Which arm he is for: the road's seed gives his taste, and once he is well down one, that one. */
export function armFor(road: RoadLevel, at: Vec2): number {
  const taste = road.spec.seed % road.lines.length
  if (road.fork === null) return 0
  const all = road.lines.map((l) => offLine(l, at)), fork = offLine(road.lines[0]!, road.fork).along
  const best = all.reduce((k, o, i) => (o.d < all[k]!.d - 0.01 ? i : k), 0)
  return all[best]!.along > fork + 20 && all.every((o, i) => i === best || o.d > all[best]!.d + 6) ? best : taste
}

/** Walking cost from where it believes it stands to `to`. */
const costFor = (level: BreachLevel, b: BreachState, from: Vec2, to: Vec2): number => costTo(level, b, from, to, 1)

/**
 * What the map says to go to: the town's gate once it is open; the nearest job ringed and not crossed once the
 * lockdown's moment has come; before it, the nearer of the two rings not yet crossed (the airstrip by its radio). Null:
 * nothing to walk to now (at the airstrip, waiting for the moment).
 */
export function wayGoal(level: BreachLevel, b: BreachState, mind: WayMind | undefined): WayGoal | null {
  const night = b.mapNight
  const way = level.way
  if (night === undefined || way === undefined) return null
  const from = believed(b, mind).player.at
  // R339: on a road, the end of the arm it is for (driverBot.ts); and through its gate.
  const end = level.road?.ends[armFor(level.road, from) + 1]
  if (end !== undefined && end.to !== 'town') return { at: { x: end.at.x - forward(end.yaw).x * 3, z: end.at.z - forward(end.yaw).z * 3 }, cell: cellOfWorld(end.at, level.cellWorldMetres)!, why: 'gate' }
  if (night.gateOpens !== undefined) {
    // R335: out is over its line, not before it.
    const over = b.hands !== undefined && distance(from, way.town.at) < 5 ? fromGateFrame(way, 0, TOWN_GATE.comes.line - 0.15) : way.town.at
    return { at: over, cell: way.town.cell, why: 'gate' }
  }
  if (night.gateUnlocked !== undefined) return { at: way.town.at, cell: way.town.cell, why: 'gate' }
  if (night.lockdown !== undefined) {
    let best: { goal: WayGoal; cost: number } | null = null
    for (const r of night.rings) {
      if (r.kind !== 'job' || r.crossed || r.job === undefined) continue
      const relay = level.relays.find((x) => x.id === r.job)
      if (relay === undefined) continue
      // Walking to two jobs alike far, a step toward one makes the other the nearer: it keeps the one it chose.
      const cost = relay.cell === mind?.aim ? -1 : costFor(level, b, from, relay.box)
      if (best === null || cost < best.cost) best = { goal: { at: relay.box, cell: relay.cell, why: 'relay' }, cost }
    }
    return best?.goal ?? { at: way.town.at, cell: way.town.cell, why: 'gate' }
  }
  const airfield = night.rings.find((r) => r.kind === 'airfield')
  const options: WayGoal[] = [
    ...(airfield !== undefined && !airfield.crossed ? [{ at: way.airfield.radio, cell: level.strongpointStep, why: 'look' as const }] : []),
    ...(night.gateFound === undefined ? [{ at: way.town.at, cell: way.town.cell, why: 'gate' as const }] : []),
  ]
  if (options.length === 0) return null
  return options.reduce((a, g) => (costFor(level, b, from, g.at) < costFor(level, b, from, a.at) ? g : a))
}

/**
 * R182 (1), R183 (1): the tick of the newest growl (`tell`) given at you by anything still coming within earshot (an
 * actor's or the big one's `toldAt`, within MAP.warningLowersMetres: R81's "near you"), or null with none. A growl is a
 * sound: it is heard behind you as well as in front.
 */
export function growlAt(b: Pick<BreachState, 'actors' | 'headline' | 'player'>): number | null {
  const near = (p: Vec2): boolean => distance(p, b.player.at) <= MAP.warningLowersMetres
  let at: number | null = b.headline.toldAt === undefined || !near(b.headline.at) ? null : (b.headline.toldAt as number)
  for (const a of b.actors) if (a.toldAt !== undefined && a.mode !== 'dead' && near(a.at) && (at === null || (a.toldAt as number) > at)) at = a.toldAt as number
  return at
}

/**
 * R183 (1): a reader holding the map since tick `since` lets go `reactionSeconds` after a growl it heard since then (a
 * first-timer late). A growl heard before it raised the map it raised it into knowingly.
 */
export const letsGoOnGrowl = (b: Pick<BreachState, 'actors' | 'headline' | 'tick' | 'player'>, reactionSeconds: number, since: number): boolean => {
  const at = growlAt(b)
  return at !== null && at >= since && (b.tick as number) - at >= Math.round(reactionSeconds * TICK_HZ)
}

/** The racks with rounds a person standing here sees: within MAP_LIE.findMetres, nothing walled between. */
function racksInSight(level: BreachLevel, b: BreachState): SiteCell[] {
  if (b.player.underground !== null) return []
  const m = level.cellWorldMetres
  return level.stations.filter((s) => s.rounds > 0).map((s) => s.cell).filter((c) => {
    const at = cellCentreWorld(c, m)
    return distance(at, b.player.at) <= MAP_LIE.findMetres && inSight(level, b, { at })
  })
}

/**
 * One tick of the map-reading player's sense of place. Returns the input to give now when it is reading (the map up,
 * standing; a click for the points of interest once), or null to let the bot act on its belief; and its mind after.
 * `threat`: something it must answer now (it lowers the map; the reading waits). `reactionSeconds`: the profile's own
 * (BREACH_PROFILES, as learned), how long after a growl it lets go of the map (R183 (1)).
 */
export function mapReading(act: BreachAct, profile: BreachProfile, given: WayMind | undefined, threat: boolean, reactionSeconds = 0): { readonly input: FirstPersonInput | null; readonly mind: WayMind } {
  const { level, breach: b } = act
  const night = b.mapNight
  let mind = given ?? freshWayMind(b)
  if (night === undefined || night.armedAt === undefined || b.player.underground !== null) return { input: null, mind }
  const r = readerOf(profile)
  const tick = b.tick as number
  const seen = racksInSight(level, b).filter((c) => !mind.racks.includes(c))
  mind = { ...mind, walked: mind.walked + distance(mind.last, b.player.at), last: b.player.at, racks: seen.length > 0 ? [...mind.racks, ...seen] : mind.racks }
  const up = b.map !== null && b.map.raisedSeconds > 0
  const circle = b.map?.circle ?? null
  if (mind.readingSince >= 0) {
    if (threat) return { input: null, mind }
    // R81: knocked down, the map stays down until the key is let go: it lets go, and tries again in a while. R183 (1):
    // under the map's night a growl is the warning, and it lets go of the map itself once it has heard it.
    if (b.map?.knocked === true || letsGoOnGrowl(b, reactionSeconds, mind.readingSince)) return { input: null, mind: { ...mind, readingSince: -1, knockedAt: tick } }
    const tight = mind.readTight !== undefined
    const readTo = tight ? BEARINGS.tightestStanding.circleMetres : r.readToMetres
    const long = tick - mind.readingSince >= Math.round((tight ? WAY_MEASURE.forkSeconds : r.readMostSeconds) * TICK_HZ)
    if (up && circle !== null && (circle.radiusMetres <= readTo + 1e-9 || (long && circle.radiusMetres <= r.lostMetres + 1e-9))) {
      const drawn = drawnBearings(night.bearings, b.player.at, b.player.yaw)
      // A tight reading begun because walking got it nowhere ends with it knowing where it stands: what stopped it is in
      // front of it, as a goal within MapReader.seesGoalMetres is walked to by eye. Before R198 a fresh error at each
      // reading moved it off a wall by chance; with the error carried, a belief a metre or two across a wall held it there
      // for the rest of the night (tools/play/batch.ts: 11 of 30 first-timer nights did not end).
      const offset = mind.readTight === 'stuck' ? { x: 0, z: 0 } : sub(circle.at, b.player.at)
      const yawOff = wrapAngle(drawn.yaw - b.player.yaw)
      if (r.clicksPoints && !mind.clicked) {
        const shown = level.stations.filter((s) => s.rounds > 0).map((s) => s.cell)
        return { input: { ...IDLE_INPUT, map: true, fire: true }, mind: { ...mind, clicked: true, racks: [...new Set([...mind.racks, ...shown])] } }
      }
      const { readTight: _t, ...done } = mind
      return { input: null, mind: { ...done, offset, yawOff, walked: 0, readingSince: -1, readAt: tick } }
    }
    return { input: { ...IDLE_INPUT, map: true }, mind }
  }
  const objectiveNew = night.readAt === undefined || night.readAt < night.newAt
  const stuck = (b.player.stoppedMetres ?? 0) >= r.stuckMetres
  const long = mind.readAt >= 0 && tick - mind.readAt >= Math.round(r.readEverySeconds * TICK_HZ)
  const due = mind.readAt < 0 || mind.walked >= r.legMetres || objectiveNew || stuck || long
  const waiting = mind.knockedAt >= 0 && tick - mind.knockedAt < Math.round(r.knockedWaitSeconds * TICK_HZ)
  // It does not raise the map into a growl just heard (MapReader.knockedWaitSeconds): one that stands longer (the big one
  // striking from where it cannot land) it reads through, as a person does who has waited and nothing came.
  const growl = growlAt(b)
  const fresh = growl !== null && tick - growl < Math.round(r.knockedWaitSeconds * TICK_HZ)
  // R198: a reading begun because walking got it nowhere, or at a goal it does not see where the map put it, reads to the
  // tightest (WayMind.readTight).
  const nowhere = !objectiveNew && mind.readAt >= 0 && mind.walked < r.legMetres && (stuck || long)
  const goal = wayGoal(level, b, mind)
  const arrived = !objectiveNew && goal !== null && mind.readAt >= 0 && mind.walked >= r.stuckMetres && distance(believed(b, mind).player.at, goal.at) <= r.seesGoalMetres / 2 &&
    !(distance(b.player.at, goal.at) <= r.seesGoalMetres && inSight(level, b, goal))
  const tightFor = nowhere ? { readTight: 'stuck' as const } : arrived ? { readTight: 'arrived' as const } : {}
  if ((due || arrived) && !threat && !waiting && !fresh) return { input: { ...IDLE_INPUT, map: true }, mind: { ...mind, readingSince: tick, ...tightFor } }
  return { input: null, mind }
}

/** R178 (1): at the airstrip's radio, a player that has not tried it presses use once. */
export function radioPress(level: BreachLevel, b: BreachState, mind: WayMind | undefined): boolean {
  const way = level.way
  if (way === undefined || mind === undefined || mind.radioed || b.mapNight?.wrecksFound === undefined) return false
  // lane/no-screen (R237): with its own hands, once its hand is out to it.
  return b.hands === undefined ? distance(b.player.at, way.airfield.radio) <= PLAYER.useRangeMetres : usableOf(level, b)?.kind === 'radio'
}
