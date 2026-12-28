import { describe, expect, test } from 'vitest'
import type { Seed } from '../../contract/ids.ts'
import type { Terrain } from '../../contract/park.ts'
import { SCENERY, SCENERY_DOES } from '../data/scenery.ts'
import { act, type Action, type Put } from './actions.ts'
import { reading } from './hand.ts'
import { KIND, N, cellOf, isLane, penEnds, xOf, yOf, type FbPark, type Turn } from './park.ts'
import { boxesOf, cellOfSpot, cornerSpot, joinsOf, kindOn, spotAt, statueOf, sxOf, syOf, unfit } from './pieces.ts'
import { newFbPark, type FbPiece } from './park.ts'
import { draftOf } from './park.ts'
import { afterEscape, type EscapeResult } from '../control/result.ts'
import { morningAfter } from './morning.ts'
import { nightOf, parkStateOf } from './night.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { screenFor } from './screen.ts'
import { lookoutOf, worksInView } from './inView.ts'

const done = (park: FbPark, a: Action): FbPark => {
  const out = act(park, a)
  if (!out.ok) throw new Error(JSON.stringify(out.refusal))
  return out.park
}
const why = (park: FbPark, a: Action): string => { const out = act(park, a); return out.ok ? 'ok' : out.refusal.code }
const put = (kind: Put['kind'], spot: number, turn: Turn = 'south', more: Partial<Put> = {}): Put => ({ kind, spot, turn, look: 0, ink: 0, ...more })
const lay = (...pieces: Put[]): Action => ({ type: 'decor', put: pieces, take: [] })

/** A flat zoo in the round where guests mind the works, with a triceratops whose front looks south on to a lane two cells off. */
function zoo(): { park: FbPark; pen: number; front: number } {
  let park: FbPark = { ...newFbPark(1, Array.from({ length: N }, (): Terrain => 'open')), round: 2, cashM: 200, sightlines: true }
  park = done(park, { type: 'pen', species: 'triceratops', corner: cellOf(4, 6), turn: 'south', fence: 'wire' })
  const pen = park.pens[0]!, { front } = penEnds(pen)
  // A lane laid right across, two cells south of the platform.
  const kind = park.kind.slice(), laneParent = park.laneParent.slice()
  for (let x = 2; x <= 9; x++) { const c = cellOf(x, yOf(front) + 2); if (kind[c] === KIND.free) { kind[c] = KIND.lane; laneParent[c] = -1 } }
  return { park: { ...park, kind, laneParent }, pen: pen.id, front }
}
/** The cells of that lane the guests at the platform see. */
const seen = (park: FbPark, front: number): number[] => worksInView(lookoutOf(park), front, 'south').filter((c) => isLane(park.kind[c]!) && yOf(c) === yOf(front) + 2)

describe('hiding the works', () => {
  test('a hedge right across the view gives the star back, and the same hedge behind the lane gives nothing', () => {
    const { park, front } = zoo()
    const before = seen(park, front)
    expect(before.length).toBeGreaterThan(2)
    const y = (yOf(front) + 1) * 4 + 1
    const row = (sy: number): Put[] => Array.from({ length: 28 }, (_, i) => put('hedge', spotAt((xOf(front) - 3) * 4 + i, sy))).filter((p) => act(park, lay(p)).ok)
    expect(seen(done(park, lay(...row(y))), front)).toEqual([])
    expect(seen(done(park, lay(...row((yOf(front) + 3) * 4 + 2))), front)).toEqual(before)
  })
  test('the zoo by the button minds everything within two cells, as it always did', () => {
    const { park, front } = zoo(), y = (yOf(front) + 1) * 4 + 1
    const row = Array.from({ length: 28 }, (_, i) => put('hedge', spotAt((xOf(front) - 3) * 4 + i, y))).filter((p) => act(park, lay(p)).ok)
    const hidden = done(park, lay(...row))
    expect(seen({ ...hidden, sightlines: undefined } as unknown as FbPark, front)).toEqual(seen(park, front))
  })
  test('beds of flowers and benches hide nothing however many there are', () => {
    const { park, front } = zoo()
    const y = (yOf(front) + 1) * 4 + 1
    const row = Array.from({ length: 20 }, (_, i) => put(i % 2 ? 'flowers' : 'bench', spotAt((xOf(front) - 2) * 4 + i, y))).filter((p) => act(park, lay(p)).ok)
    expect(seen(done(park, lay(...row)), front)).toEqual(seen(park, front))
  })
})

