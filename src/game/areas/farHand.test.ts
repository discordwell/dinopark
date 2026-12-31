/** 2026-12-29: with a hotel in the hand he turned the wheel twice, and hotel, tray and "Best place" were gone without a word; and over woods that were not his nothing was under the pointer. */
import { expect, it } from 'vitest'
import type { InHand } from '../../core/areas/places.ts'
import { areaAct, type AreaAct } from '../../core/areas/acts.ts'
import { fitCorners } from '../../core/areas/fits.ts'
import { playIsle } from '../../core/areas/play.ts'
import { readIsle } from '../../core/areas/reading.ts'
import { choiceOn } from '../../core/areas/servedOn.ts'
import { taken } from '../../core/frontback/serves.ts'
import type { Isle } from '../../core/areas/state.ts'
import type { Takers } from '../../core/areas/takers.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { forSaleNow } from '../../core/areas/landActs.ts'
import { SQUARE_M, type HeartId } from '../../core/data/areas.ts'
import { colOf, rowOf } from '../../core/data/squares.ts'
import { TURNS, type Turn } from '../../core/frontback/park.ts'
import { faceOf, type Tool } from './areasUi.ts'
import { chose } from '../bar/wayPrefers.ts'
import { awayRoom, createTakerSeek, farLines, farSigns } from './carry.ts'

const isle: Isle = { ...playIsle(5, landingZoo(5), 'squares', 11, { breeds: 'none' }).isle, cashM: 900 }
const HOTEL: Tool = { kind: 'resort' }
/** The middle of a plot that is for sale. */
const WILD = ((q: number) => ({ x: (colOf(q) + 0.5) * SQUARE_M, z: (rowOf(q) + 0.5) * SQUARE_M }))(forSaleNow(isle)[0]!)
const act = (area: HeartId, corner: number, turn: Turn): AreaAct => ({ do: 'resort', area, corner, turn }), hotel = (): InHand => ({ part: { resort: true }, ignore: -1, act })
/** The whole search, however many pictures it takes. */
function takersOf(t: Tool, house: ((area: HeartId) => InHand | null) | null, on: Isle = isle): Takers | null {
  const seek = createTakerSeek(() => 0)
  let found: Takers | null = null
  for (let n = 0; n < 4000 && (!found || found.seeks); n++) found = seek.look(on, t, house)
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

it('a keeper yard for a hungry one has its zone alone, and the best place there feeds it; where no yard would, none is named', () => {
  const said = { feeds: 0, none: 0 }
  // Island after island till three have been fed: of 100 animals two go hungry (2026-12-31).
  for (let seed = 1; seed < 25 && said.feeds < 3; seed++) for (const [days, style] of [[6, 'sensible'], [11, 'squares']] as const) {
    const poor: Isle = { ...playIsle(seed, landingZoo(seed), style, days, { breeds: seed % 2 ? 'none' : 'goal' }).isle, cashM: 1e6 }
    const lacks = (on: Isle, id: HeartId): readonly number[] => readIsle(on).areas.find((a) => a.area.id === id)!.site.pens.filter((p) => !p.kept).map((p) => p.pen.id)
    for (const { id } of poor.areas) for (const pen of lacks(poor, id)) {
      const act = (area: HeartId, corner: number, turn: Turn): AreaAct => ({ do: 'site', area, action: { type: 'building', kind: 'yard', corner, turn } })
      const t = takersOf({ kind: 'building', what: 'yard', whom: { area: id, pen } }, (area) => (area === id ? { part: { building: true }, ignore: -1, kind: 'yard', whom: pen, act } : null), poor)!, who = `${pen} in ${id} of island ${seed}`
      expect(t.zones.filter((z) => z !== id), who).toEqual([])
      if (!t.best) { said.none++; expect(awayRoom(poor, t)?.button ?? '', who).not.toContain('Best place'); continue }
      said.feeds++
      const out = areaAct(poor, act(id, t.best.place.corner, t.best.place.turn))
      expect(out.ok && !lacks(out.isle, id).includes(pen), who).toBe(true)
    }
  }
  expect(said.feeds, JSON.stringify(said)).toBeGreaterThan(2)
}, 240_000)

// jobs-4, 2026-12-30 (e 42): "Best place in Cliffs $1.7M" led to "Build here $5.9M": looked for over a staff path, and set down with the walk all round.
it('one on its way to another zone has on the button what the hand then asks there, whatever is in the purse', () => {
  let dear = 0
  // Either way he holds it (bar/wayPrefers.ts): the plain one, and once he has chosen it the walk all round.
  for (const is of ['plain', 'first'] as const) for (const cashM of [900, 6]) for (const area of isle.areas) for (const { id, species, genes } of area.site.pens.slice(0, 2)) {
    const on: Isle = { ...isle, cashM }, t = (chose(is), takersOf)({ kind: 'move', id, from: area.id, away: true }, null, on)
    if (!t?.best) continue
    const { best } = t, stands: AreaAct = { do: 'rehouse', area: best.area, from: area.id, pen: id, corner: best.place.corner, turn: best.place.turn }, way = taken(choiceOn(on, stands, true)!, undefined, cashM, is)!
    expect(best.place.way.priceM, `${species} ${JSON.stringify(genes ?? null).length} from ${area.id} with ${cashM}`).toBeCloseTo(way.costs.priceM, 6)
    if (way.round) dear++
  }
  expect(dear).toBeGreaterThan(0)
}, 240_000)

it('the zones that take an animal are lit before the best place is found, and nothing is promised till it is', () => {
  const [area] = isle.areas.filter((a) => a.site.pens.length), { id } = area!.site.pens[0]!, tool: Tool = { kind: 'move', id, from: area!.id, away: true }, whole = takersOf(tool, null)!
  let time = 0
  // A step a picture.
  const seek = createTakerSeek(() => (time += 1000))
  let first: Takers | null = null
  for (let n = 0; n <= isle.areas.length && !first; n++) first = seek.look(isle, tool)
  expect(first).toMatchObject({ zones: whole.zones, seeks: true, best: null })
  expect(farSigns(isle, first).map((s) => [s.act, s.v])).toEqual(whole.zones.map((z) => ['enter', z]))
  expect(awayRoom(isle, first)).toBeNull()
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
