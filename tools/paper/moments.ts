// Nights stood at a moment, with the printed map in them, for tools/paper/inhand.ts: made by the rules, the player then set
// where the moment needs him.
//   out    out of the guard post's scene, the map not yet raised
//   told   the town's gate found shut and its line said: the sensors ringed by hand
//   later  as told, one sensor pulled and crossed, the airfield crossed, the stations that keep rounds asked for, one of them emptied,
//          and the player lost in the middle of the park: the circle wide, the fan wide
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { PaperHandId } from '../../src/contract/paper.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { withRoom } from '../../src/core/breach/room.ts'
import { LOCKDOWN } from '../../src/core/data/mapNight.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { advanceGame } from '../../src/core/game.ts'
import { withPaper } from '../../src/core/paper/survey.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { isReferencePark, referencePark } from '../../src/core/testing/referenceParks.ts'

export type Moment = 'out' | 'told' | 'later'

const played = (from: GameState, ticks: number, input: (s: BreachAct) => FirstPersonInput): BreachAct => {
  let state = from
  for (let i = 0; i < ticks; i++) {
    if (state.act !== 'breach') break
    const next = advanceGame(state, { act: 'breach', input: input(state) })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    state = next.state
  }
  if (state.act !== 'breach') throw new Error('the night ended')
  return state
}

export function momentOf(name: string, hand: PaperHandId, moment: Moment): BreachAct {
  const [park, room] = name.split('+')
  if (!isReferencePark(park!)) throw new Error(`no reference park named ${park}`)
  const found = referencePark(park)
  const door = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')
  let act = withPaper(room === 'room' ? withRoom(door) : door, hand, found.park)
  while (act.breach.opening !== null) act = played(act, 1, nextOpeningInput)
  act = { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
  if (moment === 'out') return act
  act = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: act.level.way!.town.at, inside: null, underground: null } } }
  act = played(act, (LOCKDOWN.lineSeconds + 4) * TICK_HZ, () => IDLE_INPUT)
  if (moment === 'told') return act
  const night = act.breach.mapNight!
  const first = night.rings.find((r) => r.kind === 'job')
  const pen = act.level.paper!.pens[2]!.front!.at
  return {
    ...act,
    breach: {
      ...act.breach,
      player: { ...act.breach.player, at: { x: pen.x, z: pen.z }, yaw: 2.2 },
      mapNight: {
        ...night,
        pointsShown: true,
        lessonAt: act.breach.tick,
        readAt: act.breach.tick,
        rings: night.rings.map((r) => (r === first || r.kind === 'airfield' ? { ...r, crossed: true } : r)),
        bearings: { ...night.bearings, circleMetres: 34, fanDegrees: 50 },
      },
    },
  }
}
