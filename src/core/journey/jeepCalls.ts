/**
 * What a jeep's motor calls (R340: "the dinosaurs will certainly be attracted to it"): every free pair within a hundred metres goes with it, one on
 * each side, running where it runs; and where it stands at last they come to it, strike it until its lamps are out, and look about for
 * whoever was in it. A pair's mind goes by it as by his gondola's hum (animals/follows.ts): `followMotor` turns the minds after they have
 * thought and before they move. While he is driven no blow of theirs lands. Pure.
 */
import type { Actor, BreachEvent } from '../../contract/breach.ts'
import type { ActorId, PackId, Tick } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { PairMind } from '../../contract/prowl.ts'
import { noseOf } from '../data/animals.ts'
import { JEEP } from '../data/journey.ts'
import * as exact from '../geom/exactMath.ts'
import { inAJeep } from './jeep.ts'
import { TICK_HZ } from '../data/scale.ts'
import { isLone } from '../breach/animals/lonely.ts'
import { roundOf } from '../breach/animals/prowlRounds.ts'
import { topAt } from '../ground/world.ts'
import { add, distance, scale, type Spot, type Vec2 } from '../geom/vec2.ts'

/** A jeep as it is heard. */
export interface Motor {
  readonly at: Vec2
  /** The way it goes, a unit step, and its pace. */
  readonly ahead: Vec2
  readonly pace: number
  readonly metres: number
  /** He is in it. */
  readonly his: boolean
  /** Seconds since it stopped for good. Absent: it runs. */
  readonly dead?: number
  readonly struck: number
  /** Metres left to what stops it. */
  readonly left: number
  /** A large one stands before it: they keep back. */
  readonly held?: true
  /** Metres to the fork it comes to; less than 0 past it. Absent: there is none. */
  readonly fork?: number
  /** Who has drawn in to his window. */
  readonly sill?: ActorId
  /** R418: it is not the first he drives tonight (journey/carScenes.ts): nothing takes it up, nor comes to where it stands. Whoever was at him as he got in falls back from it. */
  readonly quiet?: true
}

/** R375: whether one that ran with it `since` then has run itself out: no more of it than for so long, and over its last stretch two pairs come on all the same, to where he gets down. */
export const isBlown = (motor: Motor, m: PairMind, tick: Tick): boolean =>
  byMotor(m) && motor.dead === undefined && motor.held !== true && motor.pace > J.tired && ((tick as number) - (m.since as number)) / TICK_HZ > J.seconds && (motor.left >= J.comeOn || (m.follows!.rank ?? 0) >= J.end)

/** The line a pair goes by that goes by a motor, where a gondola's has its number. */
export const MOTOR_LINE = -1
const J = JEEP.calls

type Pairs = ReadonlyMap<PackId, readonly Actor[]>
const near = (pair: readonly Actor[] | undefined, p: Vec2): number => Math.min(Infinity, ...(pair ?? []).map((a) => distance(a.at, p)))
/** Where it stops, once it is near that. */
const stopOf = (motor: Motor): Vec2 => add(motor.at, scale(motor.ahead, motor.dead === undefined && motor.left <= J.last ? motor.left : 0))
/** The place nearest to `p` that is no nearer to `from` than J.off. */
function clearOf(from: Vec2, p: Vec2): Vec2 {
  const d = distance(from, p)
  return d >= J.off ? p : d < 0.1 ? add(from, { x: J.off, z: 0 }) : add(from, scale({ x: p.x - from.x, z: p.z - from.z }, J.off / d))
}
export const byMotor = (m: Pick<PairMind, 'knows' | 'follows'>): boolean => m.knows === 'following' && m.follows?.line === MOTOR_LINE

