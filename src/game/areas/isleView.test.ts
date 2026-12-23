/** What the island's THREAT line says of the animals it names is so of each of them. */
import { expect, it } from 'vitest'
import { landIsle } from '../../core/areas/acts.ts'
import { actOn, startIsle } from '../../core/areas/run.ts'
import { cellOf } from '../../core/frontback/park.ts'
import { threatOf } from './isleView.ts'

// isle-1 and isle-2, 2026-12-22: "Next to try the fence: Fennel and Tumble. They hunt", and Tumble is a triceratops.
it('says "they hunt" of hunters alone', () => {
  const isle = landIsle(3, { cashM: 400, met: ['first', 'hunter', 'runner', 'pair', 'rain', 'large'], crates: [{ species: 'triceratops', name: 'Tumble' }, { species: 'velociraptor', name: 'Fennel' }] })
  const r = startIsle({ ...isle, areas: isle.areas.map((a) => ({ ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } })) })
  // Both fed, and far enough apart for two to go at once.
  for (const [crate, x, y] of [[1, 5, 11], [2, 12, 4]] as const) expect(actOn(r, { do: 'uncrate', area: 'landing', crate, corner: cellOf(x, y), turn: 'west' }).ok).toBe(true)
  const { says } = threatOf(r, 1000)!
  expect(says).toContain('Fennel and Tumble')
  expect(says).toContain('Only wire holds them')
  expect(says).not.toMatch(/hunt/)
})
