/** The view that goes along with something (follow.ts): calm on the way to it, and exactly with it once there. */
import { describe, expect, it } from 'vitest'
import { follow, viewOf, type Follow } from './follow.ts'
import { halfHeight, stepFor, type IsoView } from './iso.ts'

const FRAME = 1 / 60
const view = (x: number, z: number, half: number): IsoView => ({ target: { x, z }, step: stepFor(half) })
/** Runs it, and gives each frame's place, and how sharply it changes its speed at the worst, in heights of the picture a second and a second. */
function runs(goes: (t: number) => IsoView, from: IsoView, seconds: number) {
  let f: Follow | null = null, was: readonly [number, number] = [0, 0], sharpest = 0
  const seen: Follow[] = []
  for (let t = FRAME; t <= seconds; t += FRAME) {
    f = follow(f, from, goes(t), FRAME)
    sharpest = Math.max(sharpest, Math.hypot(f.speed[0] - was[0], f.speed[1] - was[1]) / FRAME / (2 * halfHeight(f.at[2])))
    was = [f.speed[0], f.speed[1]]
    seen.push(f)
  }
  return { seen, sharpest, end: viewOf(seen.at(-1)!) }
}

describe('the view goes along', () => {
  // Filmed on the town's last evening, 2026-12-26: 79 heights a second and a second at each new part of it.
  it('leaves for another place without a jolt, and comes to rest on it', () => {
    const { seen, sharpest, end } = runs((t) => (t < 4 ? view(100, 100, 35) : view(330, 210, 60)), view(300, 240, 200), 12)
    expect(sharpest).toBeLessThan(2.5)
    expect(end.target.x).toBeCloseTo(330, 6)
    expect(halfHeight(end.step)).toBeCloseTo(60, 6)
    expect(Math.hypot(seen.at(-1)!.speed[0], seen.at(-1)!.speed[1])).toBeCloseTo(0, 6)
  })
  it('is exactly with what walks once it is there, and takes up its speed on the way', () => {
    const { seen, sharpest } = runs((t) => view(40 + t * 8, 90, 31), view(90, 60, 80), 8), last = seen.at(-1)!
    expect(last.at[0]).toBeCloseTo(last.to[0], 6)
    expect(last.speed[0]).toBeCloseTo(8, 4)
    expect(sharpest).toBeLessThan(2.5)
  })
  it('stands while the page does', () => {
    const a = follow(null, view(10, 10, 40), view(60, 10, 40), FRAME), b = follow(a, view(10, 10, 40), view(60, 10, 40), 0)
    expect(b.at).toEqual(a.at)
  })
})
