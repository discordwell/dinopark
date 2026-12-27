/** day-7, 2026-12-27 (D389): the sleeper's name out of the hat was TANSY, "my diplodocus who went to keep a lonely one company": "a little stab". She had been given away in the zoo, of which the island knew nothing. */
import { expect, it } from 'vitest'
import { LATE_NAMES, MORE_NAMES } from '../data/areas.ts'
import { ANIMAL_NAMES, NAME_MAX } from '../data/frontBack.ts'
import { ROSTER } from '../data/risk.ts'
import { playRunning } from '../running/play.ts'
import { setPark } from '../running/rounds.ts'
import { act, defaultName } from '../frontback/actions.ts'
import { areaAct, landIsle } from './acts.ts'
import { namesWorn, parted } from './names.ts'
import { freeName } from './site.ts'
import { zooLeft } from './zoo.ts'

const ALL = [...ANIMAL_NAMES, ...MORE_NAMES, ...LATE_NAMES]

it('the hat has every name once, each fits a sign, and none is one of the six', () => {
  expect(new Set(ALL).size).toBe(ALL.length)
  for (const n of ALL) { expect(n.length, n).toBeLessThanOrEqual(NAME_MAX); expect(ROSTER).not.toContain(n) }
})

it('whoever was sold in the zoo leaves her name there, and one he only calls something else does not', () => {
  const { run } = playRunning(2, 'optimiser', { days: 6 }), [first, second] = run.park.pens, sells = act(run.park, { type: 'sell', id: first!.id })
  if (!sells.ok) throw new Error(sells.refusal.code)
  setPark(run, sells.park)
  expect(run.park.gone).toEqual([first!.name])
  for (let id = 0; id < 60; id++) expect(defaultName({ ...run.park, nextId: id })).not.toBe(first!.name)
  const called = act(run.park, { type: 'rename', id: second!.id, name: 'Olga' })
  if (!called.ok) throw new Error(called.refusal.code)
  setPark(run, called.park)
  expect(run.park.gone).toEqual([first!.name])
  // And goes along to the island, where nobody gets it either.
  const isle = landIsle(3, zooLeft(run.park, 50))
  expect(isle.gone).toContain(first!.name)
  expect(namesWorn(isle)).toContain(first!.name)
})

it('Tansy, given away in the zoo, is not drawn on the island, nor is whoever is sold there, nor the one he dreams of', () => {
  const isle = landIsle(3, { cashM: 900, crates: [{ species: 'triceratops', name: 'Bramble' }], given: [{ kind: 'company', nth: 0, species: 'diplodocus', name: 'Tansy' }] }), wants = { ...isle, bred: { ...isle.bred, want: { species: 'triceratops' as const, name: 'Heather', genes: {} } } }
  const drawn = (worn: ReadonlySet<string>): readonly string[] => { const has = new Set(worn), out: string[] = []; for (let i = 0; i < 100; i++) { const n = freeName(has, i); out.push(n); has.add(n) } return out }
  expect(drawn(namesWorn(wants))).not.toContain('Tansy')
  expect(drawn(namesWorn(wants))).not.toContain('Heather')
  // An island from before the zoo's names came along knows her by her letter.
  expect(namesWorn({ ...isle, gone: undefined } as typeof isle)).toContain('Tansy')
  const out = areaAct(isle, { do: 'sellCrate', crate: isle.crates[0]!.key })
  if (!out.ok) throw new Error(out.refusal.code)
  expect(namesWorn(parted(isle, out.isle))).toContain('Bramble')
})
