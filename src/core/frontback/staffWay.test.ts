/** The keepers' tunnels and the walk all the way round a pen (the owner, 2026-12-29). */
import { describe, expect, it } from 'vitest'
import type { Terrain } from '../../contract/park.ts'
import { ALL_ROUND, DIG, LAY } from '../data/frontBack.ts'
import { act, type Action } from './actions.ts'
import { reading } from './hand.ts'
import { KIND, N, W, cellOf, doorOf, doorSquare, isLane, isPath, newFbPark, penById, penEnds, ringOf, sideOf, squareCells, type FbPark, type FbPen } from './park.ts'
import { keepersDoor, openToSky, staffSquares } from './staffWay.ts'
import { tunnelTo } from './ways.ts'
import { feeds } from '../running/keepers.ts'
import { parkShape } from '../keep/parkShape.ts'
import { counting } from '../keep/keep.ts'

const GRASS: readonly Terrain[] = Array.from({ length: N }, () => 'open' as const)
/** A meadow with the visitor center and the laboratory on its south edge, money for anything, and a letter that asks for clear views. */
const meadow = (terrain: readonly Terrain[] = GRASS): FbPark => ({ ...newFbPark(3, terrain), round: 3, cashM: 1e6, sightlines: true })
const does = (park: FbPark, a: Action): FbPark => { const out = act(park, a); if (!out.ok) throw new Error(`${a.type}: ${JSON.stringify(out.refusal)}`); return out.park }
const pen = (x: number, y: number, more: Partial<Extract<Action, { type: 'pen' }>> = {}): Action => ({ type: 'pen', species: 'stegosaurus', corner: cellOf(x, y), turn: 'south', fence: 'wire', way: 'tunnel', ...more })
const last = (park: FbPark): FbPen => park.pens.at(-1)!
const read = (park: FbPark, id = last(park).id) => reading(park).pens.find((p) => p.pen.id === id)!
const dug = (park: FbPark): number => park.below?.reduce((n, p) => n + (p === -2 ? 0 : 1), 0) ?? 0

