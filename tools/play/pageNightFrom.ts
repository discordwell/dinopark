/**
 * Where the short form of pageNight.ts begins: a night played in Node till it is there, by the same rules and the same scripted player, and kept as the game keeps it. Half an hour of the night is twenty seconds so.
 */
import type { BreachAct } from '../../src/contract/game.ts'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { bigNow } from '../../src/core/areas/bigOne.ts'
import { enterIsle, isleRuns, startIsle, tickIsle, type IsleRun } from '../../src/core/areas/run.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { LEG_GATE } from '../../src/core/data/journey.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { add, distance, forward, scale } from '../../src/core/geom/vec2.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { cutJourney, layingOf, layLeg, onToLeg } from '../../src/core/journey/legs.ts'
import { encodeIsle } from '../../src/core/keep/isleKeep.ts'
import { encodeNight } from '../../src/core/keep/nightKeep.ts'
import { DAY_TICKS } from '../../src/core/running/clock.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { encodeGame } from '../../src/game/app/gameSave.ts'
import { player, type Way } from './waysPlayer.ts'

/** The morning of the day on whose evening its great one comes. */
export const dayOf = (isle: Isle): IsleRun => startIsle({ ...isle, outs: 1, big: { on: isle.day + 1, came: null }, lastOver: isle.day * DAY_TICKS })
/** The island as it was built, no evening come. */
export const notCut = (isle: Isle): IsleRun => startIsle(isle)
/** And that evening, as the night is cut from it (isleDay.ts `toNight`). */
export function eveningOf(isle: Isle): IsleRun {
  const r = dayOf(isle)
  while (!(bigNow(r) && enterIsle(r, { tick: r.tick, kind: 'big' }))) tickIsle(r)
  while (isleRuns(r)) tickIsle(r)
  return r
}
/** A kept game as the browser has it (gameSave.ts): the island `run`, or the `night` on it that it was cut to. `where`: what the title says of it. */
export const keptGame = (run: IsleRun, where: string, night?: string): string => { const isle = encodeIsle({ run }, Date.now()); return encodeGame(night === undefined ? { at: 'island', isle } : { at: 'night', isle, night }, Date.now(), { where }) }

/** The night across that island from the guard's post on, its first scene over; `scene`: from its first moment, in the control room, laid as the game lays it (isleDay.ts), with all that stands on the landing for pleasure or to be found. */
export function landed(isle: Isle, scene = false): BreachAct {
  if (scene) return layLeg(isle, startJourney(isle))
  const cut = cutJourney(isle)
  if (cut === null) throw new Error('no night goes over this island')
  return { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }
}
/** `act` played on by `hands` till `there`. */
function playedTo(act: BreachAct, minutes: number, hands: (act: BreachAct, stands: number) => FirstPersonInput, there: (act: BreachAct) => boolean): BreachAct {
  let now = act, stood = { at: act.breach.player.at, since: act.breach.tick as number }
  for (let n = 0; n < minutes * 60 * TICK_HZ; n++) {
    if (there(now)) return now
    const next = advanceBreach(now, hands(now, now.breach.tick - stood.since))
    if (!next.ok || next.state.act !== 'breach') throw new Error('that night was over before it was there')
    now = next.state
    if (distance(now.breach.player.at, stood.at) > 9) stood = { at: now.breach.player.at, since: now.breach.tick }
  }
  throw new Error(`he was not there in ${minutes} minutes of the night`)
}

/** In the hall under the landing, off its ladder, its terminal not seen yet. */
export const inTheHall = (isle: Isle, way: Way): string => encodeNight(playedTo(landed(isle), 30, player(way), ({ breach: b }) => b.player.underground !== null && b.rooms?.move === undefined && b.opening === null), Date.now())

/** On the last road, before the town's gate, all the zones behind him. */
export function beforeTheTown(isle: Isle): string {
  const begun = landed(isle), last = onToLeg(isle, begun, begun.journey!.areas.length * 2 - 1), { gate } = last.level.way!.town, out = forward(gate.yaw)
  const before = add(gate.at, scale(out, LEG_GATE.inMetres + 3))
  const stands: BreachAct = { ...last, breach: { ...last.breach, player: { ...last.breach.player, at: before, yaw: gate.yaw + Math.PI } } }
  // His own body stands there before it is written down.
  return encodeNight(playedTo(stands, 1, () => IDLE_INPUT, ({ breach: b }) => b.tick - stands.breach.tick > TICK_HZ), Date.now())
}
