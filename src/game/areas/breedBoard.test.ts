/** day-7, 2026-12-27 (D390): "The nurse says the breed's name is painted on the door. Went to look for the door, could not find it." The Lake House stood before it. */
import { expect, it } from 'vitest'
import type { Area, Breed } from '../../core/areas/state.ts'
import { NURSERY } from '../../core/data/areas.ts'
import { TURNS, cellOf } from '../../core/frontback/park.ts'
import { landing, pairOn } from '../../core/testing/nursery.ts'
import { areaPieces } from './areaEntities.ts'
import { boardOf, hiddenOf, plankOf } from './breedBoard.ts'

const BRAMBLING: Breed = { name: 'Brambling', species: 'triceratops', shows: [['size', 'small'], ['marking', 'stripes'], ['coat', 'ochre']] }
const HOURS: Breed = { name: 'The Hours', species: 'stegosaurus', shows: [['size', 'big'], ['voice', 'deep'], ['temper', 'gentle']] }
const bare: Area = { ...landing(pairOn('triceratops', {}, {})), nursery: undefined }

it('paints a breed by its name in its own colours, or its kind’s where it has none of its own', () => {
  expect(plankOf(BRAMBLING)).toMatchObject({ text: 'The Brambling', ground: '#ffd211', wears: 'stripes' })
  expect(plankOf(HOURS)).toMatchObject({ text: 'The Hours', ground: '#ac44b7', wears: null })
})

it('stands over the door of the nursery, and each further one below it', () => {
  const area: Area = { ...bare, resorts: [], nursery: { id: 900, corner: cellOf(12, 8), turn: 'south' } }
  expect(boardOf(area, [])).toBeNull()
  expect(boardOf(area, [BRAMBLING, HOURS])).toMatchObject({ x: 0, up: 0, planks: [{ text: 'The Brambling' }, { text: 'The Hours' }] })
  expect(areaPieces(area, false, [], boardOf(area, [BRAMBLING])).find((p) => p.name === 'lampHouse')?.variant.board?.planks[0]?.text).toBe('The Brambling')
  expect(boardOf({ ...area, nursery: undefined }, [BRAMBLING])).toBeNull()
})

it('is seen whole however the nursery is turned, with a resort before it on any side', () => {
  const corner = cellOf(12, 8), hid: string[] = []
  for (const turn of TURNS) for (let dx = -3; dx <= 5; dx++) for (let dy = -3; dy <= 5; dy++) {
    // Beside it, not on it.
    if (dx > -3 && dx < NURSERY.side && dy > -3 && dy < NURSERY.side) continue
    for (const house of TURNS) {
      const area: Area = { ...bare, nursery: { id: 900, corner, turn }, resorts: [{ id: 901, corner: corner + dx + dy * (cellOf(0, 1) - cellOf(0, 0)), side: 3, turn: house, given: false, name: 'The Lake House' }] }
      for (const breeds of [[BRAMBLING], [BRAMBLING, HOURS, { ...HOURS, name: 'Dusk' }]]) if (hiddenOf(area, boardOf(area, breeds)!)) hid.push(`${turn}, ${breeds.length} on it, a house ${dx} ${dy} ${house}`)
    }
  }
  expect(hid).toEqual([])
})
