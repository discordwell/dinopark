/**
 * Unit `breach-animals`. How the big one goes on the one night (R335): by the net every body of that night walks (ground/ways.ts), as wide as it is, over
 * bridges and between houses, up no edge and down none. Until 2026-12-23 it went by the flat night's grid, on which a sunk pen and a district of
 * houses are solid: sent to where you were, it had no way and trod on the spot (two-1, 1610 to 1618: "the steps kept exactly the same loudness"), and
 * after the last sensor on compact it could not come at all.
 */
import type { HeadlineState } from '../../../contract/breach.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { BIG_ONE_NIGHT } from '../../data/animals.ts'
import { HEIGHTS } from '../../data/ground.ts'
import { TICK_HZ, TICK_SECONDS } from '../../data/scale.ts'
import * as exact from '../../geom/exactMath.ts'
import { nearestOnSegment } from '../roomPlace.ts'
import { add, distance, scale, sub, type Spot, type Vec2 } from '../../geom/vec2.ts'
import { netOf, openNear, walksStraight, hasWay, wayBetween, wayDown, type Gait, type Net } from '../../ground/ways.ts'
import { fitsAt, groundAt, moveBody, spotOf, worldOf } from '../../ground/world.ts'
import { tickOf } from '../../ids.ts'
import { wrapAngle } from '../player.ts'
import { wayOut } from '../power.ts'
import { yawOf } from './prowlRounds.ts'

export const BIG_BODY: Gait = { fit: 'big', bounds: false }
const BODY = BIG_BODY
/** Places of the net it looks at for a way, how often it may ask for one, and how near a point of its way is passed. */
const LOOKS = 24000
/** Farther off than this it is not looked for so. */
const FAR = 110
/** Metres it crosses over from its own way out to that of where it goes. */
const OVER = 30
const ASKS_SECONDS = 0.8
const PASSED = 0.6
const ON = 0.12
const LIP = 1.2
/** Its middle this far off you as it goes by: half as wide as the widest, and a step. */
const KEEPS = 2.6
/** Degrees a second it turns its body, metres it steps on while it does. */
const TURNS = 150

/** Whether this night's big one goes by the net. */
export const bigByNet = (level: BreachLevel): boolean => (level.rooms !== undefined || level.road !== undefined) && level.heights !== undefined

/** The place nearest `p` it can stand at, `metres` off at most; null: none. */
export const bigStands = (level: BreachLevel, p: Vec2, metres = 4): Spot | null => openNear(level, BODY.fit, { x: p.x, z: p.z, y: groundAt(level, p) }, metres)

/**
 * The way to a place: looked for as far as `LOOKS`; to one farther off by the way out, which is worked out while the opening plays (`warmWay`): down it from here to
 * where the way out from there comes in, and up that.
 */
function wayTo(level: BreachLevel, here: Spot, to: Spot): readonly Spot[] {
  const found = distance(here, to) > FAR ? null : wayBetween(level, BODY, here, to, LOOKS)
  if (found?.there === true) return found.at.slice(1)
  const out = wayOut(level), gate: Spot = { x: out.x, z: out.z, y: groundAt(level, out) }
  const from = begins(level, here, gate), mine = wayDown(level, from, gate, 0, BODY), its = mine === null ? null : wayDown(level, to, gate, 0, BODY)
  if (mine === null || its === null) return []
  const on = (way: readonly Spot[]): readonly Spot[] => (from === here ? way : [from, ...way])
  // Over from the one to the other where that is shortest: only where the two met, it went off to the meeting and came back by whom it had left (sprawling, his first minute).
  const net = netOf(level), over: { readonly i: number; readonly k: number; readonly metres: number }[] = []
  for (let i = 0; i < mine.length; i += 6) for (let k = 0; k < its.length; k += 6) {
    const gap = distance(mine[i]!.at, its[k]!.at)
    if (gap <= OVER) over.push({ i, k, metres: mine[i]!.metres + gap + its[k]!.metres })
  }
  over.sort((a, b) => a.metres - b.metres)
  let tried = 0, at: Vec2 | null = null
  for (const o of over) {
    const [m, t] = [mine[o.i]!.at, its[o.k]!.at]
    // Beside one that would not do, no other is asked.
    if (at !== null && distance(at, m) < 4) continue
    if (walksStraight(net, BODY, m, t)) return on(pulled(net, [...mine.slice(0, o.i + 1), ...its.slice(0, o.k + 1).reverse()].map((q) => q.at)))
    at = m
    if (++tried >= 60) break
  }
  const round = new Map(its.map((q, k) => [`${Math.round(q.at.x)},${Math.round(q.at.z)}`, k]))
  for (const [i, m] of mine.entries()) {
    const k = round.get(`${Math.round(m.at.x)},${Math.round(m.at.z)}`)
    if (k !== undefined && walksStraight(net, BODY, m.at, its[k]!.at)) return on(pulled(net, [...mine.slice(0, i + 1), ...its.slice(0, k + 1).reverse()].map((q) => q.at)))
  }
  return []
}

