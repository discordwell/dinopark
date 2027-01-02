/**
 * Unit `ratings`. Funding (r7, r40, r51, r52, r57 to r60): demo day, the gates and their two
 * largest gaps, the drill, the IPO valuation.
 */
import type { DemoDayResult, OperationsAct } from '../../contract/game.ts'
import type { PenId, SiteCell } from '../../contract/ids.ts'
import type { OpenPark, OperationsEvent, ParkState, RiskRecord } from '../../contract/park.ts'
import type { BreakdownLine, Gate, GapToGate, GateReport, IpoValuation } from '../../contract/ratings.ts'
import { BOARD, CITE, FUNDING, MISS_WHY, MONEY } from '../data/economy.ts'
import { PARTS, VIEWS } from '../data/parts.ts'
import { PLACEMENT } from '../data/regulation.ts'
import { SEAT } from '../data/risk.ts'
import { SPECIES } from '../data/species.ts'
import { networkCells, watchedPens } from '../park/facts.ts'
import { buildingCells, cashOf, neighbours, penCells, straightCells } from '../park/footprint.ts'
import { cellX, cellY } from '../ids.ts'
import { demoMoment } from './moments.ts'
import { nextAnimal } from './advice.ts'
import { headlinePen, ratePark, rateWith, type RateOptions } from './rate.ts'

const seriesAFor = (thrill: number): number => MONEY.seriesABaseM + MONEY.seriesAPerThrillM * thrill

/** r7: the demo moment's thrill against MONEY.demoGateThrill, and the Series A it pays. */
export function demoDay(park: ParkState, risk: RiskRecord): DemoDayResult {
  const demoThrill = demoMoment(park, risk)?.thrill ?? 0
  const passed = demoThrill >= MONEY.demoGateThrill
  return { demoThrill, gate: MONEY.demoGateThrill, passed, seriesAM: passed ? seriesAFor(demoThrill) : 0 }
}

/** R75: what Series B pays after the opening days: `profitYears` of what the park earns a year, never less than nothing. */
export const seriesBFor = (park: ParkState, risk: RiskRecord): number => Math.max(0, FUNDING.seriesB.profitYears * ratePark(park, risk).profitM)

/** R75: day `FUNDING.seriesB.afterDay` of the first six has just ended and the round is not paid yet. */
export function seriesBDue(act: OperationsAct): boolean {
  const { ops, park } = act
  return ops.phase.phase === 'betweenDays' && ops.day === FUNDING.seriesB.afterDay && (park.operations?.bridgeRounds ?? 0) === 0 && !park.rounds.some((r) => r.kind === 'seriesB')
}

/** R75: Series B was paid at the end of today and the next day has not started: the money is the player's to rebuild with. */
export function seriesBToSpend(act: OperationsAct): boolean {
  return act.ops.phase.phase === 'betweenDays' && act.ops.day === FUNDING.seriesB.afterDay && act.park.rounds.some((r) => r.kind === 'seriesB')
}

/** r40: a bunker at least PLACEMENT.boltHoleCells in a straight line from every pen. */
export function isBoltHole(park: OpenPark): boolean {
  const bunker = buildingCells('bunker', park.bunker)
  return park.pens.every((pen) => penCells(pen).every((p) => bunker.every((b) => straightCells(b, p) >= PLACEMENT.boltHoleCells)))
}

/**
 * r57: the drill's path from the bunker to the headline's pen along walk and roads, and its loss.
 * Stations do not stop it (roads run through them). The path ends at the first network cell that
 * touches the pen or stands in it; a pen no network cell touches is reached across the ground from
 * the network cell that leaves the fewest cells.
 */
