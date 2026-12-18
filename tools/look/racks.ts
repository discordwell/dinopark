// Usage: node tools/look/racks.ts <state.json> <out dir> [metres...]   (default 8 15 25)
// Round fifteen, step 4 ("a rack seen through the glass from the path"): from a saved breach state, a state per station
// with rounds on its rack, the player standing the given metres in front of its window (stations face +z) looking at it
// level, named <state>-st<cell>-<metres>m.json, for tools/look/shots.ts to photograph.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { STATION_ROOM } from '../../src/core/data/look.ts'
import { cellX, cellY } from '../../src/core/ids.ts'
import { rackAt } from '../../src/core/breach/power.ts'

const [from, out, ...ms] = process.argv.slice(2)
if (!from || !out) throw new Error('usage: node tools/look/racks.ts <state.json> <out dir> [metres...]')
mkdirSync(out, { recursive: true })
const act = JSON.parse(readFileSync(from, 'utf8')) as BreachAct
const m = act.level.cellWorldMetres
for (const st of act.level.stations) {
  const rounds = rackAt(act.level, act.breach, st.cell)
  if (rounds <= 0) continue
  for (const metres of (ms.length ? ms : ['8', '15', '25']).map(Number)) {
    const x = (cellX(st.cell) + 0.5) * m + STATION_ROOM.rack.x
    const z = (cellY(st.cell) + 0.5) * m + STATION_ROOM.rack.z + metres
    const state = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: { x, z }, yaw: 0, pitch: 0 } } }
    const file = join(out, `${basename(from, '.json')}-st${st.cell}-${metres}m.json`)
    writeFileSync(file, JSON.stringify(state))
    console.log(`${file} rounds ${rounds}`)
  }
}
