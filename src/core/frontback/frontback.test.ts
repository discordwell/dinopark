import { describe, expect, it } from 'vitest'
import type { Terrain } from '../../contract/park.ts'
import { ADVISOR, BRIDGE, DAY, FB_FENCE, FB_SPECIES, LAND, LAY, MOVE, NEAR_MISS, ROUNDS, SECTIONS, TOWER } from '../data/frontBack.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { REGULATION } from '../data/regulation.ts'
import { act, type Action, type Refusal } from './actions.ts'
import { runDay, sirensOf, type Siren } from './day.ts'
import { preview } from './hand.ts'
import { KIND, N, W, cellOf, doorOf, isLane, isPath, landNamed, maxXOf, newFbPark, parcelFull, penEnds, plotOnOffer, xOf, type FbPark, type FbPen } from './park.ts'
import { firstWith } from '../testing/isleWith.ts'
import { parkAtRound, playGame } from './play.ts'
import { advice, landPlan } from './players.ts'
import { playRunning } from '../running/play.ts'
import { readPark, towersOf } from './rules.ts'

const flat = (): Terrain[] => Array.from({ length: N }, () => 'open' as Terrain)
/** A flat site in the given round, with money to spare; the visitor center's door is (5,17), the lab's (8,17). */
const park = (round = 0, site = flat()): FbPark => ({ ...newFbPark(1, site), round, cashM: 500 })
const ok = (p: FbPark, a: Action): FbPark => {
  const out = act(p, a)
  if (!out.ok) throw new Error(`refused ${JSON.stringify(out.refusal)}`)
  return out.park
}
const starsOf = (p: FbPark, id: number): number => readPark(p).pens.find((r) => r.pen.id === id)!.stars

describe('the site', () => {
  it('stands the visitor center and the lab on the south edge with the two roots at their doors', () => {
    const p = park()
    expect(doorOf(p.buildings[0]!)).toBe(cellOf(5, 17))
    expect(doorOf(p.buildings[1]!)).toBe(cellOf(8, 17))
    expect(p.kind[cellOf(5, 17)]).toBe(KIND.path)
    expect(p.kind[cellOf(8, 17)]).toBe(KIND.lane)
  })
})

describe('a pen and its turn (04 3.1)', () => {
  it('puts the front at the middle of the side it faces and the back opposite', () => {
    const north = penEnds({ id: 9, species: 'gallimimus', corner: cellOf(4, 10), turn: 'north', fence: 'wire', name: 'x' })
    expect(north).toEqual({ front: cellOf(5, 9), back: cellOf(5, 13) })
    const east = penEnds({ id: 9, species: 'stegosaurus', corner: cellOf(4, 10), turn: 'east', fence: 'wire', name: 'x' })
    // An even side's gates stand on its higher middle, where art/back draws them.
    expect(east).toEqual({ front: cellOf(8, 12), back: cellOf(3, 12) })
  })

  it('lays the guest path to the front by itself and charges what it laid (04 3.2)', () => {
    const p = park()
    const out = act(p, { type: 'pen', species: 'gallimimus', corner: cellOf(4, 12), turn: 'south', fence: 'wire' })
    expect(out.ok).toBe(true)
    if (!out.ok) return
    // Front (5,15); the path runs from the door (4,17) over two new cells to it and the front itself.
    expect(out.laid.path).toContain(cellOf(5, 15))
    expect(out.laid.lane).toEqual([])
    expect(out.priceM).toBeCloseTo(FB_SPECIES.gallimimus.priceM + out.laid.path.length * LAY.path.open)
    expect(starsOf(out.park, 2)).toBe(1)
  })

  it('never refuses a path for being long: a far pen across water is seen, at the water price', () => {
    const site = flat()
    for (let x = 0; x < 30; x++) site[cellOf(x, 8)] = 'water'
    const p = park(0, site)
    const out = act(p, { type: 'pen', species: 'gallimimus', corner: cellOf(10, 2), turn: 'south', fence: 'wire' })
    expect(out.ok).toBe(true)
    if (!out.ok) return
    expect(starsOf(out.park, 2)).toBe(1)
    const wet = out.laid.path.filter((c) => site[c] === 'water').length
    expect(wet).toBe(1)
    expect(out.priceM).toBeCloseTo(FB_SPECIES.gallimimus.priceM + LAY.path.water + (out.laid.path.length - 1) * LAY.path.open)
  })

  it('keeps pens from touching, corners included', () => {
    const p = ok(park(), { type: 'pen', species: 'gallimimus', corner: cellOf(4, 10), turn: 'south', fence: 'wire' })
    const out = act(p, { type: 'pen', species: 'gallimimus', corner: cellOf(7, 7), turn: 'north', fence: 'wire' })
    expect(out.ok).toBe(false)
    if (!out.ok) expect(out.refusal.code).toBe('touches-pen')
  })
})

