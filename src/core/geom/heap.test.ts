import { describe, expect, it } from 'vitest'
import { createRng } from '../rng.ts'
import { CellHeap } from './heap.ts'

describe('CellHeap (round twenty-one, step 5 (ii))', () => {
  it('hands out each cell once, at its least cost, least first, with costs that differ only in the last bits', () => {
    const rng = createRng(7)
    const cells = 300
    const heap = new CellHeap(cells)
    const least = new Map<number, number>()
    for (let i = 0; i < 2000; i++) {
      const cell = Math.floor(rng.next() * cells)
      const cost = 1 + Math.floor(rng.next() * 50) / 3 + (rng.next() < 0.5 ? 1e-12 : 0)
      heap.push(cell, cost)
      least.set(cell, Math.min(least.get(cell) ?? Infinity, cost))
    }
    const out: number[] = []
    for (let c = heap.pop(); c >= 0; c = heap.pop()) out.push(c)
    expect(out.length).toBe(least.size)
    expect(new Set(out).size).toBe(out.length)
    const costs = out.map((c) => least.get(c)!)
    for (let i = 1; i < costs.length; i++) expect(costs[i]!).toBeGreaterThanOrEqual(costs[i - 1]!)
  })
})
