/**
 * The cut at any moment (R109's ground): a scripted player's first half on a seed, a dozen moments
 * spread through it (every builder command and every day of the week can be one), the cut at each
 * and the night after it played to an ending by the skilled night player. The tests on seeds 1 to 4
 * (cut.seed<N>.test.ts) call it for every scripted player.
 */
import type { GameState } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { advanceGame, newGame } from '../game.ts'
import { scriptedInput } from '../scripted/run.ts'
import type { Persona } from '../scripted/personas.ts'
import { cutAt, type Supplied } from './cut.ts'
import { playNight, type Night } from './night.ts'

const MAX_INPUTS = 200_000

/** What a moment is, in a line: the act, the pens, the buildings and the day. */
const momentOf = (s: GameState): string =>
  `${s.act} pens ${s.park.pens.length} views ${s.park.views.length} walk ${s.park.walk.length} bunker ${s.park.bunker ?? '-'} strongpoint ${s.park.strongpoint ?? '-'} stations ${s.park.stations.length}${s.act === 'operations' ? ` day ${s.ops.day}${s.ops.phase.phase === 'day' ? ' under way' : ''}` : ''}`

/** `count` moments of the player's first half, evenly spread over the moments at which the park or the day changed, the first and the bell's included. */
export function firstHalfMoments(persona: Persona, seed: Seed, count = 12): { readonly moment: string; readonly state: GameState }[] {
  const moments: { moment: string; state: GameState }[] = []
  let state: GameState = newGame(seed)
  for (let i = 0; state.act !== 'breach' && state.act !== 'ending'; i++) {
    if (i > MAX_INPUTS) throw new Error(`${persona} seed ${seed}: the first half did not end`)
    const moment = momentOf(state)
    if (moments.at(-1)?.moment !== moment) moments.push({ moment, state })
    const next = advanceGame(state, scriptedInput(state, persona))
    if (!next.ok) throw new Error(`${persona} seed ${seed}: ${state.act} refused a scripted input`)
    state = next.state
  }
  if (moments.length <= count) return moments
  return Array.from({ length: count }, (_, i) => moments[Math.round((i * (moments.length - 1)) / (count - 1))]!)
}

export interface CutCase {
  readonly moment: string
  readonly supplied: readonly Supplied[]
  readonly night: Night
}

/** The cut at each moment and its night; a park cut twice the same (days with nothing built) is played once. */
export function cutCases(persona: Persona, seed: Seed): CutCase[] {
  const played = new Map<string, Night>()
  return firstHalfMoments(persona, seed).map(({ moment, state }) => {
    const { act, supplied } = cutAt(state)
    const key = JSON.stringify(act.level)
    const night = played.get(key) ?? playNight(act, 'skilled')
    played.set(key, night)
    return { moment, supplied, night }
  })
}
