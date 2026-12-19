// Usage: node tools/look/near-door.ts <park> [metres] [--save <file>]
// Look round seventeen (stranger K, s-263: "a box under a red diamond by the sprawling door ... is not a job"): the
// reference park at the door (cutAt, atTheDoor), and every drawn thing within `metres` (default 40) of the player
// that wears a job's sign or could be taken for one, with its distance; the relays as the rules place them.
import { writeFileSync } from 'node:fs'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import { atTheDoor, cutAt } from '../../src/core/testing/cut.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { buildReferencePark } from '../test-door/parks.ts'

const args = process.argv.slice(2)
const name = args[0] as ReferenceParkName
const metres = Number(args[1] && !args[1].startsWith('--') ? args[1] : 40)
const cut = cutAt(buildReferencePark(name)).act
if (cut.act !== 'breach') throw new Error('no breach')
const act = atTheDoor(cut)
const save = args.indexOf('--save')
if (save >= 0) writeFileSync(args[save + 1]!, JSON.stringify(act))
const p = act.breach.player.at
console.log(`player at ${p.x.toFixed(1)},${p.z.toFixed(1)} yaw ${act.breach.player.yaw.toFixed(2)}`)
for (const r of act.level.relays) console.log(`relay ${r.id} ${r.kind} box ${r.box.x.toFixed(1)},${r.box.z.toFixed(1)} ${Math.hypot(r.box.x - p.x, r.box.z - p.z).toFixed(1)} m`)
const v = breachView(act, [])
const near = v.entities
  .map((e) => ({ e, d: Math.hypot(e.at.x - p.x, e.at.z - p.z) }))
  .filter(({ d }) => d <= metres)
  .sort((a, b) => a.d - b.d)
for (const { e, d } of near) if (!/^(tree|plant|fern|grass|rock|ground|rail|fence|path|walk|rain)/.test(e.key)) console.log(`${d.toFixed(1).padStart(5)} m  ${e.key}  ${e.asset}${e.variant !== undefined ? ` v${e.variant}` : ''} at ${e.at.x.toFixed(1)},${e.at.y.toFixed(1)},${e.at.z.toFixed(1)}`)
