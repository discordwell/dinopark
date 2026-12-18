import { describe, expect, it } from 'vitest'
import { BRASS } from '../../core/data/look.ts'
import { brassPlaces, brassRow } from './brass.ts'

const count = (svg: string, colour: string) => svg.split(`fill="${colour}"`).length - 1
// The kit's rifleRound (src/assets/looks/brochure/brass.ts): a round's copper tip, two strokes; a spent case's grey sides, two.
const COPPER = '#d77735'
const SPENT = '#607572'

describe('the brass row (05: the rifle counted in cartridges)', () => {
  it('draws one cartridge a round and an empty place a spent one', () => {
    const row = brassRow(4, 6)!
    // Round sixteen: the kit's own marks, pointed brass a round in the rifle, a hollow case a spent one.
    expect(count(row.svg, COPPER)).toBe(4 * 2)
    expect(count(row.svg, SPENT)).toBe(2 * 2)
  })

  it('stands twelve to a row in fours, and stacks a rifle that holds more', () => {
    const places = brassPlaces(24)
    expect(new Set(places.slice(0, 12).map((p) => p.y)).size).toBe(1)
    expect(places[12]!.y).toBeGreaterThan(places[11]!.y)
    expect(places[12]!.x).toBe(places[0]!.x)
    // Within a four the places are a gap apart; between fours wider.
    const step = (i: number) => places[i + 1]!.x - places[i]!.x
    expect([step(0), step(1), step(2), step(3)]).toEqual([BRASS.width + BRASS.gap, BRASS.width + BRASS.gap, BRASS.width + BRASS.gap, BRASS.width + BRASS.groupGap])
  })

  it('is whole at the print: every cartridge at least two print pixels wide with a gap between', () => {
    expect(BRASS.width).toBeGreaterThanOrEqual(2)
    expect(BRASS.gap).toBeGreaterThanOrEqual(1)
    const row = brassRow(12, 12)!
    // Twelve fit well inside a quarter of the 320-wide print.
    expect(row.width).toBeLessThanOrEqual(80)
  })

  it('draws nothing without a rifle; a dry trigger rings the empty places red', () => {
    expect(brassRow(0, 0)).toBeNull()
    const dry = brassRow(0, 6, true)!.svg
    expect(count(dry, BRASS.dry)).toBe(6 * 4)
    expect(count(dry, SPENT)).toBe(0)
  })
})
