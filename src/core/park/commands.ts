/**
 * Unit `park`. The builder's commands: checking one (with every reason it is refused), applying
 * it, and the sentence a screen shows for each refusal.
 */
import type { BuildingKind, BuildRound, BuilderCommand, BuilderCommandKind, CommandCheck, PlacedBuilding, PlacedRef, Refusal } from '../../contract/builder.ts'
import type { BuilderEvent } from '../../contract/game.ts'
import type { PenId, SiteCell, ViewId } from '../../contract/ids.ts'
import type { FenceTier, OpenPark, ParkState, PenState, RiskRecord, SpeciesId, ViewState } from '../../contract/park.ts'
import { MONEY, SIGHT } from '../data/economy.ts'
import { FENCES, PARTS, SEED_REMOVE_REFUND } from '../data/parts.ts'
import { PLACEMENT, REGULATION } from '../data/regulation.ts'
import { SITE } from '../data/scale.ts'
import { SPECIES } from '../data/species.ts'
import { cellX, cellY, penId, viewId } from '../ids.ts'
import { commandCenterCorners, dryReach, gapBetween, occupancy, visitorCenterCells, walkCheck } from './facts.ts'
import { buildingCells, cashOf, keeperHatch, neighbours, penCells, penSide, straightCells } from './footprint.ts'
import { joinedRoute, joinedWalk } from './loop.ts'
import { regulationOverlay } from './regulation.ts'

export interface Applied {
  readonly park: ParkState
  readonly risk: RiskRecord
  readonly events: readonly BuilderEvent[]
}

type Refusals = readonly [Refusal, ...Refusal[]]

const LATER: readonly BuildRound[] = ['seriesA', 'bridge', 'betweenDays']
const EVERY: readonly BuildRound[] = ['seed', ...LATER]

/** Which rounds take each command. The seed act places only its own pieces (r4); r56 rebuilds between days. */
const ROUNDS: Readonly<Record<BuilderCommandKind, readonly BuildRound[]>> = {
  placeBuilding: LATER,
  occupy: LATER,
  placePen: EVERY,
  setTier: EVERY,
  extendWalk: LATER,
  trimWalk: LATER,
  orderStops: LATER,
  placeView: EVERY,
  placeGlass: LATER,
  placeStation: LATER,
  placeTunnel: LATER,
  remove: EVERY,
  presentDemo: ['seed'],
  openPark: ['seriesA', 'bridge'],
}

const MONEY_EPSILON = 1e-9

// ---------------------------------------------------------------- prices

export function eachCost(kind: 'platform' | 'deck' | 'station' | BuildingKind): number {
  const cost = PARTS[kind].cost
  return cost.per === 'each' ? cost.costM : 0
}

function cellCost(kind: 'path' | 'glass' | 'keeperTunnel'): number {
  const cost = PARTS[kind].cost
  return cost.per === 'cell' ? cost.costM : 0
}

/** r10, r12: the pen by its side, its animal, and its fence above tier 1. Not the delivery. */
export function penPrice(species: SpeciesId, tier: FenceTier): number {
  const side = SPECIES[species].builder.side
  const cost = PARTS.pen.cost
  const byside = cost.per === 'side' ? cost.costM[side] : 0
  return byside + SPECIES[species].builder.priceM + fencePrice(side, tier)
}

const fencePrice = (side: 3 | 4 | 5, tier: FenceTier): number => 4 * side * FENCES[tier].costPerFenceCellM

function viewPrice(view: ViewState): number {
  return view.kind === 'glass' ? view.cells.length * cellCost('glass') : eachCost(view.kind)
}

const refundShare = (round: BuildRound): number => (round === 'seed' ? SEED_REMOVE_REFUND : MONEY.removeRefund)

// ---------------------------------------------------------------- the site

const isCell = (c: number): c is SiteCell => Number.isInteger(c) && c >= 0 && c < SITE.width * SITE.height

const isWater = (park: ParkState, c: SiteCell): boolean => park.terrain[c] === 'water'

/** Cells outside `cells` that share a side with one of them. */
function around(cells: readonly SiteCell[]): SiteCell[] {
  const inside = new Set(cells)
  return [...new Set(cells.flatMap(neighbours))].filter((c) => !inside.has(c)).sort((a, b) => a - b)
}

const glassCells = (park: ParkState): Set<SiteCell> => new Set(park.views.filter((v) => v.kind === 'glass').flatMap((v) => v.cells))

const findPen = (park: ParkState, id: PenId): PenState | undefined => park.pens.find((p) => p.id === id)

/** Cells of the buildings a pen may not touch (r9). */
function keepClearCells(park: ParkState): Set<SiteCell> {
  const out = new Set<SiteCell>()
  for (const kind of PLACEMENT.penKeepsClearOf) {
    const corner = park[kind]
    if (corner !== null) for (const c of buildingCells(kind, corner)) out.add(c)
  }
  return out
}

/**
 * Refusals for standing something on `cells`: off the site, on water, on something placed, on the
 * walk. `own` are cells the thing already stands on, when checking a placement already made.
 */
function groundRefusals(park: ParkState, cells: readonly SiteCell[], allowWalk: boolean, own: ReadonlySet<SiteCell> = new Set()): Refusal[] {
  const out: Refusal[] = []
  const wet = cells.filter((c) => isWater(park, c))
  if (wet.length > 0) out.push({ code: 'onWater', cells: wet })
  const taken = occupancy(park)
  for (const by of ['pen', 'building', 'station'] as const) {
    const hit = cells.filter((c) => taken.get(c) === by && !own.has(c))
    if (hit.length > 0) out.push({ code: 'occupied', cells: hit, by })
  }
  // 06 rule 2: an open ground is fenced in as a pen is (core round eleven: with ParkState.grounds filled, the cut
  // stood the regulation's station inside compact's and exposed's hunting grounds).
  const fenced = new Set((park.grounds ?? []).flatMap((g) => g.cells))
  const inGround = cells.filter((c) => fenced.has(c))
  if (inGround.length > 0) out.push({ code: 'occupied', cells: inGround, by: 'pen' })
  // R287: nor inside a gondola's station, or on a statue, that he set there by day.
  const his = new Set(park.own?.cells ?? [])
  const onHis = cells.filter((c) => his.has(c))
  if (onHis.length > 0) out.push({ code: 'occupied', cells: onHis, by: 'building' })
  if (!allowWalk) {
    // The seed act's viewing point stands off the walk until the walk reaches it; it counts as walk.
    const walk = new Set([...park.walk, ...park.views.flatMap((v) => v.cells)])
    const hit = cells.filter((c) => walk.has(c))
    if (hit.length > 0) out.push({ code: 'occupied', cells: hit, by: 'walk' })
  }
  return out
}

