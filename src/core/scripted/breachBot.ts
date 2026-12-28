/**
 * Unit `scripted`. A first-person player for the breach: follows the level's tour over the nav
 * grid, fights packs with the rifle, refills at stations, holds use
 * at relays, fetches members waiting at stations, and takes the strongpoint's choice.
 */
import { IDLE_INPUT, type Actor, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import { aidAt, doorOpen, doorRelaysOf, hornsWhenOn, rackAt, rackInReach, refugeDark, relayInReach } from '../breach/power.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { ActorId, PackId, RelayId, SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { levelNav } from '../../level/geometry.ts'
import { AMMO, COMPANION, FLARE, HOLDS, JOB, PLAYER } from '../data/breach.ts'
import { BIG_ONE, HUNTER_SIGHT, REACH, RELAY_SEARCH, SMALL, STRIKE_WARNING, TRUCE } from '../data/animals.ts'
import { huntsBySight, litAt } from '../breach/sight.ts'
import { SPECIES } from '../data/species.ts'
import { BOT, BREACH_PROFILES, SCREEN_PLAYER, SCREEN_PROFILES, type BreachProfile, type WoundedShot } from '../data/bot.ts'
import { SITE, TICK_HZ } from '../data/scale.ts'
import { cellCentreWorld, cellOfWorld } from '../ids.ts'
import type { NavGrid } from '../geom/nav.ts'
import { distance, forward, sub, type Vec2 } from '../geom/vec2.ts'
import { middleOf } from '../breach/nightBody.ts'
import { spineOf } from '../breach/shot.ts'
import { drawnActor } from '../view/firstPersonView.ts'
import { yourEye } from '../ground/sight.ts'
import { rackRoom } from '../breach/hands.ts'
import { bigOneBody } from '../breach/animals/spawn.ts'
import { penCells } from '../park/footprint.ts'
import { createRng } from '../rng.ts'
import { OPENING, OPENING_PLAN } from '../data/opening.ts'
import { GRAB_AT, openingPoint, planPoint } from '../breach/opening.ts'
import { sinceOver } from '../breach/outThere.ts'
import { TEARS } from '../data/openingNight.ts'
import { FRESH_EYE, look, type EyeGoal, type ScreenEye } from './screenEye.ts'
import { costTo, inSight, onward, openAhead, takenFor } from './feet.ts'
import { leadOf } from '../breach/lead.ts'
import { believed, mapReading, radioPress, readerOf, wayGoal, type WayMind } from './mapReader.ts'
import { roomsStep, type RoomsMind, type RoomsStep, type WayIn } from './roomsBot.ts'
import * as exact from '../geom/exactMath.ts'
import { usableOf } from '../breach/usable.ts'
import { errandOf, HANDS_BOT, leverStand, pressAt, straightTo, withHands } from './ownHandsBot.ts'
import { ARM } from '../data/ownHands.ts'
import { walksOn } from './walksOn.ts'

// ---------------------------------------------------------------- the way, and what a person walks round

/**
 * Round eight (04 section 7: "no stretch of the walk is more than about 90 seconds from a refuge"):
 * seconds at a walk from `from` to the nearest of `goals` over the nav grid, slow ground counted at
 * its slowness (offWalkCost 1); Infinity when none is joined.
 */
export function walkSecondsTo(level: BreachLevel, from: Vec2, goals: readonly Vec2[]): number {
  return Math.min(...goals.map((g) => costTo(level, { player: { at: from } }, from, g, 1))) * (levelNav(level).cellSize / PLAYER.walk)
}

/**
 * The site cells round each loose large animal near you, or near `ahead`, that would reach you there (a tail swings
 * within 1 cell, r70 and table 3.5): a person who sees one walks round it.
 */
function largeAnimalCells(level: BreachLevel, b: BreachState, ahead: Vec2): SiteCell[] {
  const m = level.cellWorldMetres
  const out = new Set<SiteCell>()
  for (const a of b.actors) {
    if (a.pack !== null || a.mode === 'dead' || !(a.kind in SPECIES)) continue
    if (level.animals.some((x) => x.pen === a.pen && x.state !== 'loose')) continue
    const kind = SPECIES[a.kind as keyof typeof SPECIES].breach.role.kind
    if (kind !== 'large' && kind !== 'gentle') continue
    if (Math.min(distance(a.at, b.player.at), distance(a.at, ahead)) > BOT.largeAvoidCells * m) continue
    const c = cellOfWorld(a.at, m)
    if (c === null) continue
    const x = c % SITE.width
    const y = Math.floor(c / SITE.width)
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx
        const ny = y + dy
        if (nx >= 0 && ny >= 0 && nx < SITE.width && ny < SITE.height) out.add((ny * SITE.width + nx) as SiteCell)
      }
    }
  }
  return [...out].sort((p, q) => p - q)
}


// ---------------------------------------------------------------- the bot

const yawTo = (from: Vec2, to: Vec2): number => exact.atan2(-(to.x - from.x), -(to.z - from.z))

/** Close enough to hold use at the relay: well inside the use range, or in the rules' own reach of it (R87: the box in front). */
function atBox(level: BreachLevel, b: BreachState, cell: SiteCell, box: Vec2): boolean {
  // lane/no-screen (R237): with its own hands, only with its hand on the bar.
  if (b.hands !== undefined) return relayInReach(level, b)?.cell === cell
  return distance(b.player.at, box) <= PLAYER.useRangeMetres * BOT.useRangeShare || relayInReach(level, b)?.cell === cell
}

/** R87: hold use facing the box, which must be in front of you to be in reach. */
function holdUse(b: BreachState, box: Vec2): FirstPersonInput {
  return { ...IDLE_INPUT, use: true, yawDelta: turn(b.player.yaw, yawTo(b.player.at, box)) }
}

function turn(from: number, to: number): number {
  const t = 2 * Math.PI
  const d = (((to - from) % t) + t) % t
  return d > Math.PI ? d - t : d
}

const FODDER_HOSTILE: ReadonlySet<Actor['mode']> = new Set(['alert', 'stalk', 'crouch', 'leap'])

/** Fodder coming at you: hostile and on its way. A warned one (R55, R59) shadows you and hisses but has not come yet. */
const comes = (b: BreachState, a: Actor): boolean => FODDER_HOSTILE.has(a.mode) && b.attention[a.id]?.state !== 'warning'

type Profile = { readonly [K in keyof (typeof BREACH_PROFILES)['skilled']]: (typeof BREACH_PROFILES)['skilled'][K] extends boolean ? boolean : (typeof BREACH_PROFILES)['skilled'][K] extends WoundedShot ? WoundedShot : number }

/** R27: a profile after `deaths` deaths, its reaction and aim that much nearer the skilled profile's. */
export function learned(profile: BreachProfile, deaths: number): Profile {
  const p = BREACH_PROFILES[profile]
  const k = Math.min(1, deaths * p.learnPerDeath)
  if (k === 0) return p
  const s = BREACH_PROFILES.skilled
  return { ...p, reactionSeconds: p.reactionSeconds + (s.reactionSeconds - p.reactionSeconds) * k, hitShare: p.hitShare + (s.hitShare - p.hitShare) * k }
}

/** home/rooms: a pen is known by its fence and the lamp over its bed from this far, where a box in the open was found by its sign. [guess] */
const PEN_SEEN_METRES = 28

type Goal = { readonly at: Vec2; readonly why: 'relay' | 'station' | 'strongpoint' | 'gate' | 'tunnel' | 'look'; readonly cell: SiteCell }

/**
 * R27: what a profile remembers between ticks, as a person would: when it stopped to read the map,
 * since when it has seen the threat in front of it, and what it saw last tick, so it knows when it
 * reached a waypoint and when a fight is over. Kept by the runner, never in the game's state.
 */