describe('stars (04 3.3 to 3.5)', () => {
  it('Kept: the back joined by lane to a yard within the animal\'s reach', () => {
    const p = ok(park(1), { type: 'pen', species: 'gallimimus', corner: cellOf(4, 11), turn: 'west', fence: 'wire' })
    // Back (7,12): the lane runs from the lab's door (8,17) six steps, within 14.
    const r = readPark(p).pens[0]!
    expect(r.keeperSteps).toBe(6)
    expect(r.stars).toBe(2)
  })

  it('an unkept animal shows the bowl and breaks out twice as often', () => {
    // Far from the lab: the tyrannosaur's reach is 6 lane steps.
    const p = ok(park(4), { type: 'pen', species: 'tyrannosaurus', corner: cellOf(2, 3), turn: 'south', fence: 'electric' })
    const r = readPark(p).pens[0]!
    expect(r.kept).toBe(false)
    expect(r.lack).toBe('bowl')
  })

  it('Unspoilt: no works within 2 cells of the viewing spot; the hand names what spoils it', () => {
    const base = park(2)
    // Turned west the front (3,12) is far from every lane; turned east it looks at the lab's lane.
    const west = ok(base, { type: 'pen', species: 'gallimimus', corner: cellOf(4, 11), turn: 'west', fence: 'wire' })
    expect(starsOf(west, 2)).toBe(3)
    const yard = preview(west, { type: 'building', kind: 'yard', corner: cellOf(1, 12), turn: 'south' })
    expect(yard.ok).toBe(true)
    if (yard.ok) expect(yard.spoils).toEqual([2])
    const spoilt = ok(west, { type: 'building', kind: 'yard', corner: cellOf(1, 12), turn: 'south' })
    const r = readPark(spoilt).pens[0]!
    expect(r.stars).toBe(2)
    expect(r.lack).toBe('eye')
    expect(r.spoiledBy.length).toBeGreaterThan(0)
  })

  it('the turn is the player\'s choice: the same ground gives three stars one way and two the other', () => {
    const base = park(2)
    // Facing south its spot is beside the lab's lane; facing north it looks away from it.
    const north = preview(base, { type: 'pen', species: 'gallimimus', corner: cellOf(8, 12), turn: 'north', fence: 'wire' })
    const south = preview(base, { type: 'pen', species: 'gallimimus', corner: cellOf(8, 12), turn: 'south', fence: 'wire' })
    expect(north.ok && south.ok).toBe(true)
    if (!north.ok || !south.ok) return
    expect(new Set([north.stars, south.stars])).toEqual(new Set([2, 3]))
  })
})