/** r9: a pen's cells against water, other pens and the buildings it must keep clear of. */
function penTouchRefusals(park: ParkState, cells: readonly SiteCell[], except: PenId | null): Refusal[] {
  const out: Refusal[] = []
  const ring = around(cells)
  const wet = ring.filter((c) => isWater(park, c))
  if (wet.length > 0) out.push({ code: 'penTouches', cells: wet, what: 'water' })
  const others = new Set(park.pens.filter((p) => p.id !== except).flatMap(penCells))
  const pens = ring.filter((c) => others.has(c))
  if (pens.length > 0) out.push({ code: 'penTouches', cells: pens, what: 'pen' })
  const clear = keepClearCells(park)
  const buildings = ring.filter((c) => clear.has(c))
  if (buildings.length > 0) out.push({ code: 'penTouches', cells: buildings, what: 'building' })
  return out
}

/** The gap of r20: 0 at the fence, 1 near, 2 far. */
const gapToPen = (cell: SiteCell, pen: PenState): number => gapBetween([cell], penCells(pen)) - 1

const minStraight = (cell: SiteCell, cells: readonly SiteCell[]): number => Math.min(...cells.map((c) => straightCells(cell, c)))

/** r16, r73: the tunnel runs from the lab cell nearest the hatch (keeperHatch), across then down. */
export function tunnelCells(lab: SiteCell, pen: PenState, glass: ReadonlySet<SiteCell>): SiteCell[] {
  const labCells = buildingCells('lab', lab)
  const hatch = keeperHatch(lab, pen, glass)
  let door = labCells[0] as SiteCell
  for (const c of labCells) if (straightCells(c, hatch) < straightCells(door, hatch)) door = c
  const out: SiteCell[] = []
  let x = cellX(door)
  let y = cellY(door)
  while (x !== cellX(hatch)) {
    x += Math.sign(cellX(hatch) - x)
    out.push((y * SITE.width + x) as SiteCell)
  }
  while (y !== cellY(hatch)) {
    y += Math.sign(cellY(hatch) - y)
    out.push((y * SITE.width + x) as SiteCell)
  }
  return out
}

// ---------------------------------------------------------------- checking

interface Assessment {
  readonly refusals: Refusal[]
  readonly costM: number
  readonly riskPoints: number
}

const refuse = (...refusals: Refusal[]): Assessment => ({ refusals, costM: 0, riskPoints: 0 })

/**
 * r4, r9, r39, r41: every reason `building` cannot stand at `corner`, against everything else in the
 * park. The builder checks the bunker and the strongpoint with it; the game places the visitor
 * center and the lab with it (R34), and a placement already made checks against everything but itself.
 */
export function buildingRefusals(park: ParkState, building: BuildingKind, corner: SiteCell): Refusal[] {
  if (!isCell(corner)) return [{ code: 'outsideSite', cells: [] }]
  const footprint = PARTS[building].footprint ?? { w: 1, h: 1 }
  const cells = buildingCells(building, corner)
  // R39: a command center placed is always another one, so it never stands on one already there.
  const own = new Set(building !== 'bunker' && park[building] === corner ? cells : [])
  const out: Refusal[] = []
  if (cells.length < footprint.w * footprint.h) out.push({ code: 'outsideSite', cells })
  out.push(...groundRefusals(park, cells, false, own))
  if ((PLACEMENT.penKeepsClearOf as readonly BuildingKind[]).includes(building)) {
    const pens = new Set(park.pens.flatMap(penCells))
    const hit = around(cells).filter((c) => pens.has(c))
    if (hit.length > 0) out.push({ code: 'penTouches', cells: hit, what: 'building' })
  }
  if (building === 'visitorCenter' && PLACEMENT.visitorCenterSouthEdge && !cells.some((c) => cellY(c) === SITE.height - 1)) {
    out.push({ code: 'notSouthEdge', corner })
  }
  // r41: at least 10 cells from the bunker and within 10 of the walk, straight line, both ways round.
  // R39: from every command center, since the player may move into any of them.
  const strongpoint = building === 'strongpoint' ? corner : park.strongpoint
  const centers = building === 'bunker' ? [corner] : building === 'strongpoint' ? commandCenterCorners(park) : []
  if (strongpoint !== null && centers.length > 0) {
    const d = Math.min(...centers.map((b) => straightCells(strongpoint, b)))
    if (d < PLACEMENT.strongpointMinCellsFromBunker) out.push({ code: 'strongpointTooCloseToBunker', cells: d, min: PLACEMENT.strongpointMinCellsFromBunker })
  }
  // Found by play (R39): a command center across the river left the player stranded at night.
  if ((building === 'bunker' || building === 'strongpoint') && park.visitorCenter !== null && cells.every((c) => park.terrain[c] !== 'water')) {
    const reach = dryReach(park)
    if (!cells.some((c) => reach.has(c))) out.push({ code: 'cutOffByWater', corner })
  }
  if (building === 'strongpoint') {
    if (park.walk.length === 0) out.push({ code: 'missing', what: 'walk' })
    else {
      const d = minStraight(corner, park.walk)
      if (d > PLACEMENT.strongpointMaxCellsFromWalk) out.push({ code: 'strongpointTooFarFromWalk', cells: d, max: PLACEMENT.strongpointMaxCellsFromWalk })
    }
  }
  return out
}