export interface BotMind {
  /** How many seconds' walk he goes out of his way to a first-aid box once he is hurt, where that is not as his profile has it (BOT.mendWithinSeconds). */
  readonly cares?: number
  /** It stands reading the map until this tick. */
  readonly pauseUntil: number
  /** The tick it first saw the threat it now faces, or -1 with none. */
  readonly threatSince: number
  readonly relaysOn: number
  readonly inside: SiteCell | null
  /** The tunnel end it went down at, while underground: it walks through to the other. */
  readonly downAt: SiteCell | null
  /** The tick its rifle ran dry, or -1 while it has rounds. */
  readonly emptySince: number
  /** It has fired at the threat it now faces. */
  readonly fought: boolean
  /** R62: the packs of small ones it has stopped to look at. */
  readonly gawked: readonly PackId[]
  /** R62: something has warned it (R108: by sight, since no companion clock runs): it stops gawking. */
  readonly hissed: boolean
  /** Round eight: the screen-only player's eye (screenEye.ts); the other profiles leave it fresh. */
  readonly eye: ScreenEye
  /** R154: the tick it last fired, or -1 (a profile with `settleSeconds` fires no sooner again). */
  readonly firedAt: number
  /** Round eighteen: with `lookSeconds`, the animals it saw at its last look, and that look's tick. */
  readonly seen?: { readonly at: number; readonly actors: readonly ActorId[] }
  /**
   * Round nineteen, step 6 (round eighteen's finding: the first-timer's look swung 180 degrees every tick between two
   * stalkers 8 to 10 m off, a standoff of minutes): the animal it shot at last tick; it stays on it while it comes as
   * near as any other of the same kind of threat.
   */
  readonly aim?: ActorId
  /**
   * Round twenty-two (R172 (3)): the rack it turned aside for on its way (`rackOnTheWay`); it keeps to it till it is in
   * or the rack is empty, as a person who chose it does (found: careful 5's skilled player, between two racks on its way
   * whose turn-asides measured 13.1 and 13.5 m by turns as it stepped, turned each tick and stood at one spot for 55 minutes).
   */
  readonly rackFor?: SiteCell
  /** lane/way: under the map's night, its sense of place from its last reading of the map (mapReader.ts). Absent otherwise. */
  readonly way?: WayMind
  /** home/rooms: in the night of rooms, the zone it is about, and how it goes in where a zone has that way (`waysIn`; absent, whichever costs it least). */
  readonly rooms?: RoomsMind
  readonly waysIn?: WayIn
  /** On ground with heights, the place it goes to that it last had in view, and when. */
  readonly saw?: { readonly cell: SiteCell; readonly at: number }
  /** lane/no-screen: what its hands went to and since when, and what they gave up (ownHandsBot.ts). Absent: nothing. */
  readonly errand?: { readonly key: string; readonly since: number }
  readonly shunned?: readonly string[]
  /** The one night: where it last got anywhere, and since when; and, once it has seen it is going nowhere, the way it walks and until when (`unstuck`). */
  readonly still?: { readonly at: Vec2; readonly since: number; readonly go?: { readonly yaw: number; readonly until: number } }
}

export const FRESH_MIND: BotMind = { pauseUntil: -1, threatSince: -1, relaysOn: 0, inside: null, downAt: null, emptySince: -1, fought: false, gawked: [], hissed: false, eye: FRESH_EYE, firedAt: -1 }
/**
 * The mind of a caller that keeps none (`nextBreachInput`): underground it goes on the way it faces.
 * Found by the save test on economy's twist-aware park (seed 20261217): taking the cell it stood in as
 * where it went down, the stateless player turned round at a cell edge in a keeper tunnel every tick.
 */
const NO_MEMORY: BotMind = { ...FRESH_MIND }

const ticksOf = (seconds: number): number => Math.round(seconds * TICK_HZ)

/**
 * Where to walk next on the way to `goal`, over the nav grid, or through an open keeper tunnel
 * (r73) when going under is shorter: walk to its end, then hold use there to go down.
 */
function walkTo(level: BreachLevel, b: BreachState, goal: Goal, sprint: boolean, p: Profile, avoid: readonly SiteCell[] = [], tunnels = avoid.length === 0): FirstPersonInput {
  const via = tunnels && goal.why !== 'tunnel' ? tunnelRoute(level, b, goal.at, p, avoid) : null
  const to = via ?? goal
  if (to.why === 'tunnel' && cellOfWorld(b.player.at, level.cellWorldMetres) === to.cell) return { ...IDLE_INPUT, use: true }
  const here = cellOfWorld(b.player.at, level.cellWorldMetres)
  // Round eleven (follower seed 34 at round six: a first-timer turned on the spot for 48 minutes): an
  // animal near the player or near where the straight way leads next, so that stepping back out of
  // its reach does not drop it and turn the player into it again.
  const straight = onward(level, b, to.at, p.offWalkCost, avoid)
  const round = largeAnimalCells(level, b, straight.at).filter((c) => c !== to.cell && c !== here)
  const next = round.length === 0 ? straight : onward(level, b, to.at, p.offWalkCost, [...new Set([...avoid, ...round])].sort((x, y) => x - y))
  return { ...IDLE_INPUT, moveZ: 1, yawDelta: turn(b.player.yaw, yawTo(b.player.at, next.at)), ...(next.low ? { crouch: true } : { sprint: sprint || p.sprintsEverywhere }) }
}

/** The ends of the open keeper tunnels, each with the other end and the tunnel's length in metres. */
function tunnelEnds(level: BreachLevel): { readonly from: SiteCell; readonly to: SiteCell; readonly metres: number }[] {
  return level.tunnels
    .filter((t) => t.open)
    .flatMap((t) => {
      const metres = t.lengthCells * level.cellWorldMetres
      return [{ from: t.labDoor, to: t.hatch, metres }, { from: t.hatch, to: t.labDoor, metres }]
    })
}

/** The tunnel end to make for when going under saves at least a cell's walk to `goal`, or null. */
function tunnelRoute(level: BreachLevel, b: BreachState, goal: Vec2, p: Profile, avoid: readonly SiteCell[] = []): Goal | null {
  const m = level.cellWorldMetres
  let best: { goal: Goal; cost: number } | null = null
  for (const end of tunnelEnds(level)) {
    const at = cellCentreWorld(end.from, m)
    const cost = costTo(level, b, b.player.at, at, p.offWalkCost, avoid) + end.metres + costTo(level, b, cellCentreWorld(end.to, m), goal, p.offWalkCost, avoid)
    if (best === null || cost < best.cost) best = { goal: { at, why: 'tunnel', cell: end.from }, cost }
  }
  return best !== null && best.cost < costTo(level, b, b.player.at, goal, p.offWalkCost, avoid) - m ? best.goal : null
}

/**
 * Underground (r73): walk through to the end it did not go down at, and come up there. A caller with
 * no memory (`downAt` null) cannot know that end: it waits out a strike under ground and otherwise
 * comes up at the end nearer its goal, which does not change as it walks, so it never turns round.
 * Found in play: the end it faced turned it back up where it went down; the end it stood in turned it
 * round at a cell edge every tick (twist-aware seeds 2 and 20261217 on economy's parks).
 */
function underground(level: BreachLevel, b: BreachState, downAt: SiteCell | null, goal: Goal | null, p: Profile): FirstPersonInput {
  const t = level.tunnels.find((x) => x.pen === b.player.underground)
  if (!t) return { ...IDLE_INPUT, moveZ: 1 }
  const m = level.cellWorldMetres
  const [lab, hatch] = [cellCentreWorld(t.labDoor, m), cellCentreWorld(t.hatch, m)]
  let exit: Vec2
  if (downAt !== null) exit = downAt === t.labDoor ? hatch : lab
  else if (b.headline.phase === 'striking' || goal === null) return IDLE_INPUT
  else exit = costTo(level, b, hatch, goal.at, p.offWalkCost) <= costTo(level, b, lab, goal.at, p.offWalkCost) ? hatch : lab
  return { ...IDLE_INPUT, moveZ: 1, yawDelta: turn(b.player.yaw, yawTo(b.player.at, exit)) }
}

/** The nearest place out of a strike: a station, or the mouth of an open keeper tunnel (r91). */
function nearestRefuge(level: BreachLevel, b: BreachState, sites: readonly SiteCell[], p: Profile, tunnels: boolean, chaser: Vec2 | null = null): Goal | null {
  let best: { goal: Goal; cost: number } | null = null
  const m = level.cellWorldMetres
  const all: Goal[] = [
    ...sites.map((cell): Goal => ({ at: cellCentreWorld(cell, m), why: 'station', cell })),
    ...(tunnels ? tunnelEnds(level).map((e): Goal => ({ at: cellCentreWorld(e.from, m), why: 'tunnel', cell: e.from })) : []),
  ]
  // Run from a chaser to a refuge it is not nearer to than you, not past it (found in round five:
  // twist-aware seed 15's first-timer ran into the strike between it and its station 31 reloads running).
  const me = b.player.at
  const past = (g: Goal): boolean => {
    if (chaser === null || distance(me, chaser) >= distance(me, g.at)) return false
    const to = { x: g.at.x - me.x, z: g.at.z - me.z }
    const it = { x: chaser.x - me.x, z: chaser.z - me.z }
    const cos = (to.x * it.x + to.z * it.z) / Math.max(1e-9, exact.hypot2(to.x, to.z) * exact.hypot2(it.x, it.z))
    return cos > exact.cos(Math.PI / 4)
  }
  const ahead = all.filter((g) => !past(g))
  const goals = ahead.length > 0 ? ahead : all
  for (const goal of goals) {
    const cost = costTo(level, b, b.player.at, goal.at, p.offWalkCost)
    if (best === null || cost < best.cost) best = { goal, cost }
  }
  return best?.goal ?? null
}

/**
 * Round twenty-two (R172 (3)): of the racks, the one whose way through it to `goal` is shortest, if that way is no more
 * than `BOT.rackDetourMetres` longer than the way to `goal` alone.
 */
function rackOnTheWay(level: BreachLevel, b: BreachState, sites: readonly SiteCell[], goal: Goal, p: Profile): Goal | null {
  const m = level.cellWorldMetres
  const direct = costTo(level, b, b.player.at, goal.at, p.offWalkCost)
  let best: { goal: Goal; cost: number } | null = null
  for (const cell of sites) {
    const at = cellCentreWorld(cell, m)
    const cost = costTo(level, b, b.player.at, at, p.offWalkCost) + costTo(level, b, at, goal.at, p.offWalkCost)
    if (best === null || cost < best.cost) best = { goal: { at, why: 'station', cell }, cost }
  }
  return best !== null && best.cost - direct <= BOT.rackDetourMetres ? best.goal : null
}

