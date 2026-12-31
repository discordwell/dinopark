/**
 * Unit `breach-animals`. The small ones come in: who hunts him and loses him at a way into his keepers' tunnels that stands open follows him by it. One of the two goes in; the other stays at the way it went by. Two such ways there are: an arch whose bars he
 * has wound up, for they do not come down again, and the round door of a pen whose animal is out, till he shuts it. A third is a hole that something heavy has made in the ceiling (breach/holes.ts): it goes in by that with one leap. By every other door he goes through it is shut behind him, and that ends it.
 *
 * It is heard at the head of the ramp, then its claws on the concrete, then it is seen; and it does not bite but after the growl every hunter gives (step.ts `crouched`, `land`). A tunnel has another end.
 */
import type { Actor, AnimalTickInput, BreachEvent, BreachState } from '../../../contract/breach.ts'
import type { ActorId, PenId, Tick } from '../../../contract/ids.ts'
import type { LandBelow } from '../../../contract/land.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import type { GrateNight } from '../../../contract/room.ts'
import type { MadeSound, PairMind, Prowling } from '../../../contract/prowl.ts'
import { COMES_IN as C } from '../../data/comesIn.ts'
import { HEIGHTS } from '../../data/ground.ts'
import { LAND } from '../../data/land.ts'
import { PROWLERS } from '../../data/prowl.ts'
import { TICK_HZ, TICK_SECONDS } from '../../data/scale.ts'
import * as exact from '../../geom/exactMath.ts'
import { add, distance, scale, sub, type Spot, type Vec2 } from '../../geom/vec2.ts'
import { animalSeesYou, clear, eyeOf, topOfYou } from '../../ground/sight.ts'
import { onwardInTunnel, tunnelMetres } from '../../ground/tunnelNet.ts'
import { fitOf, HUNTER, wayBetween } from '../../ground/ways.ts'
import { below, feetOf, groundAt, moveBody, spotOf, worldOf } from '../../ground/world.ts'
import { tickOf } from '../../ids.ts'
import { floorBelow } from '../../land/place/below.ts'
import { inATunnel } from '../aloft.ts'
import { holesIn, rimOf } from '../holes.ts'
import { yawOf } from './prowlRounds.ts'

const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)
const ago = (tick: Tick, since: Tick): number => (tick as number) - (since as number)

// ---------------------------------------------------------------- the ways in

/** A way into his tunnels that stands open: what shuts it otherwise, by its collider's name; the middle of its sill, a step to either side of it, and where one stands before it goes in: the head of the ramp, or before the door. */
export interface OpenWay { readonly key: string; readonly at: Vec2; readonly outside: Spot; readonly inside: Spot; readonly head: Spot; /** A hole in the ceiling: one goes in and out by it in a leap, from the one spot to the other. */ readonly drop?: true }
/** So far to either side of the sill. */
const STEP = 1.3
const known = new WeakMap<LandBelow, { readonly arches: readonly number[] | undefined; readonly grates: readonly GrateNight[] | undefined; readonly closed: readonly PenId[] | undefined; readonly ways: readonly OpenWay[] }>()
export function openWays(level: Pick<BreachLevel, 'land'>, rooms: Pick<NonNullable<BreachState['rooms']>, 'arches' | 'grates' | 'closed'> | undefined): readonly OpenWay[] {
  const dug = level.land?.below
  if (dug === undefined) return []
  const had = known.get(dug), arches = rooms?.arches, grates = rooms?.grates, closed = rooms?.closed
  if (had !== undefined && had.arches === arches && had.grates === grates && had.closed === closed) return had.ways
  const way = (key: string, at: Vec2, out: Vec2, long: number): OpenWay => {
    const by = (m: number): Vec2 => add(at, scale(out, m)), on = (m: number): Spot => ({ ...by(m), y: groundAt(level as BreachLevel, by(m)) }), into = by(-STEP)
    return { key, at, outside: on(STEP), inside: { ...into, y: floorBelow(dug, into.x, into.z) ?? 0 }, head: on(long + 1) }
  }
  const ways = [...dug.mouths.flatMap((m, n) => ((arches?.[n] ?? 0) >= 1 ? [way(`below:bars:${m.cell}`, m.at, m.out, m.long)] : [])), ...dug.doors.flatMap((d) => (d.open === true && rooms?.closed?.includes(d.pen) !== true ? [way(`below:door:${d.pen}`, d.at, d.out, STEP)] : [])),
    ...holesIn(level, rooms).flatMap((h) => { const rim = rimOf(level as BreachLevel, h.g)[0]; return rim === undefined ? [] : [{ key: h.key, at: h.g.at, outside: rim, head: rim, inside: h.earth.foot, drop: true as const }] })]
  known.set(dug, { arches, grates, closed, ways })
  return ways
}
/** What shuts those otherwise, and stands in no body's way tonight. */
export const openedBelow = (level: Pick<BreachLevel, 'land'>, rooms: Parameters<typeof openWays>[1]): ReadonlySet<string> => new Set(openWays(level, rooms).map((w) => w.key))
/** What goes in under a tunnel's ceiling, and hunts. */
const fits = (a: Pick<Actor, 'kind'>): boolean => a.kind !== 'compy' && HEIGHTS.fits[fitOf(a.kind)].tall <= LAND.tunnel.high

