/**
 * A day of the builder's new core: breakouts and their bills (04 3.10), the gate's takings, upkeep,
 * and the round's demand checked at the day's end, with the bridge on a missed deadline (04 5).
 */
import { ARMOURY, BRIDGE, BUILDING_SIDE, DAY, FB_BUILDING, FB_FENCE, FB_SPECIES, ROUNDS, STARS } from '../data/frontBack.ts'
import { createRng } from '../rng.ts'
import { buildingsOf, doorOf, draftOf, sideOf, squareGap, type FbPark } from './park.ts'
import { layLanesForStandingPens } from './actions.ts'
import { STAR_ROUND, readPark, teamSteps } from './rules.ts'

export interface Breakout {
  readonly pen: number
  /** Steps the answering team walked; DAY.unreachableSteps when none could reach. */
  readonly steps: number
  readonly billM: number
}

export interface DayReport {
  readonly day: number
  readonly guests: number
  /** Guests counted toward the demand (none while the Act is breached). */
  readonly counted: number
  readonly takingsM: number
  readonly upkeepM: number
  readonly breakouts: readonly Breakout[]
  /** What the day's end decided about the round. */
  readonly verdict: 'met' | 'running' | 'bridge' | 'missed'
}

/** The chance a pen breaks out today (04 3.4, 3.10, 6 s.4). */
export function breakoutChance(park: FbPark, penId: number, kept: boolean): number {
  const pen = park.pens.find((p) => p.id === penId)!
  const side = sideOf(pen.species)
  const watched = buildingsOf(park, 'control').some((b) => squareGap(b.corner, BUILDING_SIDE, pen.corner, side) <= DAY.controlWatchCells)
  return FB_SPECIES[pen.species].menace * FB_FENCE[pen.fence].risk
    * (park.round >= STAR_ROUND.kept && !kept ? STARS.unkeptRisk : 1)
    * (watched ? DAY.controlWatchRisk : 1)
}

/** The doors a team answers a pen's breakout from: stations, or before there are any the lab; armouries for a large predator (s.11). */
function teamDoors(park: FbPark, large: boolean): number[] {
  const stations = buildingsOf(park, 'station')
  if (large) return stations.filter((s) => s.armoury).map(doorOf)
  if (stations.length) return stations.map(doorOf)
  return buildingsOf(park, 'lab').map(doorOf)
}

/** Runs the day after the build phase. Breakouts draw from the map seed, the day and the pen, so every player meets the same dice. */
export function runDay(park: FbPark): { park: FbPark; report: DayReport } {
  const reading = readPark(park)
  const draft = draftOf(park)
  const day = park.day + 1
  const breakouts: Breakout[] = []
  for (const r of reading.pens) {
    const roll = createRng(park.mapSeed).fork(`day:${day}:pen:${r.pen.id}`).next()
    if (roll >= breakoutChance(park, r.pen.id, r.kept)) continue
    const s = teamSteps(park, teamDoors(park, FB_SPECIES[r.pen.species].large), r.pen)
    const steps = s < 0 ? DAY.unreachableSteps : s
    breakouts.push({ pen: r.pen.id, steps, billM: Math.min(DAY.billMaxM, DAY.billBaseM + DAY.billPerStepM * steps) })
  }
  // A breach of the Act keeps the round from being met; the gate still takes money (ruling C2).
  const takingsM = reading.guests * DAY.ticketM
  let upkeepM = 0
  for (const b of park.buildings) upkeepM += FB_BUILDING[b.kind].upkeepM + (b.armoury ? ARMOURY.upkeepM : 0)
  draft.cashM += takingsM - upkeepM - breakouts.reduce((n, b) => n + b.billM, 0)
  draft.day = day
  const target = ROUNDS[park.round]!
  const met = reading.counted >= target.guests
  let verdict: DayReport['verdict'] = 'running'
  let next: FbPark = draft
  if (met || day >= park.deadline) {
    if (met || park.bridged) {
      verdict = met ? 'met' : 'missed'
      draft.record.push({ round: park.round, firstDeadline: met && !park.bridged, met, day, guests: reading.counted })
      next = openNextRound(draft, met ? park.grantShare : BRIDGE.secondMissGrantShare)
    } else {
      verdict = 'bridge'
      draft.bridged = true
      draft.deadline = park.deadline + BRIDGE.days
      draft.cashM += BRIDGE.loanM
      draft.grantShare = park.grantShare * BRIDGE.nextGrantShare
    }
  }
  return { park: next, report: { day, guests: reading.guests, counted: reading.counted, takingsM, upkeepM, breakouts, verdict } }
}

/** Opens the next round, or ends the build after the IPO. */
function openNextRound(park: FbPark, grantShare: number): FbPark {
  const round = park.round + 1
  const spec = ROUNDS[round]
  if (!spec) return { ...park, over: true }
  const opened: FbPark = {
    ...park,
    round,
    cashM: park.cashM + spec.grantM * grantShare,
    deadline: park.day + spec.days,
    bridged: false,
    grantShare: 1,
  }
  return round === STAR_ROUND.kept ? layLanesForStandingPens(opened) : opened
}