/** R72: a compy or gallimimus, which no loud act turns on you. */
const small = (a: Actor): boolean => (SMALL.kinds as readonly string[]).includes(a.kind)

const packCell = (level: BreachLevel, actor: Actor): SiteCell | null => (actor.pack === null ? null : (level.packs.find((p) => p.id === actor.pack)?.cell ?? null))

/**
 * 05 rules 6 and 12: a pack guards a job when it is in the job's earshot, as its red lamp says (packsInEarshot):
 * the band's guard feeds beside the way, not on the job's cell. (Found in round fourteen: twist-aware seed 1's
 * cut on day 2 left the skilled player backing off its lab job's guard and coming back for 55 minutes,
 * as it took a pack off the job's cell for no guard of it.) A job whose horn calls nothing (the first, R101) has no
 * guard: with the rifle at the door the skilled player shot the door's pair in its first second, before it
 * had looked at the map, for a job that would never have called them (round fourteen).
 */
const guardsJob = (level: BreachLevel, actor: Actor, cell: SiteCell): boolean => {
  const job = level.relays.find((r) => r.cell === cell)
  return actor.pack !== null && job !== undefined && hornsWhenOn(job) && distance(actor.at, job.box) <= JOB.earshotMetres + 1e-9
}

/**
 * Rounds still needed to clear the packs feeding at a cell (r81), and (R54) every other pack a shot
 * there would wake: opening a relay's packs from range is loud, and the packs of a relay beside it
 * come too.
 */
function roundsAt(level: BreachLevel, b: BreachState, cell: SiteCell): number {
  const at = cellCentreWorld(cell, level.cellWorldMetres)
  const heard = (TRUCE.noise.shot.cells + BOT.openFireCells) * level.cellWorldMetres
  // By where each pack feeds, not where it stands this tick (round fifteen, R149's sprawling night 4: a raptor stalking
  // the first-timer stepped in and out of earshot of its job, so it turned for rounds and back each warning, 46 minutes).
  const home = (a: Actor): Vec2 => {
    const pack = level.packs.find((p) => p.id === a.pack)
    return pack === undefined ? a.at : (pack.at ?? cellCentreWorld(pack.cell, level.cellWorldMetres))
  }
  return b.actors
    .filter((a) => a.mode !== 'dead' && a.rounds > 0 && a.pack !== null && !small(a) && (packCell(level, a) === cell || distance(home(a), at) <= heard))
    .reduce((sum, a) => sum + a.rounds, 0)
}

/**
 * The tour's next goal: the first relay still off, in tour order; then the strongpoint. `stranded` (a dry rifle
 * and no rack left to fill it) passes over a job a pack guards for one nobody does, while the door's slack allows
 * (05 rule 7: K of M). Found in round fifteen: with the rounds counted to the raptors, wander seed 3's follower
 * missed its way dry and backed off the guard of its first job and stepped on again for 220 minutes.
 */
function tourGoal(level: BreachLevel, b: BreachState, stranded: boolean): Goal {
  // R90: the way out is open once the relays it needs are on.
  const strongpoint = { at: cellCentreWorld(level.strongpoint, level.cellWorldMetres), why: 'strongpoint', cell: level.strongpoint } as const
  if (doorOpen(level, b.relaysOn)) return strongpoint
  const needed = doorRelaysOf(level)
  const toursOrder = level.tour.waypoints.flatMap((w) => ('relay' in w ? [w.relay] : []))
  // Relays the way out needs that the tour does not list come last.
  const off = [...toursOrder, ...level.relays.map((r) => r.id).filter((id) => !toursOrder.includes(id))]
    .filter((id) => !b.relaysOn[id] && needed.includes(id))
    .flatMap((id) => level.relays.filter((r) => r.id === id))
  const guarded = (cell: SiteCell): boolean => b.actors.some((a) => a.mode === 'feeding' && a.rounds > 0 && !small(a) && guardsJob(level, a, cell))
  const relay = (stranded ? off.find((r) => !guarded(r.cell)) : undefined) ?? off[0]
  return relay ? { at: relay.box, why: 'relay', cell: relay.cell } : strongpoint
}

/** lane/way: the map's goal as the bot's Goal (null: nothing to walk to now). */
function mapGoal(level: BreachLevel, b: BreachState, way: WayMind | undefined): Goal | null {
  const g = wayGoal(level, b, way)
  return g === null ? null : { at: g.at, why: g.why, cell: g.cell }
}

/** lane/way: within its reader's seesGoalMetres of the goal with nothing walled between, it walks to it by eye, not by its belief. */
function sees(level: BreachLevel, b: BreachState, goal: Goal, profile: BreachProfile): boolean {
  return distance(b.player.at, goal.at) <= readerOf(profile).seesGoalMetres && inSight(level, b, goal)
}

/** Which animals the player knows of (R154: a profile that does not see behind it, `noticed`). */
type Knows = (a: Actor) => boolean
const ALL: Knows = () => true

/**
 * R154: a profile that does not see behind it knows of an animal only once it stands on the screen (`BOT.screenHalfDegrees`
 * either side of its look), comes within `BOT.hearMetres`, or has told where it is in the last `STRIKE_WARNING.tellSeconds`
 * (R139's tell, a sound placed where it is).
 */
function noticed(b: BreachState, a: Actor): boolean {
  const off = Math.abs(turn(b.player.yaw, yawTo(b.player.at, a.at)))
  if (off <= (BOT.screenHalfDegrees * Math.PI) / 180 || distance(a.at, b.player.at) <= BOT.hearMetres) return true
  return a.toldAt !== undefined && (b.tick as number) - (a.toldAt as number) <= STRIKE_WARNING.tellSeconds * TICK_HZ
}

/** Fodder coming at you within the rifle's reach (r81). */
function hostileNear(level: BreachLevel, b: BreachState, knows: Knows = ALL): boolean {
  const range = AMMO.rangeCells * level.cellWorldMetres
  return b.actors.some((a) => comes(b, a) && a.rounds > 0 && distance(a.at, b.player.at) <= range && knows(a))
}

/** Rounds it would take to drop the fodder coming at you within the rifle's reach (r81). */
function hostileRounds(level: BreachLevel, b: BreachState, knows: Knows = ALL): number {
  const range = AMMO.rangeCells * level.cellWorldMetres
  return b.actors.filter((a) => comes(b, a) && a.rounds > 0 && distance(a.at, b.player.at) <= range && knows(a)).reduce((sum, a) => sum + a.rounds, 0)
}

/**
 * The fodder to shoot now, most urgent first: leaping, crouching, stalking, alert, then (when the
 * profile shoots first) feeding in reach.
 */
function target(level: BreachLevel, b: BreachState, feeding: boolean, knows: Knows = ALL, keep?: ActorId, wounded: WoundedShot = 'asComes'): Actor | null {
  const range = AMMO.rangeCells * level.cellWorldMetres
  const reach = BOT.shootFeedingCells * level.cellWorldMetres
  const rank = (a: Actor): number => (a.mode === 'leap' ? 0 : a.mode === 'crouch' ? 1 : a.mode === 'stalk' ? 2 : a.mode === 'alert' ? 3 : 4)
  let best: { actor: Actor; rank: number; d: number } | null = null
  let kept: { actor: Actor; rank: number; d: number } | null = null
  for (const actor of b.actors) {
    if (actor.mode === 'dead' || actor.rounds <= 0) continue
    const d = distance(b.player.at, actor.at)
    const hostile = comes(b, actor)
    if (d > (hostile ? range : reach)) continue
    if (!hostile && !(feeding && actor.mode === 'feeding')) continue
    // lane/pack (R162): one that holds spares a wounded one unless it leaps.
    if (wounded === 'spare' && actor.damaged === true && actor.mode !== 'leap') continue
    if (!inSight(level, b, actor) || !knows(actor)) continue
    const r = rank(actor)
    if (best === null || r < best.rank || (r === best.rank && d < best.d)) best = { actor, rank: r, d }
    if (actor.id === keep) kept = { actor, rank: r, d }
  }
  // Round nineteen, step 6: it stays on the one it aims at while that one is as pressing and no more than BOT.keepAimMetres farther.
  if (kept !== null && best !== null && kept.rank <= best.rank && kept.d <= best.d + BOT.keepAimMetres) return kept.actor
  return best?.actor ?? null
}

/** lane/pack (R162): under the second fight, a wounded pack hunter limping away or following, in reach and in view, to finish. */
function limping(level: BreachLevel, b: BreachState, knows: Knows): Actor | null {
  const range = AMMO.rangeCells * level.cellWorldMetres
  const near = b.actors
    .filter((a) => a.mode !== 'dead' && a.damaged === true && (a.turned?.phase === 'run' || a.turned?.phase === 'keep') && distance(a.at, b.player.at) <= range && knows(a))
    .filter((a) => inSight(level, b, a))
    .sort((x, y) => distance(x.at, b.player.at) - distance(y.at, b.player.at))
  return near[0] ?? null
}

/**
 * Aim at an actor with the skill's error (table 3.8), and fire when the rifle is ready. A profile
 * that hits with only some of its rounds sends the rest wide (R27), drawn from the level's seed.
 */