// ---------------------------------------------------------------- what a pair knows

type Input = Pick<AnimalTickInput, 'tick' | 'player' | 'rooms' | 'sounds'>
/**
 * The pair that was after him, now that he is in a tunnel by a way that stands open behind him: one of it follows. Or one that looks for him, for it heard him in there near such a way: that goes in to where it heard him, and knows no more. Null: there is no such way, or none
 * to it, or it was too long ago.
 */
export function followsIn(level: BreachLevel, input: Input, m: PairMind, pair: readonly Actor[]): PairMind | null {
  const { tick, player } = input
  if (m.inside !== undefined || (tick as number) % 5 !== 0 || !inATunnel(level, player) || pair.some((a) => a.mode === 'leap')) return null
  const had = m.hadYou !== undefined && ago(tick, m.hadYou) <= ticks(C.lost.seconds), heard = !had && m.knows === 'searching' && m.sensed !== undefined && ago(tick, m.since) <= ticks(C.lost.heard) && below(level, m.sensed) !== null
  if (!had && !heard) return null
  const at = heard ? m.sensed! : spotOf(level, player), by = openWays(level, input.rooms).map((w) => ({ w, off: tunnelMetres(level, at, w.inside) })).filter((x) => x.off <= C.lost.metres).sort((x, y) => x.off - y.off)[0]?.w
  if (by === undefined) return null
  const near = pair.filter((a) => fits(a) && !inATunnel(level, a)).sort((a, b) => distance(a.at, by.at) - distance(b.at, by.at) || a.id - b.id)[0], way = near === undefined ? null : wayBetween(level, HUNTER(near.kind), spotOf(level, near), by.outside, PROWLERS.looksFor)
  if (near === undefined || way === null || !way.there || way.metres > C.far) return null
  const { until: _u, stands: _s, leads: _l, ends: _e, visits: _v, ...rest } = m, [least, most] = C.waits
  return { ...rest, knows: 'coming', since: tick, sure: had ? 1 : m.sure, senser: near.id, sensed: at, hadYou: had ? tick : m.since, inside: { by: by.key, who: near.id, since: tick, sets: tickOf((tick as number) + ticks(least + (most - least) * (((m.pack as number) * 0.618034) % 1))) } }
}

