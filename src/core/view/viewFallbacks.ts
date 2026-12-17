/**
 * Test support for unit `park-screens`: while the park, ratings, ops and shell units are still
 * stubs, `orFallback` runs the real function and, only when it throws NotImplemented, a small
 * stand-in. Once a unit lands its real function runs and the stand-in is dead code. Tests only.
 */
import type { BuildRound, BuilderCommand, CommandCheck, Refusal, RegulationOverlay } from '../../contract/builder.ts'
import type { PenId, SiteCell } from '../../contract/ids.ts'
import type { OpenPark, ParkState, RiskRecord, Rounds } from '../../contract/park.ts'
import type { Gate, GateReport, Ratings } from '../../contract/ratings.ts'
import { FUNDING } from '../data/economy.ts'
import { REGULATION } from '../data/regulation.ts'
import { networkRoute, gapBetween } from '../park/facts.ts'
import { penCells } from '../park/footprint.ts'
import { isNotImplemented } from '../todo.ts'

export function orFallback<A extends unknown[], R>(real: (...args: A) => R, fallback: (...args: A) => R): (...args: A) => R {
  return (...args) => {
    try {
      return real(...args)
    } catch (error) {
      if (isNotImplemented(error)) return fallback(...args)
      throw error
    }
  }
}

/** Refuses a pen that touches another pen (r9); accepts everything else for nothing. */
export function checkCommand(park: ParkState, _risk: RiskRecord, command: BuilderCommand, _round: BuildRound): CommandCheck {
  if (command.kind === 'placePen') {
    const cells = penCells(command)
    const touching = park.pens.filter((p) => gapBetween(cells, penCells(p)) <= 1)
    if (touching.length > 0) return { ok: false, refusals: [{ code: 'penTouches', cells, what: 'pen' }] }
  }
  return { ok: true, costM: 0, riskPoints: 0 }
}

export const describeRefusal = (refusal: Refusal): string => `Refused: ${refusal.code}.`

export const regulationOverlay = (_park: ParkState): RegulationOverlay => ({ cells: [], uncovered: [], sentence: REGULATION.sentence })

export function ratePark(park: ParkState, _risk: RiskRecord): Ratings {
  const moments = park.stops.flatMap((id, order) => {
    const view = park.views.find((v) => v.id === id)
    const pen = view && park.pens.find((p) => p.id === view.pen)
    if (!view || !pen) return []
    const last = order === park.stops.length - 1
    return [{ view: id, kind: view.kind, pen: pen.id, species: pen.species, order, gap: 'fence' as const, reveal: false, finale: last, novelty: 1, thrill: order + 1, fear: 1, thrillFactors: [], fearFactors: [] }]
  })
  return {
    moments,
    lulls: [],
    thrill: moments.length,
    fear: 1,
    fearBand: 'tooTame',
    fearFit: 1,
    guestQuote: '',
    appeal: 0,
    capacity: 0,
    guestsPerDay: 0,
    ticketDollars: 0,
    revenueM: 0,
    operatingCostM: 0,
    profitM: 0,
    headline: null,
    multiple: 0,
    valuationM: 0,
    breakdown: [],
  }
}

export const gateReport = (_park: ParkState, _risk: RiskRecord, gate: Gate): GateReport => ({
  gate,
  targetM: FUNDING.ipoGateM,
  valuationM: 0,
  reached: false,
  gaps: [
    { lever: 'fear', worthM: 0, sentence: '' },
    { lever: 'cash', worthM: 0, sentence: '' },
  ],
})

export const teamRoute = (park: OpenPark, station: SiteCell, pen: PenId): SiteCell[] | null => {
  const p = park.pens.find((q) => q.id === pen)
  return p ? networkRoute(park, [station], penCells(p)) : null
}
export const hurtChance = (_park: OpenPark, _pen: PenId, pathCells: number, rounds: Rounds): number => (rounds === 'stun' ? 0.015 : 0.01) * pathCells
export const drill = (_park: OpenPark, _risk: RiskRecord) => ({ cells: 0, lossShare: 0 })
export const isBoltHole = (_park: OpenPark): boolean => false
export const soundsFor = (): [] => []
