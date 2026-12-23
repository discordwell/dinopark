import { expect, it } from 'vitest'
import { act } from '../../core/frontback/actions.ts'
import { cellOf, newFbPark, penEnds } from '../../core/frontback/park.ts'
import { enters } from '../../core/running/guests.ts'
import { startRun } from '../../core/running/step.ts'
import { createPeople } from './people.ts'

// Of a crowd too large to draw whole most of a gondola's riders were left out: its chairs went round empty with a full line at the deck.
it('draws everybody who rides, however many are in the zoo', () => {
  const built = act({ ...newFbPark(1, Array.from({ length: 600 }, () => 'open' as const)), round: 5, cashM: 50 }, { type: 'pen', species: 'gallimimus', corner: cellOf(12, 8), turn: 'south', fence: 'wire' })
  if (!built.ok) throw new Error(built.refusal.code)
  const run = startRun({ seed: 1, endsAt: 3, park: built.park }), pen = built.park.pens[0]!, home = penEnds(pen).front
  for (let id = 0; id < 300; id++) {
    const p = enters(run, { id, size: 3, home, came: pen.id, wants: 1, legs: 40 })
    p.doing = 'look'
    p.slot = id
  }
  const people = createPeople(() => ({ x: 100, y: 11, z: 100, facing: 0 }))
  people.frame(run, 0, 0.1)
  const riders = run.parties.slice(-3)
  for (const p of riders) { p.doing = 'ride'; p.ride = { line: 9, from: 0, to: 2, cabin: 1, tour: true, on: run.tick } }
  people.frame(run, 0, 0.1)
  expect(people.at().filter((p) => p.party.doing === 'ride')).toHaveLength(3)
  expect(people.at().filter((p) => p.party.doing === 'ride').every((p) => p.y === 11)).toBe(true)
})
