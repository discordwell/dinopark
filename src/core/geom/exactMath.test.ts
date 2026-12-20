import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import * as exact from './exactMath.ts'

/** A fixed spread of inputs: small, the angles the rules turn by, whole circles, far past them, and the edges. */
function inputs(): number[] {
  const out: number[] = []
  let s = 20261220
  const next = (): number => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
  for (const span of [1e-9, 1e-3, 1, 7, 100, 1e4, 1.6e6, 1e9, 1e300]) for (let i = 0; i < 4000; i++) out.push((next() * 2 - 1) * span)
  return out
}

const FUNCTIONS: Record<string, (x: number, y: number) => number> = {
  sin: (x) => exact.sin(x),
  cos: (x) => exact.cos(x),
  tan: (x) => exact.tan(x),
  atan: (x) => exact.atan(x),
  asin: (x) => exact.asin(Math.max(-1, Math.min(1, x))),
  atan2: (x, y) => exact.atan2(y, x),
  hypot: (x, y) => exact.hypot(x, y, x - y),
  hypot2: (x, y) => exact.hypot2(x, y),
}
/** Each function's answers on the inputs, as the hash of their bits. */
function digest(fns: Record<string, (x: number, y: number) => number>): Record<string, string> {
  const xs = inputs()
  return Object.fromEntries(
    Object.entries(fns).map(([name, f]) => {
      const out = new Float64Array(xs.length)
      xs.forEach((x, i) => (out[i] = f(x, xs[(i * 7 + 3) % xs.length]!)))
      return [name, createHash('sha1').update(new Uint8Array(out.buffer)).digest('hex').slice(0, 10)]
    }),
  )
}

describe('exact math (R189 (4): the same park from the same seed on every machine)', () => {
  // Made on Node 24 on x64, where each equals Math's own answer on every input below 2^19 pi / 2 (tools/same-bits.ts
  // counts them). Made of exact steps, they cannot differ on another machine; if these hashes do, the rules differ.
  it('gives the same bits on every machine', () => {
    expect(digest(FUNCTIONS)).toEqual({
      sin: '7d0175f12d',
      cos: '428222aec4',
      tan: 'ba5ce5afb6',
      atan: '9ff6075820',
      asin: '7229fff4fd',
      atan2: '4aea7bc0eb',
      hypot: '73da5c4513',
      hypot2: 'd8a28c28ea',
    })
  })

  it('keeps the specials of Math', () => {
    const specials = [0, -0, 1, -1, 0.5, Infinity, -Infinity, NaN, 5e-324, -5e-324, 1e-310, 1e308, -1e308, Math.PI, Math.PI / 2]
    for (const x of specials) {
      expect(exact.sin(x)).toBe(Math.sin(x))
      expect(exact.cos(x)).toBe(Math.cos(x))
      expect(exact.tan(x)).toBe(Math.tan(x))
      expect(exact.atan(x)).toBe(Math.atan(x))
      if (Math.abs(x) <= 1 || !Number.isFinite(x)) expect(exact.asin(x)).toBe(Math.asin(x))
      for (const y of specials) {
        expect(exact.atan2(y, x)).toBe(Math.atan2(y, x))
        expect(exact.hypot(y, x)).toBe(Math.hypot(y, x))
        expect(exact.hypot2(y, x)).toBe(Math.hypot(y, x))
      }
    }
    expect(exact.hypot()).toBe(0)
    expect(exact.hypot(3, 4, 12)).toBe(13)
  })

  it('takes whole powers by products', () => {
    expect(exact.square(-3)).toBe(9)
    expect(exact.powInt(0.5, 3)).toBe(0.125)
    expect(exact.powInt(7, 0)).toBe(1)
  })

  it('takes powers in 1024ths by square roots, and refuses any other', () => {
    for (const x of [0, 0.3, 0.75, 2, 1e6]) {
      expect(exact.powDyadic(x, 0.5)).toBe(Math.sqrt(x))
      expect(exact.powDyadic(x, 2.25)).toBe(x * x * Math.sqrt(Math.sqrt(x)))
      expect(exact.powDyadic(x, 1.75)).toBeCloseTo(Math.pow(x, 1.75), 8 - Math.log10(Math.max(1, x ** 1.75)))
    }
    expect(() => exact.powDyadic(2, 0.3)).toThrow(/1024ths/)
    expect(() => exact.powDyadic(-1, 0.5)).toThrow(/negative/)
  })
})
