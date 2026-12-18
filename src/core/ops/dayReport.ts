/**
 * Unit `ops`. R68: every operations day ends with something that happened, in one line and one
 * number, tied to a cell. Nothing here is new to the rules; it says what they already computed and
 * kept quiet about: a breach and how the team answered it (r49 to r51), a pen whose breach roll
 * came close (r47), and otherwise the moment guests loved most that day and what the day took in
 * at the gate (r31, r32).
 */
import type { SiteCell } from '../../contract/ids.ts'
import type { DayReport } from '../../contract/operations.ts'
import type { FenceTier, OpenPark, RiskRecord, ViewKind } from '../../contract/park.ts'
import type { Seed } from '../../contract/ids.ts'
import { DAY_LINES, VIEW_PLACES } from '../data/advisor.ts'
import { FUNDING } from '../data/economy.ts'
import { DAY_REPORT, OPERATIONS } from '../data/operations.ts'
import { SPECIES } from '../data/species.ts'
import { penFacts } from '../park/facts.ts'
import { ratePark } from '../ratings/rate.ts'
import { breachPoints } from './chance.ts'
import { breachRoll } from './schedule.ts'

const PLACE: Readonly<Record<ViewKind, string>> = VIEW_PLACES

const fill = (line: string, words: Readonly<Record<string, string>>): string => line.replace(/\{(\w+)\}/g, (_, k: string) => words[k] ?? '')

/** R68's near-miss line for a pen behind a fence of `tier`, its animal named as `species`. */
export const nearMissLine = (species: string, tier: FenceTier): string => fill(DAY_LINES.nearMiss[tier], { species })

const speciesOf = (park: OpenPark, pen: number): string => {
  const p = park.pens.find((x) => x.id === pen)
  return p ? SPECIES[p.species].name.toLowerCase() : 'animal'
}

/**
 * The day's report, at its end. `day` is the day that just ended; the park's operations record
 * holds the breaches it resolved.
 */
export function dayReport(seed: Seed, park: OpenPark, risk: RiskRecord, day: number): DayReport {
  const events = (park.operations?.events ?? []).filter((e) => e.day === day)
  // A breach that hurt guests is the day's news, then one the team answered.
  const hurt = events.find((e) => e.incident !== null)
  if (hurt && hurt.incident !== null) {
    const view = park.views.find((v) => v.id === hurt.incident)
    const cell = view?.cells[0] ?? hurt.team
    return {
      day,
      kind: 'hurt',
      line: fill(DAY_LINES.hurt, { species: speciesOf(park, hurt.pen), place: view ? PLACE[view.kind] : 'walk' }),
      cell,
      moved: { label: 'IPO valuation', value: -100 * FUNDING.incidentValuationShare, unit: 'percent' },
    }
  }
  const caught = events[0]
  if (caught) {
    const pen = park.pens.find((p) => p.id === caught.pen)
    return {
      day,
      kind: 'caught',
      line: fill(DAY_LINES.caught, { species: speciesOf(park, caught.pen), n: String(Math.round(caught.pathCells / OPERATIONS.teamCellsPerSecond)) }),
      cell: pen ? penFacts(park, risk, pen).gate : caught.team,
      moved: { label: 'seconds to the gate', value: caught.pathCells / OPERATIONS.teamCellsPerSecond, unit: 'seconds' },
    }
  }
  // r47: the pen whose roll came nearest its chance without breaching, if near enough.
  let near: { pen: OpenPark['pens'][number]; points: number; ratio: number } | null = null
  for (const pen of park.pens) {
    const points = breachPoints(park, risk, pen.id).points
    const ratio = breachRoll(seed, day, pen.id) / (points / 100)
    if (ratio >= 1 && ratio < DAY_REPORT.nearMissFactor && (near === null || ratio < near.ratio)) near = { pen, points, ratio }
  }
  if (near) {
    return {
      day,
      kind: 'nearMiss',
      line: nearMissLine(SPECIES[near.pen.species].name.toLowerCase(), near.pen.tier),
      cell: penFacts(park, risk, near.pen).gate,
      moved: { label: 'breach chance a day', value: near.points, unit: 'percent' },
    }
  }
  // The moment guests loved, a different one each quiet day, best first; and the day's takings.
  const ratings = ratePark(park, risk)
  const loved = [...ratings.moments].sort((a, b) => b.thrill - a.thrill)
  const thrill = loved.reduce((sum, m) => sum + Math.max(0, m.thrill), 0)
  const moment = loved[(day - 1) % Math.max(1, loved.length)]
  const view = moment ? park.views.find((v) => v.id === moment.view) : undefined
  const cell: SiteCell = view?.cells[Math.floor(view.cells.length / 2)] ?? park.walk[0] ?? park.visitorCenter
  return {
    day,
    kind: 'loved',
    line: fill(DAY_LINES.loved, { species: moment ? SPECIES[moment.species].name.toLowerCase() : 'park', place: moment ? PLACE[moment.kind] : 'walk' }),
    cell,
    // r31, r32: the gate's takings a year, in the share this moment's thrill carries of the walk's, in
    // $M like every other sum on the screen (the builder's 03:10Z ask: "$41,589 of the day's takings"
    // beside a bar in $M; a day's share in $M rounds to $0.0M, so the figure is the year's).
    moved: { label: 'of the year’s takings', value: ratings.revenueM * (moment ? moment.thrill / Math.max(1e-9, thrill) : 1), unit: 'millions' },
  }
}