/** Every reason the park cannot open (r18, r36, r39, r41), or none. */
function openRefusals(park: ParkState): Refusal[] {
  const out: Refusal[] = []
  for (const kind of ['bunker', 'strongpoint'] as const) if (park[kind] === null) out.push({ code: 'missing', what: kind })
  if (park.views.length === 0) out.push({ code: 'missing', what: 'view' })
  const walk = walkCheck(park)
  if (!walk.ok) out.push(...walk.refusals)
  const overlay = regulationOverlay(park)
  if (overlay.uncovered.length > 0) out.push({ code: 'regulation', uncovered: overlay.uncovered })
  return out
}

/** The seed act's demo moment: the one viewing point on the demo pen (r4, r7). */
const demoRefusals = (park: ParkState): Refusal[] => {
  const pen = park.pens[0]
  if (!pen) return [{ code: 'missing', what: 'demoPen' }]
  return park.views.some((v) => v.pen === pen.id) ? [] : [{ code: 'missing', what: 'demoMoment' }]
}

/** r18, r19: the walk grows from its last cell, or from the visitor center when empty. */
function joinRefusals(park: ParkState, cells: readonly SiteCell[]): Refusal[] {
  const out: Refusal[] = []
  let prev: SiteCell | null = park.walk[park.walk.length - 1] ?? null
  const vc = buildingCells('visitorCenter', park.visitorCenter)
  for (const cell of cells) {
    const joined = prev === null ? vc.some((v) => neighbours(cell).includes(v)) : neighbours(prev).includes(cell)
    if (!joined) {
      out.push({ code: 'walkNotJoined', at: cell })
      break
    }
    prev = cell
  }
  return out
}

function assess(park: ParkState, risk: RiskRecord, command: BuilderCommand, round: BuildRound): Assessment {
  if (!ROUNDS[command.kind].includes(round)) return refuse({ code: 'notNow', command: command.kind, round })
  switch (command.kind) {
    case 'placeBuilding': {
      const { building, corner } = command
      // R39: more than one command center; one strongpoint.
      if (building === 'strongpoint' && park.strongpoint !== null) return refuse({ code: 'alreadyPlaced', building })
      return { refusals: buildingRefusals(park, building, corner), costM: eachCost(building), riskPoints: 0 }
    }

    case 'occupy':
      return park.otherCenters.includes(command.corner) ? { refusals: [], costM: 0, riskPoints: 0 } : refuse({ code: 'notACenter', corner: command.corner })

    case 'placePen': {
      const { species, corner } = command
      const spec = SPECIES[species]
      const out: Refusal[] = []
      if (round === 'seed') {
        if (!spec.builder.starter) out.push({ code: 'notStarter', species })
        if (park.pens.length > 0) out.push({ code: 'demoPenTaken' })
      }
      if (!isCell(corner)) return refuse(...out, { code: 'outsideSite', cells: [] })
      const cells = penCells({ species, corner })
      if (cells.length < spec.builder.side * spec.builder.side) out.push({ code: 'outsideSite', cells })
      out.push(...groundRefusals(park, cells, false), ...penTouchRefusals(park, cells, null))
      return { refusals: out, costM: penPrice(species, 1) + MONEY.deliveryM, riskPoints: 0 }
    }

    case 'setTier': {
      const pen = findPen(park, command.pen)
      if (!pen) return refuse({ code: 'unknownPen', pen: command.pen })
      const side = penSide(pen)
      const costM = fencePrice(side, command.tier) - fencePrice(side, pen.tier) * refundShare(round)
      return { refusals: [], costM, riskPoints: 0 }
    }

    case 'extendWalk': {
      const out: Refusal[] = []
      const bad = command.cells.filter((c) => !isCell(c))
      if (bad.length > 0) return refuse({ code: 'outsideSite', cells: [] })
      const glass = glassCells(park)
      const ground = groundRefusals(park, command.cells.filter((c) => !glass.has(c)), true)
      // R85: cells laid between two cells of a finished walk join them, and the walk goes round.
      out.push(...ground, ...(joinedWalk(park, command.cells) === null ? joinRefusals(park, command.cells) : []))
      const walk = new Set(park.walk)
      const fresh = new Set(command.cells.filter((c) => !walk.has(c) && !glass.has(c)))
      return { refusals: out, costM: fresh.size * cellCost('path'), riskPoints: 0 }
    }

    case 'trimWalk': {
      const { count } = command
      if (!Number.isInteger(count) || count < 1 || count > park.walk.length) return refuse({ code: 'trimTooLong', count, length: park.walk.length })
      return { refusals: [], costM: -trimRefund(park, count, round), riskPoints: 0 }
    }

    case 'orderStops': {
      const given = command.stops
      const same = given.length === park.stops.length && new Set(given).size === given.length && given.every((v) => park.stops.includes(v))
      return same ? { refusals: [], costM: 0, riskPoints: 0 } : refuse({ code: 'notAPermutation', stops: given })
    }

    case 'placeView': {
      const pen = findPen(park, command.pen)
      if (!pen) return refuse({ code: 'unknownPen', pen: command.pen })
      if (round === 'seed' && park.views.length > 0) return refuse({ code: 'notNow', command: command.kind, round })
      const { cell } = command
      if (!isCell(cell)) return refuse({ code: 'outsideSite', cells: [] })
      const out: Refusal[] = []
      // In the seed act there is no guest walk yet: the demo's viewing point stands anywhere dry (r4).
      // R78: after it, the first viewing point placed with no walk lays the demo platform's path too.
      const ground = round === 'seed' ? park : withDemoPath(park)
      const spur = round === 'seed' ? null : spurTo(ground, cell)
      if (round !== 'seed' && !ground.walk.includes(cell) && spur === null) out.push({ code: 'notOnWalk', cell })
      out.push(...groundRefusals(park, [cell], true))
      // One viewing point to a cell: a second on the same cell could never be reached as a stop of its own (r18).
      if (park.views.some((v) => v.cells.includes(cell))) out.push({ code: 'occupied', cells: [cell], by: 'view' })
      const gap = gapToPen(cell, pen)
      const sees = SIGHT.maxGap + (park.terrain[cell] === 'ridge' ? SIGHT.ridgeGapBonus : 0)
      if (gap > sees) out.push({ code: 'cannotSeePen', cell, pen: pen.id })
      if (command.view === 'deck' && gap !== 0) out.push({ code: 'deckNotAtFence', cell })
      return { refusals: out, costM: eachCost(command.view) + (spur?.cells.length ?? 0) * cellCost('path') + (ground.spentM - park.spentM), riskPoints: 0 }
    }

    case 'placeGlass': {
      const pen = findPen(park, command.pen)
      if (!pen) return refuse({ code: 'unknownPen', pen: command.pen })
      const { cells } = command
      if (cells.some((c) => !isCell(c))) return refuse({ code: 'outsideSite', cells: [] })
      const inside = new Set(penCells(pen))
      const edge = new Set(penCells(pen).filter((c) => neighbours(c).some((n) => !inside.has(n)) || neighbours(c).length < 4))
      const out: Refusal[] = []
      const outside = cells.filter((c) => !inside.has(c))
      const first = cells[0]
      const last = cells[cells.length - 1]
      if (first === undefined || last === undefined) out.push({ code: 'glassNotThroughPen', cells })
      else if (outside.length > 0) out.push({ code: 'glassNotThroughPen', cells: outside })
      else if (!edge.has(first) || !edge.has(last)) out.push({ code: 'glassNotThroughPen', cells: [first, last] })
      const glass = glassCells(park)
      const twice = cells.filter((c) => glass.has(c))
      if (twice.length > 0) out.push({ code: 'occupied', cells: twice, by: 'walk' })
      out.push(...joinRefusals(park, cells))
      return { refusals: out, costM: new Set(cells).size * cellCost('glass'), riskPoints: 0 }
    }

    case 'placeStation': {
      const { cell } = command
      if (!isCell(cell)) return refuse({ code: 'outsideSite', cells: [] })
      return { refusals: groundRefusals(park, [cell], false), costM: eachCost('station'), riskPoints: 0 }
    }

    case 'placeTunnel': {
      const pen = findPen(park, command.pen)
      if (!pen) return refuse({ code: 'unknownPen', pen: command.pen })
      const existing = park.keeperTunnels.find((t) => t.pen === pen.id)
      if (existing) return refuse({ code: 'occupied', cells: existing.cells, by: 'pen' })
      return { refusals: [], costM: tunnelCells(park.lab, pen, glassCells(park)).length * cellCost('keeperTunnel'), riskPoints: 0 }
    }

    case 'remove': {
      const refund = removal(park, risk, command.target, round)
      if ('refusal' in refund) return refuse(refund.refusal ?? { code: 'notNow', command: 'remove', round })
      return { refusals: [], costM: -refund.priceM * refundShare(round), riskPoints: 0 }
    }

    case 'presentDemo':
      return { refusals: demoRefusals(park), costM: 0, riskPoints: 0 }

    case 'openPark':
      return { refusals: openRefusals(park), costM: 0, riskPoints: 0 }
  }
}

