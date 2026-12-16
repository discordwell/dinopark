import { describe, expect, it } from 'vitest'
import { createColliderSet } from '../core/geom/colliders.ts'
import { buildNavGrid } from '../core/geom/nav.ts'
import { distance } from '../core/geom/vec2.ts'
import { STEP_SECONDS } from '../game/tech/loop.ts'
import { NAV_CELL, PLAYER_RADIUS, SEEKER_RADIUS, SEEKER_START, START, YARD, YARD_BOUNDS, stepSeeker, stepWalker } from './yard.ts'

const set = createColliderSet(YARD)
const still = { moveX: 0, moveZ: 0, yawDelta: 0, pitchDelta: 0, sprint: false, fire: false, interact: false }

describe('the tech yard', () => {
  it('stops a walker heading north against the corridor wall', () => {
    let w = START
    for (let k = 0; k < 90; k++) w = stepWalker(set, w, { ...still, moveZ: 1 }, STEP_SECONDS)
    expect(w.touched).toBe(true)
    expect(w.position.x).toBeCloseTo(0, 9)
    expect(w.position.z).toBeCloseTo(7.15 + PLAYER_RADIUS, 3)
  })

  it('lets the seeker out of its pen and up to the player', () => {
    const nav = buildNavGrid(set, YARD_BOUNDS, NAV_CELL, SEEKER_RADIUS)
    let s = SEEKER_START
    for (let k = 0; k < 30 * 30; k++) s = stepSeeker(set, nav, s, START.position, STEP_SECONDS)
    expect(distance(s.position, START.position)).toBeLessThan(2)
    expect(s.sees).toBe(true)
  })
})
