/**
 * The gate's check:first-half could not point at a cell after the first animal was picked (round seven,
 * 8c5f47a): the view glided from the way in to the park, and a zoom made before the glide's first
 * moving frame was put back every frame, so the view never left the hall. The player's move ends a
 * glide at once.
 */
import { describe, expect, it } from 'vitest'
import { framing, glideOn, type Glide } from './glide.ts'

const from = { target: { x: 0, z: 0 }, step: 6 }
const to = { target: { x: 100, z: 50 }, step: 4 }
const glide: Glide = { from, to, t: 0, seconds: 1 }

describe("the view's glide", () => {
  it('ends at once when the player zooms before it has moved', () => {
    const zoomed = { target: from.target, step: 7 }
    expect(glideOn(glide, 0, zoomed, from)).toBeNull()
    expect(glideOn({ ...glide, t: 0.5 }, 1 / 60, zoomed, from)).toBeNull()
  })

  it('stands still while no time passes, and arrives where it was going', () => {
    expect(glideOn(glide, 0, from, from)?.view).toEqual(from)
    const half = glideOn(glide, 0.5, from, from)!
    expect(half.view.step).toBeCloseTo(5)
    expect(half.view.target.x).toBeCloseTo(50)
    const end = glideOn(half.glide!, 0.6, half.view, half.view)!
    expect(end.glide).toBeNull()
    expect(end.view).toEqual(to)
  })
})

// co-new-2, steps 104 to 117: "The way the view and the open card slide while you are clicking on the card."
// 2026-12-29: and with every pen he built, till he had moved the map himself: it is his land that is framed, and not what stands on it (topDownScene.ts `land`).
it('stays where it is when only a panel comes or grows, and follows his land when there is more of it', () => {
  const ask = { hall: null, ground: [0, 0, 5, 5], again: '', room: 216, top: 110 }
  const first = framing(null, ask, false)
  expect(first.go).toBe(true)
  expect(framing(first.framed, { ...ask, top: 146 }, false).go).toBe(false)
  expect(framing(first.framed, { ...ask, room: 320 }, false).go).toBe(false)
  expect(framing(first.framed, { ...ask, ground: [0, 0, 9, 5] }, false).go).toBe(true)
  expect(framing(first.framed, { ...ask, ground: [0, 0, 9, 5] }, true).go).toBe(false)
})

// Seen on the page, 2026-12-27: on a new morning a press on the assistant's words set out for the keepers' yard, the hand rested, and the view that had waited took the zoo back whole.
it('lets go of what waited to be framed once he has asked for another view, and frames what comes after that', () => {
  const ask = { hall: null, ground: [0, 0, 5, 5], again: 'day 6', room: 216, top: 110 }, dawn = { ...ask, again: 'day 7', ground: [0, 0, 9, 5] }
  const { framed } = framing(null, ask, false), waits = framing(framed, dawn, false, true, true)
  expect(waits.go).toBe(false)
  const gone = framing(waits.framed, dawn, false, false, true)
  expect(gone.go).toBe(false)
  expect(framing(gone.framed, dawn, false).go).toBe(false)
  expect(framing(gone.framed, { ...dawn, again: 'day 8' }, true).go).toBe(true)
})

// day-6, 2026-12-26 (D249, D263): "the map jumps by itself: my clicks then miss", five times in two sittings.
it('waits while something is in his hand or he is about to click, and follows the park once he is not', () => {
  const ask = { hall: null, ground: [0, 0, 5, 5], again: '', room: 216, top: 110 }, grown = { ...ask, ground: [0, 0, 9, 5] }
  expect(framing(null, ask, false, true).go).toBe(true)
  const { framed } = framing(null, ask, false), waits = framing(framed, grown, false, true)
  expect(waits.go).toBe(false)
  expect(framing(waits.framed, grown, false).go).toBe(true)
})
