/** day-4, 2026-12-26: two days of saving for a diplodocus and then "No room for a diplodocus on our land" (D112); and again after a coaster of his had taken the last of it (D121). */
import { describe, expect, it } from 'vitest'
import { act } from '../frontback/actions.ts'
import { KIND, N, cellOf, newFbPark, plotOnOffer, xOf, yOf, type FbPark, type LinePost } from '../frontback/park.ts'
import { NO_ROOM_FOR, createRoomWatch, roomFor, roomLost } from './roomFor.ts'

const flat = (): FbPark => ({ ...newFbPark(1, Array.from({ length: 600 }, () => 'open' as const)), round: 2, cashM: 5 })
/** Our land with nothing free on it but so many columns at its right, and ways one square wide to them. */
function full(free: number): FbPark {
  const park = flat(), kind = park.kind.slice(), owner = park.owner.slice(), end = plotOnOffer(park)!.x
  for (let c = 0; c < N; c++) if (kind[c] === KIND.free && yOf(c) % 3 && xOf(c) % 3 && xOf(c) < end - free) { kind[c] = KIND.building; owner[c] = 900 }
  return { ...park, kind, owner }
}

describe('what has no ground on our land (R380)', () => {
  it('is known before there is money for it, with what the land next door costs', () => {
    const open = flat()
    expect(open.cashM).toBeLessThan(16)
    expect(roomFor(open, { pen: 'diplodocus' })).toBeNull()
    const park = full(1), no = roomFor(park, { pen: 'diplodocus' })
    expect(no).toEqual({ how: 'land', priceM: plotOnOffer(park)!.priceM })
    expect(NO_ROOM_FOR.row(no!)).toBe('No room: more land costs $6.0M')
    // What is said would make room does.
    const bought = act({ ...park, cashM: 1e6 }, { type: 'land' })
    expect(bought.ok && roomFor(bought.park, { pen: 'diplodocus' })).toBeNull()
  })

  it('is worked out while the page draws, that there is none first of all', () => {
    let t = 0
    const watch = createRoomWatch(() => (t += 2)), park = full(1)
    expect(watch.of(park, { pen: 'diplodocus' })).toBeNull()
    watch.step()
    expect(watch.of(park, { pen: 'diplodocus' })).not.toBeNull()
    for (let i = 0; i < 400; i++) watch.step()
    expect(watch.of(park, { pen: 'diplodocus' })).toEqual(roomFor(park, { pen: 'diplodocus' }))
  })

  it('is told of a ride that takes the last of it', () => {
    const park: FbPark = { ...full(6), cashM: 1e6 }, end = plotOnOffer(full(6))!.x
    const before = roomFor(park, { pen: 'triceratops' })
    expect(before).toBeNull()
    const mast = (x: number, y: number): LinePost => ({ what: 'mast', cell: cellOf(x, y), high: true })
    // Towers all over it: whatever is left is too narrow.
    const kind = park.kind.slice(), owner = park.owner.slice()
    for (let y = 1; y < 20; y += 2) for (let x = end - 5; x < end; x += 2) { const c = (mast(x, y) as { cell: number }).cell; if (kind[c] === KIND.free) { kind[c] = KIND.building; owner[c] = 901 } }
    const after = { ...park, kind, owner }
    expect(roomLost(park, after, ['triceratops', 'diplodocus'])).toContain('triceratops')
    expect(roomLost(after, after, ['triceratops'])).toEqual([])
    expect(NO_ROOM_FOR.takes(['triceratops', 'diplodocus'])).toBe('It takes the last room for a triceratops or a diplodocus.')
  })
})
