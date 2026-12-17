/**
 * Unit `park`: the builder's commands rule by rule, and the document's parks rebuilt command by
 * command from an empty site (they must cost what the fixtures price and open).
 */
import { describe, expect, it } from 'vitest'
import type { BuildRound, BuilderCommand } from '../../contract/builder.ts'
import type { SiteCell, ViewId } from '../../contract/ids.ts'
import type { ParkState, RiskRecord } from '../../contract/park.ts'
import { MONEY } from '../data/economy.ts'
import { FENCES, PARTS } from '../data/parts.ts'
import { PLACEMENT } from '../data/regulation.ts'
import { RISK } from '../data/risk.ts'
import { SPECIES } from '../data/species.ts'
import { memberId, penId, viewId } from '../ids.ts'
import { buildPark, cell, PLANS, riskOf, type ParkPlan } from '../../testing/parks.ts'
import { applyCommand, asOpenPark, buildingRefusals, checkCommand, describeRefusal } from './commands.ts'
import { cashOf } from './footprint.ts'
import { newPark } from './newPark.ts'

const empty: RiskRecord = { acts: [] }

function apply(park: ParkState, risk: RiskRecord, command: BuilderCommand, round: BuildRound = 'seriesA'): { park: ParkState; risk: RiskRecord } {
  const applied = applyCommand(park, risk, command, round)
  if ('refusals' in applied) throw new Error(`${command.kind} refused: ${applied.refusals.map(describeRefusal).join(' ')}`)
  return applied
}

const codes = (park: ParkState, command: BuilderCommand, round: BuildRound = 'seriesA', risk: RiskRecord = empty): string[] => {
  const check = checkCommand(park, risk, command, round)
  return check.ok ? [] : check.refusals.map((r) => r.code)
}

const costOf = (park: ParkState, command: BuilderCommand, round: BuildRound = 'seriesA'): number => {
  const check = checkCommand(park, empty, command, round)
  if (!check.ok) throw new Error(`refused: ${check.refusals.map((r) => r.code).join(', ')}`)
  return check.costM
}

/** The plan's park rebuilt by commands in Series A, from a new park whose two buildings the game stood where the plan has them (R34). */
function rebuild(plan: ParkPlan): { park: ParkState; risk: RiskRecord; fixture: ParkState } {
  const fixture = buildPark(plan)
  const planRisk = riskOf(plan)
  const start: ParkState = {
    ...newPark(1),
    terrain: fixture.terrain,
    visitorCenter: fixture.visitorCenter,
    lab: fixture.lab,
    rounds: [...fixture.rounds, { kind: 'bridge' as const, amountM: 1000, demoThrill: null }],
  }
  let s: { park: ParkState; risk: RiskRecord } = { park: start, risk: empty }
  const step = (command: BuilderCommand, round: BuildRound = 'seriesA'): void => {
    s = apply(s.park, s.risk, command, round)
  }
  for (const pen of fixture.pens) {
    step({ kind: 'placePen', species: pen.species, corner: pen.corner })
    if (pen.tier !== 1) step({ kind: 'setTier', pen: pen.id, tier: pen.tier })
  }
  const glassOf = new Map<SiteCell, (typeof fixture.views)[number]>()
  for (const v of fixture.views) if (v.kind === 'glass') for (const c of v.cells) glassOf.set(c, v)
  const ids = new Map<ViewId, ViewId>()
  const walk = fixture.walk
  for (let i = 0; i < walk.length; i++) {
    const c = walk[i] as SiteCell
    const glass = glassOf.get(c)
    if (glass && !ids.has(glass.id)) {
      ids.set(glass.id, viewId(s.park.nextId))
      step({ kind: 'placeGlass', pen: glass.pen, cells: glass.cells })
      i += glass.cells.length - 1
    } else step({ kind: 'extendWalk', cells: [c] })
  }
  for (const v of fixture.views) {
    if (v.kind === 'glass') continue
    ids.set(v.id, viewId(s.park.nextId))
    step({ kind: 'placeView', view: v.kind, pen: v.pen, cell: v.cells[0] as SiteCell })
  }
  step({ kind: 'orderStops', stops: fixture.stops.map((id) => ids.get(id) as ViewId) })
  for (const station of fixture.stations) step({ kind: 'placeStation', cell: station })
  step({ kind: 'placeBuilding', building: 'bunker', corner: fixture.bunker as SiteCell })
  step({ kind: 'placeBuilding', building: 'strongpoint', corner: fixture.strongpoint as SiteCell })
  return { ...s, fixture }
}