describe('guests a day (04 3.7)', () => {
  it('pays the second pen of a species half and the third a quarter', () => {
    let p = park(0)
    p = ok(p, { type: 'pen', species: 'gallimimus', corner: cellOf(1, 12), turn: 'south', fence: 'wire' })
    p = ok(p, { type: 'pen', species: 'gallimimus', corner: cellOf(6, 12), turn: 'south', fence: 'wire' })
    p = ok(p, { type: 'pen', species: 'gallimimus', corner: cellOf(11, 12), turn: 'south', fence: 'wire' })
    const g = readPark(p).pens.map((r) => r.guests)
    const one = FB_SPECIES.gallimimus.crowd * 0.4
    expect(g).toEqual([one, one / 2, one / 4].map(Math.round))
  })

  it('R148: a platform that sees three kinds sharing a mark upgrades to a tower that adds a quarter of their guests; no second tower on the same three', () => {
    let p = park(TOWER.round)
    // Three grazers' fronts round one patch of path near (6,9).
    p = ok(p, { type: 'pen', species: 'gallimimus', corner: cellOf(2, 8), turn: 'east', fence: 'wire' })
    p = ok(p, { type: 'pen', species: 'stegosaurus', corner: cellOf(8, 8), turn: 'west', fence: 'wire' })
    p = ok(p, { type: 'pen', species: 'triceratops', corner: cellOf(5, 3), turn: 'south', fence: 'wire' })
    const plain = readPark(p)
    expect(plain.pens.map((r) => r.scenes)).toEqual([[], [], []])
    const out = act(p, { type: 'tower', id: 2 })
    if (!out.ok) throw new Error('refused')
    expect(out.priceM).toBe(TOWER.priceM[0])
    const r = readPark(out.park)
    for (const pen of r.pens) expect(pen.scenes).toEqual(['grazer'])
    expect(r.towers).toEqual([expect.objectContaining({ pen: 2, tier: 3, tag: 'grazer', animals: [2, 3, 4], five: false, shared: false })])
    expect(r.guests - plain.guests).toBeCloseTo(TOWER.bonus[0] * plain.pens.reduce((n, x) => n + x.guests, 0), -1)
    // "you can only have one themed tower for each pack of 3": the stegosaurus's platform sees only the same three.
    expect(act(out.park, { type: 'tower', id: 3 })).toEqual({ ok: false, refusal: { code: 'no-view', want: 3 } })
    // Five of a kind are not in view: no second tier.
    expect(act(out.park, { type: 'tower', id: 2 })).toEqual({ ok: false, refusal: { code: 'no-view', want: 5 } })
    // Before the round towers open in, none.
    expect(act({ ...p, round: TOWER.round - 1 }, { type: 'tower', id: 2 })).toEqual({ ok: false, refusal: { code: 'not-yet', round: TOWER.round } })
  })

  it('R148: the moment for his line is the first pen placed, in a round with towers, whose platform shares sights with another', () => {
    const early = ok(ok(park(TOWER.round - 1), { type: 'pen', species: 'gallimimus', corner: cellOf(2, 8), turn: 'east', fence: 'wire' }), { type: 'pen', species: 'stegosaurus', corner: cellOf(8, 8), turn: 'west', fence: 'wire' })
    expect(early.nearSpot).toBeNull()
    let p = ok(park(TOWER.round), { type: 'pen', species: 'gallimimus', corner: cellOf(2, 8), turn: 'east', fence: 'wire' })
    p = ok(p, { type: 'pen', species: 'diplodocus', corner: cellOf(14, 11), turn: 'west', fence: 'wire' })
    expect(p.nearSpot).toBeNull()
    p = ok({ ...p, day: 6 }, { type: 'pen', species: 'stegosaurus', corner: cellOf(8, 8), turn: 'west', fence: 'wire' })
    expect(p.nearSpot).toBe(7)
    expect(ok({ ...p, day: 8 }, { type: 'pen', species: 'triceratops', corner: cellOf(5, 3), turn: 'south', fence: 'wire' }).nearSpot).toBe(7)
  })

  describe('R148: two towers on one view, and five of a kind (towersOf)', () => {
    // Pens laid on paper only (they may overlap): each turned north with its platform at (x, 9).
    const at = (id: number, species: SpeciesId, x: number, tower?: 3 | 5): FbPen =>
      ({ id, species, corner: cellOf(x - (FB_SPECIES[species].side >> 1), 10), turn: 'north', fence: 'wire', name: `p${id}`, ...(tower ? { tower } : {}) })
    const read = (pens: FbPen[]) => towersOf(pens, pens.map(() => true), pens.map(() => 100))
    it('"share 2/3 dinos": each of two towers whose threes share two animals gets three quarters', () => {
      // Platforms on one row at x = 3, 5, 6, 8: the first tower sees 3..6, the second 5..8.
      const t = read([at(1, 'gallimimus', 3, 3), at(2, 'stegosaurus', 5), at(3, 'triceratops', 6), at(4, 'diplodocus', 8, 3)])
      expect(t.map((x) => [x.animals, x.shared])).toEqual([[[1, 2, 3], true], [[2, 3, 4], true]])
      for (const x of t) expect(x.guests).toBeCloseTo(TOWER.bonus[0] * 300 * TOWER.sharedShare)
    })
    it('two towers that share one animal keep the whole bonus (his side\'s reading)', () => {
      // Grazers at 2, 4, 5 for the first; the triceratops at 5, a raptor at 7 and a second gallimimus at 8, all Cretaceous, for the second.
      const t = read([at(1, 'gallimimus', 2, 3), at(2, 'stegosaurus', 4), at(3, 'triceratops', 5), at(4, 'velociraptor', 7), at(5, 'gallimimus', 8, 3)])
      expect(t.map((x) => [x.tag, x.animals, x.shared])).toEqual([['grazer', [1, 2, 3], false], ['cretaceous', [3, 4, 5], false]])
      for (const x of t) expect(x.guests).toBeCloseTo(TOWER.bonus[0] * 300)
    })
    it('"5-of-a-kind in a slightly larger radius": the second tier counts five of the mark for half their guests', () => {
      const pens = [at(1, 'gallimimus', 6, 3), at(2, 'stegosaurus', 7), at(3, 'triceratops', 8), at(4, 'gallimimus', 2), at(5, 'stegosaurus', 11)]
      const t3 = read(pens)[0]!
      expect([t3.animals, t3.canUpgrade, t3.guests]).toEqual([[1, 2, 3], true, TOWER.bonus[0] * 300])
      const t5 = read(pens.map((p) => (p.id === 1 ? { ...p, tower: 5 as const } : p)))[0]!
      expect([t5.five, [...t5.animals].sort(), t5.guests]).toEqual([true, [1, 2, 3, 4, 5], TOWER.bonus[1] * 500])
      // One of the five out of the wider view: the tower pays as a tower of three.
      const short = read(pens.map((p) => (p.id === 1 ? { ...p, tower: 5 as const } : p.id === 5 ? { ...p, corner: p.corner + 2 } : p)))[0]!
      expect([short.five, short.guests]).toEqual([false, TOWER.bonus[0] * 300])
    })
  })

  it('R145: size is a mark only when it is big, so three small animals make no scene, and a colossal one is large too', () => {
    let p = park(4)
    // The three small animals' fronts round the same patch of path as the grazers' above.
    p = ok(p, { type: 'pen', species: 'gallimimus', corner: cellOf(2, 8), turn: 'east', fence: 'wire' })
    p = ok(p, { type: 'pen', species: 'dilophosaurus', corner: cellOf(8, 8), turn: 'west', fence: 'wire' })
    p = ok(p, { type: 'pen', species: 'velociraptor', corner: cellOf(5, 3), turn: 'south', fence: 'wire' })
    expect(readPark(p).pens.map((r) => r.scenes)).toEqual([[], [], []])
    for (const sp of Object.values(FB_SPECIES)) if (sp.tags.includes('colossal')) expect(sp.tags).toContain('large')
  })
})