function shoot(act: BreachAct, actor: Actor, skill: number, p: Profile = BREACH_PROFILES.skilled): FirstPersonInput {
  const b = act.breach
  const rng = createRng(act.level.seed)
  const error = (rng.fork(`aim:${b.tick}`).next() * 2 - 1) * BOT.aimErrorRadians * (1 - skill)
  const roll = rng.fork(`miss:${b.tick}`).next()
  const wide = roll < p.hitShare ? 0 : (roll < (1 + p.hitShare) / 2 ? 1 : -1) * p.missRadians
  // R135 (1): a round meets the body only where the sight is up and down too: the hand puts it on the body's middle, on the one night on the drawn one's.
  const eye = yourEye(act.level, b.player), spine = spineOf(actor)
  const middle = act.level.heights === undefined ? { ...actor.at, y: (spine.low + spine.high) / 2 } : middleOf(drawnActor(act.level, b, actor), eye)
  const yaw = yawTo(b.player.at, middle) + error + wide
  const pitch = exact.atan2(middle.y - eye.y, distance(b.player.at, middle))
  return { ...IDLE_INPUT, yawDelta: turn(b.player.yaw, yaw), pitchDelta: pitch - b.player.pitch, fire: b.player.cooldown === 0, ...(b.hands === undefined ? {} : { aim: true }) }
}

/**
 * A large animal charging down a line that passes within its reach of you (section 5: a charge runs
 * one straight line past where you stood), or null.
 */
function chargeAtYou(b: BreachState): Actor | null {
  return (
    b.actors.find((a) => {
      if (a.mode !== 'charge' || !(a.kind in SPECIES)) return false
      const role = SPECIES[a.kind as keyof typeof SPECIES].breach.role
      if (role.kind !== 'large' || role.attack !== 'charge') return false
      const line = forward(a.facing)
      const off = sub(b.player.at, a.at)
      const ahead = off.x * line.x + off.z * line.z
      const side = Math.abs(off.x * line.z - off.z * line.x)
      return ahead > 0 && side < REACH.largeMetres + PLAYER.radius + BOT.dodgeMarginMetres
    }) ?? null
  )
}

/** Sprint square off a charge's line, to the side you already stand on (the other when a wall is there). */
function sidestep(level: BreachLevel, b: BreachState, a: Actor): FirstPersonInput {
  const line = forward(a.facing)
  const off = sub(b.player.at, a.at)
  const cross = off.x * line.z - off.z * line.x
  const sides = cross >= 0 ? [{ x: line.z, z: -line.x }, { x: -line.z, z: line.x }] : [{ x: -line.z, z: line.x }, { x: line.z, z: -line.x }]
  const reach = REACH.largeMetres + PLAYER.radius + BOT.dodgeMarginMetres
  const open = sides.find((d) => openAhead(level, b, { x: b.player.at.x + d.x * reach, z: b.player.at.z + d.z * reach })) ?? sides[0]
  const to = { x: b.player.at.x + (open?.x ?? 0), z: b.player.at.z + (open?.z ?? 0) }
  return { ...IDLE_INPUT, moveZ: 1, sprint: true, yawDelta: turn(b.player.yaw, yawTo(b.player.at, to)) }
}

function nearLarge(level: BreachLevel, b: BreachState): Actor | null {
  return b.actors.find((a) => (a.mode === 'charge' || a.mode === 'swing') && distance(a.at, b.player.at) < BOT.largeNearCells * level.cellWorldMetres) ?? null
}

/** r93: the headline's gate, then hold use (R153: no flare into its pen; contain is not offered until the shell is built). */
function contain(act: BreachAct, p: Profile): FirstPersonInput {
  const { level, breach: b } = act
  const gateCell = level.ending.headlineGate
  const gate: Goal = { at: cellCentreWorld(gateCell, level.cellWorldMetres), why: 'gate', cell: gateCell }
  const pen = act.park.pens.find((x) => x.id === level.headline.pen)
  const cells = new Set(pen ? penCells(pen) : [])
  const away = distance(b.player.at, gate.at)
  const strongpoint: Goal = { at: cellCentreWorld(level.strongpoint, level.cellWorldMetres), why: 'strongpoint', cell: level.strongpoint }
  // r92: with nobody left to take the headline's blow, back to the strongpoint to choose again (found
  // in round five: thrill-seeker seed 59 lost its last member on the contain walk and was taken by the
  // gate on every reload for 200 minutes).
  if (b.withYou.length === 0) return walkTo(level, b, strongpoint, true, p)
  if (away > PLAYER.useRangeMetres * BOT.useRangeShare) {
    // Round the pen, not across it where the headline waits, and run the last cells (r93: it strikes within 3).
    const sprint = away <= (HOLDS.containStrikeCells + 1) * level.cellWorldMetres
    return walkTo(level, b, gate, sprint, p, [...cells].filter((c) => c !== gateCell))
  }
  return { ...IDLE_INPUT, use: true }
}

/**
 * R51: in the dome, stand until the claw has its man and the profile has reacted; then sprint for the
 * tunnel's mouth and down the tunnel, and hold use at the door. Outside, wait for the view; at the
 * map, walk to it and hold use. R446: it runs from the first blow on the shutters, and stands still while the man outside is eaten.
 */
function openingInput(level: BreachLevel, b: BreachState, p: Profile): FirstPersonInput {
  const o = b.opening
  if (o === null || o.beat === 'outside' || (o.out !== undefined && sinceOver(o.out) < 0)) return IDLE_INPUT
  if (o.beat === 'map') {
    const map = openingPoint(level, OPENING_PLAN.map)
    if (distance(b.player.at, map) <= OPENING.mapReachMetres * BOT.useRangeShare) return { ...IDLE_INPUT, use: true }
    return { ...IDLE_INPUT, moveZ: 1, yawDelta: turn(b.player.yaw, yawTo(b.player.at, map)) }
  }
  if (o.beat === 'door') return { ...IDLE_INPUT, use: true }
  if (o.sinceCut < (o.shutters === undefined ? GRAB_AT : TEARS.blows[0]) + p.reactionSeconds) return IDLE_INPUT
  const here = planPoint(level, b.player.at)
  const mouth = OPENING_PLAN.tunnel.lengthMetres
  const goal = here.v > mouth - 1 && Math.abs(here.u) > BOT.openingAxisMetres ? openingPoint(level, { u: 0, v: mouth }) : level.opening.door
  return { ...IDLE_INPUT, moveZ: 1, sprint: true, yawDelta: turn(b.player.yaw, yawTo(b.player.at, goal)) }
}

/** R51: one tick of a profile through the opening scene, for any caller that plays it (section 9's script, the proof's player). */
export function nextOpeningInput(act: BreachAct, profile: BreachProfile = 'skilled'): FirstPersonInput {
  const b = act.breach
  return openingInput(act.level, b, learned(profile, b.opening?.deaths ?? 0))
}

/**
 * One tick of a scripted step (playtest.ts): shoot fodder that comes at you, hold use within reach
 * of a relay, otherwise walk to the cell, sprinting while the headline strikes.
 */
export function towardCell(act: BreachAct, cell: SiteCell, why: 'relay' | 'station' | 'cell', skill: number): FirstPersonInput {
  const { level, breach: b } = act
  const p = BREACH_PROFILES.skilled
  const coming = b.rounds > 0 ? target(level, b, p.shootsFeeding) : null
  if (coming && comes(b, coming)) return shoot(act, coming, skill)
  // R95(a): a relay's box stands on its pad, in a corner of its cell.
  const at = why === 'relay' ? (level.relays.find((r) => r.cell === cell)?.box ?? cellCentreWorld(cell, level.cellWorldMetres)) : cellCentreWorld(cell, level.cellWorldMetres)
  // Section 9's beat 4: armed, the script fights the relay's pack from range before it holds use, as
  // the bots do (R87 leaves that choice to an armed player).
  const guard = why === 'relay' && b.rounds > 0 ? guardOf(level, b, cell) : null
  if (guard) return shoot(act, guard, skill)
  if (why === 'relay' && atBox(level, b, cell, at)) return holdUse(b, at)
  // Round nineteen (RACK): at the station's rack, it asks for the rounds.
  if (why === 'station' && rackInReach(level, b) === cell && rackAt(level, b, cell) > 0 && rackRoom(b) > 0) return b.useHeld ? IDLE_INPUT : { ...IDLE_INPUT, use: true }
  const striking = b.headline.phase === 'striking' && b.player.inside === null
  return walkTo(level, b, { at, why: why === 'cell' ? 'gate' : why, cell }, striking, p)
}

/**
 * One tick of the breach, and what the bot remembers for the next. Pure: the same state, profile
 * and mind give the same input (aim error and misses are drawn from the level's seed and the
 * tick). `skill` (0.3 to 0.7) sets aim and caution: a careful player refills sooner.
 * `atStrongpoint` is the choice it makes there when contain is offered (r92). The `skilled`
 * profile remembers only which tunnel end it went down at.
 */
/**
 * Round twenty-four (FLARE, behind FLARE.on): an animal growled at it this tick or the last, it has a flare and none
 * burns: it throws one where it looks, as it is. A person's aim is not drawn here (R189: no reaction or aiming from play).
 */
