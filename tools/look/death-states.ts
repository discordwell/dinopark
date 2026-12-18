// Usage: node tools/look/death-states.ts <out dir> [--parks compact,sprawling,exposed] [--players firstTimer] [--before 3]
// Round fourteen (step 1, "a night that begins again says so"): plays the reference parks' nights (cut to the attack)
// with the scripted night players and keeps the state `--before` seconds ahead of each death, named
// <park>-<player>-<tick>-<plain|again>[-lost<member>].json after what the rules' `reloaded` says the death cost: a plain
// waking (and the man it cost) or the night begun again at the door. tools/look/wake.ts opens one on the built page.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { REFERENCE_PARK_NAMES, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { buildReferencePark } from '../test-door/parks.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const out = args[0]
if (!out || out.startsWith('--')) throw new Error('usage: node tools/look/death-states.ts <out dir> [--parks ...] [--players ...] [--before 3]')
mkdirSync(out, { recursive: true })
const parks = (flag('--parks')?.split(',') ?? REFERENCE_PARK_NAMES) as ReferenceParkName[]
const players = (flag('--players')?.split(',') ?? ['firstTimer']) as BreachProfile[]
const before = Math.round(Number(flag('--before') ?? 3) * TICK_HZ)
const NIGHT_TICKS = 30 * 60 * TICK_HZ

for (const name of parks) {
  for (const profile of players) {
    let state: GameState = cutAt(buildReferencePark(name)).act
    let mind: BotMind = FRESH_MIND
    const ring: BreachAct[] = []
    let deaths = 0
    for (let tick = 0; state.act === 'breach' && tick < NIGHT_TICKS; tick++) {
      ring.push(state)
      if (ring.length > before) ring.shift()
      const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
      mind = step.mind
      const next = advanceGame(state, { act: 'breach', input: step.input })
      if (!next.ok) throw new Error(`refused: ${JSON.stringify(next.refusal)}`)
      for (const e of next.events) {
        if (e.kind !== 'reloaded' || ring.length < before || ring[0]!.breach.opening !== null) continue
        deaths++
        const kind = e.nightLost ? 'again' : 'plain'
        const file = `${name}-${profile}-${state.breach.tick}-${kind}${e.lost !== undefined ? `-lost${e.lost}` : ''}.json`
        writeFileSync(join(out, file), JSON.stringify(ring[0]))
        console.log(`${name} ${profile} ${(state.breach.tick / TICK_HZ).toFixed(1)} s: ${kind}${e.lost !== undefined ? `, cost member ${e.lost}` : ''}, at ${e.at} -> ${file}`)
      }
      state = next.state
    }
    console.log(`${name} ${profile}: ${deaths} deaths`)
  }
}