describe('a tunnel', () => {
  const bare = meadow(), one = does(bare, pen(8, 10))

  it('feeds a pen and takes up no square of the ground', () => {
    expect(read(one).kept).toBe(true)
    expect([...one.kind].filter(isLane)).toEqual([...bare.kind].filter(isLane))
    expect(dug(one)).toBeGreaterThan(1)
    expect(one.kind[penEnds(last(one)).back]).toBe(KIND.free)
    expect([...feeds(one).values()].flat()).toContain(last(one).id)
  })
  it('costs the same for every square, whatever stands there', () => {
    const plain = act(bare, pen(8, 10)), out = act(does(bare, { type: 'building', kind: 'station', corner: cellOf(11, 15), turn: 'north' }), pen(8, 10))
    if (!plain.ok || !out.ok) throw new Error('refused')
    expect(plain.laid.tunnelM).toBeCloseTo(plain.laid.tunnel!.length * DIG.squareM, 9)
    expect(out.laid.tunnelM).toBeCloseTo(out.laid.tunnel!.length * DIG.squareM, 9)
  })
  it('is no staff area guests could see, where a back area is one', () => {
    // The platform of the second is right behind the back of the first.
    const at = (way: 'tunnel' | 'back'): number => reading(does(does(bare, pen(8, 8, { way, turn: 'east' })), pen(3, 9, { way, turn: 'east', species: 'gallimimus' }))).pens.at(-1)!.spoiledBy.length
    expect(at('tunnel')).toBe(0)
    expect(at('back')).toBeGreaterThan(0)
  })
  it('has anything built on top of it, and is dug under anything', () => {
    const far = does(bare, pen(12, 10)), { id } = last(far), under = [...far.below!.keys()].filter((c) => far.below![c] !== -2 && far.kind[c] === KIND.free)
    /** The first place over it where a thing of this side fits, and the park with it. */
    const over = (side: number, a: (corner: number) => Action): FbPark => {
      for (const c of under) for (const corner of [c, c - 1, c - W, c - W - 1]) { const out = act(far, a(corner)); if (out.ok && squareCells(corner, side)!.includes(c)) return out.park }
      throw new Error('nothing fits over it')
    }
    const house = over(2, (corner) => ({ type: 'building', kind: 'station', corner, turn: 'west', way: 'tunnel' })), home = over(3, (corner) => ({ ...pen(0, 0), species: 'gallimimus', corner }) as Action)
    expect(read(house, id).kept).toBe(true)
    expect(read(home, id).kept).toBe(true)
    expect(read(home).kept).toBe(true)
    // And dug under that house for the next.
    const hut = house.buildings.at(-1)!, on = squareCells(hut.corner, 2)!
    expect(on.some((c) => house.below![c] !== -2)).toBe(true)
  })
  it('goes round water and rock, and finds no way where there is none', () => {
    const river = GRASS.map((t, c) => (Math.floor(c / W) === 15 ? 'water' : t)), rock = GRASS.map((t, c) => (Math.floor(c / W) === 15 && c % W !== 2 ? 'ridge' : t))
    const across = act(meadow(river), pen(8, 8))
    expect(across.ok ? null : across.refusal.code).toBe('no-lane')
    expect(act(meadow(river), pen(8, 8, { way: 'back' })).ok).toBe(true)
    const round = does(meadow(rock), pen(8, 11, { species: 'gallimimus' }))
    expect(round.below![cellOf(2, 15)]).not.toBe(-2)
    round.below!.forEach((p, c) => { if (p !== -2) expect(round.terrain[c]).toBe('open') })
  })
  it('asks nothing of the ground behind the pen', () => {
    // Its back to the edge of the site.
    expect(act(bare, pen(8, 0, { way: 'back' })).ok).toBe(false)
    const edge = does(bare, pen(8, 0))
    expect(edge.below![doorSquare(last(edge))]).not.toBe(-2)
  })
  it('goes straight to a pen that is near enough, though it would be cheaper on from a far one', () => {
    // One that winds from the laboratory's door to the east, up, and back over the site.
    const mouth = doorOf(bare.buildings[1]!), way = [mouth], to = (x: number, y: number): void => { let c = way.at(-1)!; while (c !== cellOf(x, y)) { c += (Math.sign(x - (c % W)) || W * Math.sign(y - Math.floor(c / W))); way.push(c) } }
    to(20, Math.floor(mouth / W)); to(20, 8); to(12, 8)
    const below = new Int16Array(N).fill(-2)
    way.forEach((c, i) => { below[c] = i ? way[i - 1]! : -1 })
    const park = { ...bare, below }, target = cellOf(11, 9), cheap = tunnelTo(park, target)!, fed = tunnelTo(park, target, 15)!
    expect(cheap.root).toBe(cellOf(12, 9 - 1))
    expect(fed.root).toBe(mouth)
    expect(fed.cells.length).toBeLessThanOrEqual(15)
    expect(fed.priceM).toBeGreaterThan(cheap.priceM)
  })
  it('is open to the sky where nothing stands on it', () => {
    const way = staffSquares(one).filter((s) => s.way === 'tunnel'), inPen = way.filter((s) => one.kind[s.cell] === KIND.pen)
    expect(inPen.map((s) => s.cell)).toContain(doorSquare(last(one)))
    expect(inPen.some((s) => s.open)).toBe(false)
    expect(way.filter((s) => s.open).map((s) => s.cell)).toEqual(way.filter((s) => one.kind[s.cell] === KIND.free).map((s) => s.cell))
    const ring = ringOf(last(one).corner, sideOf(last(one))), walk = does(one, { type: 'round', id: last(one).id }), crossed = way.filter((s) => s.open && ring.includes(s.cell))
    expect(crossed.length).toBeGreaterThan(0)
    for (const { cell } of crossed) expect(openToSky(walk, cell)).toBe(false)
  })
  it('comes up at a door inside the fence; a back area ends at a gate in it', () => {
    const back = does(bare, pen(8, 10, { way: 'back' })), d = keepersDoor(one, last(one)), g = keepersDoor(back, last(back))
    expect([d.way, d.lies, d.side, d.on]).toEqual(['tunnel', 'in the pen', 'north', doorSquare(last(one))])
    expect([g.way, g.lies, g.side, g.on]).toEqual(['back', 'beside it', 'north', penEnds(last(one)).back])
    expect(d.at.z).toBeGreaterThan(g.at.z)
  })
})

describe('the walk all the way round', () => {
  const bare = meadow(), plain = does(bare, pen(8, 10)), id = last(plain).id

  it('brings a quarter more from four sides than from one, for the price of a walk', () => {
    const out = act(plain, { type: 'round', id })
    if (!out.ok) throw new Error('refused')
    const ring = ringOf(last(plain).corner, sideOf(last(plain)))
    expect(ring.every((c) => isPath(out.park.kind[c]!))).toBe(true)
    expect(out.priceM).toBeCloseTo(out.laid.round!.length * LAY.path.open, 9)
    expect(read(plain).round).toBe(0)
    expect(read(out.park).round).toBe(1)
    expect(read(out.park).guests / read(plain).guests).toBeCloseTo(1 + ALL_ROUND.more, 1)
    // In one click with the pen it is the same, and costs the same.
    const both = act(bare, pen(8, 10, { round: true })), pens = act(bare, pen(8, 10))
    if (!both.ok || !pens.ok) throw new Error('refused')
    expect([...both.park.kind]).toEqual([...out.park.kind])
    expect(both.priceM).toBeCloseTo(pens.priceM + out.priceM, 9)
  })
  it('counts every side a walk runs along, whoever it was laid for, and never the back of a back area', () => {
    const back = does(bare, pen(8, 10, { way: 'back' })), round = does(back, { type: 'round', id })
    expect(read(round).round).toBeGreaterThan(0)
    expect(read(round).round).toBeLessThanOrEqual(2 / 3)
    expect(isPath(round.kind[penEnds(last(back)).back]!)).toBe(false)
    // On from its front, and up its east side by hand.
    const side = [13, 12, 11, 10].map((y) => cellOf(12, y)), by = does(plain, { type: 'walk', put: [cellOf(11, 14), cellOf(12, 14), ...side], take: [] })
    expect(read(by).round).toBeCloseTo(1 / 3, 9)
    const less = act(by, { type: 'walk', put: [], take: side.slice(2) })
    if (!less.ok) throw new Error('refused')
    expect(read(less.park).round).toBeCloseTo(1 / 6, 9)
    expect(less.priceM).toBeCloseTo(-2 * LAY.path.open * DIG.backGives, 9)
  })
  it('goes with its pen, and comes back with it', () => {
    const round = does(plain, { type: 'round', id }), sold = does(round, { type: 'sell', id, back: true })
    expect(sold.walks).toEqual([])
    expect(dug(sold)).toBe(0)
    const again = does(sold, { type: 'unsell' })
    expect(read(again, id).round).toBe(1)
    expect(read(again, id).kept).toBe(true)
    expect([...again.below!]).toEqual([...round.below!])
  })
})

