/**
 * Unit `breach-animals`. How the big one goes on the one night (R335): by the net every body of that night walks (ground/ways.ts), as wide as it is, over
 * bridges and between houses, up no edge and down none. Until 2026-12-23 it went by the flat night's grid, on which a sunk pen and a district of
 * houses are solid: sent to where you were, it had no way and trod on the spot (two-1, 1610 to 1618: "the steps kept exactly the same loudness"), and
 * after the last siren on compact it could not come at all.
 */
import type { HeadlineState } from '../../../contract/breach.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { HEIGHTS } from '../../data/ground.ts'
import { TICK_HZ, TICK_SECONDS } from '../../data/scale.ts'
import * as exact from '../../geom/exactMath.ts'
import { add, distance, scale, sub, type Spot, type Vec2 } from '../../geom/vec2.ts'
import { netOf, openNear, walksStraight, hasWay, wayBetween, wayDown, type Gait } from '../../ground/ways.ts'
import { groundAt, moveBody, spotOf, worldOf } from '../../ground/world.ts'
import { tickOf } from '../../ids.ts'
import { wrapAngle } from '../player.ts'
import { wayOut } from '../power.ts'
import { costFrom, fieldTo, wayPoints } from '../way.ts'
import { yawOf } from './prowlRounds.ts'

export const BIG_BODY: Gait = { fit: 'big', bounds: false }
const BODY = BIG_BODY
/** Places of the net it looks at for a way, how often it may ask for one, and how near a point of its way is passed. */
const LOOKS = 24000
/** Farther off than this it is not looked for so. */
const FAR = 110
const ASKS_SECONDS = 0.8
const PASSED = 0.6
/** Its middle this far off you as it goes by: half as wide as the widest, and a step. */
const KEEPS = 2.6
/** Degrees a second it turns its body, metres it steps on while it does. */
const TURNS = 150

/** Whether this night's big one goes by the net. */
export const bigByNet = (level: BreachLevel): boolean => (level.rooms !== undefined || level.road !== undefined) && level.heights !== undefined

/** The place nearest `p` it can stand at, `metres` off at most; null: none. */
export const bigStands = (level: BreachLevel, p: Vec2, metres = 4): Spot | null => openNear(level, BODY.fit, { x: p.x, z: p.z, y: groundAt(level, p) }, metres)

/**
 * The way to a place: looked for as far as `LOOKS`; to one farther off, down the park's own grid where that joins the two, else by the way out, where that is
 * worked out (`warmWay`): down it from here to where the way out from there comes in, and up that.
 */
function wayTo(level: BreachLevel, here: Spot, to: Spot): readonly Spot[] {
  const found = distance(here, to) > FAR ? null : wayBetween(level, BODY, here, to, LOOKS)
  if (found?.there === true) return found.at.slice(1)
  const thin = (way: readonly Vec2[]): readonly Spot[] => way.filter((_, i) => i % 2 === 1 || i === way.length - 1).map((p) => ({ x: p.x, z: p.z, y: groundAt(level, p) }))
  const out = wayOut(level), gate: Spot = { x: out.x, z: out.z, y: groundAt(level, out) }
  const mine = wayDown(level, here, gate, 2, BODY), its = mine === null ? null : wayDown(level, to, gate, 2, BODY)
  if (mine !== null && its !== null) {
    for (const [i, m] of mine.entries()) {
      const k = its.findIndex((p) => distance(p.at, m.at) <= 3 && walksStraight(netOf(level), BODY, m.at, p.at))
      if (k >= 0) return thin([...mine.slice(1, i + 1), ...its.slice(0, k + 1).reverse()].map((p) => p.at))
    }
  }
  const field = fieldTo(level, to, 1)
  if (Number.isFinite(costFrom(level, field, here))) return thin(wayPoints(level, field, here).map((w) => w.at).slice(1))
  return found?.at.slice(1) ?? []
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
  while (left.length > 0 && distance(h.at, left[0]!) <= PASSED) left = left.slice(1)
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
  // Held by something its way did not have: from here again.
  if (distance(moved.at, h.at) < speed * pace * TICK_SECONDS * 0.1) return { ...kept, facing, way: { ...way, left: [] } }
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
