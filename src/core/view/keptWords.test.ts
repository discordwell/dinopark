import { expect, it } from 'vitest'
import { goneLine } from './keptWords.ts'

it('says in one line what could not stay in a newer version, and nothing where all of it could (R337)', () => {
  expect(goneLine([])).toBeNull()
  expect(goneLine([{ what: 'animal', name: 'Plum', backM: 6 }])).toBe('The game was updated. Removed: Plum ($6M paid back).')
  expect(goneLine([{ what: 'animal', name: 'Plum', backM: 6 }, { what: 'building', name: 'yard', backM: 3.5 }, { what: 'piece', name: 'hedge', backM: 0.05 }, { what: 'piece', name: 'hedge', backM: 0.05 }]))
    .toBe('The game was updated. Removed: Plum, the keeper yard and 2 garden pieces ($9.6M paid back).')
  expect(goneLine([{ what: 'piece', name: 'hedge', backM: 0.02 }])).toBe('The game was updated. Removed: 1 garden piece.')
  expect(goneLine([{ what: 'animal', name: 'Rook', backM: 0, crated: true }])).toBe('The game was updated. In a crate, ready for a new pen: Rook.')
})