function flaring(b: BreachState, input: FirstPersonInput): FirstPersonInput {
  if (!FLARE.on || (b.flares ?? 0) === 0 || b.flare !== undefined || b.player.inside !== null || b.player.underground !== null) return input
  const tick = b.tick as number
  const growled = b.actors.some((a) => a.mode !== 'dead' && a.toldAt !== undefined && tick - (a.toldAt as number) <= 1) || (b.headline.toldAt !== undefined && tick - (b.headline.toldAt as number) <= 1)
  return growled ? { ...input, flare: true } : input
}

/**
 * On the one night, between two things it wants as much as each other it turned from one to the other each tick, and stood at one spot for a
 * quarter of an hour (built park 2: the hatch to its west, a rack to its east). As a person does who finds himself turning about, after some
 * seconds of it he takes one of them and walks.
 */
function unstuck({ level, breach: b }: BreachAct, was: BotMind['still'], step: { readonly input: FirstPersonInput; readonly mind: BotMind }): { readonly input: FirstPersonInput; readonly mind: BotMind } {
  if (level.heights === undefined) return step
  const tick = b.tick as number
  const { input } = step
  const walks = input.moveZ !== 0 && !input.fire && b.player.underground === null && b.opening === null
  const still = was === undefined || !walks || distance(b.player.at, was.at) > 1.5 ? { at: b.player.at, since: tick, ...(was?.go === undefined || !walks ? {} : { go: was.go }) } : was
  const go = still.go !== undefined && tick < still.go.until ? still.go : tick - still.since >= ticksOf(8) ? { yaw: b.player.yaw + input.yawDelta, until: tick + ticksOf(4) } : undefined
  const mind = { ...step.mind, still: { at: still.at, since: go !== undefined && go !== still.go ? tick : still.since, ...(go === undefined ? {} : { go }) } }
  return go === undefined || !walks ? { input, mind } : { input: { ...input, yawDelta: turn(b.player.yaw, go.yaw) }, mind }
}

/** One tick of the scripted player, as `thinks` has it, kept from turning on one spot (`unstuck`). */
export function nextBreachStep(act: BreachAct, skill: number, atStrongpoint: 'contain' | 'escape' = 'escape', profile: BreachProfile = 'skilled', mind: BotMind = NO_MEMORY): { readonly input: FirstPersonInput; readonly mind: BotMind } {
  const on = walksOn(act)
  if (on !== null) return { input: on, mind }
  const next = unstuck(act, mind.still, thinks(act, skill, atStrongpoint, profile, mind))
  // What it held E for is done, or its hand is at another thing by now: it lets go and presses again (457), as whoever plays does.
  return act.breach.useDone === true && next.input.use ? { ...next, input: { ...next.input, use: false } } : next
}

