// Usage: node tools/look/job-lamps.ts <state.json> <out dir> [metres...]   (default 6 15 30)
// Round fifteen, step 4 ("a job's box shows one red lamp for each pack in earshot"): from a saved breach state, a state
// per job not yet pulled with the player standing the given metres out from its box's front, looking at it level, named
// <state>-job<relay>-<metres>m.json for tools/look/shots.ts; prints the packs in earshot the lamps count.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { doorRelaysOf } from '../../src/core/breach/power.ts'
import { packsInEarshot } from '../../src/core/view/jobs.ts'

const [from, out, ...ms] = process.argv.slice(2)
if (!from || !out) throw new Error('usage: node tools/look/job-lamps.ts <state.json> <out dir> [metres...]')
mkdirSync(out, { recursive: true })
const act = JSON.parse(readFileSync(from, 'utf8')) as BreachAct
for (const id of doorRelaysOf(act.level)) {
  const r = act.level.relays.find((x) => x.id === id)!
  if (act.breach.relaysOn[id]) continue
  const f = r.facing ?? 0
  for (const metres of (ms.length ? ms : ['6', '15', '30']).map(Number)) {
    const at = { x: r.box.x + Math.sin(f) * metres, z: r.box.z + Math.cos(f) * metres }
    const state = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at, yaw: f, pitch: 0 } } }
    const file = join(out, `${basename(from, '.json')}-job${id}-${metres}m.json`)
    writeFileSync(file, JSON.stringify(state))
    console.log(`${file} packs in earshot ${packsInEarshot(act.breach, r.box)}`)
  }
}