describe('where a piece may stand', () => {
  test('never on the paving, before a platform or in a gate; an arch only over a walk; furniture only in a pen', () => {
    const { park, front } = zoo()
    const at = (cell: number, i: number, j: number): number => spotAt(xOf(cell) * 4 + i, yOf(cell) * 4 + j)
    expect(why(park, lay(put('bench', at(front, 1, 1))))).toBe('way')
    expect(why(park, lay(put('hedge', at(front, 0, 0))))).toBe('way')
    expect(why(park, lay(put('hedge', at(front, 0, 3))))).toBe('ok')
    expect(why(park, lay(put('rack', at(front, 0, 3))))).toBe('wants')
    expect(why(park, lay(put('arch', cornerSpot(cellOf(15, 3)))))).toBe('wants')
    expect(why(park, lay(put('rack', cornerSpot(cellOf(5, 7)))))).toBe('ok')
    expect(why(park, lay(put('hedge', cornerSpot(cellOf(5, 7)))))).toBe('occupied')
    // The walk to the front runs along x or z somewhere: an arch goes over it, turned as it runs.
    const over = Array.from({ length: N }, (_, c) => c).filter((c) => park.kind[c] === KIND.path).flatMap((c) => (['south', 'east'] as const).flatMap((turn) => [0, 1, 2, 3].flatMap((k) => [put('arch', at(c, 1, k), turn), put('arch', at(c, k, 1), turn)])))
    expect(over.some((p) => act(park, lay(p)).ok)).toBe(true)
  })
  test('two pieces never share a spot, and a row refuses whole', () => {
    const { park } = zoo()
    const s = cornerSpot(cellOf(2, 2))
    expect(why(park, lay(put('hedge', s), put('flowers', s)))).toBe('occupied')
    expect(park.decor).toBeUndefined()
  })
})

describe('money', () => {
  test('taken up on the day it was laid it brings back all of it, later half', () => {
    const { park } = zoo()
    const with_ = done(park, lay(put('fountain', cornerSpot(cellOf(2, 2)))))
    const id = with_.decor![0]!.id
    expect(with_.cashM).toBeCloseTo(park.cashM - SCENERY.fountain.priceM)
    expect(done(with_, { type: 'decor', put: [], take: [id] }).cashM).toBeCloseTo(park.cashM)
    expect(done({ ...with_, day: with_.day + 1 }, { type: 'decor', put: [], take: [id] }).cashM).toBeCloseTo(park.cashM - SCENERY.fountain.priceM / 2)
  })
  test('a pen laid over a hedge takes it up and pays for it', () => {
    const { park } = zoo()
    const with_ = done(park, lay(put('hedge', cornerSpot(cellOf(12, 8))), put('hedge', cornerSpot(cellOf(2, 2)))))
    const a = act(park, { type: 'pen', species: 'gallimimus', corner: cellOf(11, 7), turn: 'south', fence: 'wire' })
    const b = act(with_, { type: 'pen', species: 'gallimimus', corner: cellOf(11, 7), turn: 'south', fence: 'wire' })
    if (!a.ok || !b.ok) throw new Error('refused')
    expect(b.park.decor!.map((p) => cellOfSpot(p.spot))).toEqual([cellOf(2, 2)])
    expect(b.priceM).toBeCloseTo(a.priceM - SCENERY.hedge.priceM)
  })
})

