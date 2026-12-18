import { describe, expect, it } from 'vitest'
import type { EntityView, FirstPersonView } from '../../contract/view.ts'
import { createFigures } from './figures.ts'

const view = (): FirstPersonView =>
  ({ camera: { at: { x: 0, y: 1.65, z: 0 }, yaw: 0, pitch: 0, fovDegrees: 52, walked: 0, hitSecondsAgo: null }, entities: [], lamps: [], lighting: 'breachNight', rain: false, hud: {} as FirstPersonView['hud'], sounds: [], moments: [], glints: [], opening: null })
// Round six, step 1 (stranger J, sprawling 16:00: "a standing teal figure with a red light at chest height ... gone
// 2.5 s later"): a member who lived a hit hung in front of the eye for the hit's window and was then gone, in view.
describe('createFigures', () => {
  const man = (x: number, z: number, clipTime: number): EntityView => ({ key: 'member:2', asset: 'person.detail', at: { x, y: 0, z }, facing: 0, clip: 'fire', clipTime, scale: 1, length: null, tint: 'none', variant: 2 })
  const looking = (yaw: number, entities: EntityView[]): FirstPersonView => ({ ...view(), camera: { ...view().camera, yaw }, entities })
  it('keeps where he was first drawn, and keeps him in view until the first frame he is off the print', () => {
    const figures = createFigures()
    // Ahead is -Z at yaw 0. The view stands him by the eye's look; turning drags him along, the screen does not.
    expect(figures.sync([man(0, -3, 0.1)], looking(0, []))[0]!.at).toMatchObject({ x: 0, z: -3 })
    expect(figures.sync([man(1, -3, 0.5)], looking(0.2, []))[0]!.at).toMatchObject({ x: 0, z: -3 })
    // The hit's window ends while he is on the print: he stays, in his last pose.
    const kept = figures.sync([], looking(0.2, []))
    expect(kept).toHaveLength(1)
    expect(kept[0]).toMatchObject({ key: 'member:2', clip: 'fire', clipTime: 0.5, at: { x: 0, z: -3 } })
    // Looked away: gone, and not back when you look again.
    expect(figures.sync([], looking(Math.PI, []))).toEqual([])
    expect(figures.sync([], looking(0, []))).toEqual([])
  })
  it('lets one go at once who was off the print when the view let him go', () => {
    const figures = createFigures()
    figures.sync([man(0, 3, 0.1)], looking(0, []))
    expect(figures.sync([], looking(0, []))).toEqual([])
  })
  it('leaves a body where the view lays it', () => {
    const figures = createFigures()
    const body: EntityView = { ...man(0, -3, 5), clip: 'death' }
    expect(figures.sync([body], looking(0, []))).toEqual([body])
    expect(figures.sync([{ ...body, at: { x: 2, y: 0, z: -3 } }], looking(0, []))[0]!.at.x).toBe(2)
  })
})
