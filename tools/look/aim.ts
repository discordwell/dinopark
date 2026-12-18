// Usage: node tools/look/aim.ts <from state> <to state> [--at x,z | --station i,metres] [--yaw deg] [--pitch deg]
//          [--ground metres] [--flare metres,secondsLeft] [--map seconds] [--rounds n]
// Round sixteen: stands the player of a saved breach state (.audit/look-states, or a path) where the sight and a shot are
// judged. --at puts the player at world x,z; --station i,metres in front of the level's i-th station, facing its front.
// --yaw: degrees, 0 faces -z (the rules' yaw). --pitch: degrees up; --ground m pitches down so the line of sight meets
// the ground m metres from the eye (a miss drawn landing there). --flare lays a burning flare that far ahead.
// --map raises the map that many seconds. Nothing else of the state changes.
import { readFile, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { PLAYER } from '../../src/core/data/breach.ts'
import { SHOT_READ } from '../../src/core/data/look.ts'
import { forward } from '../../src/core/geom/vec2.ts'
import { cellX, cellY } from '../../src/core/ids.ts'
import type { SiteCell } from '../../src/contract/ids.ts'
import { root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | undefined => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : undefined
}
const [from, to] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!from || !to) throw new Error('usage: node tools/look/aim.ts <from state> <to state> [--at x,z | --station i,metres] [--yaw deg] [--pitch deg] [--ground m] [--flare m,s] [--map s]')
const path = (p: string) => (p.includes('/') ? (isAbsolute(p) ? p : join(root, p)) : join(root, '.audit', 'look-states', p))
const state = JSON.parse(await readFile(path(from), 'utf8'))
const b = state.breach
const m: number = state.level.cellWorldMetres
const rad = (deg: string) => (Number(deg) * Math.PI) / 180

let { at, yaw, pitch } = b.player
const station = flag('--station')
if (station) {
  const [i, metres] = station.split(',').map(Number)
  const cell: SiteCell = state.level.stations[i!].cell
  const c = { x: (cellX(cell) + 0.5) * m, z: (cellY(cell) + 0.5) * m }
  // station.security faces +z: stand out in front of it, looking back at it (yaw 0 faces -z).
  at = { x: c.x, z: c.z + m / 2 + metres! }
  yaw = 0
}
const atFlag = flag('--at')
if (atFlag) {
  const [x, z] = atFlag.split(',').map(Number)
  at = { x, z }
}
if (flag('--yaw') !== undefined) yaw = rad(flag('--yaw')!)
if (flag('--pitch') !== undefined) pitch = rad(flag('--pitch')!)
if (flag('--ground') !== undefined) pitch = -Math.atan((PLAYER.eyeHeight - SHOT_READ.groundMetres) / Number(flag('--ground')))
b.player = { ...b.player, at, yaw, pitch, inside: null, cooldown: 0 }
b.armed = true
if (flag('--rounds') !== undefined) b.rounds = Number(flag('--rounds'))
const flare = flag('--flare')
if (flare) {
  const [metres, secondsLeft] = flare.split(',').map(Number)
  const dir = forward(yaw)
  b.activeFlares = [...b.activeFlares, { id: b.nextId, at: { x: at.x + dir.x * metres!, z: at.z + dir.z * metres! }, secondsLeft }]
}
if (flag('--map') !== undefined && b.map) b.map = { ...b.map, raisedSeconds: Number(flag('--map')) }
await writeFile(path(to), JSON.stringify(state))
console.log(path(to), JSON.stringify(b.player))
