/** 2026-12-29: with a hotel in the hand he turned the wheel twice, and hotel, tray and "Best place" were gone without a word; and over woods that were not his nothing was under the pointer. */
import { expect, it } from 'vitest'
import type { InHand } from '../../core/areas/places.ts'
import { areaAct, type AreaAct } from '../../core/areas/acts.ts'
import { fitCorners } from '../../core/areas/fits.ts'
import { playIsle } from '../../core/areas/play.ts'
import type { Isle } from '../../core/areas/state.ts'
import type { Takers } from '../../core/areas/takers.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { forSaleNow } from '../../core/areas/landActs.ts'
import { SQUARE_M, type HeartId } from '../../core/data/areas.ts'
import { colOf, rowOf } from '../../core/data/squares.ts'
import { TURNS, type Turn } from '../../core/frontback/park.ts'
import { faceOf, type Tool } from './areasUi.ts'
import { awayRoom, createTakerSeek, farLines, farSigns } from './carry.ts'

const isle: Isle = { ...playIsle(5, landingZoo(5), 'squares', 11, { breeds: 'none' }).isle, cashM: 900 }
const HOTEL: Tool = { kind: 'resort' }
/** The middle of a plot that is for sale. */
const WILD = ((q: number) => ({ x: (colOf(q) + 0.5) * SQUARE_M, z: (rowOf(q) + 0.5) * SQUARE_M }))(forSaleNow(isle)[0]!)
const act = (area: HeartId, corner: number, turn: Turn): AreaAct => ({ do: 'resort', area, corner, turn }), hotel = (): InHand => ({ part: { resort: true }, ignore: -1, act })
/** The whole search, however many pictures it takes. */
function takersOf(t: Tool, house: ((area: HeartId) => InHand) | null): Takers | null {
  const seek = createTakerSeek(() => 0)
  let found: Takers | null = null
  for (let n = 0; n < 4000 && !found; n++) found = seek.look(isle, t, house)
  return found
}

it('a hotel in the hand has the zones with ground for it, and the best place among them, which takes it', () => {
  const t = takersOf(HOTEL, hotel)!
  expect(t.zones.length).toBeGreaterThan(1)
  for (const id of t.zones) expect(TURNS.some((turn) => fitCorners(isle.areas.find((a) => a.id === id)!, { resort: true }, turn).length > 0), id).toBe(true)
  expect(t.zones).toContain(t.best!.area)
  const { area, place } = t.best!, out = areaAct(isle, act(area, place.corner, place.turn))
  expect(out.ok && isle.cashM - out.isle.cashM).toBeCloseTo(place.way.priceM, 6)
  expect(awayRoom(isle, t)).toMatchObject({ good: true, button: expect.stringMatching(/^Best place in .+ \$/) })
  expect(farSigns(isle, t).map((s) => s.key)).toEqual(t.zones.map((id) => `to:${id}`))
}, 120_000)

it('without a house or an animal to look for there is none', () => {
  expect(createTakerSeek(() => 0).look(isle, { kind: 'mast' })).toBeNull()
  expect(createTakerSeek(() => 0).look(isle, null)).toBeNull()
})

it('beside the pointer stands what is in the hand, whatever it is, and why it does not go there', () => {
  const [here, other] = isle.areas.map((a) => a.id), takers: Takers = { zones: [here!], best: null }, line = (t: Tool, over: Parameters<typeof farLines>[3]): string => farLines(isle, t, takers, over, faceOf(t, isle)).join(' ').replace(/<svg[\s\S]*?<\/svg>/g, '')
  const NAMES: readonly (readonly [Tool, string])[] = [[HOTEL, 'Hotel'], [{ kind: 'nursery' }, 'Nursery'], [{ kind: 'building', what: 'yard' }, 'Keeper yard'], [{ kind: 'tower' }, 'Viewing tower'], [{ kind: 'mast' }, 'Mast'], [{ kind: 'loop' }, 'Riding trail'], [{ kind: 'pen', species: 'triceratops' }, 'Triceratops']]
  for (const [t, name] of NAMES) {
    expect(line(t, here!), name).toContain(name)
    expect(line(t, here!), name).not.toContain('bad')
    expect(line(t, other!), name).toMatch(/class="bad">No room in/)
    expect(line(t, WILD), name).toContain('Not your land yet.')
    expect(line(t, { x: -500, z: 40 }), name).toContain('Not your land.')
  }
  // A piece of the garden by its tile; with nothing in the hand nothing.
  expect(farLines(isle, null, null, WILD, ['<svg></svg>', 'Bench']).join(' ')).toMatch(/Bench.*Not your land yet/)
  expect(farLines(isle, null, null, here!, null)).toEqual([])
})