export function drill(park: OpenPark, _risk: RiskRecord): { readonly cells: number; readonly lossShare: number } {
  const head = headlinePen(park)
  if (head === null) return { cells: 0, lossShare: 0 }
  const from = buildingCells('bunker', park.bunker)
  const net = networkCells(park)
  for (const c of [...park.stations, ...from]) net.add(c)
  const dist = new Map<SiteCell, number>(from.map((c) => [c, 0]))
  const queue = [...from]
  while (queue.length > 0) {
    const cell = queue.shift() as SiteCell
    for (const n of neighbours(cell)) {
      if (!net.has(n) || dist.has(n)) continue
      dist.set(n, (dist.get(cell) as number) + 1)
      queue.push(n)
    }
  }
  const pen = penCells(head)
  const inPen = new Set(pen)
  // Steps across the ground from a cell to one that touches the pen.
  const offNetwork = (c: SiteCell): number =>
    inPen.has(c) ? 0 : Math.min(...pen.map((p) => Math.abs(cellX(p) - cellX(c)) + Math.abs(cellY(p) - cellY(c)))) - 1
  let cells = Infinity
  for (const [c, d] of dist) cells = Math.min(cells, d + offNetwork(c))
  if (!Number.isFinite(cells)) cells = 0
  return { cells, lossShare: drillLoss(cells) }
}

const drillLoss = (cells: number): number => Math.min(FUNDING.drillMaxShare, FUNDING.drillPerCellShare * Math.max(0, cells - FUNDING.drillFreeCells))

// Adding 0 turns -0 (a negated zero: no kills, no drill loss) into 0, which JSON keeps; JSON reads -0 back as 0.
const json0 = (x: number): number => x + 0
const line = (label: string, value: number, unit: BreakdownLine['unit'], factors: BreakdownLine['factors'] = []): BreakdownLine => ({
  label,
  value: json0(value),
  unit,
  factors: factors.map((f) => ({ ...f, value: json0(f.value) })),
})

/**
 * The IPO valuation, with what one more million is worth in it: of rating valuation
 * (`perRatingM`), after operations (`perAfterOperationsM`) and of the drill's loss (`perDrillM`).
 */
/** R39: the command center the player occupies watches the headline's pen (r34). */
export function seatSeesHeadline(park: ParkState): boolean {
  const head = headlinePen(park)
  return head !== null && watchedPens(park).some((p) => p.id === head.id)
}

function ipoOf(park: OpenPark, risk: RiskRecord): IpoValuation & { readonly perRatingM: number; readonly perAfterOperationsM: number; readonly perDrillM: number } {
  const ratingM = ratePark(park, risk).valuationM
  // r8: unspent money counts at face value, at the bell too. The week's shares, the drill and the
  // seat are of the park itself; a round's money moves the value by exactly its amount (R93: the
  // builder saw Series B's $35.6M move the value by $31.4M when they scaled the cash as well).
  const cashM = cashAtFaceM(park)
  const parkM = ratingM - cashM
  const events = park.operations?.events ?? []
  // R86: a keeper a stun gets hurt makes the papers as guests hurt do: each is an incident (r51).
  const incidents = events.reduce((n, e) => n + (e.incident !== null ? 1 : 0) + (e.injured !== null ? 1 : 0), 0)
  const incidentsM = 0 - FUNDING.incidentValuationShare * incidents * parkM
  const kills = events.filter((e) => e.rounds === 'lethal')
  const pricesM = kills.reduce((sum, e) => {
    const pen = park.pens.find((p) => p.id === e.pen)
    return sum + (pen ? SPECIES[pen.species].builder.priceM * FUNDING.killAnimalPriceShare : 0)
  }, 0)
  const killsM = 0 - (FUNDING.killValuationShare * kills.length * parkM + pricesM)
  const afterOperationsM = ratingM + incidentsM + killsM
  const parkAfterM = afterOperationsM - cashM
  const d = drill(park, risk)
  const drillLossM = parkAfterM * d.lossShare
  const seen = seatSeesHeadline(park)
  const ride = seen ? SEAT.valuationShare : 0
  const seatM = (parkAfterM - drillLossM) * ride
  // R69: the IPO valuation is never below its cash, however many incidents and kills the park carries.
  const totalM = cashM + Math.max(0, parkAfterM - drillLossM + seatM)
  const perDrillM = 1 + ride
  const perAfterOperationsM = (1 - d.lossShare) * perDrillM
  const perRatingM = (1 - FUNDING.incidentValuationShare * incidents - FUNDING.killValuationShare * kills.length) * perAfterOperationsM
  const lines: BreakdownLine[] = [
    line('Valuation from the ratings', ratingM, 'millions'),
    line(`${incidents} incidents`, incidentsM, 'millions', [{ label: 'each', op: 'times', value: -FUNDING.incidentValuationShare, rule: CITE.incident }]),
    line(`${kills.length} kills`, killsM, 'millions', [
      { label: 'share of valuation each', op: 'times', value: -FUNDING.killValuationShare, rule: CITE.kill },
      { label: "half the animals' prices", op: 'plus', value: -pricesM, rule: CITE.kill },
    ]),
    line('After operations', afterOperationsM, 'millions'),
    line(`Drill: ${d.cells} cells`, -drillLossM, 'millions', [{ label: 'share lost', op: 'times', value: -d.lossShare, rule: CITE.drill }]),
    line(seen ? 'Run from beside the headline' : 'Run from afar', seatM, 'millions', [{ label: 'share added', op: 'times', value: ride, rule: CITE.seat }]),
    line('IPO valuation', totalM, 'millions'),
  ]
  return { ratingM, incidentsM, killsM, afterOperationsM, drillCells: d.cells, drillLossM, seatM, totalM, lines, perRatingM, perAfterOperationsM, perDrillM }
}

