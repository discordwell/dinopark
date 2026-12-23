import { expect, it } from 'vitest'
import { goneLine } from './keptWords.ts'

it('says in one line what could not stay in a newer version, and nothing where all of it could (R337)', () => {
  expect(goneLine([])).toBeNull()
  expect(goneLine([{ what: 'animal', name: 'Plum', backM: 6 }])).toBe('Dinopark has changed since you were last here. Plum no longer fits where it stood, and $6M came back.')
  expect(goneLine([{ what: 'animal', name: 'Plum', backM: 6 }, { what: 'building', name: 'yard', backM: 3.5 }, { what: 'piece', name: 'hedge', backM: 0.05 }, { what: 'piece', name: 'hedge', backM: 0.05 }]))
    .toBe('Dinopark has changed since you were last here. Plum, the keeper yard and 2 pieces of your garden no longer fit where they stood, and $9.6M came back.')
  expect(goneLine([{ what: 'piece', name: 'hedge', backM: 0.02 }])).toBe('Dinopark has changed since you were last here. A piece of your garden no longer fits where it stood.')
  expect(goneLine([{ what: 'animal', name: 'Rook', backM: 0, crated: true }])).toBe('Dinopark has changed since you were last here. Rook is in a crate by its road, for a new pen.')
})