describe("the mechanics' four parks rebuilt by commands", () => {
  for (const [name, plan] of Object.entries(PLANS)) {
    it(`r4, r9 to r21, r36 to r41: ${name} is legal, costs what its fixture costs, and opens`, () => {
      const { park, risk, fixture } = rebuild(plan)
      expect(park.spentM).toBeCloseTo(fixture.spentM, 6)
      expect(park.walk).toEqual(fixture.walk)
      // R39: building is no risk; the fixtures' risky acts are days in the seat.
      expect(risk.acts).toEqual([])
      expect(checkCommand(park, risk, { kind: 'openPark' }, 'seriesA')).toEqual({ ok: true, costM: 0, riskPoints: 0 })
      expect(asOpenPark(park)).not.toBeNull()
    })
  }
})

describe('commands rule by rule', () => {
  const thrill = buildPark(PLANS.THRILL_SEEKER)
  const rich: ParkState = { ...thrill, rounds: [...thrill.rounds, { kind: 'bridge', amountM: 100, demoThrill: null }] }
  const fresh: ParkState = { ...newPark(1), terrain: thrill.terrain }

  it('r4, R34: the visitor center stands on the south edge, and the seed round places no building', () => {
    const refusals = (corner: SiteCell) => buildingRefusals(fresh, 'visitorCenter', corner).map((r) => r.code)
    expect(refusals(cell(3, 16))).toEqual(['notSouthEdge'])
    expect(refusals(cell(3, 18))).toEqual([])
    expect(refusals(fresh.visitorCenter)).toEqual([])
    expect(refusals(cell(29, 18))).toContain('outsideSite')
    expect(refusals(fresh.lab)).toEqual(['occupied'])
    expect(codes(fresh, { kind: 'placeBuilding', building: 'bunker', corner: cell(3, 12) }, 'seed')).toEqual(['notNow'])
  })

  it('r4: the seed round takes one starter pen', () => {
    expect(codes(fresh, { kind: 'placePen', species: 'tyrannosaurus', corner: cell(3, 12)}, 'seed')).toContain('notStarter')
    const one = apply(fresh, empty, { kind: 'placePen', species: 'gallimimus', corner: cell(3, 12)}, 'seed').park
    expect(codes(one, { kind: 'placePen', species: 'gallimimus', corner: cell(20, 12)}, 'seed')).toContain('demoPenTaken')
  })

  it('r4, r7: in the seed round a removal returns everything, so a failed demo can be rebuilt', () => {
    const placed = apply(fresh, empty, { kind: 'placePen', species: 'stegosaurus', corner: cell(3, 12)}, 'seed').park
    const back = apply(placed, empty, { kind: 'remove', target: { kind: 'pen', pen: penId(0) } }, 'seed').park
    expect(cashOf(back)).toBeCloseTo(cashOf(fresh))
  })

  it('r9: a pen may not touch water, nor the visitor center, lab or strongpoint', () => {
    // A gallimimus at (17, 4) fills rows 4 to 6, beside the river on row 7.
    expect(codes(rich, { kind: 'placePen', species: 'gallimimus', corner: cell(17, 4)})).toEqual([expect.stringMatching('penTouches')])
    // At (23, 9) it is beside the lab at (21..22, 9..10).
    expect(codes(rich, { kind: 'placePen', species: 'gallimimus', corner: cell(23, 9)})).toEqual(['penTouches'])
    // At (22, 16) it is beside the strongpoint at (21, 17).
    expect(codes(rich, { kind: 'placePen', species: 'gallimimus', corner: cell(22, 16)})).toEqual(['penTouches'])
    // Section 8's maps stand the bunker and stations against fences, so those may touch a pen.
    expect(codes({ ...rich, bunker: null }, { kind: 'placeBuilding', building: 'bunker', corner: cell(14, 8) })).toEqual([])
  })

  it('r9, r10: a pen costs $2M, $3M or $5M by side plus its animal and the delivery', () => {
    for (const species of ['gallimimus', 'stegosaurus', 'tyrannosaurus'] as const) {
      const side = SPECIES[species].builder.side
      const bySide = PARTS.pen.cost.per === 'side' ? PARTS.pen.cost.costM[side] : NaN
      expect(costOf(rich, { kind: 'placePen', species, corner: cell(24, 13)})).toBeCloseTo(bySide + SPECIES[species].builder.priceM + MONEY.deliveryM)
    }
  })

  it('r12: tier 2 costs $0.25M and tier 3 $0.6M per fence cell, four times the side', () => {
    expect(costOf(rich, { kind: 'setTier', pen: penId(0), tier: 2 })).toBeCloseTo(4 * 4 * FENCES[2].costPerFenceCellM)
    const t3 = apply(rich, empty, { kind: 'setTier', pen: penId(0), tier: 3 }).park
    expect(t3.spentM - rich.spentM).toBeCloseTo(4 * 4 * FENCES[3].costPerFenceCellM)
    expect(t3.pens[0]?.tier).toBe(3)
  })

  it('r16: a keeper tunnel costs $0.4M a cell from the lab to the pen cell nearest it, once per pen', () => {
    const applied = apply(rich, empty, { kind: 'placeTunnel', pen: penId(2) })
    const tunnel = applied.park.keeperTunnels[0]
    // r73: (20, 12) is nearer, but it is the T. rex glass tunnel's cell.
    expect(tunnel?.cells.at(-1)).toBe(cell(20, 13))
    expect(applied.park.spentM - rich.spentM).toBeCloseTo((tunnel?.cells.length ?? 0) * 0.4)
    expect(codes(applied.park, { kind: 'placeTunnel', pen: penId(2) })).toEqual(['occupied'])
  })

  it('r18: the walk grows from its last cell and refuses a jump', () => {
    expect(codes(rich, { kind: 'extendWalk', cells: [cell(12, 16)] })).toEqual(['walkNotJoined'])
    expect(codes(rich, { kind: 'extendWalk', cells: [cell(9, 17)] })).toEqual([])
    expect(codes(rich, { kind: 'extendWalk', cells: [cell(9, 17), cell(9, 15)] })).toEqual(['walkNotJoined'])
  })

  it('r18, r19: a walk cell costs $0.2M once, however often the walk passes it', () => {
    expect(costOf(rich, { kind: 'extendWalk', cells: [cell(10, 16), cell(10, 17)] })).toBe(0)
    expect(costOf(rich, { kind: 'extendWalk', cells: [cell(9, 17), cell(8, 17), cell(9, 17)] })).toBeCloseTo(0.4)
  })

  it('r2, r18: the walk may not cross water, pens or buildings', () => {
    expect(codes(rich, { kind: 'extendWalk', cells: [cell(11, 17), cell(11, 18)] })).toContain('occupied')
  })

  it('r20: a viewing point sees at most two cells, three from a ridge', () => {
    // (10, 14) is on the walk, gap 3 from the stegosaurus pen (rows 7 to 10).
    expect(codes(rich, { kind: 'placeView', view: 'platform', pen: penId(0), cell: cell(10, 14) })).toEqual(['cannotSeePen'])
    const ridge: ParkState = { ...rich, terrain: rich.terrain.map((t, i) => (i === cell(10, 14) ? 'ridge' : t)) }
    expect(codes(ridge, { kind: 'placeView', view: 'platform', pen: penId(0), cell: cell(10, 14) })).toEqual([])
    expect(codes(ridge, { kind: 'placeView', view: 'platform', pen: penId(0), cell: cell(10, 15) })).toEqual(['cannotSeePen'])
    // R78 (2026-12-17): off the walk is no refusal where a path reaches the cell; (5, 5) still cannot see the pen.
    expect(codes(rich, { kind: 'placeView', view: 'platform', pen: penId(1), cell: cell(5, 5) })).toEqual(['cannotSeePen'])
  })

  it('r21: a platform costs $2M and a deck $4M', () => {
    expect(costOf(rich, { kind: 'placeView', view: 'platform', pen: penId(1), cell: cell(15, 13) })).toBe(PARTS.platform.cost.per === 'each' ? 2 : NaN)
    expect(costOf(rich, { kind: 'placeView', view: 'deck', pen: penId(1), cell: cell(15, 13) })).toBe(4)
  })

  it('r18, r20: one viewing point to a cell (a scripted player put a second platform on a cell a view stood on, and its stop could never be reached)', () => {
    const view = rich.views.find((v) => v.kind !== 'glass')
    if (!view) throw new Error('the fixture has no platform')
    const at = view.cells[0] as SiteCell
    expect(codes(rich, { kind: 'placeView', view: 'platform', pen: view.pen, cell: at })).toContain('occupied')
  })

  it('r19, r22: a glass tunnel runs fence to fence through one pen at $1.5M a cell', () => {
    // The thrill-seeker's walk ends at (10, 17); lead it to (11, 13), at the dilophosaurus pen's west fence.
    const lead = { ...rich, walk: [...rich.walk, cell(10, 16), cell(10, 15), cell(10, 14), cell(10, 13), cell(11, 13)] }
    // Ending at the pen's centre cell is not through it.
    expect(codes(lead, { kind: 'placeGlass', pen: penId(1), cells: [cell(12, 13), cell(13, 13)] })).toEqual(['glassNotThroughPen'])
    expect(codes(lead, { kind: 'placeGlass', pen: penId(1), cells: [cell(12, 13), cell(14, 13)] })).toEqual(['walkNotJoined'])
    expect(codes(lead, { kind: 'placeGlass', pen: penId(0), cells: [cell(12, 13)] })).toEqual(expect.arrayContaining(['glassNotThroughPen']))
    const glass = applyCommand(lead, empty, { kind: 'placeGlass', pen: penId(1), cells: [cell(12, 13), cell(13, 13), cell(14, 13)] }, 'seriesA')
    if ('refusals' in glass) throw new Error(glass.refusals.map(describeRefusal).join(' '))
    expect(glass.park.spentM - lead.spentM).toBeCloseTo(3 * 1.5)
    expect(glass.park.walk.slice(-3)).toEqual([cell(12, 13), cell(13, 13), cell(14, 13)])
    expect(glass.park.views.at(-1)).toMatchObject({ kind: 'glass', pen: penId(1) })
  })

  it('r36, r37: a station costs $10M and may not stand on the walk', () => {
    expect(costOf(rich, { kind: 'placeStation', cell: cell(8, 12) })).toBe(10)
    expect(codes(rich, { kind: 'placeStation', cell: cell(10, 12) })).toEqual(['occupied'])
  })

  it('r39, R39: a command center costs $4M on any dry cell, and another may stand beside it; the strongpoint stays one', () => {
    const none: ParkState = { ...rich, bunker: null }
    expect(costOf(none, { kind: 'placeBuilding', building: 'bunker', corner: cell(2, 2) })).toBe(4)
    expect(codes(none, { kind: 'placeBuilding', building: 'bunker', corner: cell(17, 7) })).toEqual(['onWater'])
    expect(costOf(rich, { kind: 'placeBuilding', building: 'bunker', corner: cell(2, 2) })).toBe(4)
    const two = apply(rich, empty, { kind: 'placeBuilding', building: 'bunker', corner: cell(2, 2) }).park
    expect(two.bunker).toBe(rich.bunker)
    expect(two.otherCenters).toEqual([cell(2, 2)])
    expect(codes(two, { kind: 'placeBuilding', building: 'bunker', corner: cell(2, 2) })).toEqual(['occupied'])
    expect(codes(rich, { kind: 'placeBuilding', building: 'strongpoint', corner: cell(2, 2) })).toContain('alreadyPlaced')
  })

  it('found by play (R39): a command center or strongpoint across water from the visitor center is refused', () => {
    // Fence a dry cell off with water all round: it is dry, yet nobody could walk out of it.
    const lone = cell(2, 2)
    const terrain = [...rich.terrain]
    for (const n of [cell(1, 1), cell(2, 1), cell(3, 1), cell(1, 2), cell(3, 2), cell(1, 3), cell(2, 3), cell(3, 3)]) terrain[n] = 'water'
    const moated: ParkState = { ...rich, terrain }
    expect(codes(moated, { kind: 'placeBuilding', building: 'bunker', corner: lone })).toEqual(['cutOffByWater'])
    expect(codes(rich, { kind: 'placeBuilding', building: 'bunker', corner: lone })).toEqual([])
  })

  it('R39: moving into another command center is free and no risk; only a command center is moved into', () => {
    const two = apply(rich, empty, { kind: 'placeBuilding', building: 'bunker', corner: cell(2, 2) }).park
    expect(checkCommand(two, empty, { kind: 'occupy', corner: cell(2, 2) }, 'seriesA')).toEqual({ ok: true, costM: 0, riskPoints: 0 })
    expect(checkCommand(two, empty, { kind: 'occupy', corner: cell(2, 2) }, 'betweenDays')).toEqual({ ok: true, costM: 0, riskPoints: 0 })
    expect(codes(two, { kind: 'occupy', corner: two.bunker as SiteCell })).toEqual(['notACenter'])
    expect(codes(two, { kind: 'occupy', corner: cell(3, 3) })).toEqual(['notACenter'])
    expect(codes(two, { kind: 'occupy', corner: cell(2, 2) }, 'seed')).toEqual(['notNow'])
    // In debt (the section 9 park has spent past its rounds), a free move is still allowed.
    const broke: ParkState = { ...two, spentM: two.spentM + 1000 }
    expect(checkCommand(broke, empty, { kind: 'occupy', corner: cell(2, 2) }, 'seriesA')).toEqual({ ok: true, costM: 0, riskPoints: 0 })
    const moved = apply(two, empty, { kind: 'occupy', corner: cell(2, 2) }).park
    expect([moved.bunker, moved.otherCenters]).toEqual([cell(2, 2), [rich.bunker]])
    expect(moved.spentM).toBe(two.spentM)
  })

  it('R39: removing a spare command center refunds it; removing the occupied one moves into the first spare', () => {
    const two = apply(rich, empty, { kind: 'placeBuilding', building: 'bunker', corner: cell(2, 2) }).park
    const spare = apply(two, empty, { kind: 'remove', target: { kind: 'center', corner: cell(2, 2) } }).park
    expect([spare.bunker, spare.otherCenters]).toEqual([rich.bunker, []])
    const occupied = apply(two, empty, { kind: 'remove', target: { kind: 'building', building: 'bunker' } }).park
    expect([occupied.bunker, occupied.otherCenters]).toEqual([cell(2, 2), []])
  })

  it('r41: the strongpoint costs $6M within 10 cells of the walk and at least 10 from the bunker', () => {
    const none: ParkState = { ...rich, strongpoint: null }
    expect(codes(none, { kind: 'placeBuilding', building: 'strongpoint', corner: cell(29, 0) })).toEqual(['strongpointTooFarFromWalk'])
    expect(costOf(none, { kind: 'placeBuilding', building: 'strongpoint', corner: cell(21, 17) })).toBe(6)
    const check = checkCommand(none, empty, { kind: 'placeBuilding', building: 'strongpoint', corner: cell(16, 9) }, 'seriesA')
    const refusal = check.ok ? undefined : check.refusals.find((r) => r.code === 'strongpointTooCloseToBunker')
    expect(refusal).toMatchObject({ min: PLACEMENT.strongpointMinCellsFromBunker })
  })

  it('r41, R39: the strongpoint keeps 10 cells from every command center, spare or occupied', () => {
    const none: ParkState = { ...rich, strongpoint: null }
    expect(codes(none, { kind: 'placeBuilding', building: 'strongpoint', corner: cell(21, 17) })).toEqual([])
    const spareNear: ParkState = { ...none, otherCenters: [cell(21, 15)] }
    expect(codes(spareNear, { kind: 'placeBuilding', building: 'strongpoint', corner: cell(21, 17) })).toContain('strongpointTooCloseToBunker')
  })

  it('r56: between days every placement is open at full price, but not opening', () => {
    expect(costOf(rich, { kind: 'placeStation', cell: cell(8, 12) }, 'betweenDays')).toBe(10)
    expect(codes(rich, { kind: 'openPark' }, 'betweenDays')).toEqual(['notNow'])
  })

  it('removing refunds half of the price after the seed round and takes the views with the pen', () => {
    const applied = applyCommand(rich, empty, { kind: 'remove', target: { kind: 'pen', pen: penId(1) } }, 'seriesA')
    if ('refusals' in applied) throw new Error('refused')
    expect(applied.park.pens.map((p) => p.id)).toEqual([penId(0), penId(2)])
    expect(applied.park.views.some((v) => v.pen === penId(1))).toBe(false)
    expect(applied.park.stops).toHaveLength(applied.park.views.length)
    const refund = (2 + 5 + 4 * 3 * FENCES[2].costPerFenceCellM + 2 + 2) * MONEY.removeRefund
    expect(rich.spentM - applied.park.spentM).toBeCloseTo(refund)
  })

  it('ids come from nextId and are never reused', () => {
    const a = apply(rich, empty, { kind: 'placeStation', cell: cell(8, 12) }).park
    const b = apply(a, empty, { kind: 'placeView', view: 'platform', pen: penId(1), cell: cell(15, 13) }).park
    expect(b.views.at(-1)?.id).toBe(viewId(rich.nextId))
    const c = apply(b, empty, { kind: 'remove', target: { kind: 'view', view: viewId(rich.nextId) } }).park
    const d = apply(c, empty, { kind: 'placeView', view: 'platform', pen: penId(1), cell: cell(15, 13) }).park
    expect(d.views.at(-1)?.id).toBe(viewId(rich.nextId + 1))
  })

  it('a command the player cannot pay for is refused with the price and the cash', () => {
    const poor: ParkState = { ...rich, spentM: rich.rounds.reduce((s, r) => s + r.amountM, 0) - 1 }
    const check = checkCommand(poor, empty, { kind: 'placeStation', cell: cell(8, 12) }, 'seriesA')
    expect(check.ok ? [] : check.refusals).toEqual([{ code: 'cannotAfford', costM: 10, cashM: 1 }])
    expect(check.ok ? '' : describeRefusal(check.refusals[0])).toBe('That costs $10M and you have $1M.')
  })
})