test('a pen moved and turned carries its furniture with it, and brings it back when it is moved back', () => {
  const { park, pen } = zoo()
  const s = spotAt(4 * 4 + 2, 6 * 4 + 9)
  const with_ = done(park, lay(put('rack', s, 'east')))
  const there = done(with_, { type: 'move', id: pen, corner: cellOf(9, 5), turn: 'west' })
  // South to west is one quarter turn: two from the left edge and nine down becomes six across, two down of sixteen.
  expect([sxOf(there.decor![0]!.spot) - 9 * 4, syOf(there.decor![0]!.spot) - 5 * 4, there.decor![0]!.turn]).toEqual([16 - 9 - 1, 2, 'south'])
  const back = done(there, { type: 'move', id: pen, corner: cellOf(4, 6), turn: 'south' })
  expect(back.decor![0]).toEqual(with_.decor![0])
})

test('hedges set side by side join, and one alone runs across its front', () => {
  const s = cornerSpot(cellOf(3, 3))
  const decor = [put('hedge', s), put('hedge', s + 1), put('hedge', s + 1 + 120)].map((p, i) => ({ ...p, id: i, day: 0, of: undefined }))
  const joins = decor.map((p) => joinsOf(p, kindOn(decor)))
  expect(joins).toEqual([2 | 8, 4 | 8, 1 | 4])
  expect(boxesOf(decor[1]!, joins[1]!)).toHaveLength(2)
  expect(joinsOf(put('hedge', s, 'east'), () => undefined)).toBe(1 | 4)
})

test('a statue wears its animal\'s name and coat while it lives here, and stays as it was once it is sold or lost', () => {
  const { park, pen } = zoo()
  const with_ = done(done(park, lay(put('statue', cornerSpot(cellOf(12, 3)), 'south', { of: pen }))), { type: 'rename', id: pen, name: 'Plum' })
  const painted = done(with_, { type: 'paint', id: pen, coat: 'moss' })
  expect(statueOf(painted, painted.decor![0]!)).toMatchObject({ name: 'Plum', coat: 'moss' })
  const sold = done(painted, { type: 'sell', id: pen })
  expect(statueOf(sold, sold.decor![0]!)).toMatchObject({ name: 'Plum', coat: 'moss', species: 'triceratops' })
  const lost = afterEscape(draftOf(painted), { pen, animals: [{ pen, name: 'Plum', fate: 'gone', hurt: false }] } as unknown as EscapeResult)
  expect(lost.pens[0]!.name).not.toBe('Plum')
  expect(statueOf(lost, lost.decor![0]!)).toMatchObject({ name: 'Plum', coat: 'moss' })
})

describe('what a walk gives', () => {
  test('each kind worth seeing counts once however many there are, and only where the walk sees it', () => {
    const { park, front } = zoo()
    const base = reading(park).pens[0]!.guests
    const at = (cell: number, i: number, j: number): number => spotAt(xOf(cell) * 4 + i, yOf(cell) * 4 + j)
    const near = cellOf(xOf(front) + 1, yOf(front) + 1)
    const one = done(park, lay(put('topiary', at(near, 0, 0))))
    const three = done(park, lay(put('topiary', at(near, 0, 0)), put('topiary', at(near, 2, 0)), put('topiary', at(near, 0, 2))))
    expect(reading(one).pens[0]!.guests).toBe(Math.round(base * (1 + SCENERY_DOES.worthShare)))
    expect(reading(three).pens[0]!.guests).toBe(reading(one).pens[0]!.guests)
    expect(reading(done(park, lay(put('topiary', cornerSpot(cellOf(14, 1)))))).pens[0]!.guests).toBe(base)
  })
  test('a rack by the rail draws more, one at the back nothing', () => {
    const { park } = zoo()
    const base = reading(park).pens[0]!.guests
    expect(reading(done(park, lay(put('rack', spotAt(6 * 4 + 0, 10 * 4 - 2))))).pens[0]!.guests).toBeGreaterThan(base)
    expect(reading(done(park, lay(put('rack', spotAt(4 * 4, 6 * 4 + 1))))).pens[0]!.guests).toBe(base)
  })
})