/** The refund for the last `count` walk cells: path cells the rest of the walk no longer uses. */
function trimRefund(park: ParkState, count: number, round: BuildRound): number {
  const kept = new Set(park.walk.slice(0, park.walk.length - count))
  const glass = glassCells(park)
  const dropped = new Set(park.walk.slice(park.walk.length - count).filter((c) => !kept.has(c) && !glass.has(c)))
  return dropped.size * cellCost('path') * refundShare(round)
}

/**
 * What removing `target` takes away and the full price of it, or why it cannot be removed. The
 * delivery fee is spent once the animal arrives, except in the seed round, where everything is
 * returned so a failed demo day can always be rebuilt.
 */
function removal(park: ParkState, risk: RiskRecord, target: PlacedRef, round: BuildRound): { readonly priceM: number } | { readonly refusal: Refusal | null } {
  switch (target.kind) {
    case 'pen': {
      const pen = findPen(park, target.pen)
      if (!pen) return { refusal: { code: 'unknownPen', pen: target.pen } }
      const views = park.views.filter((v) => v.pen === pen.id).reduce((sum, v) => sum + viewPrice(v), 0)
      const tunnel = park.keeperTunnels.find((t) => t.pen === pen.id)
      const delivery = round === 'seed' ? MONEY.deliveryM : 0
      return { priceM: penPrice(pen.species, pen.tier) + delivery + views + (tunnel ? tunnel.cells.length * cellCost('keeperTunnel') : 0) }
    }
    case 'view': {
      const view = park.views.find((v) => v.id === target.view)
      return view ? { priceM: viewPrice(view) + (view.kind === 'glass' ? 0 : spurPrice(park, view.cells[0])) } : { refusal: { code: 'unknownView', view: target.view } }
    }
    case 'station':
      return park.stations.includes(target.cell) ? { priceM: eachCost('station') } : { refusal: null }
    case 'tunnel': {
      if (!findPen(park, target.pen)) return { refusal: { code: 'unknownPen', pen: target.pen } }
      const tunnel = park.keeperTunnels.find((t) => t.pen === target.pen)
      return tunnel ? { priceM: tunnel.cells.length * cellCost('keeperTunnel') } : { refusal: null }
    }
    case 'building':
      return park[target.building] === null ? { refusal: { code: 'missing', what: target.building } } : { priceM: eachCost(target.building) }
    case 'center':
      return park.otherCenters.includes(target.corner) ? { priceM: eachCost('bunker') } : { refusal: { code: 'notACenter', corner: target.corner } }
  }
}

/**
 * Every reason `command` cannot be made now, or its cost and risk. Placement rules r4, r9 to r13,
 * r16, r18 to r21, r36 to r41; which commands belong to which round (the seed act places the visitor
 * center, the lab and one starter demo pen; `betweenDays` is r56's rebuild at full price).
 * `openPark` is refused with every missing building, a broken walk and the regulation's uncovered cells.
 */
