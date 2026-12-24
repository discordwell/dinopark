/** The first-person eye between two 30 Hz ticks, as a display faster than the tick draws it. */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { ScreenView } from '../../contract/view.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { seedOf } from '../../core/ids.ts'
import { IDLE_UI, viewOf } from '../../core/view/screen.ts'
import { corridorBreachState, corridorLevel } from '../../testing/levels.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { betweenTicks } from './hooks.ts'

const level = corridorLevel()
const game: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park: buildPark(PLANS.THRILL_SEEKER), risk: riskOf(PLANS.THRILL_SEEKER), level, breach: corridorBreachState(level) }
const now = game.breach.player
const view = viewOf(game, IDLE_UI, [])
const camera = (v: ScreenView | null) => {
  if (v?.screen !== 'firstPerson') throw new Error('not a first-person view')
  return v.view.camera
}
const still = { yaw: 0, pitch: 0 }

describe('betweenTicks', () => {
  it('draws the eye the fraction of the way from the player before the tick to the player now', () => {
    const then = { ...now, at: { x: now.at.x - 0.2, z: now.at.z + 0.1 }, walkedMetres: now.walkedMetres - 0.22 }
    const half = camera(betweenTicks(view, then, now, still, 0.5))
    expect(half.at.x).toBeCloseTo(now.at.x - 0.1, 9)
    expect(half.at.z).toBeCloseTo(now.at.z + 0.05, 9)
    expect(half.walked).toBeCloseTo(now.walkedMetres - 0.11, 9)
    expect(camera(betweenTicks(view, then, now, still, 1))).toEqual(camera(view))
  })

  it('turns the drawn view by the look not yet ticked, never past the pitch limit', () => {
    const turned = camera(betweenTicks(view, now, now, { yaw: 0.3, pitch: 5 }, 0.5))
    expect(turned.yaw).toBeCloseTo(camera(view).yaw + 0.3, 9)
    expect(turned.pitch).toBe(PLAYER.pitchLimit)
  })

  it('moves an eye the view puts away from the player (the opening at its door) only by the player\'s own move', () => {
    const away = view?.screen === 'firstPerson' ? { ...view, view: { ...view.view, camera: { ...view.view.camera, at: { ...view.view.camera.at, x: now.at.x + 3 } } } } : view
    const then = { ...now, at: { x: now.at.x - 0.2, z: now.at.z } }
    expect(camera(betweenTicks(away, then, now, still, 0.5)).at.x).toBeCloseTo(now.at.x + 3 - 0.1, 9)
    expect(camera(betweenTicks(away, now, now, still, 0.5)).at.x).toBeCloseTo(now.at.x + 3, 9)
  })

  // Playtest far-2 (2026-12-24): the dashboard and the wheel went for a frame of the drive now and then: the eye was drawn a third of a metre back, in the seat's back.
  it('draws the jeep that carries him with the eye, and nothing else', () => {
    if (view?.screen !== 'firstPerson') throw new Error('not a first-person view')
    const thing = (key: string) => ({ ...view.view.entities[0]!, key, at: { x: now.at.x, y: 0, z: now.at.z } })
    const lamp = { key: 'lamp:jeep:0:head', at: { x: now.at.x, y: 0, z: now.at.z }, colour: 0, on: true }
    const drives: ScreenView = { ...view, view: { ...view.view, entities: [thing('jeep:0'), thing('jeep:wheel:0'), thing('jeep:1')], lamps: [lamp], rides: { entities: ['jeep:0', 'jeep:wheel:0'], lamps: 'lamp:jeep:0:' } } }
    const then = { ...now, at: { x: now.at.x - 0.36, z: now.at.z } }
    const at = betweenTicks(drives, then, now, still, 0.25)
    if (at?.screen !== 'firstPerson') throw new Error('not a first-person view')
    expect(at.view.camera.at.x).toBeCloseTo(view.view.camera.at.x - 0.27, 9)
    expect(at.view.entities.map((e) => now.at.x - e.at.x)).toEqual([expect.closeTo(0.27, 9), expect.closeTo(0.27, 9), 0])
    expect(now.at.x - at.view.lamps[0]!.at.x).toBeCloseTo(0.27, 9)
  })

  it('draws a jump, such as a reload at a station, at once', () => {
    const then = { ...now, at: { x: now.at.x + 40, z: now.at.z } }
    expect(camera(betweenTicks(view, then, now, still, 0)).at).toEqual(camera(view).at)
  })
})
