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
