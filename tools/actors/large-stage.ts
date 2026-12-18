// Usage: node tools/actors/large-stage.ts <state.json> <out dir> [--metres 30] [--kinds triceratops,stegosaurus,diplodocus]
// Round seven, step 4 (05 rules 8 and 9: "Come near one and it warns; stay and it charges"; each state readable at 30 m in
// the dark by silhouette and eyes alone): stands the player `metres` from each loose large animal of a played breach
// state, on open ground with a clear line to it and no other living animal within 40 m, facing it, the animal turned to
// the player, in three states: `calm` (wandering, ignoring you), `warns` (warning you, on its ground, planted) and
// `charges` (hostile, charging, at the start of its run). Writes eyes-<tag>-a<actor id>-<state>-<metres>m-k0-n1.json for
// tools/actors/eyes-frames.ts (which takes the lone animal by its id).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ActorAttention } from '../../src/contract/breach.ts'
import type { GameState } from '../../src/contract/game.ts'
import { LARGE, TRUCE } from '../../src/core/data/animals.ts'
import { raycast } from '../../src/core/geom/ray.ts'
import { levelColliders } from '../../src/level/geometry.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const [stateFile, outDir] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!stateFile || !outDir) throw new Error('usage: node tools/actors/large-stage.ts <state.json> <out dir>')
const metres = Number(flag('--metres') ?? 30)
const kinds = (flag('--kinds') ?? 'triceratops,stegosaurus,diplodocus').split(',')
const tag = stateFile.replace(/^.*\//, '').replace(/\.json$/, '')
const state = JSON.parse(readFileSync(stateFile, 'utf8')) as Extract<GameState, { act: 'breach' }>
const b = state.breach
const colliders = levelColliders(state.level)
mkdirSync(outDir, { recursive: true })
const yawToward = (from: { x: number; z: number }, to: { x: number; z: number }): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))
const STATES: Record<string, { mode: 'wander' | 'charge'; att: ActorAttention; timer: number }> = {
  calm: { mode: 'wander', att: { state: 'ignoring', seconds: 0, by: null, noticed: 0 }, timer: 0 },
  warns: { mode: 'wander', att: { state: 'warning', seconds: TRUCE.warnBeforeAttackSeconds, by: 'ground', noticed: 0, warned: 1 }, timer: 0 },
  charges: { mode: 'charge', att: { state: 'hostile', seconds: TRUCE.groundHostileSeconds, by: 'ground', noticed: 0 }, timer: LARGE.chargeWindupSeconds },
}
let written = 0
for (const a of b.actors) {
  if (a.mode === 'dead' || !kinds.includes(a.kind) || a.pack !== null) continue
  for (let i = 0; i < 36; i++) {
    const turn = (2 * Math.PI * i) / 36
    const at = { x: a.at.x + Math.sin(turn) * metres, z: a.at.z + Math.cos(turn) * metres }
    const room = raycast(colliders, at, { x: 1, z: 0 }, 0.5) ?? raycast(colliders, at, { x: -1, z: 0 }, 0.5)
    const dir = { x: (a.at.x - at.x) / metres, z: (a.at.z - at.z) / metres }
    const wall = raycast(colliders, at, dir, metres - 2, (c) => c.blocksSight)
    const others = b.actors.some((o) => o.id !== a.id && o.mode !== 'dead' && Math.hypot(o.at.x - at.x, o.at.z - at.z) < 40)
    if (room || wall || others) continue
    for (const [name, s] of Object.entries(STATES)) {
      const attention = [...b.attention]
      attention[a.id] = s.att
      const actors = b.actors.map((o) => (o.id === a.id ? { ...o, mode: s.mode, timer: s.timer, facing: yawToward(o.at, at), ...(name === 'warns' ? { planted: LARGE.plantMetres } : {}) } : o))
      const staged = { ...state, breach: { ...b, actors, attention, holding: null, flares: 0, map: b.map === null ? null : { ...b.map, raisedSeconds: 0, circle: null, knocked: false }, player: { ...b.player, at, yaw: yawToward(at, a.at), pitch: 0 } } }
      writeFileSync(join(outDir, `eyes-${tag}-a${a.id}-${name}-${metres}m-k0-n1.json`), JSON.stringify(staged))
      written++
    }
    console.log(`${a.kind} ${a.id}: player ${at.x.toFixed(1)},${at.z.toFixed(1)}`)
    break
  }
}
console.log(`${written} states in ${outDir}`)