/**
 * Where its way begins: here, or the nearest place round it that has one. On its straight walk between two good places the net's cell under it may be one of a closed corner
 * beside: from there it had no way anywhere, and stood for minutes while he walked three hundred metres off (exposed seed 4, 2026-12-24).
 */
function begins(level: BreachLevel, here: Spot, gate: Spot): Spot {
  if (hasWay(level, here, gate, BODY)) return here
  for (const off of [1, 1.5, 2, 3, 4, 5]) for (let k = 0; k < 12; k++) {
    const p = { x: here.x + exact.cos((k * Math.PI) / 6) * off, z: here.z + exact.sin((k * Math.PI) / 6) * off }, at = bigStands(level, p, 0.6)
    if (at !== null && Math.abs(at.y - here.y) <= LIP && hasWay(level, at, gate, BODY)) return at
  }
  return here
}

/** A way node by node, drawn tight: each place the farthest its body walks straight to from the last (every second one it cut corners, and was held at them). */
function pulled(net: Net, way: readonly Spot[]): readonly Spot[] {
  const out: Spot[] = []
  for (let k = 0; k < way.length - 1; ) {
    let far = k + 1
    for (let step = 16; step >= 1; step = Math.floor(step / 2)) while (far + step < way.length && far + step - k <= 40 && walksStraight(net, BODY, way[k]!, way[far + step]!)) far += step
    out.push(way[far]!)
    k = far
  }
  return out
}

/** Whether it gets from one place to another without a long way round: its walk across his way was given a far side it could not reach, and it stood (exposed, 2026-12-24). */
export function bigGets(level: BreachLevel, from: Vec2, to: Vec2): boolean {
  const a: Spot = { x: from.x, z: from.z, y: groundAt(level, from) }, b = bigStands(level, to)
  if (b === null) return false
  if (walksStraight(netOf(level), BODY, a, b)) return true
  const way = wayTo(level, a, b)
  return way.length > 0 && way.reduce((m, p, i) => m + distance(i === 0 ? a : way[i - 1]!, p), 0) <= distance(a, b) * 1.5 + 4
}

/** How near its walk from one place to another comes to `you`, metres: by the ways it goes, and not by the line between; 0 where it has none. */
export function bigPasses(level: BreachLevel, from: Vec2, to: Vec2, you: Vec2): number {
  const at = (p: Vec2): Spot => ({ x: p.x, z: p.z, y: groundAt(level, p) })
  const goal = bigStands(level, to) ?? at(to)
  const way = walksStraight(netOf(level), BODY, at(from), goal) ? [goal] : wayTo(level, at(from), goal)
  if (way.length === 0) return 0
  return way.reduce((near, p, i) => Math.min(near, distance(you, nearestOnSegment(you, i === 0 ? from : way[i - 1]!, p))), Infinity)
}

/** The place nearest `p` it can stand at and has a way out to the gate from, so that it can come there from anywhere it goes; null: none, or not worked out yet. */
export function bigComesTo(level: BreachLevel, p: Vec2): Spot | null {
  const at = bigStands(level, p), out = wayOut(level)
  return at !== null && hasWay(level, at, { x: out.x, z: out.z, y: groundAt(level, out) }, BODY) ? at : null
}

