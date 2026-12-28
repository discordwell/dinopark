/** His hands on a screen that draws oftener than the rules tick (handsBetween.ts): on their way between two ticks, and never through a chamber or back from a shot. */
import { describe, expect, it } from 'vitest'
import type { OwnHandsView } from '../../contract/ownHands.ts'
import { createHandsBetween, handsBetween } from './handsBetween.ts'

const REST: OwnHandsView = {
  gun: 'revolver', drawn: 1, raised: 0, aim: { yaw: 0, pitch: 0 }, hammer: 0, trigger: 0, turned: 0, turn: 0, chambers: ['live', 'live', 'live', 'live', 'live', 'live'], shot: null, open: 0, loading: null, palm: 0,
  magazine: null, reach: null, took: null, walk: { metres: 0, pace: 'still' }, low: 0, seconds: 3, hurt: false, binding: null, bound: false,
}
const next = (more: Partial<OwnHandsView>): OwnHandsView => ({ ...REST, seconds: 3 + 1 / 30, ...more })

describe('between two ticks', () => {
  it('what moves is on its way, and at the tick it is there', () => {
    const was = { ...REST, raised: 0.2, open: 0.4 }, now = next({ raised: 0.4, open: 0.6 })
    expect(handsBetween(was, now, 0.5)).toMatchObject({ raised: expect.closeTo(0.3), open: expect.closeTo(0.5) })
    expect(handsBetween(was, now, 1)).toBe(now)
  })
  it('the wires in his fist go up and fall between them too, and begin at their beginning', () => {
    const at = { x: 0, y: 1, z: 0 }, torn = (seconds: number): Pick<OwnHandsView, 'torn'> => ({ torn: { seconds, at } })
    expect(handsBetween({ ...REST, ...torn(1) }, next(torn(1.2)), 0.5).torn).toEqual({ seconds: expect.closeTo(1.1), at })
    expect(handsBetween(REST, next(torn(0)), 0.5).torn).toEqual({ seconds: 0, at })
  })
  it('the cylinder goes on the way it is turned as a chamber comes round, and not back through it', () => {
    const was = { ...REST, turn: 0.8, turned: 4 }
    expect(handsBetween(was, next({ turn: 0, turned: 5 }), 0.5).turn).toBeCloseTo(-0.1)
    expect(handsBetween({ ...REST, turn: -0.8, turned: 4 }, next({ turn: 0, turned: 9 }), 0.5).turn).toBeCloseTo(0.1)
  })
  it('a hammer falls at once and a shot begins at its beginning; another round is not the last one wound back', () => {
    const shot = handsBetween({ ...REST, hammer: 1, turn: 1, shot: 2 }, next({ hammer: 0, turn: 0, turned: 1, shot: 0 }), 0.5)
    expect([shot.hammer, shot.shot, shot.turn]).toEqual([0, 0, 0])
    expect(handsBetween({ ...REST, open: 1, loading: { of: 'round', share: 0.97 } }, next({ open: 1, loading: { of: 'round', share: 0.06 } }), 0.5).loading!.share).toBe(0.06)
  })
  it('another gun is not half the one before', () => {
    const now = next({ gun: 'rifle', raised: 0 })
    expect(handsBetween({ ...REST, raised: 1 }, now, 0.5)).toBe(now)
  })
  it('two frames to a tick: the first half way, the second there', () => {
    const frames = createHandsBetween(), now = next({ raised: 0.5 })
    frames(REST, 1 / 60)
    frames(REST, 1 / 60)
    expect(frames(now, 1 / 60).raised).toBeCloseTo(0.25)
    expect(frames(now, 1 / 60).raised).toBeCloseTo(0.5)
  })
})