describe('moves and sales (04 3.9)', () => {
  it('anything moves for $1M plus what its new ends lay, and the old spur goes', () => {
    const p = ok(park(0), { type: 'pen', species: 'gallimimus', corner: cellOf(4, 10), turn: 'south', fence: 'wire' })
    const oldFront = penEnds(p.pens[0]!).front
    const out = act(p, { type: 'move', id: 2, corner: cellOf(10, 12), turn: 'south' })
    expect(out.ok).toBe(true)
    if (!out.ok) return
    expect(out.priceM).toBeCloseTo(MOVE.priceM + out.laid.path.length * LAY.path.open)
    expect(isPath(out.park.kind[oldFront]!)).toBe(false)
    expect(starsOf(out.park, 2)).toBe(1)
  })

  it('says what each route of a click cost, the price the core charged (stranger I, findings 11 and 13: the hand summed the cells on the park before a move)', () => {
    // builder, 20:50Z: pen 3 of the follower's round-three park on seed 1, one cell east and turned north, laid its ways for 4.3; since core round eleven (R148's towers) that park's lay for 1.3; since core round thirteen (the plot named at two thirds full) for 2.4.
    const p = { ...parkAtRound(1, 'follower', 3), cashM: 1000 }
    const pen = p.pens.find((x) => x.id === 3)!
    const moved = act(p, { type: 'move', id: 3, corner: pen.corner + 1, turn: 'north' })
    if (!moved.ok) throw new Error('refused')
    // And 1.8 since the first staff paths go only to the pens they feed (2027-01-01): that park has fewer of them.
    expect(moved.laid.pathM + moved.laid.laneM).toBeCloseTo(1.8)
    // Every click that lays routes: what it charged is its own price and its routes' prices, and nothing else.
    let checked = 0
    for (const x of [...p.pens, ...p.buildings.filter((b) => b.kind !== 'visitorCenter' && b.kind !== 'lab')]) {
      for (let dc = -2; dc <= 2; dc++) {
        for (const turn of ['north', 'east', 'south', 'west'] as const) {
          const o = act(p, { type: 'move', id: x.id, corner: x.corner + dc, turn })
          if (!o.ok) continue
          expect(o.priceM).toBeCloseTo(MOVE.priceM + o.laid.pathM + o.laid.laneM)
          if (o.laid.path.length === 0) expect(o.laid.pathM).toBe(0)
          checked++
        }
      }
    }
    expect(checked).toBeGreaterThan(20)
    const placed = act(p, { type: 'pen', species: 'gallimimus', corner: cellOf(4, 4), turn: 'south', fence: 'wire' })
    if (placed.ok) expect(placed.priceM).toBeCloseTo(FB_SPECIES.gallimimus.priceM + FB_FENCE.wire.priceM + placed.laid.pathM + placed.laid.laneM)
  })

  it('a pen sells for half its animal\'s price', () => {
    const p = ok(park(0), { type: 'pen', species: 'triceratops', corner: cellOf(4, 10), turn: 'south', fence: 'wire' })
    const out = act(p, { type: 'sell', id: 2 })
    expect(out.ok && out.park.cashM - p.cashM).toBeCloseTo(FB_SPECIES.triceratops.priceM / 2)
  })
})

