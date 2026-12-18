// Usage: node tools/nights-lost.ts <night spec (tools/night-starts.ts)>... [profile]
// Round eleven (R129 (3)): play each night to its ending (an hour at most) with a scripted night player
// (default `firstTimer`) and print one line per night: the ending, minutes, the player's deaths, nights
// lost (R129 (2): a death with nobody of the detail left) and the detail dead on the card. The last
// line counts the nights in which at least one night was lost.
import type { GameState } from '../src/contract/game.ts'
import { BREACH_PROFILES, type BreachProfile } from '../src/core/data/bot.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { advanceGame } from '../src/core/game.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../src/core/scripted/breachBot.ts'
import { NIGHT_PLAYERS } from '../src/core/testing/night.ts'
import { starts } from './night-starts.ts'

const args = process.argv.slice(2)
const profile = (args.find((a) => a in BREACH_PROFILES) ?? 'firstTimer') as BreachProfile
const specs = args.filter((a) => !(a in BREACH_PROFILES))
const LIMIT = 60 * 60 * TICK_HZ

let lostAny = 0
let all = 0
let ended = 0
for (const { name, start } of specs.flatMap(starts)) {
  let state: GameState = start()
  let mind: BotMind = FRESH_MIND
  let last = state
  let ticks = 0
  for (; ticks < LIMIT && state.act === 'breach'; ticks++) {
    last = state
    const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    state = next.state
  }
  const b = last.act === 'breach' ? last.breach : null
  const lost = b?.lostNights?.length ?? 0
  const deaths = b?.deaths?.length ?? 0
  const ending = state.act === 'ending' ? state.card.ending : 'none'
  const dead = state.act === 'ending' ? state.card.fates.filter((f) => f.fate === 'died').length : (b?.dead.length ?? 0)
  all++
  if (lost > 0) lostAny++
  if (state.act === 'ending') ended++
  console.log(`${name.padEnd(24)} ${profile} ${ending} ${(ticks / TICK_HZ / 60).toFixed(1)} min, deaths ${deaths}, nights lost ${lost}, detail dead ${dead}`)
}
console.log(`nights with a night lost: ${lostAny} of ${all}; ended ${ended} of ${all}`)
