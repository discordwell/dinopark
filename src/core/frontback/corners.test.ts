import { describe, expect, it } from 'vitest'
import { pavingCode, readPaving, readWear, stoneAt, stonesOf, wearCode } from '../data/corners.ts'
import { playRunning } from '../running/play.ts'
import { act } from './actions.ts'
import { cornersOf, pavingAt, wearOf } from './corners.ts'
import { isPath, penEnds, type FbPark, type PenLook } from './park.ts'

const SNOW: PenLook = { fence: 4, ground: 5, plants: 2, sign: 0 }
const zoo = (): FbPark => ({ ...playRunning(5, 'careful', { days: 4 }).run.park, cashM: 50 })
const dressed = (park: FbPark, id: number, look: PenLook): FbPark => { const out = act(park, { type: 'dress', id, look }); if (!out.ok) throw new Error(out.refusal.code); return out.park }

describe('a corner all of a piece (R350)', () => {
  it('reads back what a piece wears and what a square is paved with', () => {
    const w = { species: 'velociraptor', fence: 5, ground: 4, plants: 3, sign: 2, ink: 6 } as const
    expect(readWear(wearCode(w))).toEqual(w)
    expect(readPaving(10 + pavingCode({ own: 5, beside: [5, 0, 12, 2] }))).toEqual({ own: 5, beside: [5, 0, 12, 2] })
  })

  it('has every stone before a dressed pen of the pen’s own, but where the walk goes on as walks come', () => {
    const plain = zoo(), pen = plain.pens[0]!, park = dressed(plain, pen.id, { ...SNOW, walk: { day: 0 } }), corners = cornersOf(park), { front } = penEnds(pen)
    const own = stonesOf(wearOf(park.pens[0]!, 'paving')!), alone = [...corners.keys()].filter((c) => [c - 30, c + 1, c + 30, c - 1].every((n) => !isPath(park.kind[n]!) || corners.has(n)))
    expect(corners.get(front)?.pen.id).toBe(pen.id)
    expect(alone.length).toBeGreaterThan(0)
    for (const c of alone) for (const at of [-11, 0, 11]) for (const roll of [0, 0.5]) expect(stoneAt(pavingAt(park, corners, c)!, 15, at, 3, roll)).toBe(own)
  })

  it('costs once, comes back whole on its day, and leaves a zoo without it as it was', () => {
    const plain = zoo(), id = plain.pens[0]!.id, on = dressed(plain, id, { ...SNOW, walk: { day: 0 } }), off = dressed(on, id, SNOW)
    expect(plain.cashM - on.cashM).toBeCloseTo(0.4)
    expect(off).toEqual(dressed(plain, id, SNOW))
    expect(cornersOf(off).size).toBe(0)
  })
})
