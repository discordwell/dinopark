import { expect, test } from 'vitest'
import { landIsle } from '../../core/areas/acts.ts'
import { areaOf } from '../../core/areas/state.ts'
import { roomOf } from '../../core/areas/net.ts'
import { NET } from '../../core/data/areas.ts'
import { cellOf } from '../../core/frontback/park.ts'
import { ANIMAL_NOTE, FLYERS_SAY, HUNT_SAYS, MAST_BRINGS, ROOM_SAYS, SAY, WISH_HAS } from './areasWords.ts'

// 32, 45 of the strangers' pictures, 2026-12-29: with 14 pteranodons "110 squares of net" stood behind the number, a mast was for sale beside it, and both would have paid for one that brings nobody.
test('a mast says that it makes room for nobody exactly where the net has room for as many as a zone may have', () => {
  const square = (side: number): number[] => [cellOf(2, 2), cellOf(2 + side, 2), cellOf(2 + side, 2 + side), cellOf(2, 2 + side)]
  let told = 0
  for (let side = 3; side < 16; side++) {
    const room = roomOf(square(side)), more = roomOf(square(side + 2))
    if (MAST_BRINGS(room) === null) { expect(more, `${side}`).toBeGreaterThan(room); continue }
    told++
    expect(MAST_BRINGS(room)).toBe(`${NET.flyersMost} pteranodons, the most per zone`)
    expect(more).toBe(room)
  }
  expect(told).toBeGreaterThan(2)
  expect(FLYERS_SAY(NET.flyersMost, NET.flyersMost, 110)).not.toContain('110')
  expect(FLYERS_SAY(3, 8, 60)).toBe('3 of 8 pteranodons, 60 squares of net')
})

// 30, 31, 49 of the same: counts that stood for two things at once, and "above 13" taken for an age.
test('counts say what they count', () => {
  const trail = (sights: number, crossings: number) => ({ sights: Array.from({ length: sights }, () => ({ sight: 'water' as const, cell: 0 })), crossings })
  expect(WISH_HAS('loopClear', 0, 4, trail(3, 2))).toBe(': 3 of 4 sights, 2 path crossings')
  expect(WISH_HAS('loopClear', 0, 4, null)).toBe(': 0 of 4')
  expect(WISH_HAS('calls', 1, 2, null)).toBe(': 1 of 2 kinds')
  expect(WISH_HAS('pair', 0, null, null)).toBe('')
  const crossed = (crossings: number, saddles: number) => SAY.fewRiders({ crossings, wanted: 40 * (1 - 0.12 * crossings), saddles })
  expect([crossed(1, 99), crossed(6, 99)]).toEqual(['1 path crossing: 12% fewer riders', '6 path crossings: 72% fewer riders'])
  // While the animals carry no more than come all the same nobody is lost: "24% fewer riders" was said of a longer trail, and $6M given up for it (2027-01-02).
  expect([crossed(2, 20), crossed(2, 35), SAY.fewRiders({ crossings: 1, wanted: 35.2, saddles: 99 }, 1)]).toEqual(['2 path crossings', '2 path crossings: 13% fewer riders', '1 path crossing: 14% fewer riders'])
  expect([0, 1, 13].map((keep) => HUNT_SAYS(true, { names: 'raptors', keep }, 1.4).split(',')[0])).toEqual(['Hunters shoot all raptors', 'Hunters shoot all but 1 raptor', 'Hunters shoot all but 13 raptors'])
})

test('an animal\'s card knows of the big night for some months (far-8, D270)', () => {
  expect(ANIMAL_NOTE.thatNight({ day: 14, out: true, met: true, held: true })).toBe('That night it escaped, and you did not shoot it.')
  expect(ANIMAL_NOTE.thatNight({ day: 14, out: true })).toBe('That night it escaped.')
  expect(ANIMAL_NOTE.thatNight({ day: 14, struck: true, held: true })).toBe('That night it stayed in its pen, and you shot at it.')
})

// Played by hand, 2026-12-23: the night's card named one man, and the morning after it three, as if two more had died in it (R160).
test('the morning after says apart whom the night’s card named and whom the cut took', () => {
  const man = (name: string, cut = false) => ({ name, building: -1, ...(cut ? { cut: true as const } : {}) })
  expect(SAY.morning([man('Okafor'), man('Reyes', true), man('Lindqvist', true)])).toMatch(/ Okafor died in the night, and Reyes and Lindqvist as it began\.$/)
  expect(SAY.morning([man('Reyes', true)])).toMatch(/ Reyes died as the night began\.$/)
  expect(SAY.morning([man('Okafor'), man('Vance')])).toMatch(/ Okafor and Vance died\.$/)
  expect(SAY.morning([])).toMatch(/fences\.$/)
})

// 2027-01-02: "Move Low Tide $1.0M, no extra guests", to make room for one in the hand: it cost nine.
test('says of what makes room how many guests it costs, and never that it brings none more where it costs some', () => {
  const isle = landIsle(3, { cashM: 900, crates: [] }), area = areaOf(isle, 'landing')!, { id } = area.resorts[0]!
  const button = (brings: number, needs: number | null): string => ROOM_SAYS('Nell', area, () => '', { best: null, elsewhere: null, makes: { act: { do: 'pullDown', area: 'landing', resort: id }, what: 'move', id, to: null, priceM: 1, then: null as never, brings } }, needs).button!
  expect([button(-9.1, 3), button(-9.1, null), button(-1, 3)].map((b) => b.split(', ')[1])).toEqual(['−9 guests', '−9 guests', '−1 guest'])
  expect(button(0.2, 3)).toMatch(/, no extra guests$/)
  expect(button(6, 3)).not.toMatch(/guest/)
})