/** Whether one that is down there with him has him now: before its eyes, by his feet, or by its nose. */
function has(level: BreachLevel, input: Input, a: Actor): boolean {
  const { player } = input
  if (distance(a.at, player.at) <= C.sees && animalSeesYou(level, a, player)) return true
  const loud = Math.max(0, ...(input.sounds ?? []).map((s: MadeSound) => (s.kind === 'step' ? C.hears.step : s.kind === 'run' || s.kind === 'fall' || s.kind === 'shot' || s.kind === 'arch' || s.kind === 'bump' ? C.hears.run : 0)))
  return tunnelMetres(level, a.at, player.at) <= Math.max(C.nose, loud)
}
/** The next tick of such a pair; 'gone': there is nothing for it down there any more, or it has had enough. */
export function staysInside(level: BreachLevel, input: Input, m: PairMind, pair: readonly Actor[], say: (a: Actor, what: 'sniff' | 'casts') => void): PairMind | 'gone' {
  const i = m.inside!, { tick, player } = input, a = pair.find((x) => x.id === i.who)
  if (a === undefined || (a.standoff ?? 0) < 0 || ago(tick, i.since) > ticks(C.most + C.waits[1])) return 'gone'
  // Out by a door that is shut behind him, or up into the open: it is no longer down there that he is.
  if (!inATunnel(level, player)) return 'gone'
  const by = openWays(level, input.rooms).find((w) => w.key === i.by)
  if (by === undefined) return 'gone'
  if (i.nosed === undefined && distance(a.at, by.head) <= 1) { say(a, 'sniff'); return { ...m, inside: { ...i, nosed: tick } } }
  // It has set foot in there: from now on it is there, wherever a body before it holds it on the sill.
  if (i.went === undefined) return inATunnel(level, a) || (by.drop !== true && distance(a.at, by.at) <= STEP + 0.2 && (tick as number) >= (i.sets as number)) ? { ...m, inside: { ...i, went: tick } } : m
  if (has(level, input, a)) return { ...m, sure: 1, hadYou: tick, sensed: spotOf(level, player), inside: i.lost === undefined ? i : (({ lost: _l, ...on }) => on)(i) }
  // Where it last had him, and he is not there: it noses about, and goes.
  if (i.lost === undefined) { if (distance(a.at, m.sensed!) > 1.2) return m; say(a, 'casts'); return { ...m, inside: { ...i, lost: tick } } }
  return ago(tick, i.lost) > ticks(C.noses) ? 'gone' : m
}

// ---------------------------------------------------------------- one of them, down there

/** What step.ts does for one down there: its growl, whether that stands, and whether it has had its seconds. */
interface InsideSteps {
  down(a: Actor, way: readonly Spot[], pace: number): { readonly a: Actor; readonly way: readonly Spot[] }
  growls(a: Actor): Actor
  growling(a: Actor): boolean
  /** It may not begin now: another is in its strike, or he has just been bitten. */
  readonly waits: boolean
  ready(a: Actor): boolean
}

/** A step along the floor of a tunnel, over the sill of a way that stands open too; its body stops at the walls. */
function stepsInside(level: BreachLevel, rooms: Input['rooms'], a: Actor, to: Vec2, pace: number): Actor {
  const gap = distance(a.at, to), { radius, tall } = HEIGHTS.fits.small
  if (gap < 1e-6) return a
  const { at, feet } = moveBody(worldOf(level), a.at, feetOf(level, a), scale(sub(to, a.at), Math.min(1, (pace * TICK_SECONDS) / gap)), radius, tall, TICK_SECONDS, true, openedBelow(level, rooms))
  return { ...a, at, feet, facing: yawOf(a.at, to) }
}