function thinks(
  act: BreachAct,
  skill: number,
  atStrongpoint: 'contain' | 'escape' = 'escape',
  profile: BreachProfile = 'skilled',
  mind: BotMind = NO_MEMORY,
): { readonly input: FirstPersonInput; readonly mind: BotMind } {
  const { level, breach: b } = act
  const p = learned(profile, b.reloads)
  const tick = b.tick as number
  // Round eighteen: a profile that looks only every `lookSeconds` knows between looks only what it saw at the last.
  const looked = p.lookSeconds > 0 && (mind.seen === undefined || tick - mind.seen.at >= ticksOf(p.lookSeconds)) ? { at: tick, actors: b.actors.filter((a) => p.seesBehind || noticed(b, a)).map((a) => a.id) } : mind.seen
  const knows: Knows = p.lookSeconds > 0 ? (a) => looked?.actors.includes(a.id) === true : p.seesBehind ? ALL : (a) => noticed(b, a)

  // What it sees this tick, against what it saw last tick.
  const striking = b.headline.phase === 'striking' && b.player.inside === null && b.player.underground === null
  const large = nearLarge(level, b)
  const threat = striking || large !== null || chargeAtYou(b) !== null || hostileNear(level, b, knows)
  // lane/way: what stops it reading the map: an animal at it, not the big one's strike far off or a large one beside the way.
  const urgent = chargeAtYou(b) !== null || hostileNear(level, b, knows)
  const relaysOn = b.relaysOn.filter(Boolean).length
  const arrived = relaysOn > mind.relaysOn || (b.player.inside !== null && b.player.inside !== mind.inside)
  const fightOver = mind.fought && !threat
  // R62: a first-timer stops to look at small ones feeding near by, until they hiss at it.
  const hissed = mind.hissed || warnedBy(b) !== null
  const gawk = p.gawkSeconds > 0 && !hissed && !threat && b.opening === null ? gawkAt(level, b, mind.gawked) : null
  const gawked = gawk === null ? mind.gawked : [...mind.gawked, gawk]
  const paused = hissed && !mind.hissed ? -1 : mind.pauseUntil
  const pauseUntil = Math.max(paused, arrived ? tick + ticksOf(p.waypointPauseSeconds) : -1, fightOver ? tick + ticksOf(p.fightPauseSeconds) : -1, gawk !== null ? tick + ticksOf(p.gawkSeconds) : -1)
  const threatSince = threat ? (mind.threatSince >= 0 ? mind.threatSince : tick) : -1
  const downAt = b.player.underground === null || mind === NO_MEMORY ? null : (mind.downAt ?? cellOfWorld(b.player.at, level.cellWorldMetres))
  const emptySince = b.rounds > 0 ? -1 : mind.emptySince >= 0 ? mind.emptySince : tick
  // Round eight: the screen-only player takes its goal from what the screen shows (screenEye.ts).
  const screen = SCREEN_PROFILES.includes(profile) && b.opening === null && b.phase === 'crossing'
  const seen = screen ? look(act, mind.eye) : null
  const nextMind: BotMind = { ...(mind.cares === undefined ? {} : { cares: mind.cares }), pauseUntil, threatSince, relaysOn, inside: b.player.inside, downAt, emptySince, fought: threat && mind.fought, gawked, hissed, eye: seen?.eye ?? mind.eye, firedAt: mind.firedAt, ...(looked === undefined ? {} : { seen: looked }), ...(mind.way === undefined ? {} : { way: mind.way }), ...(mind.rooms === undefined ? {} : { rooms: mind.rooms }), ...(mind.waysIn === undefined ? {} : { waysIn: mind.waysIn }), ...(mind.saw === undefined ? {} : { saw: mind.saw }), ...(mind.errand === undefined ? {} : { errand: mind.errand }), ...(mind.shunned === undefined ? {} : { shunned: mind.shunned }) }
  // Round twenty-two: the rack it turned aside for, kept till it is in or the rack is spent.
  const rackFor = mind.rackFor !== undefined && b.player.inside !== mind.rackFor && rackAt(level, b, mind.rackFor) > 0 ? mind.rackFor : undefined
  let next: BotMind = rackFor === undefined ? nextMind : { ...nextMind, rackFor }
  // R154: a person turns and settles the sights before a shot (`settleSeconds`): after the last shot, and after first
  // answering the threat; the trigger waits for it.
  const sightsOn = Math.max(mind.firedAt, threatSince < 0 ? -1 : threatSince + ticksOf(p.reactionSeconds))
  const settled = (input: FirstPersonInput): FirstPersonInput => (input.fire && sightsOn >= 0 && tick - sightsOn < ticksOf(p.settleSeconds) ? { ...input, fire: false } : input)
  const out = (given: FirstPersonInput) => {
    // lane/no-screen (R238): with its own hands it raises the gun, loads, and changes guns itself (ownHandsBot.ts).
    const aimed = b.hands === undefined ? null : (b.actors.filter((a) => comes(b, a)).map((a) => distance(a.at, b.player.at)).sort((x, y) => x - y)[0] ?? null)
    const input = withHands(b, flaring(b, settled(given)), aimed)
    const fired = input.fire ? { ...next, firedAt: tick } : next
    return { input, mind: input.fire && threat && !next.fought ? { ...fired, fought: true } : fired }
  }
  // R27: a first-timer answers a threat only some time after it first sees it.
  const reacting = threat && tick - threatSince >= ticksOf(p.reactionSeconds)

  // R51: the opening scene: run for the door the moment it can (a first-timer a moment later), shut
  // it, let the game turn the view, take the map.
  if (b.opening !== null) return out(openingInput(level, b, learned(profile, b.opening.deaths)))

  // r93: the headline strikes on the contain walk, so the bot contains only with a member to take it.
  if (b.phase === 'atStrongpoint') return out({ ...IDLE_INPUT, choose: level.ending.containOffered && b.withYou.length >= BOT.containWithMembers ? atStrongpoint : 'escape' })

  // R39: a closed command center is a refuge as a dark station is.
  const stations = [...level.stations.map((s) => s.cell), ...(level.closedCenters ?? []).map((c) => c.door), level.strongpoint].filter((c) => c !== level.strongpoint || doorOpen(level, b.relaysOn))
  // R60: rounds and the rifle are only where the detail waits (the radio names those stations).
  const lit = level.stations.filter((s) => !refugeDark(level, b.relaysOn, s.cell)).map((s) => s.cell)
  // R121: rounds only where a rack is still full (the strongpoint keeps none).
  // lane/way: under the map's night only the racks it has seen or the map has shown it.
  const lockers = lit.filter((c) => rackAt(level, b, c) > 0 && (b.mapNight === undefined || (mind.way?.racks.includes(c) ?? false)))
  // A dry rifle and no rack left to fill it: nothing it backs off from will be fought later.
  const stranded = b.rounds === 0 && lockers.length === 0
  // R167 (2), lane/pack 2026-12-19: under the second fight, stranded, it runs for its next job or the way out: no stop to
  // read the map, and a sprint whenever its sprint time is whole, held while it lasts (a sprint already begun goes on).
  const runs = b.fight === 'wound' && stranded && b.phase === 'crossing'
  const running = runs && (b.player.stance === 'sprint' ? b.player.sprintLeft > 0 : b.player.sprintLeft >= PLAYER.sprintSeconds)
  const ringed = b.phase === 'contain' ? null : b.mapNight !== undefined ? mapGoal(level, b, mind.way) : seen !== null ? screenGoal(seen.goal) : tourGoal(level, b, stranded)
  // home/rooms: in a zone its hands, its feet below and the pen it chose are roomsBot's; the walk there and what comes are its own.
  const zone = ringed?.why === 'relay' ? level.relays.find((r) => r.cell === ringed.cell)?.zone : undefined
  // R372: hurt, with a dressing in the coat and nothing after it, it stands and winds that on.
  if (!urgent && b.hurt !== undefined && b.hands?.roll === true && usableOf(level, b)?.kind === 'arm') return out({ ...IDLE_INPUT, use: true })
  const rooms: RoomsStep | null = b.rooms === undefined || b.phase !== 'crossing' ? null : roomsStep(level, b, mind.rooms, zone ?? null, mind.waysIn ?? 'any', urgent)
  if (rooms !== null) next = { ...next, rooms: rooms.mind }
  // lane/no-screen (R237): a lever is worked from before its box, not from any side of it (a night of rooms has none in the open).
  const job = b.hands !== undefined && ringed?.why === 'relay' && b.rooms === undefined ? level.relays.find((r) => r.cell === ringed.cell) : undefined
  const goal: Goal | null = rooms?.goal !== undefined ? { at: rooms.goal.at, why: 'look', cell: rooms.goal.cell } : ringed === null || job === undefined ? ringed : { ...ringed, at: leverStand(job) }
  // R59: a player who sneaks walks round the hunters' feeding grounds (keeping the tunnels open to it).
  const sneaking = b.reloads >= p.sneaksAfterDeaths
  const here = cellOfWorld(b.player.at, level.cellWorldMetres)
  const sneakRound = (to: Goal): [SiteCell[], boolean] => [sneaking ? hunterCells(level, b).filter((c) => c !== to.cell && c !== here) : [], true]
  // Where it went down this time: on the first tick under, the cell it stands in (found in round five:
  // last tick's memory was empty then, so it took the end it faced, the one it had just come down at,
  // and came straight back up: twist-aware seed 15 went down and up at one hatch for 200 minutes).
  if (rooms !== null) {
    if (rooms.input !== null) return out(rooms.input)
    if (rooms.shoots !== undefined) return out(shoot(act, rooms.shoots, skill, p))
  }
  if (b.player.underground !== null) return out(underground(level, b, downAt, goal, p))
  // lane/way (R173): under the map's night it knows where it is only by reading the map: it stands and reads, then walks
  // on its belief (`nb`, for walking only), and goes only where the map rings.
  if (b.mapNight !== undefined) {
    const reading = mapReading(act, profile, mind.way, urgent, p.reactionSeconds)
    next = { ...next, way: { ...reading.mind, ...(ringed?.why === 'relay' ? { aim: ringed.cell } : {}) } }
    if (reading.input !== null) return out(reading.input)
    if (radioPress(level, b, next.way)) {
      next = { ...next, way: { ...next.way!, radioed: true } }
      return out(b.useHeld ? IDLE_INPUT : { ...IDLE_INPUT, use: true })
    }
    if (goal === null && !threat) return out({ ...IDLE_INPUT, map: true })
  }
  // lane/way: an animal at it, it moves by what it sees, as it faces and fights: by its belief it turned between the two
  // frames every tick (exposed 1 and 3, the first-timer: dry, a raptor crouched 5 m off was never a second in its frame,
  // and it spun on the spot for 38 minutes).
  const inView = goal !== null && (sees(level, b, goal, profile) || (rooms?.goal !== undefined && distance(b.player.at, goal.at) <= PEN_SEEN_METRES))
  if (inView && level.heights !== undefined) next = { ...next, saw: { cell: goal.cell, at: tick } }
  // A place it has seen it still knows when a bank comes between (exposed 1: it turned between two ways round a pen for the whole night).
  const knowsWhere = b.mapNight === undefined || goal === null || urgent || inView || (next.saw !== undefined && next.saw.cell === goal.cell && tick - next.saw.at < BOT.knowsSeconds * TICK_HZ)
  // On ground with heights it sees the banks and walls about it and walks among them as they are: what it has wrong is where on
  // the paper it stands, so it makes for a place as far off the goal as that, till the goal is in sight.
  const nb = knowsWhere || level.heights !== undefined ? b : believed(b, next.way)
  const strays = <G extends Goal>(g: G): G => (knowsWhere || level.heights === undefined || next.way === undefined ? g : { ...g, at: takenFor(level, b, g.at, next.way.offset) })
  // lane/no-screen (R237, R238): with nothing coming, rounds lying near and a locker beside it are gone to and taken; and before the lever
  // it has come to, it turns to it.
  if (b.hands !== undefined && !threat) {
    const errand = errandOf(level, b, mind.shunned)
    if (errand !== null) {
      const since = mind.errand?.key === errand.key ? mind.errand.since : tick
      next = { ...next, errand: { key: errand.key, since }, ...(tick - since > ticksOf(HANDS_BOT.patienceSeconds) ? { shunned: [...(mind.shunned ?? []), errand.key] } : {}) }
    }
    const u = errand === null ? null : usableOf(level, b)
    if (errand !== null) {
      if (u?.kind === 'rounds' || u?.kind === 'rack' || u?.kind === 'aid') return out(pressAt(b, turn(b.player.yaw, yawTo(b.player.at, u.at))))
      if (distance(b.player.at, errand.stand) <= 0.5) return out({ ...IDLE_INPUT, moveZ: 0.4, yawDelta: turn(b.player.yaw, yawTo(b.player.at, errand.at)) })
      // The last steps straight to it, as a person takes them; the nav's cells are as wide as they are.
      if (straightTo(level, b, errand.stand)) return out({ ...IDLE_INPUT, moveZ: Math.min(1, distance(b.player.at, errand.stand)), yawDelta: turn(b.player.yaw, yawTo(b.player.at, errand.stand)) })
      return out(walkTo(level, b, { at: errand.stand, why: 'look', cell: cellOfWorld(errand.stand, level.cellWorldMetres) ?? here ?? level.door }, false, p))
    }
    const radio = level.way?.airfield.radio
    if (radio !== undefined && goal?.why === 'look' && next.way?.radioed !== true && distance(b.player.at, radio) <= ARM.metres.radio) return out({ ...IDLE_INPUT, yawDelta: turn(b.player.yaw, yawTo(b.player.at, radio)) })
  }
  // Round nineteen (RACK): at a rack with rounds, nothing on it, it asks (use) when the rifle has room for them all or is low.
  const rack = rackInReach(level, b)
  const inRack = rack === null ? 0 : rackAt(level, b, rack)
  // Inside the station it came for them (or to mend): it takes whatever the rifle has room for (R207: the slung one's, while
  // the pistol in hand has rounds).
  const room = rackRoom(b)
  if (!reacting && inRack > 0 && room > 0 && (inRack <= room || b.rounds <= BOT.rackTakeAtMost || b.player.inside === rack)) return out(b.useHeld ? IDLE_INPUT : { ...IDLE_INPUT, use: true })
  // R154: the back-turner walks the lead and looks only where it walks.
  if (!p.facesAnimals) return out(walkTheLead(act, p))
  // Round sixteen (R139 as the owner's: the big one lands nothing it has not been seen a second for): it lost you at a
  // station's door and waits there to see you come out; stepping out at once and back in on its charge, a night went on
  // for ever (scripted.test R27, the thrill-seeker's seed 13 first-timer, dry in station 310). Inside, it waits until
  // the big one has gone. Round twenty (shelterDoor.test): after the siren it goes to the shelter's door, the one way home,
  // and waits there; short of the rounds to turn it, the bot does not walk out toward a door the big one is nearer to than
  // it is (it would be there first), however far off it is. One nearer the door than the big one goes (cut.seed4: a big one
  // wedged far off by a gate's leaf never came, and a bot that waited for it waited all night).
  const shelterStep = cellCentreWorld(level.strongpointStep, level.cellWorldMetres)
  const atShelterDoor = b.headline.siren === true && b.rounds < BIG_ONE.hitsToTurn && distance(b.headline.at, shelterStep) < distance(b.player.at, shelterStep)
  if (b.player.inside !== null && b.player.inside !== level.strongpoint && level.bigOne !== undefined && b.headline.phase === 'called' && (atShelterDoor || distance(b.headline.at, b.player.at) <= BOT.bigOneWaitMetres) && !(b.headline.hunt !== undefined && b.quiet?.about !== undefined && tick - (b.quiet.about.since as number) > ticksOf(BOT.bigOneWaitSeconds))) return out(IDLE_INPUT)

  if (reacting) {
    // The headline's strike (r91): run for a station or a tunnel.
    if (striking) {
      // 05 rule 8: three hits turn the big one home; with the rounds for them, it stands and shoots.
      const toTurn = BIG_ONE.hitsToTurn - (b.headline.hits ?? 0)
      const inLine = inSight(level, b, b.headline)
      if (level.bigOne !== undefined && b.rounds >= toTurn && inLine) {
        const nearer = b.rounds > toTurn ? target(level, b, false, knows) : null
        return out(nearer && distance(nearer.at, b.player.at) < distance(b.headline.at, b.player.at) ? shoot(act, nearer, skill, p) : shoot(act, bigOneBody(level.bigOne, b.headline), skill, p))
      }
      // Whenever fodder coming at you is nearer than the headline, the fodder is the nearer death: running past a stalking pack to a refuge feeds it
      // its leap (twist-aware seeds 16 and 42 died at one dilophosaurus pack 120 times running).
      const coming = b.rounds > 0 ? target(level, b, false, knows) : null
      if (coming && distance(coming.at, b.player.at) < distance(b.headline.at, b.player.at)) return out(shoot(act, coming, skill, p))
      const refuge = nearestRefuge(level, b, stations, p, true, b.headline.at)
      if (refuge) return out(walkTo(level, nb, refuge, true, p))
    }
    // A charge coming at you: step off its line.
    const charge = chargeAtYou(b)
    if (charge) return out(sidestep(level, b, charge))
  }

  // R87: a relay that has come on calls its packs to it. Every profile leaves on the horn and gets out
  // of their sight: into a refuge near by (and waits there), or away from the relay.
  const search = searchedNear(b)
  // R115: armed, a hold is a stand: the horn it sounded calls the pack to it, and it holds and fights there.
  const standing = search !== null && b.rounds > 0 && goal !== null && goal.why === 'relay' && distance(search, goal.at) < 1 && (relayInReach(level, b)?.cell === goal.cell || atBox(level, b, goal.cell, goal.at))
  // 05 rule 11: after the siren the packs it woke wait beside the way home; every profile takes the way (found in
  // round fourteen: follower seed 3's day-5 cut sat out their five minutes in a station by the shelter).
  if (search !== null && !standing && !doorOpen(level, b.relaysOn)) {
    if (b.player.inside !== null) return out(IDLE_INPUT)
    const refuge = nearestRefuge(level, b, stations, p, false)
    if (refuge && distance(b.player.at, refuge.at) <= BOT.refugeCells * level.cellWorldMetres) return out(walkTo(level, nb, refuge, false, p))
    // Away from the searchers as they come, not from the box: a box on a pad in a corner of its cell
    // leaves the player at it with no way that is away from it (found by relayHorn.test after R95(a)).
    return out(backOff(level, b, searchersAt(b) ?? search))
  }

  // Outnumbered (more rounds coming than it expects to land) with a station close: run inside first.
  // A first-timer learns this by dying (R27). R167 (2): stranded under the second fight, every profile does (the opening
  // taught it a shut door), and a pair the door refuses twice gives it the time to run on.
  if (reacting && (b.reloads >= p.retreatAfterDeaths || runs) && b.player.inside === null && hostileRounds(level, b, knows) > b.rounds * p.hitShare) {
    const station = nearestRefuge(level, b, stations, p, false)
    if (station && distance(b.player.at, station.at) <= BOT.refugeCells * level.cellWorldMetres) return out(walkTo(level, nb, station, true, p))
  }

  // Fodder: shoot what comes at you once it has reacted, and (shooting first) packs feeding within reach (r81).
  const prey = b.rounds > 0 ? target(level, b, p.shootsFeeding, knows, mind.aim, p.wounded) : null
  if (prey && (reacting || !comes(b, prey))) {
    next = { ...nextMind, aim: prey.id }
    return out(shoot(act, prey, skill, p))
  }
  // lane/pack (R162): one that finishes what it wounds puts a second round in it while it limps.
  const finish = p.wounded === 'finish' && b.fight === 'wound' && b.rounds > 0 ? limping(level, b, knows) : null
  if (finish) return out(shoot(act, finish, skill, p))
  // R27: a first-timer pulls the trigger on an empty rifle a moment before it runs for rounds.
  if (b.rounds === 0 && reacting && tick - emptySince < ticksOf(p.drySeconds)) {
    const coming = target(level, b, false, knows)
    if (coming) return out(shoot(act, coming, skill, p))
  }

  // Round eight: the screen-only player holds use wherever the prompt shows, and only there.
  const prompted = seen !== null ? relayInReach(level, b) : null
  if (prompted) return out(holdUse(b, prompted.box))
  if (seen !== null && 'stand' in seen.goal) return out(seen.goal.stand === 'map' ? { ...IDLE_INPUT, map: true } : { ...IDLE_INPUT, yawDelta: (2 * Math.PI) / (SCREEN_PLAYER.scanSeconds * TICK_HZ) })

  if (b.phase === 'contain' || goal === null) return out(contain(act, p))

  // R59: a player who sneaks steps back out of a hunter's sight when it looks up and hisses, unless
  // it carries the rifle and that hunter guards the relay it has come to take, or sees it at that
  // relay (R87: armed, standing to fight there is its choice; found in round five: thrill-seeker seed
  // 1's skilled player backed off a pack watching relay (15,14) from the next cell, came back when
  // the warning ran down, and did so for 100 minutes).
  const warner = sneaking ? warnedBy(b) : null
  const atRelay = goal.why === 'relay' && b.rounds > 0 && warner !== null && (guardsJob(level, warner, goal.cell) || distance(b.player.at, goal.at) <= BOT.standAtRelayMetres)
  // Round fourteen (sprawling night 1, the skilled player): 05 rule 4's "back off and it settles" turned that into a
  // dance, a step back settling a raptor feeding by its way and the step on raising it, for 49 minutes. Armed, a
  // player that opens fire meets one in reach with the rifle instead.
  const meets = warner !== null && b.rounds > 0 && b.reloads >= p.openFireAfterDeaths && distance(warner.at, b.player.at) <= BOT.openFireCells * level.cellWorldMetres && inSight(level, b, warner)
  // Round fourteen (follower seed 2 and 4's cut with the shelter open and the rifle spent): two raptors shadowing you
  // by the shelter's door rose as you stepped toward it and settled as you backed off, for 45 minutes. With the door
  // open, home is the way out of their sight: walk in.
  const home = goal.why === 'strongpoint' && doorOpen(level, b.relaysOn)
  // Stranded, it walks on past a warning: backing off only brings it back to the same pack (round fifteen: sprawling's
  // way past a raptor stalking it from beside the way, and wander seed 3's job guard, each for the whole night).
  if (warner && !atRelay && !home && !stranded) return out(meets ? shoot(act, warner, skill, p) : backOff(level, b, warner.at))

  // R27: a first-timer stops to read the map at every waypoint and after every fight; it holds the
  // map up to do it (R42), and the circle finds it after a few seconds.
  if (tick < pauseUntil && !threat && !runs) return out({ ...IDLE_INPUT, map: true })

  // 05 rule 3, Addendum 15: hurt and nothing coming, it walks into a lit station near by to mend (the first-timer only
  // when one is very near: it does not yet know a station mends).
  // R372: a wound lasts; who looks after himself goes farther for a box he knows of.
  const mendsWithin = mind.cares ?? p.mendWithinSeconds
  if (b.hurt !== undefined && b.hands?.roll !== true && !threat && mendsWithin > 0) {
    const ward = nearestRefuge(level, b, lit.filter((c) => c !== level.strongpoint && aidAt(level, b, c)), p, false)
    if (ward && b.player.inside !== ward.cell && walkSecondsTo(level, b.player.at, [ward.at]) <= mendsWithin) return out(walkTo(level, nb, strays(ward), false, p, ...sneakRound(ward)))
  }

  // Caution: refill before a relay whose packs need more rounds than you carry.
  const need = goal.why === 'relay' ? roundsAt(level, b, goal.cell) : 0
  // lane/pack, 2026-12-19: under the second fight, a player who watches its followers keeps rounds in the rifle for them.
  const followed = b.fight === 'wound' && b.actors.some((a) => a.mode !== 'dead' && a.turned !== undefined)
  // Round four (R167): followed, it never stays empty while a rack holds rounds (found in round four's table: the finisher on
  // compact 9, dry with a rack left, made for it only while it saw the follower coming and for its job when it did not, and
  // turned between the two each tick until the cap; the rifle empty is what brings a follower in).
  const want = Math.max(Math.min(AMMO.doorRifle.holds, Math.ceil(need * (1 + (1 - skill)))), followed ? Math.max(1, p.keepsForFollowers) : 0)
  const coming = hostileNear(level, b, knows) || b.actors.some((a) => comes(b, a) && knows(a))
  // Not with the shelter open and the night's end its goal: home is the nearer refuge, and a rack away from it only led
  // the pack that came after it there and back (round fifteen, the pull at 0.5: the thrill-seeker's seed 59 first-timer,
  // dry, ran from one raptor toward a rack, turned home when it gave up, and met it again, for six hours).
  if (!home && ((b.rounds === 0 && coming) || b.rounds < want)) {
    // Round twenty-two (R172 (3): the first-timer walked 3668 m to the skilled player's 1959 m, three trips for 2 rounds
    // each before its third job): with rounds in hand it takes a rack only on its way, as a person who reads the racks'
    // marks does; dry, the nearest.
    const kept = rackFor !== undefined && lockers.includes(rackFor) ? { at: cellCentreWorld(rackFor, level.cellWorldMetres), why: 'station' as const, cell: rackFor } : null
    const station = b.rounds === 0 ? nearestRefuge(level, b, lockers, p, false) : (kept ?? rackOnTheWay(level, b, lockers, goal, p))
    if (station !== null && b.rounds > 0) next = { ...next, rackFor: station.cell }
    if (station && b.player.inside !== station.cell) return out(walkTo(level, nb, strays(station), coming && !p.sprintOnlyInStrike, p, ...sneakRound(station)))
  }

  // R87: the hold is quiet, but packs feeding at the relay itself see whoever holds it: armed, it
  // clears them from range first, on its terms, one pack at a time (R73), rather than walk in among
  // them (found in round five: economy's thrill-seeker seed 1, two raptor packs at relay (8,11) took
  // the skilled player 131 times). A first-timer learns this by dying.
  const guard = goal.why === 'relay' && b.rounds > 0 && b.reloads >= p.openFireAfterDeaths ? guardOf(level, b, goal.cell) : null
  if (guard) return out(shoot(act, guard, skill, p))
  // lane/no-screen (R237): the last steps to the lever it has come for, and its face to it (after it has thought of rounds: before that it went
  // up to the lever and off for rounds, turn about, all night).
  if (job !== undefined && !threat && relayInReach(level, b)?.id !== job.id) {
    // Before it with the bar still out of reach, it goes up to it.
    if (distance(b.player.at, goal.at) <= 0.5) return out({ ...IDLE_INPUT, moveZ: 0.4, yawDelta: turn(b.player.yaw, yawTo(b.player.at, job.box)) })
    if (straightTo(level, b, goal.at)) return out({ ...IDLE_INPUT, moveZ: Math.min(1, distance(b.player.at, goal.at)), yawDelta: turn(b.player.yaw, yawTo(b.player.at, goal.at)) })
  }
  if (goal.why === 'relay' && atBox(level, b, goal.cell, goal.at)) return out(holdUse(b, job?.box ?? goal.at))
  // R59: sneaking, it walks round the hunters' feeding grounds (and may go under, r73, R65). Home with a pack coming, it runs.
  // R167 (2): stranded under the second fight, it runs (above), whatever it keeps its sprint for otherwise.
  return out(walkTo(level, nb, strays(goal), (home && coming && !p.sprintOnlyInStrike) || running, p, ...sneakRound(goal)))
}