/** r8: the park's unspent money as it counts toward any valuation, the bell's included: at face value. */
const cashAtFaceM = (park: ParkState): number => cashOf(park) * MONEY.cashToValuation

/**
 * What the bell would make of a rating valuation of `valuationM` for this park, before the week's
 * events: its cash at face value, the rest through the drill and the seat (`ipoShare`). The hand
 * measures a part it does not own yet this way (R76).
 */
export const atTheBellM = (park: ParkState, risk: RiskRecord, valuationM: number): number => cashAtFaceM(park) + (valuationM - cashAtFaceM(park)) * ipoShare(park, risk)

/**
 * R86: what one more incident and one more kill of `pen`'s animal take off the IPO valuation as the
 * park stands (r51, r52), in the value the screens show. A siren's buttons cost these: a team that
 * comes too late hurts guests (an incident), lethal rounds kill the animal.
 */
export function sirenCostsM(park: OpenPark, risk: RiskRecord, pen: PenId): { readonly incidentM: number; readonly killM: number } {
  const animal = park.pens.find((p) => p.id === pen)
  return sirenCostBasis(park, risk)(animal ? SPECIES[animal.species].builder.priceM : 0)
}

/**
 * R86, R94: what an incident and the kill of an animal of `priceM` take off the value, from one
 * valuation of the park (an open park's IPO valuation, or the rating while it is being built).
 */
export function sirenCostBasis(park: ParkState, risk: RiskRecord): (priceM: number) => { readonly incidentM: number; readonly killM: number } {
  const ipo = isOpen(park) ? ipoOf(park, risk) : null
  // r51, r52: an incident and a kill take their shares of the park itself; its cash counts at face value (r8).
  const parkM = Math.max(0, (ipo?.ratingM ?? ratePark(park, risk).valuationM) - cashAtFaceM(park))
  const per = ipo?.perAfterOperationsM ?? 1
  return (priceM) => ({
    incidentM: FUNDING.incidentValuationShare * parkM * per,
    killM: (FUNDING.killValuationShare * parkM + priceM * FUNDING.killAnimalPriceShare) * per,
  })
}

/** R93: one move of the value during the opening week and what made it, in VALUE_CAUSES' words. */
export interface WeekMove {
  readonly day: number
  readonly deltaM: number
  readonly cause: 'seriesB' | 'guestsHurt' | 'keeperHurt' | 'animalShot'
}

/**
 * R93: every move of the value the console shows during the week, in order, each with its cause: a
 * breach that hurt guests, a keeper a stun hurt, an animal shot (r51, r52, R86), and Series B's money,
 * which is the round's amount (r8: cash counts at face value, so the value moves by exactly what the
 * board paid). Each cost is measured on the park as it stands, one cost at a time, so
 * the moves add up to what the week has done to the value. What a rebuild does is the player's own
 * click, shown in the hand before it is made.
 */