/** One tick of its walk to `to` at `speed`; standing, turned to it, where there is no way. About its errands it goes round `you`, never through (two-2, 1626). */
export function bigGoes(level: BreachLevel, h: HeadlineState, to: Vec2, speed: number, tick: number, you?: Vec2): HeadlineState {
  const here = spotOf(level, h)
  const goal: Spot = { x: to.x, z: to.z, y: groundAt(level, to) }
  let way = h.way
  if (walksStraight(netOf(level), BODY, here, goal)) way = { toward: to, left: [goal], asked: tickOf(tick) }
  else if (way === undefined || ((distance(way.toward, to) > 1.5 || (way.left.length === 0 && distance(h.at, to) > PASSED * 2)) && tick >= (way.asked as number) + ASKS_SECONDS * TICK_HZ)) {
    way = { toward: to, left: wayTo(level, here, bigStands(level, to) ?? goal), asked: tickOf(tick) }
  }
  let left = way.left
  // Passed beside it only where the next is straight on from here: at a bridge's foot it cut the corner, went under the deck and came back for it all night (compact).
  while (left.length > 0 && (distance(h.at, left[0]!) <= ON || (distance(h.at, left[0]!) <= PASSED && (left.length === 1 || walksStraight(netOf(level), BODY, here, left[1]!))))) left = left.slice(1)
  const next = left[0]
  const kept = { ...h, way: left === way.left ? way : { ...way, left } }
  if (next === undefined) return kept
  const want = yawOf(h.at, next)
  const off = wrapAngle(want - h.facing)
  const most = (TURNS * Math.PI * TICK_SECONDS) / 180
  const facing = wrapAngle(h.facing + Math.max(-most, Math.min(most, off)))
  const pace = Math.abs(off) > 1.4 ? 0.25 : Math.abs(off) > 0.6 ? 0.6 : 1
  const gap = distance(h.at, next)
  const moved = moveBody(worldOf(level), h.at, here.y, roundYou(h.at, scale(sub(next, h.at), Math.min(gap, speed * pace * TICK_SECONDS) / gap), you), HEIGHTS.moves, HEIGHTS.fits.big.tall, TICK_SECONDS, false)
  if (distance(moved.at, h.at) < speed * pace * TICK_SECONDS * 0.1) {
    // Held at the lip of a floor its way goes up onto, beside where it would have stepped over it: up it.
    const by = HEIGHTS.bound.speed * TICK_SECONDS
    if (gap <= LIP && Math.abs(next.y - here.y) <= LIP) return { ...kept, at: add(h.at, scale(sub(next, h.at), Math.min(gap, speed * pace * TICK_SECONDS) / gap)), feet: here.y + Math.max(-by, Math.min(by, next.y - here.y)), facing }
    // It has come to stand in something, with its shoulder in a footbridge's deck after a charge: out of that to where it fits, or it stood there for the rest of the night, three
    // metres from the hut he hid in (exposed seeds 2 and 6, 2026-12-24).
    const out = fitsAt(worldOf(level), h.at, here.y, HEIGHTS.moves, HEIGHTS.fits.big.tall) ? null : bigStands(level, h.at)
    if (out !== null && distance(out, h.at) > 1e-3) {
      // By no less than its longest step: at a slower errand's pace the thing it stands in put it back as far each tick (island 52's last road, 2026-12-30).
      const step = Math.min(1, (Math.max(speed, BIG_ONE_NIGHT.pace.cuts) * TICK_SECONDS) / distance(out, h.at)), at = add(h.at, scale(sub(out, h.at), step))
      return { ...kept, at, feet: here.y + (out.y - here.y) * step, facing, way: { ...way, left: [], asked: tickOf((tick as number) - ASKS_SECONDS * TICK_HZ) } }
    }
    // Held by something its way did not have: from here again.
    return { ...kept, facing, way: { ...way, left: [] } }
  }
  return { ...kept, at: moved.at, feet: moved.feet, facing }
}

/** A step kept `KEEPS` off you: on round you the way it was going. */
function roundYou(from: Vec2, step: Vec2, you: Vec2 | undefined): Vec2 {
  if (you === undefined) return step
  const off = sub(add(from, step), you), by = exact.hypot2(off.x, off.z)
  if (by >= KEEPS || by < 1e-6 || by >= distance(from, you)) return step
  const across = { x: -off.z / by, z: off.x / by }
  const way = across.x * step.x + across.z * step.z >= 0 ? 1 : -1
  return scale(across, way * exact.hypot2(step.x, step.z))
}

/** Whether it has a way in hand to go on by. */
export const bigUnderWay = (h: HeadlineState): boolean => h.way === undefined || h.way.left.length > 0

/** Whether the way it walks is far longer than the line to where it goes. */
export function bigGoesRound(h: HeadlineState): boolean {
  if (h.goal === undefined || h.way === undefined || h.way.left.length === 0 || distance(h.way.toward, h.goal) > 1.5) return false
  const metres = h.way.left.reduce((t, p, i) => t + distance(i === 0 ? h.at : h.way!.left[i - 1]!, p), 0)
  return metres > 2.2 * distance(h.at, h.goal) + 25
}

/** Sent off, it has come as far as it goes, and stands. */
export const bigHasGone = (h: HeadlineState): boolean => h.phase === 'away' && (h.goal === undefined || distance(h.at, h.goal) <= STOPS || !bigUnderWay(h))
export const STOPS = 1.5