describe('the two plots (R148: "two nearby plots of land to expand onto")', () => {
  const pen = (x: number): Action => ({ type: 'pen', species: 'gallimimus', corner: cellOf(x, 10), turn: 'south', fence: 'wire' })

  it('the advisor names the plot once: in the first round the parcel stands two thirds full and the cash pays for it (core round thirteen)', () => {
    // Fill the round-1 parcel's ground with pen cells from the west until two thirds of it has no 3 by 3 free square.
    const fill = (p: FbPark, upToX: number): FbPark => ({ ...p, kind: p.kind.map((k, c) => (k === KIND.free && xOf(c) <= upToX && Math.floor(c / W) < 15 ? KIND.pen : k)) as unknown as FbPark['kind'] })
    const empty = park(1)
    expect(parcelFull(empty)).toBeLessThan(ADVISOR.landFull)
    expect(landNamed(empty)).toBeNull()
    const full = fill(empty, Math.ceil(maxXOf(empty) * 0.8))
    expect(parcelFull(full)).toBeGreaterThanOrEqual(ADVISOR.landFull)
    expect(advice(full).need).toEqual({ kind: 'land', plot: 0 })
    // Not with the cash short of the plot.
    expect(landNamed({ ...full, cashM: LAND.plots[0]!.priceM - 1 })).toBeNull()
    // An act marks the round it was named in; the next round does not name it again, however full.
    const after = ok(full, { type: 'pen', species: 'gallimimus', corner: cellOf(maxXOf(full) - 3, 16), turn: 'north', fence: 'wire' })
    expect(after.landNamed).toBe(1)
    const next = { ...after, round: 2 }
    expect(parcelFull(fill(next, maxXOf(next)))).toBeGreaterThanOrEqual(ADVISOR.landFull)
    expect(landNamed(fill(next, maxXOf(next)))).toBeNull()
    // Bought, the next plot may be named once in its own first full round.
    const bought = ok(after, { type: 'land' })
    expect(bought.landNamed).toBeNull()
  })

  it('sells the first plot from its round, beside the land, and the second after it; none past the zoo', () => {
    const before = act(park(0), { type: 'land' })
    expect(!before.ok && before.refusal).toEqual({ code: 'not-yet', round: LAND.plots[0]!.round })

    const p = park(1)
    const edge = maxXOf(p)
    expect(act(p, pen(edge + 1)).ok).toBe(false)
    expect(plotOnOffer(p)).toEqual({ plot: 0, priceM: LAND.plots[0]!.priceM, x: edge + 1, columns: LAND.plots[0]!.columns })
    const one = ok(p, { type: 'land' })
    expect(p.cashM - one.cashM).toBeCloseTo(LAND.plots[0]!.priceM)
    expect(maxXOf(one)).toBe(edge + LAND.plots[0]!.columns)
    expect(act(one, pen(edge + 1)).ok).toBe(true)

    const second = act(one, { type: 'land' })
    expect(!second.ok && second.refusal).toEqual({ code: 'not-yet', round: LAND.plots[1]!.round })
    const two = ok({ ...one, round: LAND.plots[1]!.round }, { type: 'land' })
    expect(maxXOf(two)).toBe(ROUNDS[two.round]!.maxX + LAND.plots[0]!.columns + LAND.plots[1]!.columns)
    expect(plotOnOffer(two)).toBeNull()
    expect(act(two, { type: 'land' }).ok).toBe(false)

    // What is bought stays: every round's parcel from then on runs that far further, to the site's edge.
    expect(maxXOf({ ...two, round: 3 })).toBe(ROUNDS[3]!.maxX + LAND.plots[0]!.columns + LAND.plots[1]!.columns)
    expect(maxXOf({ ...two, round: ROUNDS.length - 1 })).toBe(ROUNDS[ROUNDS.length - 1]!.maxX)
    const late = act(park(LAND.offeredUntil), { type: 'land' })
    expect(!late.ok && late.refusal.code).toBe('same')
  })

  it("keeps the rounds' own land as it was: a park with no plot has the round's parcel", () => {
    for (let round = 0; round < ROUNDS.length; round++) expect(maxXOf(park(round))).toBe(ROUNDS[round]!.maxX)
  })

  it("the advisor's plan for a plot buys it and places an animal on the new land that the old could not hold", () => {
    const p = park(1)
    const plan = landPlan(p)!
    expect(plan).not.toBeNull()
    const bought = ok(p, plan.buy)
    expect(plan.place.type === 'pen' && xOf(plan.place.corner) + FB_SPECIES[plan.place.species].side - 1).toBeGreaterThan(maxXOf(p))
    const placed = ok(bought, plan.place)
    expect(readPark(placed).guests).toBeGreaterThan(readPark(p).guests)
  })
})

describe('refusals (04 3.9: never refused without a reason)', () => {
  const codes: ReadonlySet<Refusal['code']> = new Set([
    'not-yet', 'off-site', 'parcel-closed', 'ground', 'wood', 'occupied', 'touches-pen', 'front-blocked', 'back-blocked',
    'door-blocked', 'no-path', 'no-lane', 'cash', 'fixed', 'unknown', 'not-a-station', 'same', 'name', 'over',
  ])

  it('every click a player could make on a real site is done or refused with a reason', () => {
    let p: FbPark = { ...newFbPark(7), round: 4, cashM: 60 }
    const kinds = ['yard', 'station', 'control', 'shelter'] as const
    const species = Object.keys(FB_SPECIES) as (keyof typeof FB_SPECIES)[]
    const turns = ['north', 'east', 'south', 'west'] as const
    let refused = 0
    for (let i = 0; i < 1500; i++) {
      const corner = (i * 7919) % N, turn = turns[i % 4]!
      const a: Action = i % 5 === 0
        ? { type: 'building', kind: kinds[i % 4]!, corner, turn }
        : i % 11 === 0 ? { type: 'move', id: (i % 5) + 1, corner, turn }
          : { type: 'pen', species: species[i % species.length]!, corner, turn, fence: 'wire' }
      const out = act(p, a)
      if (out.ok) p = out.park
      else { refused++; expect(codes.has(out.refusal.code)).toBe(true) }
    }
    expect(refused).toBeGreaterThan(0)
  })

  it('refuses an animal before its round with the round it comes in', () => {
    const out = act(park(0), { type: 'pen', species: 'tyrannosaurus', corner: cellOf(4, 8), turn: 'south', fence: 'electric' })
    expect(out.ok).toBe(false)
    if (!out.ok) expect(out.refusal).toEqual({ code: 'not-yet', round: FB_SPECIES.tyrannosaurus.round })
  })

  it('refuses a click the cash cannot pay, with the price and the cash', () => {
    const p = { ...park(0), cashM: 2 }
    const out = act(p, { type: 'pen', species: 'gallimimus', corner: cellOf(4, 10), turn: 'south', fence: 'wire' })
    expect(out.ok).toBe(false)
    if (!out.ok) expect(out.refusal.code).toBe('cash')
  })
})

