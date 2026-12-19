/**
 * The feel lane, round one, step 7 (strangers local-3 and local-4 at a real frame rate: "about 1 more minute went to
 * snagging on a lamp post, a palm trunk, a pillar and rope posts"): a runner held straight at a post a little off its
 * middle slides round it at full pace, and loses under a quarter second to it (tools/feel/snag.ts measures each kind
 * in the reference parks).
 */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { PLAYER } from '../data/breach.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { movePlayer } from './player.ts'

const base = corridorLevel()
/** Yaw -PI/2 faces east (+x). */
const EAST = -Math.PI / 2

/** Seconds a sprint east from `from` takes to go `metres` east, on `level`. */
function sprint(level: BreachLevel, from: { x: number; z: number }, metres: number): number {
  let p: PlayerState = { ...corridorBreachState(level).player, at: from, yaw: EAST, sprintLeft: 1e6 }
  for (let t = 1; t < 10 / TICK_SECONDS; t++) {
    p = movePlayer(level, p, { ...IDLE_INPUT, moveZ: 1, sprint: true }, TICK_SECONDS).player
    if (p.at.x - from.x >= metres) return t * TICK_SECONDS
  }
  return Infinity
}

describe('nothing small snags a runner', () => {
  // A post of each size the rules have: a platform's leg (0.32, 0.39 m) and a forest trunk (0.5 m).
  for (const radius of [0.32, 0.39, 0.5]) {
    test(`a post of ${radius} m, met 5% to 50% of the way off its middle, costs a sprint under a quarter second`, () => {
      const start = corridorPoint(7, 10)
      const post = { x: start.x + 6, z: start.z }
      const level: BreachLevel = { ...base, geometry: { ...base.geometry, colliders: [{ id: 'post', shape: { kind: 'circle', center: post, radius }, blocksMove: true, blocksSight: false }] } }
      const open: BreachLevel = { ...base, geometry: { ...base.geometry, colliders: [] } }
      for (const share of [0.05, 0.15, 0.3, 0.5]) {
        const from = { x: start.x, z: start.z + share * (radius + PLAYER.radius) }
        const lost = sprint(level, from, 12) - sprint(open, from, 12)
        expect(lost, `${share} of the way off`).toBeLessThan(0.25)
      }
    })
  }
})

/**
 * The feel lane, round two, step 4 (round one left "a runner pushed past a post can still stop dead against the corner
 * of a box made of walls (a relay case)": 3.97 s on the exposed park): a run held into an outside corner slides round
 * it; an inside corner, or the joint of a fence's two spans in one line, is a wall and stops you.
 */
describe('corners that stop a run', () => {
  const start = corridorPoint(7, 10)
  const open: BreachLevel = { ...base, geometry: { ...base.geometry, colliders: [] } }
  type Wall = { readonly a: { x: number; z: number }; readonly b: { x: number; z: number } }
  const walled = (walls: readonly Wall[], thickness = 0.1): BreachLevel => ({
    ...base,
    geometry: { ...base.geometry, colliders: walls.map((w, i) => ({ id: `wall:${i}`, shape: { kind: 'wall' as const, a: w.a, b: w.b, thickness }, blocksMove: true, blocksSight: true })) },
  })
  const at = (dx: number, dz: number) => ({ x: start.x + dx, z: start.z + dz })

  test('a box of walls met head on a little off its corner: the runner slides round it', () => {
    // A relay's case as the exposed park has it: four walls, a face 6 m ahead square to the run, its corner 0.1 m to the side.
    const box = walled([
      { a: at(6, 0.1), b: at(6, 1.25) },
      { a: at(6, 1.25), b: at(7.15, 1.25) },
      { a: at(7.15, 1.25), b: at(7.15, 0.1) },
      { a: at(7.15, 0.1), b: at(6, 0.1) },
    ])
    for (const off of [0.15, 0.3, 0.5]) {
      const from = at(0, off)
      expect(sprint(box, from, 12) - sprint(open, from, 12), `${off} m in from its corner`).toBeLessThan(1)
    }
  })

  test('an inside corner is a wall: a run into it stops', () => {
    // An L opening west: the run goes east along its south arm into the corner.
    const corner = walled([
      { a: at(6, 0), b: at(6, 10) },
      { a: at(6, -0.5), b: at(-4, -0.5) },
    ], 0.3)
    expect(sprint(corner, at(0, -0.1), 12)).toBe(Infinity)
  })

  test('the joint of two spans of a fence in one line is a wall: a run into it stops', () => {
    const fence = walled([
      { a: at(6, -10), b: at(6, 0.2) },
      { a: at(6, 0.2), b: at(6, 10) },
    ], 0.3)
    expect(sprint(fence, at(0, 0), 12)).toBe(Infinity)
    expect(sprint(fence, at(0, 0.3), 12)).toBe(Infinity)
  })
})

/**
 * Round sixteen, Addendum 21 (f) (night-local-6: "I ran into a picnic table, a wall, a building front and a fence, and
 * stopped dead each time"): a run held into a long wall at a slant slides along it at the pace it ran; only a run
 * nearly straight at it stops.
 */
describe('a run slides along what it hits', () => {
  const start = corridorPoint(7, 10)
  // A long wall 3 m east, running north-south.
  const wall: BreachLevel = { ...base, geometry: { ...base.geometry, colliders: [{ id: 'wall', shape: { kind: 'wall', a: { x: start.x + 3, z: start.z - 30 }, b: { x: start.x + 3, z: start.z + 30 }, thickness: 0.3 }, blocksMove: true, blocksSight: true }] } }
  const slid = (degrees: number): number => {
    const yaw = EAST + (degrees * Math.PI) / 180
    let p: PlayerState = { ...corridorBreachState(wall).player, at: start, yaw, sprintLeft: 1e6 }
    for (let t = 0; t < 2 / TICK_SECONDS; t++) p = movePlayer(wall, p, { ...IDLE_INPUT, moveZ: 1, sprint: true }, TICK_SECONDS).player
    return Math.hypot(p.at.x - start.x, p.at.z - start.z)
  }
  test('at 30 and 50 degrees off straight at it, two seconds of sprint cover nearly their full length', () => {
    for (const d of [30, 50, -30]) expect(slid(d), `${d} degrees`).toBeGreaterThan(PLAYER.sprint * 2 * 0.9)
  })
  test('nearly straight at it, the run stops against it', () => {
    expect(slid(5)).toBeLessThan(3.5)
  })
})
