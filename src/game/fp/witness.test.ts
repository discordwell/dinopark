/**
 * The round-seven strangers heard two members die for them and saw neither: the hit lands behind you as
 * often as ahead. For the hit's window the drawn eye turns to the man falling, and back.
 */
import { describe, expect, it } from 'vitest'
import type { EntityView, FirstPersonView } from '../../contract/view.ts'
import { WITNESS } from '../../core/data/look.ts'
import { LOOK } from '../../core/view/firstPersonView.ts'
import { witnessed } from './witness.ts'

const member: EntityView = { key: 'member:2', asset: 'person.detail', at: { x: 0, y: 0, z: 3.5 }, facing: Math.PI, clip: 'death', clipTime: 0.5, scale: 1, length: null, tint: 'none' }
const view = (ago: number | null, intercept = true): FirstPersonView =>
  ({
    camera: { at: { x: 0, y: 1.65, z: 0 }, yaw: 0, pitch: 0, fovDegrees: 52, walked: 0, hitSecondsAgo: ago },
    entities: [member],
    ...(intercept ? { intercept: { member: 'member:2', by: null } } : {}),
  }) as unknown as FirstPersonView

describe('the eye turns to the member falling for you', () => {
  it('turns from where you look to him behind you, holds, and gives your aim back by the end of the hit', () => {
    // You look along -Z (yaw 0); he fell 3.5 m behind you (+Z), so to face him is a half turn.
    expect(witnessed(view(0)).camera.yaw).toBeCloseTo(0)
    const held = witnessed(view((WITNESS.inSeconds + WITNESS.holdUntilSeconds) / 2)).camera
    expect(Math.abs(Math.cos(held.yaw) + 1)).toBeLessThan(1e-9)
    expect(held.pitch).toBeLessThan(0)
    expect(witnessed(view(WITNESS.holdUntilSeconds + WITNESS.outSeconds)).camera).toMatchObject({ yaw: 0, pitch: 0 })
    // A hit you took yourself, or one he lived, turns nothing.
    expect(witnessed(view(0.6, false)).camera.yaw).toBe(0)
    expect(witnessed(view(null)).camera.yaw).toBe(0)
  })

  // R123 (round ten): "the moment holds long enough to see who he was and what took him, about two seconds".
  it('holds on him for most of two seconds and gives the eye back inside the hit\'s window', () => {
    expect(Math.abs(Math.cos(witnessed(view(1.5)).camera.yaw) + 1)).toBeLessThan(1e-9)
    expect(WITNESS.holdUntilSeconds + WITNESS.outSeconds).toBeLessThanOrEqual(LOOK.hitShowSeconds)
    expect(LOOK.hitShowSeconds).toBeGreaterThanOrEqual(2)
  })
})