export function checkCommand(park: ParkState, risk: RiskRecord, command: BuilderCommand, round: BuildRound): CommandCheck {
  const { refusals, costM, riskPoints } = assess(park, risk, command, round)
  const cashM = cashOf(park)
  // A free command (moving in, ordering stops, opening) is never refused for want of money, even in debt.
  if (costM > 0 && costM > cashM + MONEY_EPSILON) refusals.push({ code: 'cannotAfford', costM, cashM })
  const [head, ...rest] = refusals
  if (head) return { ok: false, refusals: [head, ...rest] }
  return { ok: true, costM, riskPoints }
}

/**
 * Pens are numbered among pens, in the order placed (a pen's number on the map, its gate and its
 * card is its id plus one): they took the next id of every part, so a fourth stranger's three pens
 * read 01, 03 and 06. A pen the week has a record of keeps its number from a new one.
 */
const nextPenId = (park: ParkState): PenId =>
  penId(1 + Math.max(-1, ...park.pens.map((p) => p.id), ...(park.operations?.events ?? []).map((e) => e.pen)))

/**
 * Applies a command that `checkCommand` accepts: charges its cost, assigns ids from `park.nextId`,
 * moves the player between command centers (R39). `presentDemo` and `openPark` are the act's
 * business (src/core/acts) and are refused here.
 */
export function applyCommand(park: ParkState, risk: RiskRecord, command: BuilderCommand, round: BuildRound): Applied | { readonly refusals: Refusals } {
  const applied = applyChecked(park, risk, command, round)
  return 'park' in applied ? { ...applied, park: withFinishedWalk(park, applied.park) } : applied
}

/**
 * R76: a command that takes a whole walk apart keeps it as it stood finished, until the walk is
 * whole again; the value on screen holds to it meanwhile (src/core/ratings/shown.ts).
 */
function withFinishedWalk(before: ParkState, after: ParkState): ParkState {
  if (after.walk === before.walk && after.stops === before.stops) return after
  if (walkCheck(after).ok) return after.finishedWalk ? { ...after, finishedWalk: null } : after
  if (before.walk.length > 0 && walkCheck(before).ok) return { ...after, finishedWalk: { walk: before.walk, stops: before.stops } }
  return after
}

function applyChecked(park: ParkState, risk: RiskRecord, command: BuilderCommand, round: BuildRound): Applied | { readonly refusals: Refusals } {
  const check = checkCommand(park, risk, command, round)
  if (!check.ok) return { refusals: check.refusals }
  const charged: ParkState = { ...park, spentM: park.spentM + check.costM }
  const placed = (next: ParkState, extra: readonly BuilderEvent[] = []): Applied => ({
    park: next,
    risk,
    events: [{ kind: 'placed', command: command.kind, costM: check.costM }, ...extra],
  })
  const id = park.nextId
  switch (command.kind) {
    case 'placeBuilding':
      // R39: the first command center is occupied from the moment it stands; the next ones wait.
      if (command.building === 'bunker' && park.bunker !== null) return placed({ ...charged, otherCenters: [...park.otherCenters, command.corner] })
      return placed({ ...charged, [command.building]: command.corner })
    case 'occupy':
      return placed({ ...charged, bunker: command.corner, otherCenters: [...park.otherCenters.filter((c) => c !== command.corner), ...(park.bunker === null ? [] : [park.bunker])] })
    case 'placePen': {
      const pen: PenState = { id: nextPenId(park), species: command.species, corner: command.corner, tier: 1, dve: 0 }
      return placed({ ...charged, pens: [...park.pens, pen] })
    }
    case 'setTier':
      return placed({ ...charged, pens: park.pens.map((p) => (p.id === command.pen ? { ...p, tier: command.tier } : p)) })
    case 'extendWalk': {
      const joined = joinedRoute(park, command.cells)
      return placed({ ...charged, walk: joined?.walk ?? [...park.walk, ...command.cells], stops: joined?.stops ?? park.stops })
    }
    case 'trimWalk':
      return { park: { ...charged, walk: park.walk.slice(0, park.walk.length - command.count) }, risk, events: [{ kind: 'removed', refundM: -check.costM }] }
    case 'orderStops':
      return placed({ ...charged, stops: [...command.stops] })
    case 'placeView': {
      const view: ViewState = { id: viewId(id), pen: command.pen, kind: command.view, cells: [command.cell], dve: 0 }
      const views = [...park.views, view]
      // R78: with no walk yet, the demo platform's path first (its price is in the check's cost).
      const ground = round === 'seed' ? park : withDemoPath(park)
      const base: ParkState = { ...charged, walk: ground.walk, stops: ground.stops }
      const spur = round === 'seed' ? null : spurTo(ground, command.cell)
      const laid = spur === null ? { walk: base.walk, stops: stopsIn(base, views, base.walk, view.id) } : spurred(base, views, spur, view.id)
      return placed({ ...base, views, ...laid, nextId: id + 1 })
    }
    case 'placeGlass': {
      const view: ViewState = { id: viewId(id), pen: command.pen, kind: 'glass', cells: [...command.cells], dve: 0 }
      return placed({ ...charged, walk: [...park.walk, ...command.cells], views: [...park.views, view], stops: [...park.stops, view.id], nextId: id + 1 })
    }
    case 'placeStation':
      return placed({ ...charged, stations: [...park.stations, command.cell] })
    case 'placeTunnel': {
      const pen = findPen(park, command.pen) as PenState
      return placed({ ...charged, keeperTunnels: [...park.keeperTunnels, { pen: pen.id, cells: tunnelCells(park.lab, pen, glassCells(park)) }] })
    }
    case 'remove':
      return { park: removeTarget(charged, command.target), risk, events: [{ kind: 'removed', refundM: -check.costM }] }
    case 'presentDemo':
    case 'openPark':
      return { refusals: [{ code: 'notNow', command: command.kind, round }] }
  }
}

