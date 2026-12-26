/** The morning after the night: who is dead in it, and who is not. */
import { expect, it } from 'vitest'
import type { EndingCard } from '../../contract/game.ts'
import type { Journey } from '../../contract/journey.ts'
import type { Isle } from '../areas/state.ts'
import { allTheFallen, morningsOf } from './morning.ts'

// day-4, 2026-12-26: at the town's lamp Dana, Marsh and Abara were called and did not answer, Reyes and Lindqvist did; and in the morning "We lost Okafor, Abara and Marsh in
// the night, and Reyes and Lindqvist as it began": two of the living, and Dana, who had fallen in the second area, not named.
it('names everybody who fell, wherever it was, and nobody who stood in the town', () => {
  const fate = (member: number, name: string, kind: string, shown = true) => ({ member, name, fate: kind, shown })
  const card = { ending: 'escape', there: [1, 5], hits: [], reloads: 0, fates: [fate(0, 'Okafor', 'culled'), fate(1, 'Reyes', 'culled', false), fate(2, 'Dana', 'died'), fate(3, 'Marsh', 'died'), fate(4, 'Abara', 'died'), fate(5, 'Lindqvist', 'culled', false)] } as unknown as EndingCard
  const past = [{ area: 'landing', broken: [], dead: [], fallen: [{ name: 'Marsh', at: null }] }, { area: 'stables', broken: [], dead: [], fallen: [{ name: 'Dana', at: null }] }]
  const isle = { areas: [] } as unknown as Isle, told = (c: EndingCard): string[] => allTheFallen(morningsOf(isle, { past } as unknown as Journey, c)).map((f) => (f.cut ? `${f.name} as it began` : f.name)).sort()
  expect(told(card)).toEqual(['Abara', 'Dana', 'Marsh', 'Okafor'])
  expect(told({ ...card, there: [] }), 'whom the cut took, and nobody saw again').toEqual(['Abara', 'Dana', 'Lindqvist as it began', 'Marsh', 'Okafor', 'Reyes as it began'])
})
