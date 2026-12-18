// Usage: node tools/actors/hit-states.ts <out dir> [--parks compact,sprawling,exposed] [--players firstTimer,screen] [--before 1] [--most 2] [--case any|walk|relay|last]
// Round seven, step 3 (05 rule 3: "a man steps in, in view, and dies taking the raptor with him"): plays each reference
// park's night (cut to the attack) with the scripted players and saves the state `before` seconds ahead of each hit a
// member dies of from a pack animal (Hit.by an actor), at most `most` a night, as hit-<park>-<player>-<tick>.json, for
// tools/actors/scene-frames.ts to play on the built page.
// Round eight, step 1 (R132 (2), the strangers' three cases): each hit is printed with where the striker stood from the
// player's look (degrees, 0 ahead, 180 behind), whether use was held at a relay, and how many were left with you after it;
// --case keeps only a hit while walking (no hold), one with a relay's hold under way and the striker behind (over 90
// degrees off the look), or the last man (nobody left with you after it).
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { GameState } from '../../src/contract/game.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { cutAt } from '../../src/core/testing/cut.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { FRESH_MIND, nextBreachStep } from '../../src/core/scripted/breachBot.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { forward } from '../../src/core/geom/vec2.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const [outDir] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outDir) throw new Error('usage: node tools/actors/hit-states.ts <out dir>')
const parks = (flag('--parks') ?? 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
const players = (flag('--players') ?? 'firstTimer,screen').split(',') as (keyof typeof NIGHT_PLAYERS)[]
const before = Math.round(Number(flag('--before') ?? 1) * TICK_HZ)
const most = Number(flag('--most') ?? 2)
const wanted = flag('--case') ?? 'any'
mkdirSync(outDir, { recursive: true })

for (const park of parks)
  for (const player of players) {
    let state: GameState = cutAt(buildReferencePark(park)).act
    let mind = FRESH_MIND
    const ring: GameState[] = []
    let saved = 0
    for (let t = 0; state.act === 'breach' && state.breach.phase !== 'ended' && t < 40 * 60 * TICK_HZ && saved < most; t++) {
      const b = state.breach
      ring.push(state)
      if (ring.length > before + 1) ring.shift()
      const hit = b.hits.find((h) => h.tick === b.tick && h.takenBy !== 'player' && h.died && typeof h.by === 'number')
      const was = ring[ring.length - 2]
      if (hit && ring.length > before && was?.act === 'breach') {
        const p = was.breach.player
        const by = was.breach.actors[hit.by as number]!.at
        const look = forward(p.yaw)
        const off = Math.abs((Math.atan2(look.x * (by.z - p.at.z) - look.z * (by.x - p.at.x), look.x * (by.x - p.at.x) + look.z * (by.z - p.at.z)) * 180) / Math.PI)
        const holding = was.breach.holding !== null || was.breach.useHeld
        const left = b.withYou.length
        const kind = left === 0 ? 'last' : holding && off > 90 ? 'relay' : !holding ? 'walk' : 'other'
        if (wanted === 'any' || wanted === kind) {
          const name = `hit-${park}-${player}-${b.tick}.json`
          writeFileSync(join(outDir, name), JSON.stringify(ring[0]))
          console.log(`${name}: member ${hit.takenBy} by actor ${hit.by} at tick ${b.tick}; ${kind}: striker ${off.toFixed(0)} deg off the look, ${holding ? 'holding' : 'not holding'}, ${left} left`)
          saved++
        }
      }
      const step = nextBreachStep(state, NIGHT_PLAYERS[player], 'escape', player, mind)
      mind = step.mind
      const next = advanceGame(state, { act: 'breach', input: step.input })
      if (!next.ok) throw new Error(`${park} ${player}: refused at tick ${b.tick}`)
      state = next.state
    }
    console.log(`${park} ${player}: ${saved} hits saved`)
  }