describe('the Act (04 6)', () => {
  it('shows s.7 as the owner\'s sentence', () => {
    expect(SECTIONS.s7.text).toBe(REGULATION.sentence)
  })

  it('names the sections in force that the park does not meet', () => {
    const p = ok(park(3), { type: 'pen', species: 'gallimimus', corner: cellOf(4, 10), turn: 'south', fence: 'wire' })
    expect(readPark(p).breaches).toEqual(['s4', 's7', 's14'])
    expect(readPark(p).counted).toBe(0)
  })
})

describe('a day (04 3.10 and 5)', () => {
  /** The first day a raptor behind wire breaks out, on a flat site in the hunters' round. */
  const raptorDay = (): FbPark => {
    let p = ok(park(2), { type: 'pen', species: 'velociraptor', corner: cellOf(1, 2), turn: 'south', fence: 'wire' })
    p = { ...p, deadline: 999 }
    for (let d = 0; d < 300; d++) {
      if (sirensOf(p).length) return p
      p = runDay(p).park
    }
    throw new Error('no breakout in 300 days')
  }

  it('stops at a breakout for an answer, stun or lethal, each billed by the steps the team walks (R118 (2))', () => {
    const p = raptorDay()
    const siren = sirensOf(p)[0]!
    expect(siren.answers.map((a) => a.rounds).sort()).toEqual(['lethal', 'stun'])
    const lab = p.buildings.find((b) => b.kind === 'lab')!
    for (const a of siren.answers) {
      expect(a.team).toBe(lab.id)
      const walk = DAY.billPerStepM * a.steps * (a.rounds === 'stun' ? DAY.stunStepShare : 1)
      const replace = a.rounds === 'lethal' ? FB_SPECIES.velociraptor.priceM * DAY.lethalReplaceShare : 0
      expect(a.billM).toBeCloseTo(Math.min(DAY.billMaxM, DAY.billBaseM + walk) + replace)
    }
    expect(siren.answers[0]!.billM).toBeLessThanOrEqual(siren.answers[1]!.billM)
  })

  it('sounds one siren on Series A\'s first day when no die did, at the pen most likely to break out (builder, 08:58Z)', () => {
    let p = ok(park(1), { type: 'pen', species: 'gallimimus', corner: cellOf(4, 11), turn: 'west', fence: 'wire' })
    p = ok(p, { type: 'pen', species: 'stegosaurus', corner: cellOf(9, 4), turn: 'south', fence: 'wire' })
    const sirens = sirensOf(p)
    expect(sirens.length).toBeGreaterThanOrEqual(1)
    // The stegosaurus is out of the lab's reach, so unkept, so the likelier to break out.
    if (sirens.length === 1) expect(sirens[0]!.pen).toBe(p.pens[1]!.id)
  })

  it('charges the answer the player gave', () => {
    const p = raptorDay()
    const dear = (_: FbPark, s: Siren) => s.answers[s.answers.length - 1]!
    const cheap = runDay(p), costly = runDay(p, dear)
    const bill = (r: typeof cheap) => r.report.breakouts.reduce((n, b) => n + b.billM, 0)
    expect(costly.park.cashM - cheap.park.cashM).toBeCloseTo(bill(cheap) - bill(costly))
    expect(costly.report.breakouts[0]!.rounds).toBe(dear(p, sirensOf(p)[0]!).rounds)
  })

  // Stranger N (core round ten): Stun at $5.0M and Lethal at $4.4M with $4.1M in hand, "Stun worked anyway, I saw
  // no charge". The answer is charged, at the day's end with the day's takings; the screen shows it there or not at all.
  it('charges an answer the cash in hand cannot pay, at the day\'s end, netted with the takings', () => {
    const p = { ...raptorDay(), cashM: 0.1 }
    const dear = (_: FbPark, s: Siren) => s.answers[s.answers.length - 1]!
    expect(dear(p, sirensOf(p)[0]!).billM).toBeGreaterThan(p.cashM)
    const out = runDay(p, dear)
    const r = out.report
    expect(r.breakouts[0]!.billM).toBe(dear(p, sirensOf(p)[0]!).billM)
    expect(out.park.cashM).toBeCloseTo(p.cashM + r.takingsM - r.upkeepM - r.breakouts.reduce((n, b) => n + b.billM, 0))
  })

  it('a missed deadline gives a bridge, and a second moves the game on with less money', () => {
    let p: FbPark = { ...park(0), cashM: 0 }
    const first = runDay(runDay(p).park)
    expect(first.report.verdict).toBe('bridge')
    expect(first.park.round).toBe(0)
    p = first.park
    const days = ROUNDS[0]!.days
    let out = runDay(p)
    while (out.report.verdict === 'running') out = runDay(out.park)
    expect(out.report.verdict).toBe('missed')
    expect(out.park.round).toBe(1)
    expect(out.park.record[0]).toMatchObject({ round: 0, met: false, firstDeadline: false })
    expect(days).toBeGreaterThan(0)
  })
})