describe('a back area', () => {
  const bare = meadow(), back = does(bare, pen(8, 10, { way: 'back' })), { id } = last(back)

  it('is what is laid where nobody says otherwise', () => {
    const { way: _, ...said } = pen(8, 10) as Extract<Action, { type: 'pen' }>
    expect(does(bare, said)).toEqual(back)
    expect(back.below).toBeUndefined()
  })
  it('is made a tunnel, its squares taken up for half', () => {
    const out = act(back, { type: 'tunnel', id }), lanes = [...back.kind].filter(isLane).length - [...bare.kind].filter(isLane).length
    if (!out.ok) throw new Error('refused')
    expect([...out.park.kind].filter(isLane).length).toBe([...bare.kind].filter(isLane).length)
    expect(out.priceM).toBeCloseTo(out.laid.tunnelM! - lanes * LAY.lane.open * DIG.backGives, 9)
    expect(penById(out.park, id)!.tunnel).toBe(true)
    expect(read(out.park, id).kept).toBe(true)
    expect(act(out.park, { type: 'tunnel', id }).ok).toBe(false)
  })
  it('stands beside tunnels in one zone, and a yard that is moved takes both with it', () => {
    let park = does(back, { type: 'building', kind: 'yard', corner: cellOf(4, 6), turn: 'south' })
    park = does(park, pen(8, 4, { species: 'gallimimus' }))
    const yard = park.buildings.at(-1)!, moved = does(park, { type: 'move', id: yard.id, corner: cellOf(2, 9), turn: 'east' })
    expect(isLane(moved.kind[doorOf(moved.buildings.at(-1)!)]!)).toBe(true)
    for (const p of moved.pens) expect(read(moved, p.id).keeperSteps, p.species).toBeGreaterThanOrEqual(0)
  })
})

describe('a yard joined from below', () => {
  const bare = meadow(), yard = does(bare, { type: 'building', kind: 'yard', corner: cellOf(4, 6), turn: 'south', way: 'tunnel' }), house = yard.buildings.at(-1)!

  it('keeps the square before its door, and none between it and the others', () => {
    expect([...yard.kind].filter(isLane).length).toBe([...bare.kind].filter(isLane).length + 1)
    expect(yard.kind[doorOf(house)]).toBe(KIND.lane)
  })
  it('leaves nothing behind when it moves, and what hangs on it is fed from where it is', () => {
    const with_ = does(yard, pen(8, 5)), moved = does(with_, { type: 'move', id: house.id, corner: cellOf(4, 12), turn: 'east' })
    expect([...moved.kind].filter(isLane).length).toBe([...bare.kind].filter(isLane).length + 1)
    expect(read(moved).keeperSteps).toBeGreaterThanOrEqual(0)
  })
  it('feeds a pen with a back area too', () => {
    const park = does(yard, pen(8, 5, { way: 'back', species: 'gallimimus' }))
    expect(read(park).kept).toBe(true)
  })
})

it('is kept, and a game from before it has none', () => {
  const park = does(does(meadow(), pen(8, 10, { round: true })), { type: 'building', kind: 'yard', corner: cellOf(4, 6), turn: 'south', way: 'tunnel' })
  const again = parkShape.read(JSON.parse(JSON.stringify(parkShape.write(park))), counting(1))
  expect(again.below).toEqual(park.below)
  expect(again.walks).toEqual(park.walks)
  expect(again.pens).toEqual(park.pens)
  expect(again.buildings).toEqual(park.buildings)
  const old = parkShape.read(JSON.parse(JSON.stringify(parkShape.write(meadow()))), counting(1))
  expect(old.below).toBeUndefined()
  expect(old.walks).toBeUndefined()
})
