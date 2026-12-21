import { describe, expect, it } from 'vitest'
import { BRASS } from '../../core/data/look.ts'
import { brassPlaces, brassRow, createBrassFill } from './brass.ts'

const count = (svg: string, colour: string) => svg.split(`fill="${colour}"`).length - 1
// The kit's rifleRound (src/assets/looks/brochure/brass.ts): a round's copper tip, two strokes; a spent case's grey sides, two.
const COPPER = '#d77735'
const SPENT = '#607572'
const SPENT_TIP = '#3c4a48'
const MARK = '#c3d0cc'

describe('the brass row (05: the rifle counted in cartridges)', () => {
  it('draws one cartridge a round and an empty place a spent one', () => {
    const row = brassRow(4, 6)!
    // Round sixteen: the kit's own marks, pointed brass a round in the rifle. R218 (night-step-41 to -43: the hollow
    // spent cases read as "unreadable boxes", "□□□□ □□□"): a spent one is the round's own shape in greys, tip and all.
    expect(count(row.svg, COPPER)).toBe(4 * 2)
    expect(count(row.svg, SPENT)).toBe(2)
    expect(count(row.svg, SPENT_TIP)).toBe(2 * 2)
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
    // Twelve and the gun's mark (R218) fit inside 30% of the 320-wide print.
    expect(row.width).toBeLessThanOrEqual(96)
  })

  it('draws nothing without a rifle; a dry trigger rings the empty places red', () => {
    expect(brassRow(0, 0)).toBeNull()
    const dry = brassRow(0, 6, true)!.svg
    expect(count(dry, BRASS.dry)).toBe(6 * 4)
    expect(count(dry, SPENT)).toBe(0)
  })
})

// Look round twenty-three (stranger Q's finding 8, sprawling 308: rounds from a kiosk "and nothing on screen had said it would").
describe('the brass row filling at a rack', () => {
  it('counts the rack\'s rounds in one at a time, spends a shot at once, and opens on what the rifle holds', () => {
    const fill = createBrassFill()
    expect(fill(2, 0.1)).toBe(2)
    const seen: number[] = []
    for (let t = 0; t < 1; t += 0.05) seen.push(fill(6, 0.05))
    expect(seen[0]).toBe(2)
    expect(new Set(seen).size).toBe(5)
    expect(seen.at(-1)).toBe(6)
    expect(seen).toEqual([...seen].sort((a, b) => a - b))
    expect(fill(5, 0.05)).toBe(5)
  })

  // Gameplay round twenty-four (R191 (5), step-11 at 11:48): the pistol's row read 3, then 4 after a shot.
  it('shows a drawn gun\'s rounds at once, so a shot never leaves the row climbing', () => {
    const fill = createBrassFill()
    expect(fill(1, 0.05, 'rifle')).toBe(1)
    expect(fill(5, 0.05, 'pistol')).toBe(5)
    const after: number[] = []
    for (let t = 0; t < 1; t += 0.05) after.push(fill(4, 0.05, 'pistol'))
    expect(new Set(after)).toEqual(new Set([4]))
  })
})


describe("the map night's pistol in brass (art/checkpoint: brassPlaces(7), pistolRound)", () => {
  it('seven places, four then three, each a short pistol round or a spent case, unlike the rifle row', () => {
    const pistol = brassRow(5, 7, false, 'pistol')!
    const rifle = brassRow(5, 7)!
    expect(pistol.svg).not.toBe(rifle.svg)
    expect(pistol.width).toBe(rifle.width)
    const places = brassPlaces(7)
    expect(places[4]!.x - places[3]!.x).toBeGreaterThan(places[1]!.x - places[0]!.x)
    expect(count(pistol.svg, SPENT)).toBe(count(rifle.svg, SPENT))
  })
})

// R218 (night-step-41 to -43: none of three players knew which row was the gun in hand, and one never knew why "the
// pistol vanished"): each row starts with the gun it is, so the brighter row's gun is the one in the hands.
describe('the gun each row of rounds is', () => {
  it("starts each row with its gun's mark, the pistol's short and the rifle's long", () => {
    const marks = (svg: string) => [...svg.matchAll(/x="(\d+)" y="\d+" width="(\d+)" height="\d+" fill="#c3d0cc"/g)].map((m) => Number(m[1]) + Number(m[2]))
    const pistol = brassRow(5, 7, false, 'pistol')!
    const rifle = brassRow(5, 12)!
    expect(count(pistol.svg, MARK)).toBeGreaterThan(0)
    expect(count(rifle.svg, MARK)).toBeGreaterThan(0)
    expect(Math.max(...marks(rifle.svg))).toBeGreaterThan(Math.max(...marks(pistol.svg)))
    // The mark stands before the first round.
    const firstRound = Number(/x="(\d+)" y="\d+" width="\d+" height="\d+" fill="#d77735"/.exec(rifle.svg)![1])
    expect(Math.max(...marks(rifle.svg))).toBeLessThan(firstRound)
  })
})
