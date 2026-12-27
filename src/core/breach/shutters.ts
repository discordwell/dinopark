/**
 * Unit `breach-core`. R446: how the one night begins in the control room (data/openingNight.ts has the owner's words). The blast shutters have come down over the great
 * window; the player's own animal is at them, and tears its way in. It goes on by a clock of its own (`ShutterNight.torn`), faster the more it hears of him. Two others are
 * in the room; as the shutter gives they run, and are out before him. Whoever stays is killed by it, once. The door at the tunnel's end is the opening's own (opening.ts:
 * his hand, its wheel), and what lies outside it is outThere.ts.
 */
import type { BreachEvent, BreachState, FirstPersonInput, OpeningState, PlayerState, SceneAnimal } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { OpeningDeath, ShutterNight } from '../../contract/openingNight.ts'
import { STRIKE_WARNING } from '../data/animals.ts'
import { PLAYER, WAKE } from '../data/breach.ts'
import { OPENING, OPENING_HUNT, OPENING_PLAN } from '../data/opening.ts'
import { SHUTTERS as S, TEARS as T, THE_TWO as TWO, WINDOW } from '../data/openingNight.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import * as exact from '../geom/exactMath.ts'
import { openingPoint, type PlanPoint } from '../geom/planPoint.ts'
import { add, distance, forward, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { MOUTH_V, inTheFrame, planPoint, walkable, yawTo } from './openingPlan.ts'
import { atTheDoorway, doorBites, doorway, runsAtYou, runsFor, toTheDoor } from './openingHunter.ts'
import { stride, wrapAngle } from './player.ts'
import { stooped } from './stoop.ts'
import { wayOf } from './taken.ts'

const EPSILON = 1e-9
const clamp = (x: number): number => Math.max(0, Math.min(1, x))
const smooth = (x: number): number => { const k = clamp(x); return k * k * (3 - 2 * k) }

/** Whether this night begins so: its ground was laid for it. */
export const opensWithShutters = (level: Pick<BreachLevel, 'opening'>): boolean => level.opening.out !== undefined
/** What is at the shutters: the night's big one. */
export const breakerOf = (level: Pick<BreachLevel, 'opening'>): OpeningKind => level.opening.pair.large
type OpeningKind = BreachLevel['opening']['pair']['large']
/** Whether it comes down the tunnel after him. */
export const fitsTheTunnel = (level: Pick<BreachLevel, 'opening'>): boolean => S.narrow.includes(breakerOf(level))

/** Where he sits as it begins: at the desk, his face to the window. */
export const seated = (level: BreachLevel, was: PlayerState): PlayerState => ({ ...was, at: openingPoint(level, S.sits), yaw: wrapAngle(level.opening.outward + Math.PI), pitch: 0, stance: 'walk', sprintLeft: PLAYER.sprintSeconds })

export function startShutters(deaths = 0, died?: OpeningDeath): OpeningState {
  // After a death the dark is over as the first blow falls.
  const sinceCut = died === undefined ? 0 : T.blows[0] - WAKE.holdSeconds - WAKE.darkSeconds
  return { beat: 'dome', beatSeconds: 0, sinceCut, claw: null, taken: null, raptor: null, doorShut: 0, view: null, pair: null, deaths, shutters: { torn: Math.max(0, sinceCut), pace: S.pace.still }, ...(died === undefined ? {} : { died }) }
}

// ---------------------------------------------------------------- the two

/** How the way out runs for each of them: to the tunnel's mouth, down it, out by the door and off to one side. `aside`: that side, on the plan. */
const wayOutOf = (from: PlanPoint, who: number, aside: number): readonly PlanPoint[] => {
  const u = who === 0 ? -0.36 : 0.36
  return [from, { u, v: MOUTH_V + 0.8 }, { u, v: 0 }, { u: u + aside * 0.8, v: -2.2 }, { u: aside * TWO.out.u, v: TWO.out.v }]
}
const long = (a: PlanPoint, b: PlanPoint): number => exact.hypot2(b.u - a.u, b.v - a.v)
/** Where one of them stood as he ran, from which all his way is reckoned. */
export function standsAt(who: number, sinceCut: number): PlanPoint {
  const { sits, backs } = TWO.who[who]!, k = smooth((sinceCut - T.blows[0] - 0.12 * who) / TWO.backsSeconds)
  return { u: sits.u + (backs.u - sits.u) * k, v: sits.v + (backs.v - sits.v) * k }
}
/** One of the two on the plan now, and the way he goes; null: he is out in the dark. */
export function oneOfTheTwo(level: BreachLevel, o: Pick<OpeningState, 'shutters' | 'sinceCut'>, who: number): { readonly at: PlanPoint; readonly goes: PlanPoint | null; readonly metres: number } | null {
  const ran = o.shutters?.ran
  if (ran === undefined) {
    const at = standsAt(who, o.sinceCut), going = o.sinceCut > T.blows[0] && o.sinceCut < T.blows[0] + TWO.backsSeconds + 0.12 * who
    return { at, goes: going ? TWO.who[who]!.backs : null, metres: long(TWO.who[who]!.sits, at) }
  }
  const from = standsAt(who, ran.at), side = asideOf(level), way = wayOutOf(from, who, side), t = Math.max(0, o.sinceCut - ran.at - 0.12 * who)
  // From a stand to a run in a quarter of a second, and out in the open as fast as the wet lets them.
  let left = ran.pace[who]! * Math.max(0, t - 0.12 * (1 - exact.dies(8 * t)))
  const metres = left
  for (let i = 0; i + 1 < way.length; i++) {
    const [a, b] = [way[i]!, way[i + 1]!], l = long(a, b)
    if (left <= l) return { at: { u: a.u + ((b.u - a.u) * left) / l, v: a.v + ((b.v - a.v) * left) / l }, goes: b, metres }
    left -= l
  }
  return null
}
/** Which side they turn off to: not that of the man under the lamp. */
const asideOf = (level: BreachLevel): 1 | -1 => (planPoint(level, level.opening.out!.mark).u > 0 ? -1 : 1)

/** Whether they run now, and how fast each: as fast as has them at the tunnel's mouth before him. */
function runs(o: OpeningState, s: ShutterNight, here: PlanPoint, sinceCut: number): ShutterNight['ran'] {
  if (s.ran !== undefined) return s.ran
  if (sinceCut < T.blows[0] + 0.3 || (here.v >= TWO.follows.v && s.torn < T.gives + TWO.looks)) return undefined
  const mouth = { u: 0, v: MOUTH_V + 0.8 }, his = o.beat === 'dome' && here.v < TWO.follows.v ? long(here, mouth) / PLAYER.sprint - TWO.pace.ahead : Infinity
  const pace = (who: number): number => Math.max(TWO.pace.least, Math.min(TWO.pace.most, long(standsAt(who, sinceCut), mouth) / Math.max(0.1, his)))
  return { at: sinceCut, pace: [pace(0), pace(1)] }
}

// ---------------------------------------------------------------- he is killed

/** How he lies as it has him: thrown away from it as far as the floor goes. */
export function deathOf(level: BreachLevel, by: string, kind: OpeningKind, striker: Vec2, at: Vec2, holds: (p: Vec2) => boolean, floor: number): OpeningDeath {
  const gap = distance(striker, at), away = gap < 1e-6 ? forward(level.opening.outward) : scale(sub(at, striker), 1 / gap)
  let head = at
  for (let m = 0.2; m <= 1.3; m += 0.2) { const p = add(at, scale(away, m)); if (!holds(p)) break; head = p }
  return { by, way: wayOf(SPECIES[kind].asset), head: { x: head.x, y: floor, z: head.z }, toFeet: exact.atan2(-away.x, -away.z), stands: floor }
}

// ---------------------------------------------------------------- one tick in the room, the tunnel and at the door

export interface OpeningStep { readonly state: BreachState; readonly done: boolean; readonly events: readonly BreachEvent[] }

/** The step the floor allows, as stepOnPlan (opening.ts) has it. */
function steps(level: BreachLevel, at: Vec2, move: Vec2): Vec2 {
  const from = planPoint(level, at), inward = scale(forward(level.opening.outward), -1), side = right(level.opening.outward + Math.PI)
  const du = move.x * side.x + move.z * side.z, dv = move.x * inward.x + move.z * inward.z
  for (const to of [{ u: from.u + du, v: from.v + dv }, { u: from.u, v: from.v + dv }, { u: from.u + du, v: from.v }]) if (walkable(to)) return openingPoint(level, to)
  return at
}

/** Its blow has him off his feet: where he is, thrown and then lying; null: he stands. */
export function knocked(o: OpeningState, sinceCut: number): Vec2 | null {
  if (o.thrown === undefined || sinceCut >= o.thrown.at + S.blow.seconds + S.blow.down) return null
  const k = 1 - exact.square(1 - Math.min(1, (sinceCut - o.thrown.at) / S.blow.seconds))
  return add(o.thrown.from, scale(sub(o.thrown.to, o.thrown.from), k))
}

export function advanceShutters(level: BreachLevel, b: BreachState, o: OpeningState, input: FirstPersonInput, sinceCut: number): OpeningStep {
  const dt = TICK_SECONDS, was = o.shutters!, events: BreachEvent[] = [], kind = breakerOf(level), window = openingPoint(level, { u: 0, v: WINDOW.v })
  const { died: _died, raptorFramed: _framed, ...kept } = o

  // ---- him: he sits till the first blow, and gets up
  const s = stride(b.player, input, dt), lies = knocked(o, sinceCut), up = smooth((sinceCut - T.blows[0]) / S.sits.up)
  let at = lies ?? (s.metres > 0 && up > 0 ? steps(level, b.player.at, scale(s.dir, s.metres * up)) : b.player.at)
  const here = planPoint(level, at), beat = here.v > MOUTH_V ? 'dome' as const : here.v < 0 || distance(at, level.opening.door) <= OPENING.doorReachMetres ? 'door' as const : 'tunnel' as const
  if (beat === 'door' && o.beat !== 'door') at = openingPoint(level, OPENING_PLAN.outside)
  const moved = distance(b.player.at, at), { winded: _winded, ...body } = b.player
  const player: PlayerState = { ...body, ...(s.winded ? { winded: s.winded } : {}), at, yaw: s.yaw, pitch: s.pitch, stance: s.stance, sprintLeft: s.sprintLeft, walkedMetres: b.player.walkedMetres + (lies === null ? moved : 0), ...stooped(b.player, lies === null ? s.stance : 'crouch') }
  if (Math.floor(player.walkedMetres / PLAYER.strideMetres) > Math.floor(b.player.walkedMetres / PLAYER.strideMetres)) events.push({ kind: 'footstep', stance: player.stance })
  if (lies === null && (player.stance === 'crouch') !== (b.player.stance === 'crouch')) events.push({ kind: 'stooped', down: player.stance === 'crouch' })

  // ---- the shutters: by the room's own clock till the first blow, and then by what it hears of him
  const P = S.pace, hears = beat !== 'dome' ? (was.torn >= T.finds ? P.gone : P.runs) : moved < 1e-6 || s.stance === 'crouch' ? P.still : s.stance === 'sprint' ? P.runs : P.walks
  const pace = was.pace + Math.max(-S.eases * dt, Math.min(S.eases * dt, hears - was.pace))
  const torn = sinceCut <= T.blows[0] ? Math.max(0, sinceCut) : Math.min(T.through, was.torn + pace * dt)
  const through = was.through ?? (torn >= T.through - EPSILON ? sinceCut : undefined), ran = runs({ ...o, beat }, was, here, sinceCut)
  const shutters: ShutterNight = { torn, pace, ...(ran === undefined ? {} : { ran }), ...(through === undefined ? {} : { through }) }

  // ---- through: whoever is in the room yet, or no farther down the tunnel than its neck reaches
  const again = (by: string, striker: Vec2): OpeningStep => {
    events.push({ kind: 'openingTakes', at: striker, by: kind })
    const died = deathOf(level, by, kind, striker, at, (p) => walkable(planPoint(level, p)), 0)
    return { state: { ...b, player: seated(level, player), opening: startShutters(o.deaths + 1, died) }, done: false, events }
  }
  const inside = through !== undefined && sinceCut >= through + S.takes && beat === 'dome', reached = through !== undefined && !fitsTheTunnel(level) && sinceCut >= through + S.mouth.comes && beat === 'tunnel' && here.v > S.blow.to
  let thrown = o.thrown
  if (thrown === undefined && (inside || reached)) {
    if (o.deaths < S.killsMost) return again('opening:breaker', beat === 'dome' ? window : openingPoint(level, { u: 0, v: MOUTH_V + 2 }))
    thrown = { from: at, to: openingPoint(level, { u: 0, v: S.blow.to - 0.4 }), at: sinceCut }
    events.push({ kind: 'domeBlow', at: window })
  }

  // ---- the door: his hand, a click, or in the end his own arm
  const doorAt = o.doorAt ?? (beat === 'door' ? sinceCut : undefined), bitten = o.bitten !== undefined, follows = o.raptor
  const tapped = beat === 'door' && (o.tapped === true || input.fire), pushed = o.pushed === true || (beat === 'door' && input.use) || tapped
  const pulls = beat === 'door' && !input.use && !tapped && !bitten && (o.doorShut > 0 && !pushed || (follows === null ? sinceCut >= doorAt! + S.ownArmAfter : !pushed && runsFor(level, follows) <= OPENING.ownArmSeconds))
  const D = OPENING_HUNT.door, slams = bitten && sinceCut >= o.bitten! + D.biteSeconds, shuts = beat === 'door' && !bitten && (input.use || pulls || tapped)
  const doorShut = bitten && !slams ? Math.max(Math.min(o.doorShut, D.ajar), o.doorShut - dt / D.flungSeconds) : shuts || slams ? Math.min(1, o.doorShut + dt / (slams ? D.slamSeconds : pulls ? OPENING.ownArmSeconds : OPENING.doorShutSeconds)) : o.doorShut

  // ---- one that is no wider than the tunnel comes down it after him
  let raptor: SceneAnimal | null = follows, framed: number | undefined, bites: OpeningState['bitten'] = o.bitten, hurt: Partial<Pick<BreachState, 'hurt' | 'hurtTold'>> = {}
  if (through !== undefined && fitsTheTunnel(level) && beat !== 'dome') {
    const tick = { was: b.player, now: player, shutting: shuts, doorAt, doorShut, sinceCut, dropAt: 0 }
    if (raptor === null) raptor = { kind, at: openingPoint(level, { u: 0, v: WINDOW.v - 2 }), facing: yawTo(window, level.opening.door), clip: 'run', clipSeconds: 0 }
    else if (bitten) raptor = doorBites(level, raptor, o.bitten!, tick)
    else {
      framed = inTheFrame(level, b.player, raptor.at) ? (o.raptorFramed ?? 0) + dt : undefined
      raptor = beat === 'door' ? toTheDoor(level, raptor, tick) : runsAtYou(level, raptor, at, s.yaw, o.raptorFramed !== undefined, 0, o.deaths >= S.killsMost)
      if (beat === 'tunnel' && o.deaths < S.killsMost && distance(raptor.at, at) <= OPENING.raptorReachMetres + EPSILON && (framed ?? 0) >= STRIKE_WARNING.framedSeconds - EPSILON) return again('opening:raptor', raptor.at)
      // A door pushed late is late (OPENING_HUNT.door): its jaws are in the gap.
      if (beat === 'door' && atTheDoorway(level, raptor) && !(shuts && doorShut >= D.holdsShare)) {
        events.push({ kind: 'doorBites', at: raptor.at })
        raptor = { ...raptor, clip: 'attack', clipSeconds: 0 }
        bites = sinceCut
        hurt = { hurt: { at: b.tick, by: 'door' }, hurtTold: b.hurtTold ?? b.tick }
      }
    }
  }

  const now: OpeningState = {
    ...kept, beat, beatSeconds: beat === o.beat ? o.beatSeconds + dt : 0, sinceCut, shutters, raptor, doorShut, ...(thrown === undefined ? {} : { thrown }), ...(doorAt === undefined ? {} : { doorAt }), ...(framed === undefined ? {} : { raptorFramed: framed }),
    ...(pushed ? { pushed } : {}), ...(tapped ? { tapped } : {}), ...(bites === undefined ? {} : { bitten: bites }),
  }
  if (doorShut < 1 - EPSILON) return { state: { ...b, ...hurt, player, opening: now }, done: false, events }

  // ---- shut: he winds its wheel, his face to it (DOGS), and is outside
  const outside = openingPoint(level, OPENING_PLAN.outside), facing = yawTo(outside, level.opening.door)
  events.push({ kind: 'doorSlam', at: doorway(level), alone: true })
  return { state: { ...b, player: { ...player, at: outside, yaw: facing, pitch: 0, stance: 'walk' }, opening: { ...now, beat: 'outside', beatSeconds: 0, doorShut: 1, dogs: 0 } }, done: false, events }
}
