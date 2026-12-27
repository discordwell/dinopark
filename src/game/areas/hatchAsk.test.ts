/** R429: where the hatches are is asked beside the page, one question at a time, and the page never shows the answer to another. */
import { beforeEach, describe, expect, it } from 'vitest'
import type { HatchesOf, PenWays } from '../../core/areas/hatches.ts'
import type { Area } from '../../core/areas/state.ts'
import { createHatches, type Hatches } from './hatchAsk.ts'
import type { HatchAnswer, HatchAsk } from './hatches.worker.ts'

/** As much of an area as is asked of it: a pen at a corner. */
const area = (corner: number): Area => ({ id: 'landing', resorts: [], site: { pens: [{ id: 3, corner, species: 'triceratops', turn: 'south', fence: 'wire' }], kind: [corner] } }) as unknown as Area
const at = (x: number): PenWays => ({ pen: 3, hatch: { x, z: 0 }, gate: { x, z: 7 }, out: { x: 0, z: 1 }, bed: { x: x + 8, z: 0 } })

describe('where the hatches are', () => {
  let asked: HatchAsk[], w: { onmessage: ((e: MessageEvent<HatchAnswer>) => void) | null; postMessage(a: HatchAsk): void; terminate(): void }, all: Hatches, made: number, now: number
  const answer = (ways: readonly PenWays[]): void => w.onmessage!({ data: { key: asked.at(-1)!.key, ways } } as MessageEvent<HatchAnswer>)
  beforeEach(() => {
    asked = []
    made = now = 0
    w = { onmessage: null, postMessage: (a) => void asked.push(a), terminate() {} }
    all = createHatches(() => { made++; return w as never }, () => now)
  })
  const ask = (corner: number): { readonly seed: number; readonly area: Area } => ({ seed: 1, area: area(corner) })

  it('nothing is started before the first question', () => { expect(made).toBe(0) })

  it('of what stands: nothing till it is known; then the last known, while something else there is worked out, but of no pen that has been moved', () => {
    const one = ask(5), two = ask(6), away = { ...one, lost: [{ from: { area: 'landing', pen: 9 } }] } as unknown as HatchesOf
    expect(all.standing(one)).toBeNull()
    all.standing(one)
    expect(asked).toHaveLength(1)
    answer([at(5)])
    expect(all.standing(one)).toEqual([at(5)])
    // One has got away, and the night is laid otherwise.
    expect(all.standing(away)).toEqual([at(5)])
    expect(asked).toHaveLength(2)
    answer([at(4)])
    expect(all.standing(away)).toEqual([at(4)])
    all.standing(one)
    expect(all.standing(two)).toEqual([])
    answer([at(6)])
    expect(all.standing(two)).toEqual([at(6)])
    expect(all.standing(one), 'he has moved it back').toEqual([at(5)])
    expect([asked.length, made]).toEqual([3, 1])
  })

  it('of a pen in his hand: asked once it is held still, and what comes back for another place is not shown for this one', () => {
    const one = ask(5), two = ask(6), three = ask(7)
    expect(all.held(one, 3)).toBeUndefined()
    expect(asked).toHaveLength(0)
    now = 0.2
    all.held(one, 3)
    expect(asked).toHaveLength(1)
    // On over two more squares meanwhile: only the one he comes to rest on is asked.
    all.held(two, 3); now = 0.25; all.held(three, 3); now = 0.6; all.held(three, 3)
    answer([at(5)])
    expect(all.held(three, 3)).toBeUndefined()
    expect(asked).toHaveLength(2)
    answer([])
    expect(all.held(three, 3), 'the night has none there').toBeNull()
    expect(all.held(one, 3)).toEqual(at(5))
    expect(asked).toHaveLength(2)
  })
})
