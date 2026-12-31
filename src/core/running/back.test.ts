/** Z takes back what he did today, one press a step, as far as the day began (D319). day-6, 2026-12-27: five fountains laid for lamps, "Z takes back only the last one: 4.8M gone". */
import { beforeAll, describe, expect, it } from 'vitest'
import { SCENERY, type SceneryKind } from '../data/scenery.ts'
import { act, type Action } from '../frontback/actions.ts'
import { since } from '../frontback/since.ts'
import { SH, SW, refusedAt } from '../frontback/pieces.ts'
import { backNow, paidNow } from './back.ts'
import { DAY_TICKS } from './clock.ts'
import { playRunning } from './play.ts'
import { settled } from './rounds.ts'
import { cashOf, type Run } from './state.ts'
import { enter, tickRun } from './step.ts'

let run: Run
const wait = (ticks: number): void => { for (let i = 0; i < ticks; i++) tickRun(run) }
const does = (action: Action): void => { if (!enter(run, { tick: run.tick, kind: 'act', action })) throw new Error(`refused: ${action.type}`) }
const back = (): boolean => enter(run, { tick: run.tick, kind: 'back' })
const lays = (kind: SceneryKind): Action => {
  for (let spot = 0; spot < SW * SH; spot++) { const put = { kind, spot, turn: 'south' as const, look: 0, ink: 0 }; if (!refusedAt(run.park, put) && act(settled(run), { type: 'decor', put: [put], take: [] }).ok) return { type: 'decor', put: [put], take: [] } }
  throw new Error(`no ground for a ${kind}`)
}
const ground = (): unknown => [run.park.decor ?? [], run.park.pens, [...run.park.kind], [...run.park.owner], run.park.sold?.length ?? 0]

beforeAll(() => {
  run = playRunning(5, 'careful', { days: 6 }).run
  run.park = { ...run.park, cashM: run.park.cashM + 300 }
  run.escape = null
  // No post brings money in the meantime.
  run.letterAt = null
  while (run.tick % DAY_TICKS !== 40) tickRun(run)
}, 120_000)

describe('Z in the zoo', () => {
  // "Fence all: $7.0M", and "Undo +$1.0M" beside it (seven newcomers, 2026-12-31).
  it('takes back all that one press bought, and offers that sum', () => {
    const wires = run.park.pens.filter((p) => p.fence === 'wire').slice(0, 3), was = ground(), had = cashOf(run)
    expect(wires.length).toBeGreaterThan(1)
    for (const [i, p] of wires.entries()) expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'fence', id: p.id, fence: 'electric' }, ...(i ? { with: true as const } : {}) })).toBe(true)
    expect(paidNow(run)).toMatchObject({ n: wires.length })
    expect(paidNow(run)!.backM).toBeCloseTo(had - cashOf(run), 9)
    expect(back()).toBe(true)
    expect(ground()).toEqual(was)
    expect(cashOf(run)).toBeCloseTo(had, 9)
  })

  it('goes back over everything he laid, moved, took up and set down that month, with time between, and all its money', () => {
    const before = ground(), old = run.park.decor![0]!, flows = (): number => run.today.takenM - run.today.keptM - run.today.escapesM, start = cashOf(run) - flows()
    const steps: (() => void)[] = [
      ...Array.from({ length: 5 }, () => () => does(lays('fountain'))),
      // One that has stood for days is worth half its price taken up, and is there again as it was.
      () => does({ type: 'decor', put: [], take: [old.id], crate: 'dear' }),
      () => does({ type: 'paint', id: run.park.pens[0]!.id, coat: run.park.pens[0]!.coat === 'azure' ? 'moss' : 'azure' }),
    ]
    const was: unknown[] = []
    for (const s of steps) { was.push(ground()); s(); wait(35) }
    expect(start - (cashOf(run) - flows())).toBeGreaterThan(5 * SCENERY.fountain.priceM - 1)
    for (const at of was.reverse()) { expect(back()).toBe(true); expect(ground()).toEqual(at) }
    expect(ground()).toEqual(before)
    expect(run.park.decor!.some((p) => p.id === old.id && p.day === old.day)).toBe(true)
    // What the clock brought and took in the meantime is his; nothing else is gone.
    expect(cashOf(run) - flows()).toBeCloseTo(start, 6)
  })

  it('has a sale back by its own way, and then the step before it', () => {
    const lamp = lays('lamp'), n = run.park.decor!.length
    does(lamp)
    does({ type: 'sell', id: run.park.pens.at(-1)!.id, back: true })
    expect(backNow(run)?.type).toBe('sell')
    expect(back()).toBe(false)
    does({ type: 'unsell' })
    expect(backNow(run)?.type).toBe('decor')
    // A look at an animal is no step.
    does({ type: 'look', id: run.park.pens[0]!.id })
    expect(back()).toBe(true)
    expect(run.park.decor).toHaveLength(n)
  })

  it('gives no number twice, and nothing of a day that is over', () => {
    does(lays('lamp'))
    const { nextPiece } = run.park
    expect(back()).toBe(true)
    expect(run.park.nextPiece).toBe(nextPiece)
    does(lays('lamp'))
    const { day } = run.park, n = run.park.decor!.length
    while (run.park.day === day) tickRun(run)
    expect(backNow(run)).toBeNull()
    expect(back()).toBe(false)
    expect(run.park.decor!.length).toBe(n)
  })
})

describe('what the clock has done since', () => {
  const was = { cashM: 10, guests: 5, letter: 'asked', areas: [{ id: 1, trees: 2 }, { id: 2, trees: 0 }] }
  const then = { ...was, cashM: 4, areas: [was.areas[0]!, { id: 2, trees: 9 }, { id: 3, trees: 1 }] }
  it('stays, under what he takes back', () => {
    const now = { ...then, cashM: 6.5, guests: 8, letter: 'met', areas: [{ id: 1, trees: 3 }, then.areas[1]!, { id: 3, trees: 4 }] }
    expect(since(was, then, now)).toEqual({ cashM: 12.5, guests: 8, letter: 'met', areas: [{ id: 1, trees: 3 }, { id: 2, trees: 0 }] })
  })
  it('leaves no way back where it has changed the same thing', () => {
    expect(since(was, then, { ...then, areas: [then.areas[0]!, { id: 2, trees: 12 }, then.areas[2]!] })).toBeNull()
  })
})

// The fifth jobs, 2026-12-30 (c 66): $33.1M became $26.7M for a path pulled far, and there was no undo after it, for Z knew nothing of paths. Plots, the walk round a pen and a ride were no steps either.
it('gives back what was just paid for a path and for a plot, and says beforehand how much that is', () => {
  const cell = [...run.park.kind.keys()].find((c) => act(settled(run), { type: 'walk', put: [c], take: [] }).ok)!
  for (const action of [{ type: 'walk', put: [cell], take: [] }, { type: 'land' }] satisfies Action[]) {
    if (!act(settled(run), action).ok) continue
    const had = cashOf(run), was = [...run.park.kind].join(), plots = run.park.plots
    does(action)
    const paid = paidNow(run)!
    expect(paid.act.type).toBe(action.type)
    expect(paid.backM).toBeCloseTo(had - cashOf(run), 6)
    expect(back()).toBe(true)
    expect(cashOf(run)).toBeCloseTo(had, 6)
    expect([...run.park.kind].join()).toBe(was)
    expect(run.park.plots).toEqual(plots)
  }
})
