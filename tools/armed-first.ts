// Usage: node tools/armed-first.ts <compact|sprawling|exposed|all|persona:from-to|fb:player:rounds:from-to>... [profile]
// Round eleven (R129 (5), the coordinator's measure from stranger H): play each night with a scripted night
// player (default `frightened`, the screen player that sprints everywhere) until it holds the rifle or
// first dies, and print one line per night: armed at (seconds from the map), first death at, and what
// killed it where, when it died unarmed. The last line counts the nights armed before their first death.
import type { GameState } from '../src/contract/game.ts'
import { BREACH_PROFILES, type BreachProfile } from '../src/core/data/bot.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { advanceGame } from '../src/core/game.ts'
import { cellOfWorld, cellX, cellY } from '../src/core/ids.ts'
import { starts } from './night-starts.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../src/core/scripted/breachBot.ts'
import { NIGHT_PLAYERS } from '../src/core/testing/night.ts'

const args = process.argv.slice(2)
const profile = (args.find((a) => a in BREACH_PROFILES) ?? 'frightened') as BreachProfile
const specs = args.filter((a) => !(a in BREACH_PROFILES))

/** Twenty minutes of night: a player not armed by then is counted as never armed. */
const LIMIT = 20 * 60 * TICK_HZ

let good = 0
let all = 0
for (const { name, start } of specs.flatMap(starts)) {
  let state: GameState = start()
  let mind: BotMind = FRESH_MIND
  let mapTick: number | null = null
  let armedAt: number | null = null
  let death: string | null = null
  for (let i = 0; i < LIMIT && state.act === 'breach'; i++) {
    const b = state.breach
    if (mapTick === null && b.opening === null) mapTick = b.tick
    const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    if (next.state.act === 'breach' && mapTick !== null) {
      const nb = next.state.breach
      if (nb.armed && armedAt === null) armedAt = nb.tick
      const died = (nb.deaths ?? []).length > (b.deaths ?? []).length
      if (died && death === null) {
        const d = (nb.deaths ?? []).at(-1)!
        const c = cellOfWorld(d.at, next.state.level.cellWorldMetres)
        const by = d.by === 'headline' ? 'headline' : `${next.state.breach.actors[d.by]?.kind ?? '?'} pack ${next.state.breach.actors[d.by]?.pack ?? '-'}`
        death = `${((nb.tick - mapTick) / TICK_HZ).toFixed(1)} s by ${by} at (${c === null ? '?' : `${cellX(c)},${cellY(c)}`})`
      }
    }
    state = next.state
    if (armedAt !== null || death !== null) break
  }
  const armedS = armedAt === null || mapTick === null ? null : (armedAt - mapTick) / TICK_HZ
  const ok = armedAt !== null && death === null
  all++
  if (ok) good++
  console.log(`${name.padEnd(24)} ${profile} armed ${armedS === null ? 'never' : `${armedS.toFixed(1)} s`}${death === null ? '' : `, died unarmed ${death}`}${ok ? '' : '  <-- NOT ARMED FIRST'}`)
}
console.log(`armed before the first death: ${good} of ${all}`)