export function weekMoves(park: OpenPark, risk: RiskRecord): readonly WeekMove[] {
  const events = park.operations?.events ?? []
  const seriesB = park.rounds.find((r) => r.kind === 'seriesB')
  const withoutB = park.rounds.filter((r) => r.kind !== 'seriesB')
  const quiet = (e: OperationsEvent): OperationsEvent => ({ ...e, incident: null, injured: null, rounds: 'stun' })
  const valueWith = (record: readonly OperationsEvent[], paid: boolean): number =>
    ipoOf({ ...park, rounds: paid ? park.rounds : withoutB, operations: { ...(park.operations ?? { bridgeRounds: 0 }), events: record } }, risk).totalM
  const out: WeekMove[] = []
  const record: OperationsEvent[] = []
  let paid = false
  const pay = (): void => {
    if (!seriesB || paid) return
    // r8: the round's money at face value, the one number the board's card and the value both show.
    out.push({ day: FUNDING.seriesB.afterDay, deltaM: seriesB.amountM * MONEY.cashToValuation, cause: 'seriesB' })
    paid = true
  }
  for (const e of events) {
    if (e.day > FUNDING.seriesB.afterDay) pay()
    const steps: [WeekMove['cause'], Partial<OperationsEvent>][] = []
    if (e.incident !== null) steps.push(['guestsHurt', { incident: e.incident }])
    if (e.injured !== null) steps.push(['keeperHurt', { injured: e.injured }])
    if (e.rounds === 'lethal') steps.push(['animalShot', { rounds: 'lethal' }])
    record.push(quiet(e))
    for (const [cause, change] of steps) {
      const before = valueWith(record, paid)
      record[record.length - 1] = { ...(record[record.length - 1] as OperationsEvent), ...change }
      out.push({ day: e.day, deltaM: valueWith(record, paid) - before, cause })
    }
  }
  pay()
  return out
}

/** r51, r52, r57, r58: the rating less incidents and kills, less the drill, plus the seat by the headline (R39). */
export function ipoValuation(park: OpenPark, risk: RiskRecord): IpoValuation {
  const { perRatingM: _r, perAfterOperationsM: _a, perDrillM: _d, ...valuation } = ipoOf(park, risk)
  return valuation
}

const isOpen = (park: ParkState): park is OpenPark =>
  park.visitorCenter !== null && park.lab !== null && park.bunker !== null && park.strongpoint !== null

const NO_GAP: GapToGate = { lever: 'cash', worthM: 0, sentence: BOARD.cash }

const twoLargest = (levers: readonly GapToGate[]): readonly [GapToGate, GapToGate] => {
  const [a = NO_GAP, b = NO_GAP] = [...levers].sort((x, y) => y.worthM - x.worthM)
  return [a, b]
}

