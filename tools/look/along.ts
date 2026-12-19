// Usage: node tools/look/along.ts <state.json> <out dir> fromX,fromZ toX,toZ metres,metres,...
// Look round seventeen: from a saved breach state, one state for each distance: the player on the straight line from
// `from` toward `to`, that many metres short of `to`, facing it, everything else as saved; named <out>/<name>-<m>m.json
// (tools/look/live.ts opens them). For "how does this place read as you walk at it".
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'

const [state, out, from, to, metres] = process.argv.slice(2)
if (!state || !out || !from || !to || !metres) throw new Error('usage: node tools/look/along.ts <state.json> <out dir> fromX,fromZ toX,toZ m,m,...')
const act = JSON.parse(readFileSync(state, 'utf8')) as BreachAct
const [fx, fz] = from.split(',').map(Number) as [number, number]
const [tx, tz] = to.split(',').map(Number) as [number, number]
const length = Math.hypot(tx - fx, tz - fz)
const [ux, uz] = [(tx - fx) / length, (tz - fz) / length]
// forward(yaw) is (-sin yaw, -cos yaw) (src/core/geom/vec2.ts).
const yaw = Math.atan2(-ux, -uz)
mkdirSync(out, { recursive: true })
for (const m of metres.split(',').map(Number)) {
  const at = { x: tx - ux * m, z: tz - uz * m }
  const file = join(out, `${basename(state, '.json')}-${m}m.json`)
  writeFileSync(file, JSON.stringify({ ...act, breach: { ...act.breach, player: { ...act.breach.player, at, yaw, pitch: 0, inside: null } } }))
  console.log(file)
}
