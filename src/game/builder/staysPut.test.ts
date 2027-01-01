/** "Build $29.5M" of the coaster went on before the pointer as it came over the land, and the press fell on the ground (a newcomer, 2027-01-01): it takes its place once, clear of the track, and leaves it when the track needs it. */
import { expect, it } from 'vitest'
import { setApart, staysPut, type Spot } from './signs.ts'

it('a box with buttons stands still while the pointer comes for it, and goes only where the track needs its place', () => {
  const room = { left: 8, top: 8, right: 1272, bottom: 600 }, w = 220, h = 70, own = { x: 560, y: 300 }
  let stood: Spot | null = null
  const frame = (track: { left: number; top: number; right: number; bottom: number }): Spot => (stood = staysPut(stood, w, h, [track], room, () => setApart([{ ...own, w, h, about: [track] }], [], room)[0]!))
  const track = { left: 300, right: 760, top: 200, bottom: 420 }, first = frame(track), off = (s: Spot, t: typeof track): boolean => s.x + w <= t.left || s.x >= t.right || s.y + h <= t.top || s.y >= t.bottom
  expect(off(first, track)).toBe(true)
  // The pointer is no reason: it is not asked for. Nor is a track that moves about without coming to it.
  for (let i = 0; i < 30; i++) expect(frame({ ...track, left: track.left + (i % 3) })).toEqual(first)
  const over = { left: first.x - 10, right: first.x + w + 10, top: first.y - 10, bottom: first.y + h + 10 }, next = frame(over)
  expect(next).not.toEqual(first)
  expect(off(next, over)).toBe(true)
  // The map slid under it: it does not go back for that.
  expect(frame({ left: 20, right: 60, top: 20, bottom: 60 })).toEqual(next)
})
