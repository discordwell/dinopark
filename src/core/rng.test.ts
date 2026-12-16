import { describe, expect, it } from 'vitest'
import { createRng, type Rng } from './rng.ts'

const draw = (rng: Rng, count: number): number[] => Array.from({ length: count }, () => rng.next())

describe('createRng', () => {
  it('gives the same sequence for the same seed and a different one for another seed', () => {
    expect(draw(createRng(7), 1000)).toEqual(draw(createRng(7), 1000))
    expect(draw(createRng(7), 10)).not.toEqual(draw(createRng(8), 10))
  })

  it('replays a saved seed exactly across builds', () => {
    // A seed saved by one build must replay the same run in the next, so these values are pinned.
    const rng = createRng(20261216)
    expect([rng.next(), rng.next(), rng.next()]).toEqual([
      0.3659997908398509, 0.7047260843683034, 0.764179150108248,
    ])
    expect(rng.int(1000)).toBe(57)
    expect(createRng(20261216).fork('park').next()).toBe(0.7823113908525556)
  })

  it('keeps next() in [0, 1) and spreads int(n) over every value in [0, n)', () => {
    const rng = createRng(1)
    for (const x of draw(rng, 10_000)) {
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThan(1)
    }
    const counts = new Map<number, number>()
    for (let i = 0; i < 6000; i++) {
      const n = rng.int(6)
      counts.set(n, (counts.get(n) ?? 0) + 1)
    }
    expect([...counts.keys()].sort()).toEqual([0, 1, 2, 3, 4, 5])
    for (const count of counts.values()) expect(count).toBeGreaterThan(850)
  })

  it('picks every element of an array and nothing else', () => {
    const rng = createRng(3)
    const seen = new Set(Array.from({ length: 300 }, () => rng.pick(['a', 'b', 'c'])))
    expect([...seen].sort()).toEqual(['a', 'b', 'c'])
  })
})

describe('fork', () => {
  it('gives the same child for the same label and different children for different labels', () => {
    expect(draw(createRng(5).fork('spawns'), 20)).toEqual(draw(createRng(5).fork('spawns'), 20))
    expect(draw(createRng(5).fork('spawns'), 20)).not.toEqual(draw(createRng(5).fork('weather'), 20))
  })

  it('gives a child that does not depend on how far the parent has drawn', () => {
    const fresh = createRng(5)
    const drawn = createRng(5)
    draw(drawn, 37)
    expect(draw(drawn.fork('spawns'), 20)).toEqual(draw(fresh.fork('spawns'), 20))
  })

  it('leaves the parent sequence unchanged when the child draws', () => {
    const plain = createRng(5)
    const forked = createRng(5)
    draw(forked.fork('spawns'), 50)
    expect(draw(forked, 20)).toEqual(draw(plain, 20))
  })
})