export function followMotor(level: BreachLevel, tick: Tick, motor: Motor | undefined, minds: readonly PairMind[], pairs: Pairs, eyes: ReadonlySet<number>, you: Vec2, onFoot: boolean, inLight: boolean, search: (m: PairMind, at: Spot, pair: readonly Actor[]) => PairMind, events: BreachEvent[]): readonly PairMind[] {
  if (motor === undefined && !minds.some(byMotor)) return minds
  const say = (m: PairMind, what: Extract<BreachEvent, { kind: 'prowl' }>['what'], a = pairs.get(m.pack)?.[0]): void => { if (a !== undefined) events.push({ kind: 'prowl', pack: m.pack, actor: a.id, at: a.at, what }) }
  // R418: one alone runs with no car: it waits for the other.
  const free = (m: PairMind): boolean => !isLone(level, m.pack) && roundOf(level, m.pack)?.pen === undefined && (pairs.get(m.pack)?.length ?? 0) > 0 && !pairs.get(m.pack)!.some((a) => a.busy !== undefined || (a.standoff ?? 0) < 0)
  const spot = (p: Vec2): Spot => ({ x: p.x, z: p.z, y: topAt(level, p) })
  const goes = motor !== undefined && motor.dead === undefined
  // "Hide fairly quickly once you get out": for so long after it stops it is the jeep they look at, its lamps in their eyes, and nobody who gets down from it unless he walks into them.
  const dazzled = motor?.dead !== undefined && motor.dead < JEEP.smash.soonest
  const lets = (m: PairMind, knows: PairMind['knows']): PairMind => { const { follows: _f, until: _u, ...rest } = m; return { ...rest, knows, since: tick } }
  const next = minds.map((m): PairMind => {
    const pair = pairs.get(m.pack) ?? []
    if (!byMotor(m)) {
      // One that comes at him in it, while it goes, runs with it.
      if (m.knows === 'coming' && motor?.his === true && (goes ? motor.pace > 1.5 : dazzled) && free(m)) return joins(m, tick, spot(motor.at), true)
      return m
    }
    if (motor === undefined) { say(m, 'givesUp'); return lets(m, 'givingUp') }
    // On his feet again and seen: it is he they want.
    // Their eyes are on the jeep: one who has got out of its light is seen by them only close by.
    if (onFoot && m.sure >= 1 - 1e-9) { const seer = pair.find((a) => eyes.has(a.id) && (dazzled ? distance(a.at, you) <= JEEP.smash.bumps : inLight || distance(a.at, you) <= JEEP.smash.sees)); if (seer !== undefined) { say(m, 'bark', seer); return { ...lets(m, 'coming'), senser: seer.id, sure: 1 } } }
    const k = m.follows!.rank ?? 0
    // It is dark and still at last: the first of them looks about for whoever was in it, back along the way it came, and the rest go home.
    if (motor.struck >= JEEP.smash.blows || (motor.quiet === true && motor.dead !== undefined)) { if (k === 0) return search(lets(m, 'searching'), spot(add(motor.at, scale(motor.ahead, -JEEP.smash.back))), pair); say(m, 'givesUp'); return lets(m, 'givingUp') }
    const side = { x: -motor.ahead.z, z: motor.ahead.x }, gap = near(pair, motor.at)
    if (goes) {
      // It is near its end, or a large one is in the way: they hang back, and lose it by degrees.
      const ran = ((tick as number) - (m.since as number)) / TICK_HZ, drawnIn = motor.sill !== undefined && pair.some((a) => a.id === motor.sill), back = motor.quiet === true || (ran > J.seconds && !drawnIn) || motor.left < J.last || motor.held === true
      // R375: one that is ahead of it on its last stretch stands and looks into its lamps, and not where he will get down: there one stood three metres off in the dark, and he ran into its teeth.
      const first = pair[0], on = first === undefined ? 0 : (first.at.x - motor.at.x) * motor.ahead.x + (first.at.z - motor.at.z) * motor.ahead.z
      if (first !== undefined && motor.left < J.last && (m.follows!.waits !== undefined || on > 4)) return { ...m, follows: { line: MOTOR_LINE, rank: k, at: spot(motor.at), waits: m.follows!.waits ?? spot(clearOf(stopOf(motor), first.at)) } }
      // R375 (far-6, 3718: "looked out of the window: only bank"): the first pair with it comes on before its bonnet, on the road itself and in its lamps, and falls back to the windows.
      const leads = !back && k === 0 && !drawnIn && ran > J.leads.from && ran < J.leads.to
      const at = add(motor.at, scale(motor.ahead, back ? -J.back : 1.5 - J.behind * k + motor.pace * 0.55 + (leads ? J.leads.metres : 0)))
      const { close: _c, ...follows } = m.follows!, sill = back ? undefined : motor.sill
      return { ...m, follows: { ...follows, ...(sill !== undefined && pair.some((a) => a.id === sill) ? { close: { actor: sill, at: motor.at, ahead: motor.ahead, pace: motor.pace } } : {}), at: spot(at), side: leads ? scale(side, J.leads.aside) : side, pace: back ? J.tired : leads ? J.leads.pace : Math.min(J.pace, Math.max(4.4, motor.pace + (gap - 5) * 0.35)) } }
    }
    // It stands. None of them is at it before he has had time to be somewhere else.
    const left = Math.max(0.5, JEEP.smash.soonest - motor.dead!)
    const pace = Math.min(7.5, Math.max(0.6, motor.dead! >= JEEP.smash.soonest ? 7.5 : gap / left)), { waits: _w, ...follows } = m.follows!
    return { ...m, follows: { ...follows, at: spot(motor.at), side, pace, near: true } }
  })
  // Where none came on with it to its end, one that was left behind comes up the road to it once it has its breath.
  const alone = motor?.dead !== undefined && !next.some(byMotor)
  if (motor === undefined || motor.quiet === true || (motor.dead ?? 0) > (alone ? JEEP.smash.late : 6) || motor.struck > 0) return next
  // Who hears it and is free comes too, the nearest first.
  const calm = (m: PairMind): boolean => (m.knows === 'unaware' || m.knows === 'curious' || m.knows === 'searching' || m.knows === 'givingUp') && free(m)
  // Those that have run themselves out are with it no more: others take it up from there (far-4, 1494 to 1541: "forty seconds in which nothing can happen").
  const fresh = (m: PairMind): boolean => byMotor(m) && ((tick as number) - (m.since as number)) / TICK_HZ <= J.seconds
  // Over its last stretch whoever lives there comes to look at it, however many: one that did not had eyes for him who got down. Of the others no more than two.
  const last = motor.left <= J.last, stop = stopOf(motor), most = (m: PairMind): number => (!last || near(pairs.get(m.pack), stop) <= J.lives ? J.most : J.end)
  while (next.filter(fresh).length < (last ? J.most : J.pairs)) {
    const with_ = next.filter(byMotor).length
    const by = next.map((m, k) => ({ m, k, d: near(pairs.get(m.pack), motor.at) })).filter((x) => calm(x.m) && x.m.looked === undefined && x.d <= (alone ? JEEP.smash.seen : motor.metres) && with_ < most(x.m)).sort((x, y) => x.d - y.d || x.m.pack - y.m.pack)[0]
    if (by === undefined) break
    say(by.m, 'bark')
    next[by.k] = joins(by.m, tick, spot(motor.at), false)
  }
  // Each keeps its own place by it.
  const taken = new Set(next.flatMap((m) => (byMotor(m) && m.follows!.rank !== undefined ? [m.follows!.rank] : [])))
  return next.map((m) => {
    if (!byMotor(m) || m.follows!.rank !== undefined) return m
    let rank = 0
    while (taken.has(rank)) rank++
    taken.add(rank)
    return { ...m, follows: { ...m.follows!, rank } }
  })
}

function joins(m: PairMind, tick: Tick, at: Spot, saw: boolean): PairMind {
  const { until: _u, stands: _s, visits: _v, guards: _g, heading: _h, follows: _f, ...rest } = m
  return { ...rest, knows: 'following', since: tick, follows: { line: MOTOR_LINE, at, ...(saw ? { saw: true as const } : {}) }, sure: Math.min(m.sure, 0.6) }
}

/** How many of them are at the jeep, near enough to strike it, no sooner than they may be. */
export function atTheJeep(motor: Motor | undefined, minds: readonly PairMind[] | undefined, actors: readonly Actor[]): number {
  if (motor === undefined || motor.dead === undefined || motor.dead < JEEP.smash.soonest || minds === undefined) return 0
  const packs = new Set(minds.filter(byMotor).map((m) => m.pack)), jeep = { at: motor.at, yaw: exact.atan2(-motor.ahead.x, -motor.ahead.z) }
  return actors.filter((a) => a.mode !== 'dead' && a.pack !== null && packs.has(a.pack) && -inAJeep(jeep, a.at) <= noseOf(a.kind) + JEEP.smash.reach).length
}
