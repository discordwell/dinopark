// Usage: node tools/night-hitch.ts [--parks 1-8] [--who skilled] [--check]
// Round twenty-two (the hitch: the worst rules tick was 172 to 318 ms on one site, the lead's fields and the level's
// indexes built on first use): the gate's 24 batch nights (follower, optimiser and careful at the cut, seeds 1 to 8, as
// `pnpm play:node batch all 1 8` cuts them), played from the cut by a scripted player, each rules tick (advanceGame
// alone, not the player) timed by the main thread's own CPU time (process.threadCpuUsage: what the tick cost, garbage
// collection on that thread included, not the time the machine gave other work while it ran). One line a night: its ticks, the mean and the worst tick, the ticks over
// NIGHT_MEASURE.tickMsMost and a hash of the night's last state (what the rules decided, to compare two commits).
// `--check` exits 1 when any tick is over.
import { createHash } from 'node:crypto'
import type { GameState } from '../src/contract/game.ts'
import type { BreachProfile } from '../src/core/data/bot.ts'
import { NIGHT_MEASURE } from '../src/core/data/measure.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { nightOf } from '../src/core/frontback/night.ts'
import { PLAYERS } from '../src/core/frontback/players.ts'
import { advanceGame } from '../src/core/game.ts'
import { seedOf } from '../src/core/ids.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../src/core/scripted/breachBot.ts'
import { NIGHT_PLAYERS } from '../src/core/testing/night.ts'
import { parkAtTheCut } from '../src/core/testing/referenceParks.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const [p0, p1] = flag('--parks', '1-8').split('-').map(Number) as [number, number]
const who = flag('--who', 'skilled') as BreachProfile
const check = args.includes('--check')
const TICKS_MOST = NIGHT_MEASURE.nightMinutesMax * 60 * TICK_HZ

let over = 0
let worst = 0
for (const player of PLAYERS) {
  for (let seed = p0; seed <= (p1 ?? p0); seed++) {
    let state: GameState = nightOf(parkAtTheCut(seed, player), seedOf(seed)).act
    let mind: BotMind = FRESH_MIND
    let ticks = 0, total = 0, most = 0, slow = 0
    const slowAt: string[] = []
    while (state.act === 'breach' && ticks < TICKS_MOST) {
      const step = nextBreachStep(state, NIGHT_PLAYERS[who], 'escape', who, mind)
      mind = step.mind
      const t = process.threadCpuUsage()
      const next = advanceGame(state, { act: 'breach', input: step.input })
      const used = process.threadCpuUsage(t)
      const ms = (used.user + used.system) / 1000
      if (!next.ok) throw new Error(`the breach refused a scripted input: ${JSON.stringify(next.refusal)}`)
      total += ms
      most = Math.max(most, ms)
      if (ms > NIGHT_MEASURE.tickMsMost) {
        slow++
        if (slowAt.length < 5) slowAt.push(`${ticks}:${ms.toFixed(0)}`)
      }
      state = next.state
      ticks++
    }
    over += slow
    worst = Math.max(worst, most)
    const hash = createHash('sha256').update(JSON.stringify(state)).digest('hex').slice(0, 12)
    console.log(`${player} ${seed}: ${ticks} ticks, mean ${(total / ticks).toFixed(2)} ms, worst ${most.toFixed(1)} ms, over ${NIGHT_MEASURE.tickMsMost} ms: ${slow}${slowAt.length ? ` (at tick ${slowAt.join(' ')})` : ''}, ${state.act}, ${hash}`)
  }
}
console.log(`worst tick ${worst.toFixed(1)} ms; ticks over ${NIGHT_MEASURE.tickMsMost} ms: ${over}`)
if (check && over > 0) process.exitCode = 1