test('the assistant finds the row that hides the works from a pen, and it does', () => {
  const { park, pen, front } = zoo()
  const row = screenFor(park, pen)
  expect(row).not.toBeNull()
  const out = act(park, row!)
  if (!out.ok) throw new Error(out.refusal.code)
  expect(reading(park).pens[0]!.spoiledBy.length).toBeGreaterThan(0)
  expect(reading(out.park).pens[0]!.spoiledBy).toEqual([])
  expect(row!.put.length).toBeLessThan(16)
  expect(seen(out.park, front)).toEqual([])
})

test('the night is cut on a park with scenery and dressed pens as on the same park without, but for his scenery with it, and the morning keeps them', () => {
  const { park, seed } = referencePark('compact')
  const own = Array.from({ length: N * 16 }, (_, spot) => put(spot % 3 ? 'hedge' : 'trees', spot)).filter((p) => !unfit(park, p)).filter((_, i) => i % 7 === 0).slice(0, 200)
  const decor: FbPiece[] = own.map(({ of: _, ...p }, i) => ({ ...p, id: i + 1, day: 0 }))
  const furnished: FbPark = { ...park, decor, nextPiece: 201, pens: park.pens.map((p) => ({ ...p, look: { fence: 1, ground: 2, plants: 3, sign: 1 } })) }
  expect(decor.length).toBeGreaterThan(100)
  // What he set down stands in the place of the walk's own things and of what grows there: that part of it is the day's, and differs by day too.
  const { own: stands, laid: _his, ...rest } = parkStateOf(furnished), { laid: _bare, ...without } = parkStateOf(park)
  expect(rest).toEqual(without)
  expect(stands!.pieces.map((p) => p.id)).toEqual(decor.map((p) => p.id))
  const cut = nightOf(furnished, seed as Seed).act
  if (cut.act !== 'breach') throw new Error('no breach')
  const plain = nightOf(park, seed as Seed).act
  expect({ ...cut, park: { ...cut.park, own: undefined, laid: undefined } }).toEqual({ ...plain, park: { ...plain.park, laid: undefined } })
  const morning = morningAfter(furnished, { ending: 'escape', broken: [furnished.pens[0]!.id], fallen: [] })
  expect(morning.decor).toEqual(decor)
}, 120_000)

// Played by hand, 2026-12-23: with the second letter the lab laid its lanes through the middle of a flower bed of the day before.
test('a way that lays itself goes round what the player laid, and costs what it says', () => {
  const flat: FbPark = { ...newFbPark(1, Array.from({ length: N }, (): Terrain => 'open')), round: 5, cashM: 200, sightlines: true }
  const pen: Action = { type: 'pen', species: 'triceratops', corner: cellOf(12, 10), turn: 'south', fence: 'wire' }
  const laid = (park: FbPark): { cells: number[]; m: number } => {
    const out = act(park, pen)
    if (!out.ok) throw new Error(out.refusal.code)
    return { cells: [...out.laid.path, ...out.laid.lane], m: out.priceM - out.laid.pathM - out.laid.laneM }
  }
  const bare = laid(flat), over = bare.cells.find((c) => act(flat, lay(put('flowers', cornerSpot(c)))).ok && c !== bare.cells[0] && !isLane(flat.kind[c]!))!
  const garden = done(flat, lay(...[0, 1, 2, 3].map((i) => put('flowers', cornerSpot(over) + i))))
  const round = laid(garden)
  expect(round.cells).not.toContain(over)
  expect(round.m).toBeCloseTo(bare.m, 9)
  expect(done(garden, pen).decor).toHaveLength(4)
})
