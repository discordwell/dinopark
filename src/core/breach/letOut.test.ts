/**
 * Sprawling seed 7, 2026-12-23: a scripted player dropped off a sunk pen's edge at its slanted corner, landed with his body in the wall under it, and pushed
 * every way for half an hour without moving. No wall holds a player who stands in it.
 */
import { expect, it } from 'vitest'
import { IDLE_INPUT, type PlayerState } from '../../contract/breach.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { distance } from '../geom/vec2.ts'
import { oneNight } from '../testing/oneNight.ts'
import { movePlayer } from './player.ts'

it('who stands in a wall walks out of it, whichever way but into it he goes', () => {
  const { level, breach } = oneNight('sprawling')
  const at = { x: 95.4678807450892, z: 287.6768069919997 }
  for (const yaw of [0, 0.5, 1, 5.2, 5.8]) {
    let you: PlayerState = { ...breach.player, at, feet: -2.1, yaw, underground: null, inside: null, stance: 'walk' }
    for (let i = 0; i < 30; i++) you = { ...you, ...movePlayer(level, you, { ...IDLE_INPUT, moveZ: 1 }, TICK_SECONDS).player, stance: 'walk' }
    expect(distance(you.at, at), `${yaw}`).toBeGreaterThan(1)
    expect(you.feet).toBeLessThan(-1.5)
  }
})
