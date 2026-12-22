/**
 * A day of the builder's new core: breakouts and their bills (04 3.10), the gate's takings, upkeep,
 * and the round's demand checked at the day's end, with the bridge on a missed deadline (04 5).
 */
import { ARMOURY, BRIDGE, BUILDING_SIDE, DAY, FB_BUILDING, FB_FENCE, FB_SPECIES, ICE_AGE, NEAR_MISS, ROUNDS, STARS } from '../data/frontBack.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { createRng } from '../rng.ts'
import { buildingsOf, doorOf, draftOf, maxXOf, sideOf, squareGap, type FbBuilding, type FbPark, type FbPen } from './park.ts'
import { attackOn, land, landsOn, nightAhead, projectOf } from './iceAge.ts'
import { parkOpen } from './morning.ts'
import { layLanesForStandingPens } from './actions.ts'
import { STAR_ROUND, mendTurns, readPark, teamSteps } from './rules.ts'
import { breakoutSeed, outcomeOf, playBreakout, type TimedOrder } from '../desk/breakout.ts'
import { afterEscape, type EscapeResult } from '../control/result.ts'

/** R118 (2): the rounds a team carries to a breakout. */
export type Rounds = 'stun' | 'lethal'

/** One way to answer a siren: a team from a door, with rounds, and what it will cost (04 3.10). */
export interface Answer {
  /** The building the team leaves from; -1 when no team can reach the pen. */
  readonly team: number
  readonly rounds: Rounds
  /** Steps the team walks; DAY.unreachableSteps when none could reach. */
  readonly steps: number
  readonly billM: number
}

/** A breakout by day: the model stops here for an answer (R118 (2)). */
export interface Siren {
  readonly pen: number
  /** Every answer the player can give, cheapest first. */
  readonly answers: readonly Answer[]
}

export interface Breakout {
  readonly pen: number
  readonly team: number
  readonly rounds: Rounds
  readonly steps: number
  readonly billM: number
}

/**
 * A siren answered on the response screen (the test page's `?desk=1`; docs/design/09 section 7): the orders given
 * there, which the core plays again (src/core/desk/breakout.ts) for the breakout's bill and record.
 */
export interface Response {
  readonly kind: 'response'
  readonly orders: readonly TimedOrder[]
}

/** A small escape played on the control screen (the test page's `?desk=2`; R250): what it came to. The day keeps this, never the orders. */
export interface EscapeAnswer {
  readonly kind: 'escape'
  readonly result: EscapeResult
}

/** How a player answers a siren. The screen asks the person; the scripted players answer by policy. */
export type AnswerPolicy = (park: FbPark, siren: Siren) => Answer | Response | EscapeAnswer

/** The scripted players' standing order: the cheapest answer. */
export const cheapestAnswer: AnswerPolicy = (_park, siren) => siren.answers[0]!

export interface DayReport {
  readonly day: number
  readonly guests: number
  /** Guests counted toward the demand (none while the Act is breached). */
  readonly counted: number
  readonly takingsM: number
  readonly upkeepM: number
  readonly breakouts: readonly Breakout[]
  /** What the day's end decided about the round; always 'running' in the open park, where no number is asked (R138 (1)). */
  readonly verdict: 'met' | 'running' | 'bridge' | 'missed'
  /**
   * The deadline fell short by under NEAR_MISS.share (R127 (1)): the round runs one day late, with the
   * bridge's early columns, and is met at that day's end for NEAR_MISS.feeM. The verdict is 'running'.
   */
  readonly late: boolean
  /** R136 (1): the broken pens the keeper yards mended at this day's end, by id (the order of `park.broken`). */
  readonly mended: readonly number[]
  /** R138 (2): the mammoths landed at this day's end. */
  readonly landed: boolean
  /**
   * R127 (1) as its two stamps say it: on the deadline that runs a day late, and on the day late's end
   * when the round is met for the fee; null on every other day. A near miss passes by rule, short or not.
   */
  readonly nearMiss: NearMiss | null
}

