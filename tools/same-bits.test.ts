/**
 * R189 (4): his side's Mac made five of the six pinned levels differently from this machine at the same seed. ECMAScript
 * leaves the last bit of Math.sin, cos, atan2, hypot and their kin to the engine, and a one-bit change in Math.sin's
 * results moves exactly those five (all but thin). The rules now take them from src/core/geom/exactMath.ts; this proves
 * that making the levels and playing a whole night, through the proof's player as well, never asks Math for one.
 */
import { createHash } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { seedOf } from '../src/core/ids.ts'
import { doorNight } from './night-lead.ts'
import { playNight } from './night-measure.ts'
import { nightOn } from './night-parks.ts'
import { proofPlayer } from './proof/player.ts'
import { nodeEngine, playRun } from './proof/run.ts'

const UNSPECIFIED = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh', 'exp', 'expm1', 'log', 'log1p', 'log2', 'log10', 'pow', 'cbrt', 'hypot'] as const

/** Three parks, each at two seeds. */
const PINNED = (['compact', 'sprawling', 'exposed'] as const).flatMap((place) => [[place, 1], [place, 2]] as const)

describe('the rules ask Math for nothing whose last bit the engine picks', () => {
  const calls = new Map<string, number>()
  beforeEach(() => {
    calls.clear()
    for (const name of UNSPECIFIED) {
      const real = Math[name] as (...a: number[]) => number
      vi.spyOn(Math, name).mockImplementation((...a: number[]) => {
        calls.set(name, (calls.get(name) ?? 0) + 1)
        return real(...a)
      })
    }
  })
  afterEach(() => vi.restoreAllMocks())

  it('making the six pinned levels', () => {
    for (const [place, seed] of PINNED) doorNight(place, seed)
    expect(Object.fromEntries(calls)).toEqual({})
  }, 60_000)

  it("a whole night of the scripted first-timer's on the compact park", () => {
    const { final } = playNight(nightOn('compact', 1), 'firstTimer')
    expect(final.act).toBe('ending')
    expect(Object.fromEntries(calls)).toEqual({})
  }, 120_000)

  it("the proof's run r2, day to ending", async () => {
    const seed = seedOf(3)
    const run = await playRun(seed, nodeEngine(seed), proofPlayer(), { moves: 20_000, clockSeconds: 7200 })
    expect(run.ended).toBe(true)
    expect(Object.fromEntries(calls)).toEqual({})
  }, 120_000)
})

/**
 * Node 25 made all six pinned levels differently from Node 24 at the same seed, though its Math matched: the band broke
 * a tie in Array.prototype.sort with a draw, and for a comparator that is not consistent (a draw, a NaN, a boolean)
 * ECMAScript leaves the order and the number of compares to the engine. V8 14 compares other pairs than V8 13 on 3 to 7
 * items, so the draws after the sort moved. With a consistent comparator every stable sort gives one order; this makes
 * the levels and plays r2 under two other stable sorts, one asking cmp(right, left) < 0 and one cmp(left, right) > 0 (a
 * boolean comparator never answers below 0), and wants what the engine's own sort gives.
 */
describe("the rules' order never rests on the engine's sort", () => {
  type Cmp = (a: unknown, b: unknown) => number
  type Ahead = (cmp: Cmp, right: unknown, left: unknown) => boolean
  const byString: Cmp = (a, b) => (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0)
  /** A bottom-up merge sort, stable, with ECMAScript's default comparator and undefined last. */
  const mergeSorted = (items: readonly unknown[], cmp: Cmp | undefined, ahead: Ahead): unknown[] => {
    let runs: unknown[][] = items.filter((x) => x !== undefined).map((x) => [x])
    while (runs.length > 1) {
      const merged: unknown[][] = []
      for (let i = 0; i < runs.length; i += 2) {
        const left = runs[i]!
        const right = runs[i + 1] ?? []
        const out: unknown[] = []
        let l = 0
        let r = 0
        while (l < left.length && r < right.length) out.push(ahead(cmp ?? byString, right[r], left[l]) ? right[r++] : left[l++])
        merged.push([...out, ...left.slice(l), ...right.slice(r)])
      }
      runs = merged
    }
    return [...(runs[0] ?? []), ...items.filter((x) => x === undefined)]
  }
  const sortsBy = (ahead: Ahead): void => {
    vi.spyOn(Array.prototype, 'sort').mockImplementation(function (this: unknown[], cmp?: Cmp) {
      mergeSorted(this, cmp, ahead).forEach((x, i) => (this[i] = x))
      return this
    } as never)
    vi.spyOn(Array.prototype, 'toSorted').mockImplementation(function (this: unknown[], cmp?: Cmp) {
      return mergeSorted(this, cmp, ahead)
    } as never)
  }
  const others: [string, Ahead][] = [
    ['cmp(right, left) < 0', (cmp, right, left) => cmp(right, left) < 0],
    ['cmp(left, right) > 0', (cmp, right, left) => cmp(left, right) > 0],
  ]
  const hash = (x: unknown): string => createHash('sha1').update(JSON.stringify(x)).digest('hex').slice(0, 10)
  const levels = (): string[] => PINNED.map(([place, seed]) => hash(doorNight(place, seed).level))
  const r2 = async (): Promise<string> => {
    const seed = seedOf(3)
    const run = await playRun(seed, nodeEngine(seed), proofPlayer(), { moves: 20_000, clockSeconds: 7200 })
    return `${run.ended} ${run.moves} ${hash(run.final)}`
  }
  afterEach(() => vi.restoreAllMocks())

  it('making the six pinned levels', () => {
    const engine = levels()
    for (const [name, ahead] of others) {
      sortsBy(ahead)
      expect({ name, levels: levels() }).toEqual({ name, levels: engine })
      vi.restoreAllMocks()
    }
  }, 120_000)

  it("the proof's run r2, day to ending", async () => {
    const engine = await r2()
    for (const [name, ahead] of others) {
      sortsBy(ahead)
      expect({ name, r2: await r2() }).toEqual({ name, r2: engine })
      vi.restoreAllMocks()
    }
  }, 240_000)
})