/** In by a hole, or out: one leap from its rim to beside the earth under it, or back up; nothing is in its way there. Up over the edge first, and then down; or up from the floor, and over it. */
function leaps(a: Actor, from: Spot, to: Spot): Actor {
  const long = Math.max(0.1, distance(from, to)), left = Math.max(0, Math.min(long, distance(a.at, to)) - C.drops * TICK_SECONDS), share = 1 - left / long, high = to.y < from.y ? share * Math.sqrt(share) : 1 - (1 - share) * Math.sqrt(1 - share)
  // Its feet no quicker than any bound has them, and to the end though the rest of it is there already.
  const was = a.feet ?? from.y, by = HEIGHTS.bound.speed * TICK_SECONDS, feet = Math.max(was - by, Math.min(was + by, from.y + (to.y - from.y) * high))
  return { ...a, at: add(to, scale(sub(from, to), left / long)), feet, facing: yawOf(from, to) }
}
/** So near either end of it one leaps, or has come down. */
const AT_IT = 0.3
/** Whether it is on its way through that one: between the two ends of its leap, and its feet neither on the floor of the tunnel nor on the ground. */
const inTheAir = (a: Actor, by: OpenWay): boolean => distance(a.at, by.outside) + distance(a.at, by.inside) < distance(by.outside, by.inside) + 0.1 && a.feet !== undefined && a.feet > by.inside.y + 0.02 && a.feet < by.outside.y - 0.02

const PROWLS: ReadonlySet<Actor['mode']> = new Set(['prowl', 'feeding', 'alert', 'home'])
const does = (a: Actor, what: Prowling['does'], tick: Tick, way?: readonly Spot[]): Actor => {
  // A growl it has given stays given: at a corner it would growl anew at every sight of him.
  const { shown: _s, sensedAt: _p, wire: _w, ...rest } = a
  return { ...rest, mode: 'prowl', timer: 0, prowl: { does: what, since: PROWLS.has(a.mode) && a.prowl?.does === what ? a.prowl.since : tick, ...(way === undefined ? {} : { way }) } }
}
const wayThere = (level: BreachLevel, a: Actor, to: Spot): readonly Spot[] => {
  const had = a.prowl?.way
  return had !== undefined && had.length > 0 && distance(had.at(-1)!, to) < 0.6 ? had : [...(wayBetween(level, HUNTER(a.kind), spotOf(level, a), to, PROWLERS.looksFor)?.at.slice(1) ?? []), to]
}

