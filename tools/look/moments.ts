// Usage: node tools/look/moments.ts <out dir> [--parks compact,sprawling,exposed] [--players screen] [--kinds shot,refilled,relayOn,headlineCall] [--before 0.5] [--most 3] [--after]
// Round fifteen (05's screen): plays the reference parks' nights (cut to the attack) with the scripted night players and
// keeps the state `--before` seconds ahead of the first `--most` events of each kind (a shot, a rack's refill, a job
// done, the headline's call; with --after, the state just after it instead), named <park>-<player>-<kind>-<tick>.json, for tools/look/shots.ts to open on the built page.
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
if (!out || out.startsWith('--')) throw new Error('usage: node tools/look/moments.ts <out dir> [--parks ...] [--players ...] [--kinds ...]')
mkdirSync(out, { recursive: true })
const parks = (flag('--parks')?.split(',') ?? REFERENCE_PARK_NAMES) as ReferenceParkName[]
const players = (flag('--players')?.split(',') ?? ['screen']) as BreachProfile[]
const kinds = flag('--kinds')?.split(',') ?? ['shot', 'refilled', 'relayOn', 'headlineCall']
const before = Math.max(1, Math.round(Number(flag('--before') ?? 0.5) * TICK_HZ))
const most = Number(flag('--most') ?? 3)
const after = args.includes('--after')
const NIGHT_TICKS = Number(flag('--minutes') ?? 20) * 60 * TICK_HZ

for (const name of parks) {
  for (const profile of players) {
    let state: GameState = cutAt(buildReferencePark(name)).act
    let mind: BotMind = FRESH_MIND
    const ring: BreachAct[] = []
    const seen = new Map<string, number>()
    for (let tick = 0; state.act === 'breach' && tick < NIGHT_TICKS; tick++) {
      ring.push(state)
      if (ring.length > before) ring.shift()
      const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
      mind = step.mind
      const next = advanceGame(state, { act: 'breach', input: step.input })
      if (!next.ok) throw new Error(`refused: ${JSON.stringify(next.refusal)}`)
      for (const e of next.events) {
        if (!kinds.includes(e.kind) || ring[0]!.breach.opening !== null) continue
        const n = seen.get(e.kind) ?? 0
        if (n >= most) continue
        seen.set(e.kind, n + 1)
        const file = `${name}-${profile}-${e.kind}-${state.breach.tick}.json`
        writeFileSync(join(out, file), JSON.stringify(after ? next.state : ring[0]))
        console.log(`${name} ${profile} ${(state.breach.tick / TICK_HZ).toFixed(1)} s: ${e.kind} rounds ${state.breach.rounds} -> ${file}`)
      }
      state = next.state
    }
  }
}