/** R154: one tick of the back-turner: on along the lead, E held where the lead's job is in reach; nothing else. */
function walkTheLead(act: BreachAct, p: Profile): FirstPersonInput {
  const { level, breach: b } = act
  const lead = leadOf(level, b)
  if (lead === null) return IDLE_INPUT
  const relay = lead.kind === 'job' ? level.relays.find((r) => r.id === lead.job) : undefined
  if (relay !== undefined && atBox(level, b, relay.cell, relay.box)) return holdUse(b, relay.box)
  const cell = cellOfWorld(lead.at, level.cellWorldMetres) ?? level.strongpoint
  return walkTo(level, b, { at: lead.at, why: lead.kind === 'home' ? 'strongpoint' : lead.kind === 'rack' ? 'station' : 'relay', cell }, false, p)
}

/** Round eight: the screen-only player's goal for the walk, or null while it stands looking round or at the map. */
function screenGoal(g: EyeGoal): Goal | null {
  if (!('walk' in g)) return null
  const why = g.walk.kind === 'beacon' ? 'relay' : g.walk.kind === 'station' || g.walk.kind === 'strongpoint' ? g.walk.kind : 'look'
  return { at: g.walk.at, why, cell: g.walk.cell }
}

/**
 * R59: the site cells a sneaking player keeps out of: the cells round every hunter pack still
 * feeding but R89's truce pack, one deep in the dark and two deep where its cell is lit (it sees you twice as far there).
 */