describe('a near miss (R127 (1): a day late for the fee, with the bridge\'s early columns)', () => {
  /** Four gallimimus on a flat Seed site: 48 + 24 + 12 + 12 = 96 guests against a demand of 100. */
  const nearly = (): FbPark => {
    let p = park(0)
    for (const x of [1, 5, 9]) p = ok(p, { type: 'pen', species: 'gallimimus', corner: cellOf(x, 12), turn: 'south', fence: 'wire' })
    p = ok(p, { type: 'pen', species: 'gallimimus', corner: cellOf(1, 7), turn: 'east', fence: 'wire' })
    return p
  }
  const toDeadline = (p: FbPark) => {
    let out = runDay(p)
    while (out.report.verdict === 'running' && !out.report.late) out = runDay(out.park)
    return out
  }
  const withShare = <T>(share: number, f: () => T): T => {
    const saved = { ...NEAR_MISS }
    Object.assign(NEAR_MISS, { share })
    try { return f() } finally { Object.assign(NEAR_MISS, saved) }
  }

  it('is a bridge as 04 has it while the rule is off', () => {
    const p = nearly()
    expect(readPark(p).counted).toBe(96)
    expect(withShare(0, () => toDeadline(p)).report.verdict).toBe('bridge')
  })

  it('runs one day late with the bridge\'s columns open, then is met for the fee', () => {
    withShare(0.1, () => {
      const p = nearly()
      const due = toDeadline(p)
      expect(due.report).toMatchObject({ verdict: 'running', late: true })
      expect(due.park).toMatchObject({ round: 0, late: true, bridged: false, deadline: due.report.day + 1 })
      expect(maxXOf(due.park)).toBe(ROUNDS[0]!.maxX + BRIDGE.columns)
      // Stranger L: "MET a day late, $3M" on 1484 of 1500 with no word of why. It passes by rule; both
      // stamps carry what was counted against what was asked, the fee, and the columns the day opens.
      expect(due.report.nearMiss).toEqual({ counted: 96, demand: 100, feeM: NEAR_MISS.feeM, columns: BRIDGE.columns })
      const next = runDay(due.park)
      expect(next.report.verdict).toBe('met')
      expect(next.report.nearMiss).toEqual({ counted: 96, demand: 100, feeM: NEAR_MISS.feeM, columns: BRIDGE.columns })
      expect(runDay(p).report.nearMiss).toBeNull()
      expect(next.park.round).toBe(1)
      expect(next.park.record[0]).toMatchObject({ round: 0, met: true, firstDeadline: false, bridged: false, late: true })
      const free = withShare(0.1, () => { Object.assign(NEAR_MISS, { feeM: 0 }); return runDay(due.park) })
      expect(free.park.cashM - next.park.cashM).toBeCloseTo(NEAR_MISS.feeM)
      expect(withShare(0.03, () => toDeadline(p)).report.verdict).toBe('bridge')
    })
  })

  it('goes to the bridge after all when the day late falls short by more', () => {
    withShare(0.1, () => {
      const due = toDeadline(nearly())
      const sold = ok(due.park, { type: 'sell', id: due.park.pens[0]!.id })
      const out = runDay(sold)
      expect(out.report.verdict).toBe('bridge')
      expect(out.park).toMatchObject({ round: 0, late: false, bridged: true })
    })
  })
})