/** A near miss, in the numbers a stamp can say: what was counted against what was asked, the fee, and the columns the day late opens. */
export interface NearMiss {
  readonly counted: number
  readonly demand: number
  readonly feeM: number
  /** Columns of the next parcel the day late opens: BRIDGE.columns, or fewer where the parcel already reaches the site's edge (none in the IPO). */
  readonly columns: number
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

/** The buildings a team answers a pen's breakout from: stations, or before there are any the lab; armouries for a large predator (s.11). */
function teamsFor(park: FbPark, large: boolean): FbBuilding[] {
  const stations = buildingsOf(park, 'station')
  if (large) return stations.filter((s) => s.armoury)
  if (stations.length) return stations
  return buildingsOf(park, 'lab')
}

function billOf(steps: number, rounds: Rounds, species: SpeciesId): number {
  const walk = DAY.billPerStepM * steps * (rounds === 'stun' ? DAY.stunStepShare : 1)
  const replace = rounds === 'lethal' ? FB_SPECIES[species].priceM * DAY.lethalReplaceShare : 0
  return Math.min(DAY.billMaxM, DAY.billBaseM + walk) + replace
}

/** The answers a pen's breakout can be given, cheapest first. */
export function answersFor(park: FbPark, pen: FbPen): Answer[] {
  const answers: Answer[] = []
  for (const b of teamsFor(park, FB_SPECIES[pen.species].large)) {
    const s = teamSteps(park, [doorOf(b)], pen)
    if (s < 0) continue
    for (const rounds of ['stun', 'lethal'] as const) answers.push({ team: b.id, rounds, steps: s, billM: billOf(s, rounds, pen.species) })
  }
  if (!answers.length) {
    for (const rounds of ['stun', 'lethal'] as const) {
      answers.push({ team: -1, rounds, steps: DAY.unreachableSteps, billM: billOf(DAY.unreachableSteps, rounds, pen.species) })
    }
  }
  return answers.sort((a, b) => a.billM - b.billM || a.steps - b.steps)
}

/**
 * The day's breakouts, each with the answers it can be given. Breakouts draw from the map seed, the
 * day and the pen, so every player meets the same dice. Rule added to 04 (builder, 08:58Z, as the old
 * r48): the first day of DAY.firstSirenRound always sounds one siren when no die did, at the pen most
 * likely to break out, so every player meets the siren and its answers before the cut.
 */
export function sirensOf(park: FbPark): Siren[] {
  const day = park.day + 1
  const pens = readPark(park).pens
  const out: Siren[] = []
  for (const r of pens) {
    const roll = createRng(park.mapSeed).fork(`day:${day}:pen:${r.pen.id}`).next()
    if (roll >= breakoutChance(park, r.pen.id, r.kept)) continue
    out.push({ pen: r.pen.id, answers: answersFor(park, r.pen) })
  }
  const firstDay = !park.bridged && !park.late && day === park.deadline - ROUNDS[park.round]!.days + 1
  if (!out.length && pens.length && park.round === DAY.firstSirenRound && firstDay) {
    let top = pens[0]!, topChance = -1
    for (const r of pens) {
      const c = breakoutChance(park, r.pen.id, r.kept)
      if (c > topChance) { top = r; topChance = c }
    }
    out.push({ pen: top.pen.id, answers: answersFor(park, top.pen) })
  }
  return out
}

/** The siren a day sounds when it must sound one (`?desk=2`): at the pen most likely to break out. */
export function sureSiren(park: FbPark): Siren | null {
  const pens = readPark(park).pens
  let top: (typeof pens)[number] | null = null, most = -1
  for (const r of pens) {
    const c = breakoutChance(park, r.pen.id, r.kept)
    if (c > most) { top = r; most = c }
  }
  return top && { pen: top.pen.id, answers: answersFor(park, top.pen) }
}

/**
 * Runs the day after the build phase, stopping at each siren for `answer` (R118 (2)). `escapes`: small escapes the day had
 * beside those its dice sounded, as the control screen left them.
 */
export function runDay(park: FbPark, answer: AnswerPolicy = cheapestAnswer, escapes: readonly EscapeResult[] = []): { park: FbPark; report: DayReport } {
  if (nightAhead(park) || (park.over && !parkOpen(park))) throw new Error('no day runs while the night is ahead, nor after a bell no night has followed (morningAfter first)')
  const reading = readPark(park)
  const draft = draftOf(park)
  const day = park.day + 1
  const breakouts: Breakout[] = []
  const played: EscapeResult[] = []
  const answered = (r: EscapeResult): void => {
    played.push(r)
    breakouts.push({ pen: r.pen, team: r.team, rounds: r.rounds, steps: 0, billM: r.billM })
  }
  for (const siren of sirensOf(park)) {
    const a = answer(park, siren)
    if ('kind' in a && a.kind === 'escape') {
      answered(a.result)
      continue
    }
    if ('kind' in a) {
      const o = outcomeOf(playBreakout(park, siren.pen, breakoutSeed(park, siren.pen), a.orders))
      breakouts.push({ pen: siren.pen, team: o.team, rounds: o.rounds, steps: 0, billM: o.billM })
      continue
    }
    if (!siren.answers.includes(a)) throw new Error('an answer must be one of the siren\'s answers')
    breakouts.push({ pen: siren.pen, team: a.team, rounds: a.rounds, steps: a.steps, billM: a.billM })
  }
  escapes.forEach(answered)
  // A breach of the Act keeps the round from being met; the gate still takes money (ruling C2).
  const takingsM = reading.guests * DAY.ticketM
  let upkeepM = 0
  for (const b of park.buildings) upkeepM += FB_BUILDING[b.kind].upkeepM + (b.armoury ? ARMOURY.upkeepM : 0)
  draft.cashM += takingsM - upkeepM - breakouts.reduce((n, b) => n + b.billM, 0)
  draft.day = day
  for (const b of breakouts) draft.breakouts.push({ ...b, day, round: park.round })
  // R136 (1): each keeper yard mends one broken pen it feeds, the nearest first (04 8.5: by the same needs as its stars).
  const mended = mendTurns(park, reading).filter((t) => t.days === 1).map((t) => t.pen)
  if (mended.length) draft.broken = park.broken.filter((id) => !mended.includes(id))
  // The control screen's escapes are seen in the park: a pen that broke stands broken, a lost animal's place has a new one.
  for (const r of played) {
    const after = afterEscape(draft, r)
    draft.broken = after.broken
    draft.pens = [...after.pens]
  }
  // R138 (1): the park keeps its best day.
  if (!park.best || reading.guests > park.best.guests) draft.best = { day, guests: reading.guests }
  // R138 (2): every part staked and the letter's days up, the mammoths land at this day's end.
  const landed = landsOn(park) === day
  let nearMiss: NearMiss | null = null
  const end = (next: FbPark, verdict: DayReport['verdict'], late: boolean): { park: FbPark; report: DayReport } => ({
    park: landed ? land(next, day) : next,
    report: { day, guests: reading.guests, counted: reading.counted, takingsM, upkeepM, breakouts, verdict, late, mended, landed, nearMiss },
  })
  // R138 (1): after the last card the day runs with no number to meet and no verdict.
  if (park.over) return end(draft, 'running', false)
  const target = ROUNDS[park.round]!
  const met = reading.counted >= target.guests
  // R127 (1): short by under NEAR_MISS.share of the demand, with the Act met (off while the share is 0).
  const nearly = NEAR_MISS.share > 0 && reading.breaches.length === 0 && reading.counted >= target.guests * (1 - NEAR_MISS.share)
  let verdict: DayReport['verdict'] = 'running'
  let late = false
  let next: FbPark = draft
  const missed = (): NearMiss => ({
    counted: reading.counted, demand: target.guests, feeM: NEAR_MISS.feeM,
    columns: maxXOf({ ...park, late: true }) - maxXOf({ ...park, late: false, bridged: false }),
  })
  const record = (firstDeadline: boolean, ok: boolean): void => {
    draft.record.push({ round: park.round, firstDeadline, met: ok, bridged: park.bridged, late: park.late, day, guests: reading.counted })
  }
  const bridge = (): void => {
    verdict = 'bridge'
    draft.bridged = true
    draft.late = false
    draft.deadline = day + BRIDGE.days
    draft.cashM += BRIDGE.loanM
    draft.grantShare = park.grantShare * BRIDGE.nextGrantShare
  }
  if (park.late) {
    // The day late: met for the fee while still within the near miss, else the bridge as any miss.
    // A morning after (R128 (2)) can put that day further off; until it comes the round runs.
    if (day < park.deadline) verdict = 'running'
    else if (met || nearly) {
      verdict = 'met'
      nearMiss = missed()
      draft.cashM -= NEAR_MISS.feeM
      record(false, true)
      next = openNextRound(draft, park.grantShare)
    } else bridge()
  } else if ((met && park.round !== ICE_AGE.round) || day >= park.deadline) {
    // The project's round is decided at its deadline, the bell (04 8.3), not the day its demand is first met.
    if (met || park.bridged) {
      verdict = met ? 'met' : 'missed'
      record(met && !park.bridged, met)
      next = openNextRound(draft, met ? park.grantShare : BRIDGE.secondMissGrantShare)
    } else if (nearly) {
      // One more day, with the bridge's early columns open (R127 (1)); the verdict waits for its end.
      late = true
      nearMiss = missed()
      draft.late = true
      draft.deadline = day + 1
    } else bridge()
  }
  // 04 8.4: failing every other moment, the cut comes at the bell.
  if (next.over && next.attack === null) next = { ...next, attack: attackOn(next, 'bell', day) }
  return end(next, verdict, late)
}

/** Opens the next round, or ends the build after the IPO. */
function openNextRound(park: FbPark, grantShare: number): FbPark {
  const round = park.round + 1
  const spec = ROUNDS[round]
  if (!spec) return { ...park, over: true }
  const opening: FbPark = {
    ...park,
    round,
    cashM: park.cashM + spec.grantM * grantShare,
    deadline: park.day + spec.days,
    bridged: false,
    late: false,
    grantShare: 1,
  }
  const opened: FbPark = { ...opening, ...projectOf(opening) }
  return round === STAR_ROUND.kept ? layLanesForStandingPens(opened) : opened
}
