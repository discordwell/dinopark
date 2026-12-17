/**
 * Regression (2026-12-17, the first stranger's night, deaths 1 to 6): a death reloaded the save on
 * the same tick, so the last thing seen was the frame before the hit; a compy leaping from about
 * three metres was below the bottom of the frame, and nobody saw what killed them. R80: the last
 * sight is held, turned to the animal that hit you, then one red beat, then the restart.
 */
import { describe, expect, it } from 'vitest'
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView, FirstPersonView, HudView } from '../../contract/view.ts'
import { DEATH_BEAT, NIGHT_PRINT } from '../../core/data/look.ts'
import { aimAt, createDeathBeat, killerOf } from './death.ts'

const entity = (key: string, asset: EntityView['asset'], x: number, z: number, clip: EntityView['clip']): EntityView =>
  ({ key, asset, at: { x, y: 0, z }, facing: 0, clip, clipTime: 0.2, scale: 1, length: null, tint: 'none' })

// You walk north (yaw 0 faces -z), eye level; a compy lands at you 2.2 m ahead and a little right,
// another feeds further off, and a lamp post stands nearer than both.
const compy = entity('actor:3', 'animal.compy', 0.5, -2.2, 'leap')
const view = (reloads: number, entities: readonly EntityView[]): FirstPersonView => ({
  camera: { at: { x: 0, y: 1.65, z: 0 }, yaw: 0, pitch: 0, fovDegrees: NIGHT_PRINT.fovDegrees, walked: 0, hitSecondsAgo: null },
  entities,
  lamps: [],
  lighting: 'breachNight',
  rain: false,
  hud: { reloads, prompt: null, hold: null, caption: null, map: null, detail: [] } as unknown as HudView,
  sounds: [],
  moments: [],
  glints: [],
  opening: null,
})
const before = view(0, [entity('lamp:1', 'prop.lamp', 0.5, -1, 'on'), entity('actor:9', 'animal.compy', -5, -6, 'eat'), compy, entity('held:hands', 'fp.hands', 0, 0, 'idle')])
const restart = view(1, [entity('held:hands', 'fp.hands', 0, 0, 'idle')])

/** Degrees below (negative) or above the frame's centre line that the middle of `e` lies, seen with `pitch`. */
const offCentre = (pitch: number, e: EntityView) => {
  const d = Math.hypot(e.at.x, e.at.z)
  const middle = assetSpec(e.asset).size[1] * DEATH_BEAT.aimHeight
  return (Math.atan2(middle - 1.65, d) - pitch) * (180 / Math.PI)
}

describe('R80: you see what kills you', () => {
  it('the compy landing at 2.2 m was below the level frame, and the beat puts it at the centre', () => {
    const half = NIGHT_PRINT.fovDegrees / 2
    // The bug: at eye height the compy's whole body is below the bottom of the frame.
    expect(offCentre(0, { ...compy, scale: 1 })).toBeLessThan(-half)
    expect(killerOf(before)?.key).toBe('actor:3')
    const aim = aimAt(before, compy)
    expect(Math.abs(offCentre(aim.pitch, compy))).toBeLessThan(0.01)
  })

  it('a death holds the last sight turned to the killer, then a red beat on the restart, then the restart alone', () => {
    const beat = createDeathBeat()
    expect(beat.frame(before, 1 / 30)).toEqual({ view: before, red: 0, beat: false })
    const first = beat.frame(restart, 1 / 30)
    expect(first.beat).toBe(true)
    expect(first.view.entities.map((e) => e.key)).toContain('actor:3')
    let frame = first
    for (let t = 0; t < DEATH_BEAT.turnSeconds + 0.1; t += 1 / 30) frame = beat.frame(restart, 1 / 30)
    const aim = aimAt(before, compy)
    expect(frame.view.camera.pitch).toBeCloseTo(aim.pitch, 5)
    expect(frame.view.camera.yaw).toBeCloseTo(aim.yaw, 5)
    // The leap runs on, so it lands in view.
    expect(frame.view.entities.find((e) => e.key === 'actor:3')!.clipTime).toBeGreaterThan(compy.clipTime + DEATH_BEAT.turnSeconds)
    while (frame.beat) frame = beat.frame(restart, 1 / 30)
    expect(frame.view).toBe(restart)
    expect(frame.red).toBeGreaterThan(0.9)
    for (let t = 0; t < DEATH_BEAT.redSeconds; t += 1 / 30) frame = beat.frame(restart, 1 / 30)
    expect(frame).toEqual({ view: restart, red: 0, beat: false })
  })
})