/** One tick of one of a pair whose mind is `inside`: the one that goes in, and the other at the way it went by. */
export function insideOn(level: BreachLevel, input: Input, a: Actor, m: PairMind, steps: InsideSteps, events: BreachEvent[]): Actor {
  const { tick, player, rooms } = input, i = m.inside!, by = openWays(level, rooms).find((w) => w.key === i.by)
  if (by === undefined) return does(a, 'listens', tick)
  if (a.id !== i.who) {
    const off = distance(a.at, by.head), to = off <= C.mate ? null : { ...add(by.head, scale(sub(a.at, by.head), C.mate / off)), y: by.head.y }
    if (to === null || distance(a.at, to) <= 0.6 || (a.prowl?.does === 'goes' && (a.prowl.way?.length ?? 0) === 0)) return { ...does(a, 'listens', tick), facing: yawOf(a.at, by.at) }
    const on = steps.down(a, wayThere(level, a, to), C.pace.there)
    return does(on.a, 'goes', tick, on.way)
  }
  if (i.went === undefined) {
    // To the head of the ramp, a nose into it, and down; past the bars by its own legs, for the walking net ends there.
    if (i.nosed === undefined) { const on = steps.down(a, wayThere(level, a, by.head), C.pace.there); return does(on.a, on.way.length === 0 ? 'sniffs' : 'goes', tick, on.way) }
    if (tick < i.sets) return { ...does(a, 'sniffs', tick), facing: yawOf(a.at, by.at) }
    if (by.drop === true) {
      if (distance(a.at, by.outside) <= AT_IT || inTheAir(a, by)) return leaps(does(a, 'runs', tick), by.outside, by.inside)
      const on = steps.down(a, wayThere(level, a, by.outside), C.pace.scents)
      // Its way ends some hands short of there: the last of it straight on.
      return on.way.length > 0 ? does(on.a, 'goes', tick, on.way) : does(stepsInside(level, rooms, a, by.outside, C.pace.scents), 'goes', tick)
    }
    if (distance(a.at, by.outside) > 0.5 && distance(a.at, by.at) > STEP) { const on = steps.down(a, wayThere(level, a, by.outside), C.pace.scents); return on.way.length > 0 ? does(on.a, 'goes', tick, on.way) : does(stepsInside(level, rooms, a, by.inside, C.pace.scents), 'goes', tick) }
    return does(stepsInside(level, rooms, a, by.inside, C.pace.scents), 'goes', tick)
  }
  const now = m.hadYou === tick, gap = distance(a.at, player.at), open = now && clear(level, eyeOf(level, a), topOfYou(level, player)), him = yawOf(a.at, player.at)
  if (a.mode === 'crouch') {
    if (a.timer - TICK_SECONDS > 1e-9) return { ...a, timer: a.timer - TICK_SECONDS, facing: him }
    if (!open || gap > C.reaches || !steps.ready(a)) return { ...a, mode: 'stalk', timer: 0 }
    events.push({ kind: 'leap', actor: a.id })
    return { ...a, mode: 'leap', timer: C.leaps, facing: him }
  }
  if (now) {
    const { prowl: _p, ...bare } = a, runs: Actor = { ...bare, mode: 'stalk', timer: 0 }, near = open && gap <= C.growls, on = near && !steps.waits && !steps.growling(runs) ? steps.growls(runs) : runs
    if (near && gap <= C.springs) return !steps.waits && steps.ready(on) ? { ...on, mode: 'crouch', timer: C.coils, facing: him } : { ...on, facing: him }
    return stepsInside(level, rooms, on, open ? player.at : onwardInTunnel(level, a.at, player.at, 2, rooms), near ? C.pace.growls : C.pace.runs)
  }
  if (!inATunnel(level, a)) return does(stepsInside(level, rooms, a, by.inside, C.pace.scents), 'goes', tick)
  const last = m.sensed ?? by.inside
  if (distance(a.at, last) <= 1.2) return { ...does(a, 'sniffs', tick), facing: a.facing + 0.9 * exact.sin(((tick as number) * 2 * Math.PI) / ticks(1.8)) * TICK_SECONDS * 3 }
  return does(stepsInside(level, rooms, a, onwardInTunnel(level, a.at, last, 2, rooms), C.pace.scents), 'goes', tick)
}

/** One that is down there with nothing to hunt: out by the open way that is nearest, and up. Null: it is not down there. */
export function goesOut(level: BreachLevel, input: Input, a: Actor): Actor | null {
  // Up through a hole: it lands on the edge of it, wherever in its leap it is.
  const up = inATunnel(level, a) ? undefined : openWays(level, input.rooms).find((w) => w.drop === true && inTheAir(a, w))
  if (up !== undefined) return leaps(does(a, 'runs', input.tick), up.inside, up.outside)
  if (!inATunnel(level, a)) return null
  const by = openWays(level, input.rooms).map((w) => ({ w, off: tunnelMetres(level, a.at, w.inside) })).sort((x, y) => x.off - y.off)[0]
  if (by === undefined || by.off === Infinity) return does(a, 'listens', input.tick)
  if (by.w.drop === true && (distance(a.at, by.w.inside) <= AT_IT || inTheAir(a, by.w))) return leaps(does(a, 'runs', input.tick), by.w.inside, by.w.outside)
  const to = by.w.drop !== true && (distance(a.at, by.w.inside) <= 0.8 || distance(a.at, by.w.at) < STEP) ? by.w.outside : distance(a.at, by.w.inside) <= 1 ? by.w.inside : onwardInTunnel(level, a.at, by.w.inside, 2, input.rooms)
  return does(stepsInside(level, input.rooms, a, to, C.pace.leaves), 'goes', input.tick)
}

/** Which of them are down there with him: he is no longer safe from those, though from all others. */
export const inThereWithHim = (level: BreachLevel, player: AnimalTickInput['player'], minds: readonly PairMind[]): ReadonlySet<ActorId> =>
  new Set(!inATunnel(level, player) ? [] : minds.flatMap((m) => (m.inside?.went === undefined ? [] : [m.inside.who])))
