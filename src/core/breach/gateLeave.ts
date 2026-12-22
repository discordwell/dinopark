/**
 * The coordinating session's ruling R222 (2026-12-22; night-step-52: "A few steps past the gate, mid stride, a card. No last
 * look back, no chase"): the way out's last moment (GATE_LEAVE). Through the town's gate the night is won. For a few
 * seconds the rules walk you on out of the gap and turn you back to it as its leaves come together; what was after you as
 * you passed runs on to them and hits the other side; then the night ends. Your input is not asked for and nothing lands.
 */
import type { BreachState, PlayerState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { ActorId } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { GateLeave, WayLevel } from '../../contract/way.ts'
import { GATE_LEAVE, TOWN_GATE } from '../data/mapNight.ts'
import { BITE } from '../data/opening.ts'
import { PLAYER } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { gateFrame } from './gateWay.ts'
import { wrapAngle } from './player.ts'
import { stepPackAnimals, preyOf } from './animals/pack.ts'
import { litAt } from './sight.ts'

/** The level with the town's gate: every night that is leaving by it. */
type GateLevel = BreachLevel & { readonly way: WayLevel }

/** The point of the gate's own frame (gateFrame) in the world. */
export function fromGateFrame(way: Pick<WayLevel, 'town'>, across: number, out: number): Vec2 {
  const { at, yaw } = way.town.gate
  const c = exact.cos(yaw)
  const s = exact.sin(yaw)
  return { x: at.x + across * c - out * s, z: at.z - across * s - out * c }
}

/** Whether what hits the leaves is one of the large ones: the big one, or an animal of no pack. */
export const heavy = (b: Pick<BreachState, 'actors'>, by: NonNullable<GateLeave['after']>): boolean => by === 'headline' || b.actors[by]?.pack === null

/** What was after you as you passed: the big one coming near, else the nearest animal awake to you, on its feet and near. */
function after(level: GateLevel, b: BreachState): GateLeave['after'] {
  const gate = level.way.town.gate.at
  const big = b.headline
  if (level.bigOne !== undefined && (big.phase === 'called' || big.phase === 'striking') && distance(big.at, gate) <= GATE_LEAVE.after.big) return 'headline'
  const near = b.actors.filter((a) => a.mode !== 'dead' && a.mode !== 'stunned' && b.attention[a.id]?.state === 'hostile' && distance(a.at, gate) <= GATE_LEAVE.after.pack)
  if (near.length === 0) return undefined
  return near.reduce((best, a) => (distance(a.at, gate) < distance(best.at, gate) ? a : best)).id
}

/** The tick you pass the gate: the night begins to close. Null: GATE_LEAVE is off, the night ends at once. */
export function passGate(level: GateLevel, b: BreachState, events: GameEvent[]): BreachState | null {
  const by = after(level, b)
  if (lasts({ after: by }) <= 0) return null
  const { at, yaw, pitch } = b.player
  events.push({ kind: 'gatePassed', at: level.way.town.gate.at })
  const leaving: GateLeave = { since: b.tick, from: { at, yaw, pitch, pace: b.player.stance === 'sprint' ? PLAYER.sprint : PLAYER.walk }, ...(by === undefined ? {} : { after: by }) }
  // The paper comes down and nothing is held: there is nothing more to do with your hands.
  return { ...b, leaving, holding: null, noises: [], map: b.map === null ? null : { ...b.map, raisedSeconds: 0, circle: null } }
}

/** How long the night takes to close (GATE_LEAVE.seconds). */
export const lasts = (l: Pick<GateLeave, 'after'>): number => (l.after === undefined ? GATE_LEAVE.seconds.quiet : GATE_LEAVE.seconds.struck)

/** Seconds since you passed. */
export const leavingFor = (b: Pick<BreachState, 'tick'>, l: GateLeave): number => (b.tick - l.since) / TICK_HZ

const share = (t: number, from: number, to: number): number => Math.max(0, Math.min(1, (t - from) / (to - from)))
const smooth = (k: number): number => k * k * (3 - 2 * k)
const turned = (from: number, to: number, k: number): number => wrapAngle(from + wrapAngle(to - from) * k)

/** Where you stand and look `t` seconds after you passed, on from where you passed (GATE_LEAVE.walk and look). */
export function leavingPose(way: Pick<WayLevel, 'town'>, l: GateLeave, t: number, struck = false): { readonly at: Vec2; readonly yaw: number; readonly pitch: number } {
  const { walk, look } = GATE_LEAVE
  const start = gateFrame(way, l.from.at)
  // On from the pace you came at, to a stop.
  const u = share(t, 0, walk.seconds)
  const pace = (l.from.pace * walk.seconds) / (start.out + walk.out)
  const k = pace * u * (1 - u) * (1 - u) + smooth(u)
  const { hit } = GATE_LEAVE
  const started = struck ? hit.recoil * smooth(share(t, hit.at, hit.at + 0.2)) : 0
  const at = fromGateFrame(way, start.across * (1 - k), start.out + (-walk.out - start.out) * k - started)
  // The gate seen from the town's side is along its own yaw; the way out is the other way.
  const back = way.town.gate.yaw
  const backing = Math.abs(wrapAngle(l.from.yaw - back)) <= look.backing
  const ahead = turned(l.from.yaw, backing ? back : back + Math.PI, smooth(share(t, 0, look.ahead)))
  const toBack = smooth(share(t, look.from, look.to))
  // Turned by the right, where the ground beyond the gate lies open.
  const yaw = backing ? ahead : t < look.from ? ahead : wrapAngle(back + Math.PI - Math.PI * toBack)
  const pitch = l.from.pitch * (1 - smooth(share(t, 0, look.ahead))) + look.pitch * toBack
  return { at, yaw, pitch }
}

/** The leaves `t` seconds after you passed: 1 in the piers, 0 together; they start slowly and meet at speed, by their own weight. */
export function leavesOpen(t: number): number {
  const come = share(t, GATE_LEAVE.leaves.from, GATE_LEAVE.leaves.to)
  return 1 - come * come
}

/** How far the shut leaves are pushed toward the town, metres: in at the blow, back over GATE_LEAVE.hit.seconds with one swing past. */
export function leavesGive(b: Pick<BreachState, 'actors'>, l: GateLeave, t: number): number {
  const { hit } = GATE_LEAVE
  const since = t - hit.at
  if (l.after === undefined || since < 0) return 0
  return (heavy(b, l.after) ? hit.jolt.big : hit.jolt.pack) * exact.cos((since / hit.seconds) * 3 * Math.PI) * Math.max(0, 1 - since / hit.seconds)
}

/** How near the gate's line an animal's middle comes with its head at the leaves, metres: half its length and a hand's breadth. */
const reach = (kind: keyof typeof BITE.lengthMetres): number => BITE.lengthMetres[kind] / 2 + 0.6

/**
 * Where an animal in the gap's way stands: its head no farther than the leaves, which come together in front of it (the
 * rules' own stop, WAY_BODIES.gate, holds its middle alone, and a tyrannosaur's head stood 5 m out through the shut steel).
 */
function heldBack(way: Pick<WayLevel, 'town'>, at: Vec2, kind: keyof typeof BITE.lengthMetres): Vec2 {
  const { across, out } = gateFrame(way, at)
  const least = reach(kind)
  return out <= -TOWN_GATE.gap.deep || out >= least || Math.abs(across) > TOWN_GATE.gap.half + 2 ? at : fromGateFrame(way, across, least)
}

/** Whether the lamps under the lintel are out, at a large one's blow (GATE_LEAVE.hit.dark). */
export const lampsOut = (b: Pick<BreachState, 'actors'>, l: GateLeave, t: number): boolean =>
  l.after !== undefined && heavy(b, l.after) && GATE_LEAVE.hit.dark.some(([from, to]) => t - GATE_LEAVE.hit.at >= from! && t - GATE_LEAVE.hit.at < to!)

/** One tick of leaving: you go on and look back, what is after you runs to the leaves, and `done` says the night ends now. */
export function stepLeave(level: GateLevel, b: BreachState, l: GateLeave, events: GameEvent[]): { readonly state: BreachState; readonly done: boolean } {
  const t = leavingFor(b, l)
  const was = t - 1 / TICK_HZ
  const now = (at: number): boolean => was < at - 1e-9 && t >= at - 1e-9
  const gate = level.way.town.gate.at
  const pose = leavingPose(level.way, l, t, l.after !== undefined && heavy(b, l.after))
  const before = b.player
  const step = distance(before.at, pose.at)
  const { fireHeld: _held, stoppedMetres: _stopped, ...body } = before
  const player: PlayerState = { ...body, ...pose, inside: null, underground: null, walkedMetres: before.walkedMetres + step, stance: step * TICK_HZ > PLAYER.walk ? 'sprint' : 'walk', cooldown: Math.max(0, before.cooldown - 1) }
  if (Math.floor(player.walkedMetres / PLAYER.strideMetres) > Math.floor(before.walkedMetres / PLAYER.strideMetres)) events.push({ kind: 'footstep', stance: player.stance })
  // The animals go on as they were, against a gate whose leaves stop them (WAY_BODIES.gate); what would land, does not.
  const animals = stepPackAnimals(level, { tick: b.tick, player, from: before.at, shotFrom: null, shotHit: null, noises: [], actors: b.actors, attention: b.attention, headline: b.headline, walkedCells: 0, unarmed: !b.armed, doorGrace: false, lit: litAt(level, player.at), helpless: true }, b.fight, preyOf(b))
  const big = level.bigOne?.species
  let state: BreachState = {
    ...b, player, noises: [], attention: animals.attention,
    actors: animals.actors.map((a) => ({ ...a, at: a.mode === 'dead' ? a.at : heldBack(level.way, a.at, a.kind) })),
    headline: big === undefined ? animals.headline : { ...animals.headline, at: heldBack(level.way, animals.headline.at, big) },
  }
  if (now(GATE_LEAVE.leaves.from)) events.push({ kind: 'gateCloses', at: gate })
  if (now(GATE_LEAVE.leaves.to)) events.push({ kind: 'gateSlams', at: gate })
  if (l.after !== undefined && now(GATE_LEAVE.hit.at)) {
    // It is at the leaves, behind them: whatever it had left to run, its blow and its voice come from there.
    const large = heavy(b, l.after)
    const by: 'headline' | ActorId = l.after
    const at = fromGateFrame(level.way, 0, reach(by === 'headline' ? big! : state.actors[by]!.kind))
    state = by === 'headline' ? { ...state, headline: { ...state.headline, at } } : { ...state, actors: state.actors.map((a) => (a.id === by ? { ...a, at } : a)) }
    events.push({ kind: 'gateStruck', at: fromGateFrame(level.way, 0, 0.4), by, heavy: large, from: at })
  }
  return { state, done: t >= lasts(l) - 1e-9 }
}