/** A walk cell a spur leaves from (its first index in the walk) and the spur's cells, out to the view's cell. */
export interface Spur {
  /** The walk index it leaves from; -1 when there is no walk yet and it leaves the visitor center (R78). */
  readonly at: number
  /** From the cell beside the walk (or the visitor center) out to the view's cell. */
  readonly cells: readonly SiteCell[]
}

/**
 * R75, R78: the path a viewing point at `cell` brings: the shortest way out to it over free ground
 * (round water, ridges, pens and buildings), from the visitor center when there is no walk yet,
 * otherwise from a finished walk, leaving where the walk first passes. Null when a walk is being
 * laid by hand and is not finished, `cell` is on the walk, or no such way exists.
 */
export function spurTo(park: ParkState, cell: SiteCell): Spur | null {
  if (park.walk.includes(cell) || (park.walk.length > 0 && !walkCheck(park).ok)) return null
  const walk = new Set(park.walk)
  const free = (c: SiteCell): boolean => !walk.has(c) && groundRefusals(park, [c], true).length === 0
  if (!free(cell)) return null
  const doors = park.walk.length === 0 ? new Set(visitorCenterCells(park)) : null
  // Breadth first from the view's cell; the first ring that touches the walk wins, the earliest walk cell on a tie.
  const prev = new Map<SiteCell, SiteCell | null>([[cell, null]])
  let ring: SiteCell[] = [cell]
  while (ring.length > 0) {
    let best: { at: number; from: SiteCell } | null = null
    for (const c of ring) {
      for (const n of neighbours(c)) {
        // With no walk yet, the first cell out of the visitor center starts it.
        if (doors !== null ? doors.has(n) && (best === null || c < best.from) : false) best = { at: -1, from: c }
        if (doors !== null || !walk.has(n)) continue
        const at = park.walk.indexOf(n)
        if (best === null || at < best.at) best = { at, from: c }
      }
    }
    if (best !== null) {
      const cells: SiteCell[] = []
      for (let c: SiteCell | null = best.from; c !== null; c = prev.get(c) ?? null) cells.push(c)
      return { at: best.at, cells }
    }
    const next: SiteCell[] = []
    for (const c of ring) {
      for (const n of neighbours(c)) {
        if (prev.has(n) || !free(n)) continue
        prev.set(n, c)
        next.push(n)
      }
    }
    ring = next
  }
  return null
}

/**
 * R85: runs of free ground a drag could lay from beside walk cell `from` to beside another walk
 * cell, at most `maxCells` long: for each walk cell reached, the shortest run, shortest first. Only
 * to cells farther along the walk than the run would save (more than twice its length and one).
 */
export function joinRuns(park: ParkState, from: SiteCell, maxCells: number): SiteCell[][] {
  const walk = new Set(park.walk)
  const free = (c: SiteCell): boolean => !walk.has(c) && groundRefusals(park, [c], true).length === 0
  const at = park.walk.indexOf(from)
  const far = (w: SiteCell, length: number): boolean => {
    const steps = park.walk.flatMap((c, i) => (c === w ? [Math.abs(i - at)] : []))
    return steps.length > 0 && Math.min(...steps) > 2 * (length + 1)
  }
  const prev = new Map<SiteCell, SiteCell | null>()
  const reached = new Set<SiteCell>([from])
  const out: SiteCell[][] = []
  let ring = neighbours(from).filter(free)
  for (const c of ring) prev.set(c, null)
  for (let length = 1; ring.length > 0 && length <= maxCells; length++) {
    for (const end of ring) {
      for (const w of neighbours(end)) {
        if (!walk.has(w) || reached.has(w) || !far(w, length)) continue
        reached.add(w)
        const cells: SiteCell[] = []
        for (let c: SiteCell | null = end; c !== null; c = prev.get(c) ?? null) cells.unshift(c)
        out.push(cells)
      }
    }
    const next: SiteCell[] = []
    for (const c of ring) {
      for (const n of neighbours(c)) {
        if (prev.has(n) || !free(n)) continue
        prev.set(n, c)
        next.push(n)
      }
    }
    ring = next
  }
  return out
}

/**
 * The walk and stops with the spur laid: where the walk first passes the cell it leaves from, unless
 * the stops then miss a viewing point (a walk that passes that cell more than once, its stops in an
 * order of the player's own); then at the first pass, and the place in the stops, that keeps every
 * stop reached (r18).
 */
function spurred(park: ParkState, views: readonly ViewState[], spur: Spur, added: ViewId): { walk: readonly SiteCell[]; stops: ViewId[] } {
  const from = park.walk[spur.at] as SiteCell
  const passes = park.walk.flatMap((c, i) => (c === from ? [i] : []))
  for (const at of passes) {
    const walk = withSpur(park.walk, { at, cells: spur.cells })
    const stops = stopsIn(park, views, walk, added)
    if (walkCheck({ ...park, views, walk, stops }).ok) return { walk, stops }
  }
  const walk = withSpur(park.walk, spur)
  return { walk, stops: stopsWith(walk, views, park.stops, added) }
}

/**
 * Where a new viewing point joins the stops (r18): where the walk first reaches it among them, or,
 * when that leaves a stop unreached (stops in an order of the player's own), the first place that
 * reaches them all, or failing that every stop in the order the walk first reaches it.
 */
function stopsIn(park: ParkState, views: readonly ViewState[], walk: readonly SiteCell[], added: ViewId): ViewId[] {
  const first = stopsWith(walk, views, park.stops, added)
  if (!walkCheck({ ...park, views, walk, stops: first }).ok) {
    for (let k = 0; k <= park.stops.length; k++) {
      const stops = [...park.stops.slice(0, k), added, ...park.stops.slice(k)]
      if (walkCheck({ ...park, views, walk, stops }).ok) return stops
    }
    // No place keeps the player's order: every stop where the walk first reaches it.
    const reach = (id: ViewId): number => {
      const cells = new Set(views.find((v) => v.id === id)?.cells ?? [])
      const i = walk.findIndex((c) => cells.has(c))
      return i < 0 ? Infinity : i
    }
    const ordered = [...park.stops, added].sort((a, b) => reach(a) - reach(b))
    if (walkCheck({ ...park, views, walk, stops: ordered }).ok) return ordered
  }
  return first
}