function hunterCells(level: BreachLevel, b: BreachState): SiteCell[] {
  const out = new Set<SiteCell>()
  for (const pack of level.packs) {
    // R89: the pack on the way that looks and lets you pass is walked past, as the opening's pair taught.
    if (!huntsBySight(pack.species) || pack.truce === true) continue
    if (!b.actors.some((a) => a.pack === pack.id && a.mode === 'feeding')) continue
    const lit = litAt(level, cellCentreWorld(pack.cell, level.cellWorldMetres))
    const x = pack.cell % SITE.width
    const y = Math.floor(pack.cell / SITE.width)
    const r = lit ? 2 : 1
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const nx = x + dx
        const ny = y + dy
        if (nx >= 0 && ny >= 0 && nx < SITE.width && ny < SITE.height) out.add((ny * SITE.width + nx) as SiteCell)
      }
    }
  }
  return [...out].sort((p, q) => p - q)
}

/** R62: a pack of small ones feeding in plain view within `BOT.gawkMetres` that it has not looked at yet, if any. */
function gawkAt(level: BreachLevel, b: BreachState, gawked: readonly PackId[]): PackId | null {
  if (b.player.inside !== null || b.player.underground !== null) return null
  for (const a of b.actors) {
    if (a.pack === null || a.mode !== 'feeding' || huntsBySight(a.kind) || !(COMPANION.watchers as readonly string[]).includes(a.kind) || gawked.includes(a.pack)) continue
    if (distance(a.at, b.player.at) <= BOT.gawkMetres && inSight(level, b, a)) return a.pack
  }
  return null
}

/** R87: the relay a pack searches, while it searches within its lit sight of you, if any. */
function searchedNear(b: BreachState): Vec2 | null {
  for (const a of b.actors) {
    if (a.mode !== 'search' || a.searchAt === undefined) continue
    if (distance(a.searchAt, b.player.at) <= HUNTER_SIGHT.litMetres + RELAY_SEARCH.circleMetres) return a.searchAt
  }
  return null
}

/** R87: where the packs searching a relay near you are, on average; null if none is. */
function searchersAt(b: BreachState): Vec2 | null {
  const near = b.actors.filter((a) => a.mode === 'search' && a.searchAt !== undefined && distance(a.searchAt, b.player.at) <= HUNTER_SIGHT.litMetres + RELAY_SEARCH.circleMetres)
  if (near.length === 0) return null
  return { x: near.reduce((s, a) => s + a.at.x, 0) / near.length, z: near.reduce((s, a) => s + a.at.z, 0) / near.length }
}

/** R59: the nearest animal warning you by its own sight, if any. */
function warnedBy(b: BreachState): Actor | null {
  let best: Actor | null = null
  for (const a of b.actors) {
    const att = b.attention[a.id]
    if (a.mode === 'dead' || att?.state !== 'warning' || att.by !== 'sight') continue
    if (best === null || distance(a.at, b.player.at) < distance(best.at, b.player.at)) best = a
  }
  return best
}

/** R59: step back out of a warned hunter's sight: away from it, or the nearest open way off that line. */
function backOff(level: BreachLevel, b: BreachState, from: Vec2): FirstPersonInput {
  const away = yawTo(from, b.player.at)
  for (const turnBy of [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2, (3 * Math.PI) / 4, (-3 * Math.PI) / 4]) {
    const dir = forward(away + turnBy)
    const to = { x: b.player.at.x + dir.x * BOT.backOffMetres, z: b.player.at.z + dir.z * BOT.backOffMetres }
    if (openAhead(level, b, to)) return { ...IDLE_INPUT, moveZ: 1, yawDelta: turn(b.player.yaw, away + turnBy) }
  }
  return { ...IDLE_INPUT, moveZ: 1, yawDelta: turn(b.player.yaw, away) }
}

/** The nearest fodder still feeding at this relay, in sight and within BOT.openFireCells. */
function guardOf(level: BreachLevel, b: BreachState, relay: SiteCell): Actor | null {
  const reach = BOT.openFireCells * level.cellWorldMetres
  let best: { actor: Actor; d: number } | null = null
  for (const actor of b.actors) {
    // R72: small ones scatter from the noise and come back to their food: there is nothing to clear.
    if (actor.mode !== 'feeding' || actor.rounds <= 0 || small(actor) || !guardsJob(level, actor, relay)) continue
    const d = distance(b.player.at, actor.at)
    if (d > reach || !inSight(level, b, actor)) continue
    if (best === null || d < best.d) best = { actor, d }
  }
  return best?.actor ?? null
}

/** One tick of the skilled profile with nothing remembered: exact for a park without keeper tunnels. */
export function nextBreachInput(act: BreachAct, skill: number, atStrongpoint: 'contain' | 'escape' = 'escape'): FirstPersonInput {
  return nextBreachStep(act, skill, atStrongpoint).input
}
