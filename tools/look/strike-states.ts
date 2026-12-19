// Usage: node tools/look/strike-states.ts <out dir> [--who firstTimer,backTurner] [--parks compact,sprawling,exposed] [--seeds 1-3] [--most 4]
// Look round twenty-four, step 4 (R154: "a hunter that has closed on a player who is not facing it gets itself seen ...
// and strikes from there after its second in the frame"): staged strikes from scripted nights. Plays each night as
// tools/night-strikes.ts does and, for each hit that lands (a hurt of yours, a man's scene, your death), saves the night
// as it stood 1, 0.75, 0.5 and 0.25 s before it as <out>/strike-<park>-<who>-<seed>-<second>-<striker>-<k>.json (k 4 to
// 1, quarter seconds before), the striker an actor ('a<id>') or the big one ('headline'), at most --most a night, for
// tools/look/strike-frames.ts.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { GameState } from '../../src/contract/game.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { playNight } from '../night-measure.ts'
import { doorNight } from '../night-lead.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const out = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!out) throw new Error('usage: node tools/look/strike-states.ts <out dir>')
mkdirSync(out, { recursive: true })
const whos = flag('--who', 'firstTimer,backTurner').split(',') as BreachProfile[]
const parks = flag('--parks', 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
const [s0, s1] = flag('--seeds', '1-3').split('-').map(Number) as [number, number]
const most = Number(flag('--most', '4'))
const quarter = TICK_HZ / 4

for (const who of whos)
  for (const park of parks)
    for (let seed = s0; seed <= (s1 ?? s0); seed++) {
      const past: GameState[] = []
      let saved = 0
      playNight(doorNight(park, seed), who, (t) => {
        if (t.before.act !== 'breach') return
        past.push(t.before)
        if (past.length > TICK_HZ + 1) past.shift()
        if (saved >= most || t.before.breach.opening !== null) return
        for (const e of t.events) {
          const by = e.kind === 'hurt' ? e.by : e.kind === 'hit' ? e.hit.by : undefined
          if (by === undefined) continue
          const striker = by === 'headline' ? 'headline' : `a${by}`
          const second = Math.round(t.before.breach.tick / TICK_HZ)
          const what = e.kind === 'hurt' ? 'hurt' : e.kind === 'hit' && e.hit.takenBy === 'player' ? 'death' : 'man'
          for (let k = 4; k >= 1; k--) {
            const s = past[past.length - 1 - k * quarter]
            if (!s) continue
            writeFileSync(join(out, `strike-${park}-${who}-${seed}-${second}-${what}-${striker}-${k}.json`), JSON.stringify(s))
          }
          saved++
          console.log(`${park} ${who} ${seed}: ${what} by ${striker} at ${second} s`)
        }
      })
    }
