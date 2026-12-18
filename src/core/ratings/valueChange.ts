/**
 * Unit `ratings`. R66: what a builder command would do to the park's value, as the honest change
 * in valuation and its main cause in a word or two a screen can show beside the pointer ("closer",
 * "scarier", "lighter fence", "out of sight"). For a pen no moment sees yet it also says what the
 * pen would add once a platform at its fence is on the walk, so the player sees why to build it.
 */
import type { BuilderCommand } from '../../contract/builder.ts'
import type { ParkState, PenState, RiskRecord } from '../../contract/park.ts'
import type { Ratings, ValueCause, ValueChange } from '../../contract/ratings.ts'
import { applyCommand, checkCommand, eachCost } from '../park/commands.ts'
import { regulationOverlay } from '../park/regulation.ts'
import { neighbours, penCells } from '../park/footprint.ts'
import { walkCheck } from '../park/facts.ts'
import { walkedAgain } from '../park/loop.ts'
import type { Exhibit } from './moments.ts'
import { atTheBellM, ipoShare } from './funding.ts'
import { rateWith } from './rate.ts'
import { shownValue } from './shown.ts'

const moved = (a: number, b: number): boolean => Math.abs(a - b) > 1e-9

/**
 * The cause of a view's (or a glass tunnel's) change: the largest of what its new moment did. A
 * fear fit that fell is the cause only of a value that fell (the builder lane saw a deck that raised
 * the value labelled "too scary").
 */
function viewCause(before: Ratings, after: Ratings, rose: boolean): ValueCause {
  if (after.multiple > before.multiple + 1e-9) return 'scarier'
  const fresh = after.moments.find((m) => !before.moments.some((b) => b.view === m.view))
  if (!rose && after.fearFit < before.fearFit - 1e-9) return after.fearBand === 'tooTame' ? 'tooTame' : 'tooScary'
  if (after.guestsPerDay <= before.guestsPerDay + 1e-9 && after.appeal > before.appeal) return 'turnedAway'
  if (!fresh) return 'order'
  if (fresh.novelty < 1) return 'seenBefore'
  return fresh.gap === 'inside' || fresh.gap === 'fence' ? 'closer' : 'fartherOff'
}

/** The pens no moment sees yet, as exhibits at their fence. */
const unseenExhibits = (park: ParkState, rated: Ratings): Exhibit[] =>
  park.pens.filter((p) => !rated.moments.some((m) => m.pen === p.id)).map((p) => ({ species: p.species, pen: p.id }))

/** R75: the cheapest platform at `pen`'s fence the builder takes, with its spur and any station a spur out of reach needs; null when none stands. */
function cheapestPlatformM(park: ParkState, risk: RiskRecord, pen: PenState): number | null {
  const inside = new Set(penCells(pen))
  const ring = [...new Set(penCells(pen).flatMap(neighbours))].filter((c) => !inside.has(c))
  // Priced without the money check: the hand shows the price whether or not it is affordable.
  const rich: ParkState = { ...park, rounds: [...park.rounds, { kind: 'bridge', amountM: 1e6, demoThrill: null }] }
  const covered = regulationOverlay(park).uncovered.length === 0
  let best: number | null = null
  for (const cell of ring) {
    const command = { kind: 'placeView', view: 'platform', pen: pen.id, cell } as const
    const check = checkCommand(rich, risk, command, 'betweenDays')
    if (!check.ok) continue
    // A spur beyond the stations' reach needs one more station before the park can open (rule 36).
    const after = applyCommand(rich, risk, command, 'betweenDays')
    const station = covered && 'park' in after && regulationOverlay(after.park).uncovered.length > 0 ? eachCost('station') : 0
    if (best === null || check.costM + station < best) best = check.costM + station
  }
  return best
}

/**
 * R66: the honest change in value for `command` on `park`, with its main cause; null when the act
 * would refuse it. `after` is the park the command leaves (applyCommand), passed in so the caller
 * applies it once.
 */
export function valueChange(park: ParkState, risk: RiskRecord, command: BuilderCommand, after: ParkState, afterRisk: RiskRecord): ValueChange {
  const before = rateWith(park, risk, {})
  const next = rateWith(after, afterRisk, {})
  // R76: the change the gauge would show (the walk held while it is edited, an unseen animal at cost).
  const deltaM = shownValue(after, afterRisk).valueM - shownValue(park, risk).valueM
  const change = (cause: ValueCause, seenDeltaM: number | null = null): ValueChange => ({ deltaM, cause, seenDeltaM })
  const wasWhole = walkCheck(park).ok
  const isWhole = walkCheck(after).ok
  if (wasWhole && !isWhole) return change('walkBroken')
  // A walk finished the long way round can cost more than the moments it opens: then say why.
  if (!wasWhole && isWhole && next.moments.length > 0) return change(deltaM < 0 && next.lulls.length > 0 ? 'longWalk' : 'walkDone')
  switch (command.kind) {
    case 'placePen': {
      const pen = after.pens.find((p) => !park.pens.some((q) => q.id === p.id))
      if (!pen || next.moments.some((m) => m.pen === pen.id)) return change(next.multiple > before.multiple ? 'scarier' : 'price')
      // What the same pen would add seen from a platform at its fence, the platform paid for, to the
      // park as it will be seen: the pens nobody sees yet (the demo pen before the walk is laid) are
      // seen on both sides, so the new animal is not charged with the whole park's running costs (R84).
      const waiting = unseenExhibits(park, before)
      // Measured as the gauge measures (R76): the drill and the seat by the headline included.
      const seen = atTheBellM(after, afterRisk, rateWith(after, afterRisk, { exhibits: [...waiting, { species: pen.species, pen: pen.id }] }).valuationM) - eachCost('platform')
      const without = atTheBellM(park, risk, waiting.length === 0 ? before.valuationM : rateWith(park, risk, { exhibits: waiting }).valuationM)
      return { ...change('outOfSight', seen - without), seenCostM: cheapestPlatformM(after, afterRisk, pen) }
    }
    case 'setTier': {
      const was = park.pens.find((p) => p.id === command.pen)?.tier ?? command.tier
      return change(command.tier < was ? 'lighterFence' : 'heavierFence')
    }
    case 'placeStation':
      return change(next.profitM > 0 ? 'upkeep' : 'price')
    case 'placeView':
    case 'placeGlass':
      return change(viewCause(before, next, deltaM > 0))
    case 'extendWalk':
    case 'trimWalk':
      if (next.lulls.length > before.lulls.length) return change('longWalk')
      // R85: a join that saves the guests a walk back.
      return change(isWhole && walkedAgain(after.walk) < walkedAgain(park.walk) ? 'loop' : 'price')
    case 'orderStops':
      return change('order')
    // R39: a command center that watches the headline is a seat beside it (and the drill shorter): closer.
    case 'placeBuilding': {
      // The last building the park needs to open brings the bell's drill and seat into the value (R76):
      // a fourth stranger's strongpoint showed -$40M as its $6M "price".
      const share = ipoShare(after, afterRisk) - ipoShare(park, risk)
      if (share < -1e-9 && deltaM < 0) return change('drill')
      return change(deltaM > 0 ? 'closer' : 'price')
    }
    // R39: a seat by the headline is worth the seat's share at the bell; leaving it costs that.
    case 'occupy':
      return change(deltaM >= 0 ? 'closer' : 'fartherOff')
    case 'remove':
      return change(moved(next.multiple, before.multiple) ? (next.multiple > before.multiple ? 'scarier' : 'outOfSight') : 'price')
    default:
      return change('price')
  }
}
