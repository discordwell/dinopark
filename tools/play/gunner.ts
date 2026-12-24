/**
 * A scripted player who shoots his way through the night, for one-night.ts and spell.ts (`--policy=shoot`; new-2: "the shooting is easier than the hiding"). He walks on
 * upright and hides from nothing. What he sees he shoots, the raised gun on it as stand.ts has it, with the rounds he has found and no others; with none he runs on.
 * Beside `sneak` on the same nights he says what each way of getting through costs.
 */
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { ActorId } from '../../src/contract/ids.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { withHands } from '../../src/core/scripted/ownHandsBot.ts'
import { walksOn } from '../../src/core/scripted/walksOn.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import type { NightPolicy } from './batch.ts'
import { actionsOf } from './nightPlay.ts'
import { hunters, inSight, shoots } from './stand.ts'

/** He loads with nothing nearer than this that hunts him. */
const LOADS_METRES = 14

export function gunner(): NightPolicy {
  return {
    name: 'shoot', sees: 'the whole state', reactionMs: 0,
    play(night, most) {
      let mind: BotMind = FRESH_MIND, aim: { id: ActorId; since: number } | null = null
      while (!night.over && night.tick < most) {
        const act = night.state as BreachAct, { breach: b } = act, tick = night.tick
        const free = b.opening === null && b.armed && b.player.inside === null && b.player.underground === null && b.player.up === undefined && b.leaving === undefined && b.rooms?.move === undefined && b.player.jeep === undefined
        const seen = free && b.rounds + (b.hands?.loose ?? 0) > 0 ? inSight(act) : []
        aim = seen.length === 0 ? null : seen.some((a) => a.id === aim?.id) ? aim : { id: seen[0]!.id, since: tick }
        if (aim !== null) { night.act(actionsOf(shoots(act, b.actors[aim.id]!, tick - aim.since)), 1); continue }
        const step = nextBreachStep(act, NIGHT_PLAYERS.firstTimer, 'escape', 'firstTimer', mind)
        mind = step.mind
        const near = Math.min(Infinity, ...hunters(b).map((a) => distance(a.at, b.player.at)))
        const on = walksOn(act) ?? { ...step.input, crouch: false, sprint: step.input.sprint && step.input.moveZ > 0 }
        // Between two fights he fills the cylinder again before he goes on.
        const loads = free && near > LOADS_METRES && b.rounds < 4 && (b.hands?.loose ?? 0) > 0 && on.use !== true
        const hands = loads ? withHands(b, { ...IDLE_INPUT }, null) : on
        night.act(actionsOf(hands.open === true || hands.swap === true ? hands : on), 1)
      }
    },
  }
}
