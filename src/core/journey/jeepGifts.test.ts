/** Playtest far-7, 2026-12-26 (310): "The second jeep has exactly the same gift as the first: a habit now, but I was very glad." */
import { expect, it } from 'vitest'
import type { RoadLevel, RoadSpec } from '../../contract/journey.ts'
import { startJeeps } from './jeep.ts'

const jeeps = [{ at: { x: 0, z: 0 }, yaw: 0, runs: true }] as unknown as RoadLevel['jeeps']
const lies = (night: number, late: number): string => { const [n] = startJeeps({ jeeps, spec: { seed: night * 16 + 1 + late, late } as RoadSpec }); return `${n!.took === true ? '' : 'roll '}${n!.shells === true ? '' : 'rounds'}`.trim() }

it('on the first road a jeep has a dressing and rounds on its seat; of the later ones one has the one, one the other, and one nothing, and no saying which', () => {
  const nights = Array.from({ length: 24 }, (_, i) => i + 1)
  for (const n of nights) {
    expect(lies(n, 0)).toBe('roll rounds')
    expect([1, 2, 3].map((late) => lies(n, late)).sort()).toEqual(['', 'roll', 'rounds'])
  }
  for (const late of [1, 2, 3]) expect(new Set(nights.map((n) => lies(n, late))).size).toBe(3)
})
