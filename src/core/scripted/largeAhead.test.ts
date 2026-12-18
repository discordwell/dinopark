// Found by play in round eleven (core-nights at the cut of round six): follower seed 34's first-timer
// turned on the spot for 48 minutes at (15,5), in a strike, on its way to a station. A loose large
// animal stood at the edge of the distance the bot walks round one: a tenth of a metre one way it was
// in, the way round led back, a tenth of a metre the other way it was out, and the way led at it again.
// The bot now walks round an animal near it or near where its way leads next.
import { describe, expect, it } from 'vitest'
import type { BreachAct, GameState } from '../../contract/game.ts'
import { distance } from '../geom/vec2.ts'
import { seedOf } from '../ids.ts'
import { advanceGame } from '../game.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { parkAtRound } from '../frontback/play.ts'
import { NIGHT_PLAYERS } from '../testing/night.ts'
import { FRESH_MIND, nextBreachStep } from './breachBot.ts'

describe('a large animal at the edge of the bot\'s reach', () => {
  it('follower seed 34\'s first-timer at round six keeps walking through the strike at (15,5)', () => {
    let state: GameState = nightOf(parkAtRound(34, 'follower', 6), seedOf(34)).act as BreachAct
    let mind = FRESH_MIND
    const at: { x: number; z: number }[] = []
    for (let t = 0; t < 760 * TICK_HZ && state.act === 'breach'; t++) {
      if (t % TICK_HZ === 0) at.push(state.breach.player.at)
      const step = nextBreachStep(state, NIGHT_PLAYERS.firstTimer, 'escape', 'firstTimer', mind)
      mind = step.mind
      const next = advanceGame(state, { act: 'breach', input: step.input })
      if (!next.ok) throw new Error(JSON.stringify(next.refusal))
      state = next.state
    }
    // It stood there from about 690 s; from 700 s to 760 s it gets somewhere. Round thirteen (05's 3 s jobs): the
    // night can be over by then, which is no standing either.
    if (at.length <= 700) return
    const from = at[700] as { x: number; z: number }
    expect(Math.max(...at.slice(700).map((p) => distance(p, from)))).toBeGreaterThan(10)
  }, 300_000)
})