describe('the scripted players', () => {
  it('slip on placing clicks only when told to, and a slip is never a click the rules refuse', () => {
    const steady = playGame(4, 'follower'), told = playGame(4, 'follower', undefined, { slipShare: 0 })
    expect(told.clicks).toEqual(steady.clicks)
    expect(told.park.cashM).toBe(steady.park.cashM)
    const slipping = playGame(4, 'follower', undefined, { slipShare: 0.5 })
    expect(slipping.refused).toBe(0)
    expect(playGame(4, 'follower', undefined, { slipShare: 0.5 }).park.cashM).toBe(slipping.park.cashM)
    const corners = (g: typeof steady) => g.park.pens.map((pen) => `${pen.corner}:${pen.turn}`).join(' ')
    expect(corners(slipping)).not.toBe(corners(steady))
  })

  it('play the same game from the same seed', () => {
    const a = playGame(5, 'optimiser'), b = playGame(5, 'optimiser')
    expect(a.clicks).toEqual(b.clicks)
    expect(a.park.cashM).toBe(b.park.cashM)
    expect(a.refused).toBe(0)
  })

  it('the advisor names the pen to sell when nothing fits, and the follower places the animal on its ground for more guests (step 5)', () => {
    const named = firstWith(3, (n) => {
      const out: { before: FbPark; after?: FbPark }[] = []
      playGame(n, 'follower', (before, a, after) => {
        const last = out.at(-1)
        if (last && !last.after) { expect(a).toEqual(advice(last.before).then); last.after = after }
        const need = advice(before).need
        if (a.type === 'sell' && need.kind === 'no-room' && need.sell === a.id) out.push({ before })
      })
      return out.length ? out : null
    })
    for (const { before, after } of named) expect(readPark(after!).guests).toBeGreaterThan(readPark(before).guests)
  })

  it('lay lanes only for keepers: no lane cell before Series A', () => {
    const g = playGame(3, 'follower')
    expect(g.park.kind.some((k) => isLane(k))).toBe(true)
    const seedOnly = newFbPark(3)
    expect(Array.from(seedOnly.kind).filter((k) => isLane(k)).length).toBe(1)
  })
})

describe('the rules\' stamp (a save from older rules says so)', () => {
  it('is the same on every load and changes with any number or the edition, not with the players\' judgement', async () => {
    const tables = { ...(await import('../data/frontBack.ts')), ...(await import('../data/gondola.ts')), ...(await import('../data/coaster.ts')) }
    const { FB_RULES_STAMP, sameRules, stampOf } = await import('./stamp.ts')
    expect(FB_RULES_STAMP).toMatch(/^[0-9a-f]{8}$/)
    expect(stampOf({ ...tables })).toBe(FB_RULES_STAMP)
    expect(sameRules(FB_RULES_STAMP)).toBe(true)
    expect(sameRules(undefined)).toBe(false)
    const rounds = tables.ROUNDS.map((r, i) => (i === 2 ? { ...r, guests: r.guests + 1 } : r))
    expect(stampOf({ ...tables, ROUNDS: rounds })).not.toBe(FB_RULES_STAMP)
    expect(stampOf({ ...tables, FB_RULES_EDITION: tables.FB_RULES_EDITION + 1 })).not.toBe(FB_RULES_STAMP)
    expect(stampOf({ ...tables, FB_PLAYERS: { ...tables.FB_PLAYERS, landM: 9 } })).toBe(FB_RULES_STAMP)
  })
})

describe('the headline and the advisor agree (core rule 31)', () => {
  it('names the animal that makes a pack a species short, and its mark, where a tower on its platform then stands (R148)', () => {
    let named: { park: FbPark; need: ReturnType<typeof advice> } | null = null
    // Seed 11's IPO: a cretaceous pack a species short where a tyrannosaur can stand (rare since R148: only a species the park lacks).
    playGame(11, 'follower', (before) => {
      if (named || before.round < TOWER.round) return
      const a = advice(before)
      if (a.need.kind === 'animal' && a.need.scene) named = { park: before, need: a }
    })
    expect(named).not.toBeNull()
    const { park: p, need } = named!
    const scene = (need.need as { scene: { tag: string; have: number; need: number } }).scene
    expect(scene.have).toBeGreaterThanOrEqual(scene.need)
    const after = preview(p, need.click!)
    if (!after.ok) throw new Error('refused')
    const tower = act({ ...after.after, cashM: 1000 }, { type: 'tower', id: p.nextId })
    expect(tower.ok && readPark(tower.park).towers.find((t) => t.pen === p.nextId)!.animals).toContain(p.nextId)
  })
})

// isle-4b, step 597: no statue of Sorrel on the lawn where three were hurt, for she had just gone to another area.
it('casts a statue of one who has no pen here, as he is', () => {
  const { park } = playRunning(2, 'careful', { days: 4 }).run, rich = { ...park, cashM: 100, shed: undefined } as unknown as FbPark
  const put = (spot: number) => ({ type: 'decor', take: [], put: [{ kind: 'statue', spot, turn: 'south', look: 1, ink: 0, model: { species: 'velociraptor', name: 'Sorrel', coat: 'red' } }] }) as const
  const spot = Array.from({ length: 9600 }, (_, i) => i).find((s) => act(rich, put(s)).ok)!, out = act(rich, put(spot))
  expect(out.ok && out.park.decor!.at(-1)!.of).toMatchObject({ pen: -1, species: 'velociraptor', name: 'Sorrel', coat: 'red' })
})
