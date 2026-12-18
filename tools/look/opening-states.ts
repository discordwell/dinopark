// Usage: node tools/look/opening-states.ts <out dir> [--parks compact,...] [--still]
// Round fifteen, step 5 (keycaps): plays each reference park's opening from the cut with the scripted runner (or,
// with --still, standing still until caught and then running) and saves the state at the first frame of each keycap
// the view shows (Shift W in the tunnel, E at the door, E at the map), named <park>-<keys>-<beat>.json.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../../src/core/testing/cut.ts'
import { REFERENCE_PARK_NAMES, type ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { keycapLine } from '../../src/core/view/keycaps.ts'
import { buildReferencePark } from '../test-door/parks.ts'

const args = process.argv.slice(2)
const out = args[0]
if (!out || out.startsWith('--')) throw new Error('usage: node tools/look/opening-states.ts <out dir> [--parks ...] [--still]')
mkdirSync(out, { recursive: true })
const i = args.indexOf('--parks')
const parks = (i >= 0 ? args[i + 1]!.split(',') : REFERENCE_PARK_NAMES) as ReferenceParkName[]
const still = args.includes('--still')
for (const name of parks) {
  const cut = cutAt(buildReferencePark(name)).act
  if (cut.act !== 'breach') continue
  let act: BreachAct = cut
  void atTheDoor
  const seen = new Set<string>()
  for (let t = 0; t < 120 * 30 && act.breach.opening !== null; t++) {
    const line = keycapLine(act)
    const key = `${line}-${act.breach.opening.beat}`
    if (line !== '' && !seen.has(key)) {
      seen.add(key)
      const file = join(out, `${name}-${line.replace(/ /g, '')}-${act.breach.opening.beat}.json`)
      writeFileSync(file, JSON.stringify(act))
      console.log(file)
    }
    const caught = (act.breach.opening.deaths ?? 0) > 0
    const next = advanceBreach(act, still && !caught ? IDLE_INPUT : nextOpeningInput(act))
    if (next.state.act !== 'breach') break
    act = next.state
  }
}