/**
 * R78: the seed round's demo platform gets the path every other viewing point brings, out of the
 * visitor center and back, paid by the cell, as Series A opens (a fourth stranger's demo pen read
 * "unseen" beside its own platform until a later platform laid it), and failing that when the
 * first viewing point after it is placed with no walk yet, so that walk is finished. A park with a walk, or a demo platform no free ground
 * reaches, is left as it is.
 */
export function withDemoPath(park: ParkState): ParkState {
  const view = park.views[0]
  const cell = view?.cells[0]
  if (park.walk.length > 0 || view === undefined || cell === undefined) return park
  const spur = spurTo({ ...park, views: park.views.filter((v) => v !== view) }, cell)
  if (spur === null) return park
  return { ...park, walk: withSpur([], spur), stops: [view.id], spentM: park.spentM + spur.cells.length * cellCost('path') }
}

/** The walk with `spur` inserted out and back after its cell `spur.at`; with no walk, the walk is the spur out and back (R78). */
export function withSpur(walk: readonly SiteCell[], spur: Spur): SiteCell[] {
  const back = spur.cells.slice(0, -1).reverse()
  if (spur.at < 0) return [...spur.cells, ...back]
  const from = walk[spur.at] as SiteCell
  return [...walk.slice(0, spur.at + 1), ...spur.cells, ...back, from, ...walk.slice(spur.at + 1)]
}

/**
 * r18: a new viewing point joins the stops where the walk first reaches it among the others, so
 * placing one on a finished walk never breaks it (R67: the first-timer was told "The walk misses
 * a viewing point" for a platform they had just put on it). Off the walk, or with no walk, it goes last.
 */
function stopsWith(walk: readonly SiteCell[], views: readonly ViewState[], stops: readonly ViewId[], added: ViewId): ViewId[] {
  const reach = (id: ViewId): number => {
    const cells = new Set(views.find((v) => v.id === id)?.cells ?? [])
    return walk.findIndex((c) => cells.has(c))
  }
  const at = reach(added)
  if (at < 0) return [...stops, added]
  const before = stops.findIndex((s) => {
    const r = reach(s)
    return r < 0 || r > at
  })
  return before < 0 ? [...stops, added] : [...stops.slice(0, before), added, ...stops.slice(before)]
}

function withoutViews(park: ParkState, gone: (v: ViewState) => boolean): ParkState {
  const dropped = new Set<ViewId>(park.views.filter(gone).map((v) => v.id))
  // A removed glass tunnel takes its cells off the walk; the walk may then need joining again.
  const glass = new Set(park.views.filter((v) => dropped.has(v.id) && v.kind === 'glass').flatMap((v) => v.cells))
  const pens = new Set(park.pens.map((p) => p.id))
  const keepGlassCells = park.views.filter(gone).every((v) => v.kind !== 'glass' || !pens.has(v.pen))
  let walk = keepGlassCells ? park.walk : park.walk.filter((c) => !glass.has(c))
  // R75: a platform or deck at the tip of a spur takes its spur with it.
  for (const v of park.views) if (dropped.has(v.id) && v.kind !== 'glass' && v.cells[0] !== undefined) walk = withoutSpur(park, walk, v.cells[0])
  return { ...park, views: park.views.filter((v) => !dropped.has(v.id)), stops: park.stops.filter((s) => !dropped.has(s)), walk }
}

/** The walk indexes of the spur ending at `cell`, beyond the cell it leaves from, or null when `cell` is not a spur's tip. */
function spurSpan(park: ParkState, walk: readonly SiteCell[], cell: SiteCell): { readonly from: number; readonly to: number } | null {
  const i = walk.indexOf(cell)
  if (i < 0 || walk.lastIndexOf(cell) !== i) return null
  const viewCells = new Set(park.views.flatMap((v) => v.cells))
  const twice = (c: SiteCell): boolean => walk.filter((x) => x === c).length === 2
  // Out and back from the tip: the last cell met on both sides is where the spur leaves the walk.
  let n = 0
  for (let j = 1; j <= i; j++) {
    const c = walk[i - j]
    if (c === undefined || c !== walk[i + j]) break
    n = j
    if (!twice(c) || viewCells.has(c)) break
  }
  // R78: a walk that is nothing but this spur, out of the visitor center and back, goes with it.
  if (i - n === 0 && i + n === walk.length - 1 && walk.length > 1 && !viewCells.has(walk[0] as SiteCell)) return { from: 0, to: walk.length - 1 }
  return n === 0 ? null : { from: i - n + 1, to: i + n }
}

function withoutSpur(park: ParkState, walk: readonly SiteCell[], cell: SiteCell): readonly SiteCell[] {
  const span = spurSpan(park, walk, cell)
  return span === null ? walk : [...walk.slice(0, span.from), ...walk.slice(span.to + 1)]
}

/** The path price of the spur a viewing point at `cell` stands at the tip of (rule 19), or 0. */
function spurPrice(park: ParkState, cell: SiteCell | undefined): number {
  const span = cell === undefined ? null : spurSpan(park, park.walk, cell)
  // The cells from where it leaves out to the tip, each paid once.
  return span === null ? 0 : (Math.floor((span.from + span.to) / 2) - span.from + 1) * cellCost('path')
}

