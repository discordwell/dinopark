// clearLine walks every nav cell under the segment (round fourteen: a sampled line stepped over a fence corner's
// blocked cell, and the bot that aimed down it turned back and forth on the spot for 57 minutes).
import { describe, expect, it } from 'vitest'
import type { NavGrid } from '../geom/nav.ts'
import { corridorLevel } from '../../testing/levels.ts'
import { cellCentreWorld } from '../ids.ts'
import { BOT } from '../data/bot.ts'
import { clearLine, fieldsHeld, fieldTo, warmField } from './way.ts'

/** A 10 by 10 grid of 1 m cells with the cells given blocked. */
function grid(blocked: readonly [number, number][]): NavGrid {
  const cols = 10
  const rows = 10
  const b = new Uint8Array(cols * rows)
  for (const [i, j] of blocked) b[j * cols + i] = 1
  return { origin: { x: 0, z: 0 }, cellSize: 1, cols, rows, blocked: b, region: new Int32Array(cols * rows) }
}

describe('clearLine', () => {
  it('a line that clips the corner of a blocked cell, within a quarter cell of its start, is not clear', () => {
    // The optimiser-30 case in small: from just above the blocked cell (5, 5), down and to the left past its corner.
    const nav = grid([[5, 5]])
    expect(clearLine(nav, { x: 5.13, z: 4.99 }, { x: 3.5, z: 7.5 })).toBe(false)
  })

  it('an open line is clear, and the cell it starts in is not read', () => {
    const nav = grid([[5, 5]])
    expect(clearLine(nav, { x: 4.5, z: 4.5 }, { x: 4.5, z: 9.5 })).toBe(true)
    expect(clearLine(nav, { x: 5.5, z: 5.5 }, { x: 9.5, z: 5.5 })).toBe(true)
    expect(clearLine(nav, { x: 1.5, z: 5.5 }, { x: 8.5, z: 5.5 })).toBe(false)
  })

  it('through a corner exactly, both cells beside it count', () => {
    const nav = grid([[2, 1]])
    expect(clearLine(nav, { x: 1.5, z: 1.5 }, { x: 2.5, z: 2.5 })).toBe(false)
    expect(clearLine(nav, { x: 1.5, z: 2.5 }, { x: 2.5, z: 3.5 })).toBe(true)
  })

  it('off the grid is not clear', () => {
    expect(clearLine(grid([]), { x: 1.5, z: 1.5 }, { x: -2, z: 1.5 })).toBe(false)
  })
})

// Round twenty-two (the hitch): the lead's fields are built a little a tick ahead of time (warmField); the field so
// built is the one fieldTo builds whole, to the bit, so nothing the lead decides changes.
describe('warmField', () => {
  it('a field built a few hundred cells at a time is the field built whole', () => {
    const level = corridorLevel()
    const whole = fieldTo(structuredClone(level), level.relays[0]!.box, 2, [], { metres: 4, cost: 6 })
    let calls = 0
    while (warmField(level, level.relays[0]!.box, 2, { metres: 4, cost: 6 }, 997) === 0) calls++
    expect(calls).toBeGreaterThan(10)
    expect(fieldTo(level, level.relays[0]!.box, 2, [], { metres: 4, cost: 6 })).toEqual(whole)
    // A second field shares the cells' weights and is the same as built whole too.
    const other = cellCentreWorld(level.door, level.cellWorldMetres)
    while (warmField(level, other, 2, { metres: 4, cost: 6 }, 997) === 0);
    expect(fieldTo(level, other, 2, [], { metres: 4, cost: 6 }).some((d) => Number.isFinite(d) && d > 10)).toBe(true)
    expect(fieldTo(level, other, 2, [], { metres: 4, cost: 6 })).toEqual(fieldTo(structuredClone(level), other, 2, [], { metres: 4, cost: 6 }))
  })
})

// 2026-12-23: in the hatchery an animal that walked round to a place that moved asked for a field a step, and all were kept: 1.6 GB in one night.
describe('the fields a level keeps', () => {
  it('are the last asked for and no more, and one let go is built again the same', () => {
    const level = corridorLevel(), at = cellCentreWorld(level.door, level.cellWorldMetres)
    const first = Float32Array.from(fieldTo(level, at, 1))
    for (let i = 1; i <= BOT.fieldsKept * 2; i++) fieldTo(level, { x: at.x + i * 0.02, z: at.z }, 1)
    expect(fieldsHeld(level)).toBeLessThanOrEqual(BOT.fieldsKept)
    expect(fieldTo(level, at, 1)).toEqual(first)
  })
})
