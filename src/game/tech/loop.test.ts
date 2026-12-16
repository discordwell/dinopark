import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/rng.ts'
import { createLoop, STEP_SECONDS } from './loop.ts'

function recorded() {
  const steps: number[] = []
  const renders: { alpha: number; frameSeconds: number }[] = []
  const loop = createLoop(
    { step: (dt) => steps.push(dt), render: (alpha, frameSeconds) => renders.push({ alpha, frameSeconds }) },
    { headless: true },
  )
  return { loop, steps, renders }
}

describe('createLoop, headless', () => {
  it('runs 90 steps of 1/30 s and one draw for three seconds', () => {
    const { loop, steps, renders } = recorded()
    loop.advance(3)
    expect(steps).toHaveLength(90)
    expect(new Set(steps)).toEqual(new Set([STEP_SECONDS]))
    expect(renders).toEqual([{ alpha: expect.closeTo(0, 6), frameSeconds: 3 }])
  })

  it('carries the remainder to the next call and reports it as the draw fraction', () => {
    const { loop, steps, renders } = recorded()
    loop.advance(0.05)
    expect(steps).toHaveLength(1)
    expect(renders[0]?.alpha).toBeCloseTo(0.5, 9)
    loop.advance(0.02)
    expect(steps).toHaveLength(2)
    expect(renders[1]?.alpha).toBeCloseTo(0.1, 9)
  })

  it('draws without stepping for zero seconds, and rejects a negative or endless advance', () => {
    const { loop, steps, renders } = recorded()
    loop.advance(0)
    expect(steps).toHaveLength(0)
    expect(renders).toHaveLength(1)
    expect(() => loop.advance(-1)).toThrow(RangeError)
    expect(() => loop.advance(Infinity)).toThrow(RangeError)
    expect(() => loop.advance(NaN)).toThrow(RangeError)
  })

  it('takes the same number of steps however the time is split', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const rng = createRng(seed)
      const { loop, steps } = recorded()
      let total = 0
      for (let k = 0; k < 200; k++) {
        const chunk = rng.pick([1 / 30, 1 / 60, 0.1, 0.25, rng.next() * 0.2])
        total += chunk
        loop.advance(chunk)
      }
      expect(Math.abs(steps.length - total * 30)).toBeLessThan(1)
    }
  })
})