/** Where the valuation stands against a gate, and the two levers worth the most toward it, in dollars (r59). */
export function gateReport(park: ParkState, risk: RiskRecord, gate: Gate): GateReport {
  if (gate === 'seriesA') {
    // r7: the Series A gate is the demo thrill; in dollars, the least round that passes it.
    const demo = demoDay(park, risk)
    const atFence = demoMoment(park, risk, { outsideGap: 'fence' })?.thrill ?? 0
    const proximity: GapToGate = { lever: 'proximity', worthM: Math.max(0, seriesAFor(atFence) - seriesAFor(demo.demoThrill)), sentence: BOARD.proximity }
    return { gate, targetM: seriesAFor(MONEY.demoGateThrill), valuationM: seriesAFor(demo.demoThrill), reached: demo.passed, gaps: twoLargest([proximity]) }
  }
  const targetM = gate === 'ipo' ? FUNDING.ipoGateM : FUNDING.containLineM
  const rating = ratePark(park, risk)
  const ipo = isOpen(park) && park.operations !== null ? ipoOf(park, risk) : null
  const valuationM = ipo?.totalM ?? rating.valuationM
  const perRatingM = ipo?.perRatingM ?? 1
  // What the park would gain goes through the week's shares, the drill and the seat; the money it costs at face value (r8).
  const worth = (options: RateOptions, costM = 0): number => Math.max(0, (rateWith(park, risk, options).valuationM - rating.valuationM) * perRatingM - costM)
  const levers: GapToGate[] = [
    { lever: 'fear', worthM: worth({ fearFit: 1 }), sentence: BOARD.fear[rating.fearBand] },
    { lever: 'proximity', worthM: worth({ outsideGap: 'fence' }), sentence: BOARD.proximity },
    { lever: 'finale', worthM: worth({ finale: 'best' }), sentence: BOARD.finale },
    { lever: 'lull', worthM: worth({ noLulls: true }), sentence: BOARD.lull },
    { lever: 'headline', worthM: worth({ headlineGap: 'fence' }), sentence: BOARD.headline },
    { lever: 'capacity', worthM: worth({ extraCapacity: VIEWS.platform.capacity }, platformCostM()), sentence: BOARD.capacity },
  ]
  // R67: another animal, the lever that closes a large gap, named; the bridge round's money counts toward it.
  const animal = nextAnimal(park, risk, null, gate === 'ipo' ? FUNDING.bridgeRoundM : 0)
  if (animal !== null && animal.move.kind === 'animal') {
    levers.push({ lever: 'animal', worthM: (animal.worthM + animal.costM) * perRatingM - animal.costM, sentence: BOARD.animal.replace('{species}', SPECIES[animal.move.species].name.toLowerCase()) })
  }
  if (ipo !== null) {
    levers.push({ lever: 'incidents', worthM: -ipo.incidentsM * ipo.perAfterOperationsM, sentence: BOARD.incidents })
    levers.push({ lever: 'drill', worthM: ipo.drillLossM * ipo.perDrillM, sentence: BOARD.drill })
  }
  return { gate, targetM, valuationM, reached: valuationM >= targetM, gaps: twoLargest(levers) }
}

const platformCostM = (): number => (PARTS.platform.cost.per === 'each' ? PARTS.platform.cost.costM : 0)

const millions = (m: number): string => (Math.abs(m) >= 1000 ? `$${(m / 1000).toFixed(2)}B` : `$${Math.round(m)}M`)
const fill = (line: string, words: Readonly<Record<string, string>>): string => line.replace(/\{(\w+)\}/g, (_, k: string) => words[k] ?? '')

/**
 * R69: why an open park's valuation falls short of `targetM`, in the park's own terms (MISS_WHY);
 * null when it does not.
 */
export function missWhy(park: OpenPark, risk: RiskRecord, targetM: number): string | null {
  const ipo = ipoOf(park, risk)
  if (ipo.totalM >= targetM) return null
  const rating = ratePark(park, risk)
  const guests = String(Math.round(rating.guestsPerDay))
  if (rating.profitM <= 0) return fill(MISS_WHY.noProfit, { loss: millions(-rating.profitM), guests, ticket: `$${Math.round(rating.ticketDollars)}` })
  const lostM = ipo.ratingM - ipo.totalM
  if (ipo.ratingM >= targetM && lostM > 0) return fill(MISS_WHY.operations, { lost: millions(lostM) })
  const headline = rating.headline !== null && rating.headline.closeness > 0 ? fill(MISS_WHY.headline, { species: SPECIES[rating.headline.species].name.toLowerCase() }) : ''
  return fill(MISS_WHY.earns, { profit: millions(rating.profitM), guests, multiple: rating.multiple.toFixed(1), headline, gap: millions(targetM - ipo.totalM) })
}

/**
 * What the IPO would value the park at now, as the bell computes it: the rating, less what
 * operations have done, less the drill, plus the seat by the headline. The drill and the seat are
 * known from the moment the park could open, so the builder's gauge counts them too: it counted
 * them only once the park had run, and a third stranger saw $410M in the builder fall to $353M at
 * the first click of "Open the park" (R76; notes/play/first-timer, "The third play").
 */
export const ipoValueM = (park: ParkState, risk: RiskRecord): number => (isOpen(park) ? ipoOf(park, risk).totalM : ratePark(park, risk).valuationM)

/** What the bell makes of each dollar of rating before any operations: the drill's loss and the seat's share (1 until the park could open). */
export const ipoShare = (park: ParkState, risk: RiskRecord): number => (isOpen(park) ? ipoOf({ ...park, operations: null }, risk).perAfterOperationsM : 1)
