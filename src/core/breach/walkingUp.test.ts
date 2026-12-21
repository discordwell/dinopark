/**
 * The coordinating session's ruling L (2026-12-21, R205), its rules half: walking with the map up, your mark goes with you.
 * Three step-mode players walked with the map up and saw their mark stand still or jitter (night-step-31 to -33). Replayed
 * on the same build: the first step of a walk set the circle to the walking tightest at once (3 m to 12 m in one tick,
 * its middle out by up to 7 m), and a loose circle closing as you walked carried its middle back toward you, so with
 * the error ahead of you it stood still. What a player meets now: the mark moves on the paper as they walk, from the
 * first step, and settles only as fast as it can while moving with them.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { BEARINGS } from '../data/mapNight.ts'
import { nightOf } from '../frontback/night.ts'
import { distance, forward, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { drawnBearings, withWay } from './mapNight.ts'

/** Out of the checkpoint on compact, the night's animals dead, standing where control comes back and facing its clear way. */
function outOfTheDoor(): BreachAct {
  const found = referencePark('compact')
  let act = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')
  while (act.breach.opening !== null) {
    const next = advanceBreach(act, nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    act = next.state
  }
  return { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
}

const step = (act: BreachAct, walk: boolean): BreachAct => {
  const next = advanceBreach(act, { ...IDLE_INPUT, map: true, ...(walk ? { moveZ: 1 } : {}) })
  if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
  return next.state
}

const middleOf = (act: BreachAct): Vec2 => drawnBearings(act.breach.mapNight!.bearings, act.breach.player.at, act.breach.player.yaw).centre

describe('R205 (L): walking with the map up, the mark goes with you', () => {
  const start = outOfTheDoor()

  it('a circle closed standing does not jump as you set off: it loosens as a walk loosens it', () => {
    let act = start
    for (let i = 0; i < 4 * 30; i++) act = step(act, false)
    expect(act.breach.mapNight!.bearings.circleMetres).toBeLessThan(BEARINGS.tightestWalking.circleMetres / 2)
    let worst = 0
    for (let i = 0; i < 30; i++) {
      const was = act
      act = step(act, true)
      const walked = distance(was.breach.player.at, act.breach.player.at)
      const grew = act.breach.mapNight!.bearings.circleMetres - was.breach.mapNight!.bearings.circleMetres
      expect(grew, `tick ${i}`).toBeLessThanOrEqual((BEARINGS.circleGrowsMetres * walked) / BEARINGS.metresWalked + 1e-9)
      worst = Math.max(worst, distance(middleOf(was), middleOf(act)) - walked)
    }
    // The middle never moves more than a step past your own in a tick (before: 2 m and more on the first step).
    expect(worst).toBeLessThan(0.25)
    expect(distance(start.breach.player.at, act.breach.player.at)).toBeGreaterThan(2)
  })

  it('a loose circle whose error lies ahead of you still goes on with you as it closes', () => {
    const ahead = forward(start.breach.player.yaw)
    const night = start.breach.mapNight!
    const bearings = { ...night.bearings, circleMetres: 40, off: { share: BEARINGS.truthMost, angle: exact.atan2(ahead.z, ahead.x) } }
    let act: BreachAct = { ...start, breach: { ...start.breach, mapNight: { ...night, bearings } } }
    act = step(act, false)
    const from = middleOf(act)
    const at = act.breach.player.at
    for (let i = 0; i < 2 * 30; i++) act = step(act, true)
    const walked = distance(at, act.breach.player.at)
    const went = (middleOf(act).x - from.x) * ahead.x + (middleOf(act).z - from.z) * ahead.z
    expect(walked).toBeGreaterThan(3)
    expect(went / walked).toBeGreaterThanOrEqual(1 - BEARINGS.truthMost * BEARINGS.walkingUp!.closesPerMetre - 0.02)
    expect(act.breach.mapNight!.bearings.circleMetres).toBeLessThan(40)
  })
})
