/**
 * Plays a breach's opening scene (R51) with the skilled scripted player, for tests of the breach
 * proper: run for the door the moment the claw has its man, shut it, wait out the turn of the view,
 * take the map.
 */
import type { FirstPersonInput } from '../contract/breach.ts'
import type { BreachAct, GameEvent } from '../contract/game.ts'
import { advanceBreach } from '../core/acts/breach.ts'
import { nextOpeningInput } from '../core/scripted/breachBot.ts'

/** One tick of the scripted runner through the opening. */
export const openingRunner = (act: BreachAct): FirstPersonInput => nextOpeningInput(act)

/** The act as the opening ends: the map in hand, the breach proper begun. Throws if it takes over a minute and a half. */
export function playOpening(act: BreachAct): { readonly act: BreachAct; readonly events: readonly GameEvent[] } {
  let state = act
  const events: GameEvent[] = []
  for (let i = 0; state.breach.opening !== null; i++) {
    if (i > 90 * 30) throw new Error('the opening did not end in a minute and a half')
    const next = advanceBreach(state, openingRunner(state))
    if (!next.ok || next.state.act !== 'breach') throw new Error('the breach left the opening badly')
    events.push(...next.events)
    state = next.state
  }
  return { act: state, events }
}