function removeTarget(park: ParkState, target: PlacedRef): ParkState {
  switch (target.kind) {
    case 'pen': {
      // A removed pen's glass cells stay on the walk, as path over open ground.
      const rest = { ...park, pens: park.pens.filter((p) => p.id !== target.pen), keeperTunnels: park.keeperTunnels.filter((t) => t.pen !== target.pen) }
      return withoutViews(rest, (v) => v.pen === target.pen)
    }
    case 'view':
      return withoutViews(park, (v) => v.id === target.view)
    case 'station':
      return { ...park, stations: park.stations.filter((s) => s !== target.cell) }
    case 'tunnel':
      return { ...park, keeperTunnels: park.keeperTunnels.filter((t) => t.pen !== target.pen) }
    case 'building': {
      // R39: when the occupied command center goes, the player moves into the next one standing.
      if (target.building !== 'bunker') return { ...park, [target.building]: null }
      const [next = null, ...rest] = park.otherCenters
      return { ...park, bunker: next, otherCenters: rest }
    }
    case 'center':
      return { ...park, otherCenters: park.otherCenters.filter((c) => c !== target.corner) }
  }
}

/** The park can open: every building placed, the walk closed, the regulation met. */
export function asOpenPark(park: ParkState): OpenPark | null {
  if (openRefusals(park).length > 0) return null
  if (park.bunker === null || park.strongpoint === null) return null
  return { ...park, bunker: park.bunker, strongpoint: park.strongpoint }
}

// ---------------------------------------------------------------- sentences

const BUILDING_NAME: Readonly<Record<PlacedBuilding, string>> = {
  bunker: 'command center',
  strongpoint: 'strongpoint',
}

const COMMAND_NAME: Readonly<Record<BuilderCommandKind, string>> = {
  placeBuilding: 'place that building',
  occupy: 'move to another command center',
  placePen: 'build a pen',
  setTier: 'change a fence',
  extendWalk: 'lay the guest walk',
  trimWalk: 'take up the guest walk',
  orderStops: 'reorder the stops',
  placeView: 'place a viewing point',
  placeGlass: 'lay a glass tunnel',
  placeStation: 'place a security station',
  placeTunnel: 'dig a keeper tunnel',
  remove: 'remove that',
  presentDemo: 'present the demo',
  openPark: 'open the park',
}

const ROUND_NAME: Readonly<Record<BuildRound, string>> = {
  seed: 'in the seed round',
  seriesA: 'in Series A',
  bridge: 'in the bridge round',
  betweenDays: 'between operating days',
}

const MISSING_NAME: Readonly<Record<Extract<Refusal, { code: 'missing' }>['what'], string>> = {
  ...BUILDING_NAME,
  demoPen: 'demo pen',
  demoMoment: 'viewing point on the demo pen',
  walk: 'guest walk',
  view: 'viewing point',
}

const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`
const money = (m: number): string => `$${Number(m.toFixed(2))}M`
const xy = (cell: SiteCell): string => `(${cellX(cell)}, ${cellY(cell)})`
const oneDecimal = (n: number): string => `${Number(n.toFixed(1))}`

/** One plain sentence for a refusal, as the builder shows it. The regulation one quotes REGULATION.sentence. */
export function describeRefusal(refusal: Refusal): string {
  switch (refusal.code) {
    case 'notNow':
      return `You cannot ${COMMAND_NAME[refusal.command]} ${ROUND_NAME[refusal.round]}.`
    case 'outsideSite':
      return 'That does not fit on the site.'
    case 'onWater':
      return `Nothing can be built on water: ${plural(refusal.cells.length, 'cell')} would be.`
    case 'cutOffByWater':
      return 'Water cuts it off from the visitor center: nobody could walk out of it.'
    case 'occupied':
      return refusal.by === 'walk' ? 'The guest walk is already there.' : refusal.by === 'view' ? 'A viewing point is already there.' : `A ${refusal.by} is already there.`
    case 'penTouches':
      return refusal.what === 'water' ? 'A pen may not touch water.' : refusal.what === 'pen' ? 'A pen may not touch another pen.' : 'A pen may not touch a building.'
    case 'cannotAfford':
      return `That costs ${money(refusal.costM)} and you have ${money(refusal.cashM)}.`
    case 'notOnWalk':
      return `A viewing point must stand on the guest walk, and ${xy(refusal.cell)} is not on it.`
    case 'walkNotJoined':
      return `The guest walk must be joined up: ${xy(refusal.at)} does not touch the cell before it.`
    case 'walkNotClosed':
      return 'The guest walk must leave from the visitor center and come back to it.'
    case 'stopNotReached':
      return 'The guest walk does not reach a viewing point in the order you set.'
    case 'notAPermutation':
      return 'The new order must list every viewing point exactly once.'
    case 'cannotSeePen':
      return 'That pen is too far away to see from there.'
    case 'deckNotAtFence':
      return 'A feeding deck must stand at the fence.'
    case 'glassNotThroughPen':
      return 'A glass tunnel must run through one pen, fence to fence.'
    case 'notSouthEdge':
      return 'The visitor center must stand on the south edge of the site.'
    case 'strongpointTooCloseToBunker':
      return `The strongpoint must stand at least ${refusal.min} cells from the command center; it is ${oneDecimal(refusal.cells)}.`
    case 'strongpointTooFarFromWalk':
      return `The strongpoint must stand within ${refusal.max} cells of the guest walk; it is ${oneDecimal(refusal.cells)}.`
    case 'unknownPen':
      return 'There is no such pen.'
    case 'unknownView':
      return 'There is no such viewing point.'
    case 'alreadyPlaced':
      return `The ${BUILDING_NAME[refusal.building]} is already placed.`
    case 'notACenter':
      return 'There is no other command center there.'
    case 'notStarter':
      return `The demo pen needs a starter species, and the ${SPECIES[refusal.species].name} is not one.`
    case 'demoPenTaken':
      return 'The seed round pays for one demo pen.'
    case 'trimTooLong':
      return `The guest walk has ${plural(refusal.length, 'cell')}; you cannot take up ${refusal.count}.`
    case 'missing':
      return `You need a ${MISSING_NAME[refusal.what]} first.`
    case 'regulation':
      // Owner's wording, 2026-12-16 (O21, ruling R10): REGULATION.sentence is quoted as written.
      return `${REGULATION.sentence} ${plural(refusal.uncovered.length, 'cell')} of the guest walk ${refusal.uncovered.length === 1 ? 'is' : 'are'} out of reach.`
  }
}
