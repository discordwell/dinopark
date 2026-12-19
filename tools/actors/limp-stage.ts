// Usage: node tools/actors/limp-stage.ts <state.json> <out dir> [--metres 30]
// Lane/actors round fourteen, step 3 ("From behind at 30 m a player who wounded an animal sees that it worked"; "The big one
// turned by three hits must leave the frame walking, never vanish"): from a played breach state, stages the player `metres`
// behind an animal walking home, on its line home, facing it, so it walks away from the eye. Three states:
//   large-hurt   the first living large animal with a pen, damaged (as a man's stun leaves it), resting so the rules walk it home
//   big-hurt     the big one, damaged, 'away', standing where that large animal stood, walking to its own pen
//   big-turned   the same, whole (what the rules leave after three hits turn it)
// Writes limp-<tag>-<name>-<metres>m.json for tools/actors/scene-frames.ts.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Actor } from '../../src/contract/breach.ts'
import type { GameState } from '../../src/contract/game.ts'
import { penCentre } from '../../src/core/breach/animals/spawn.ts'
import { raycast } from '../../src/core/geom/ray.ts'
import { levelColliders } from '../../src/level/geometry.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const [stateFile, outDir] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!stateFile || !outDir) throw new Error('usage: node tools/actors/limp-stage.ts <state.json> <out dir>')
const metres = Number(flag('--metres') ?? 30)
const tag = stateFile.replace(/^.*\//, '').replace(/\.json$/, '')
const state = JSON.parse(readFileSync(stateFile, 'utf8')) as Extract<GameState, { act: 'breach' }>
const b = state.breach
const level = state.level
const colliders = levelColliders(level)
mkdirSync(outDir, { recursive: true })
const yawToward = (from: { x: number; z: number }, to: { x: number; z: number }): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))
const LARGE_KINDS = new Set(['triceratops', 'stegosaurus', 'diplodocus'])

/** Where to stand `metres` behind `at` on its way to `home`, with standing room and a clear line; null if there is none. */
function behind(at: { x: number; z: number }, home: { x: number; z: number }): { x: number; z: number } | null {
  const gap = Math.hypot(home.x - at.x, home.z - at.z)
  if (gap < 20) return null
  const dir = { x: (home.x - at.x) / gap, z: (home.z - at.z) / gap }
  const eye = { x: at.x - dir.x * metres, z: at.z - dir.z * metres }
  const room = raycast(colliders, eye, { x: 1, z: 0 }, 0.5) ?? raycast(colliders, eye, { x: -1, z: 0 }, 0.5)
  const wall = raycast(colliders, eye, dir, metres - 2, (c) => c.blocksSight)
  return room || wall ? null : eye
}

let written = 0
const write = (name: string, breach: typeof b, eye: { x: number; z: number }, at: { x: number; z: number }) => {
  const staged = { ...state, breach: { ...breach, holding: null, map: breach.map === null ? null : { ...breach.map, raisedSeconds: 0, circle: null, knocked: false }, player: { ...breach.player, at: eye, yaw: yawToward(eye, at), pitch: 0 } } }
  writeFileSync(join(outDir, `limp-${tag}-${name}-${metres}m.json`), JSON.stringify(staged))
  console.log(`${name}: at ${at.x.toFixed(1)},${at.z.toFixed(1)}, player ${eye.x.toFixed(1)},${eye.z.toFixed(1)}`)
  written++
}
// Nothing else alive within 40 m of the eye, so the frame holds the one.
const clearOf = (eye: { x: number; z: number }, but: number | null): Actor[] =>
  b.actors.map((o) => (o.id !== but && o.mode !== 'dead' && Math.hypot(o.at.x - eye.x, o.at.z - eye.z) < 40 ? { ...o, at: { x: o.at.x + 2000, z: o.at.z + 2000 } } : o))

for (const a of b.actors) {
  if (a.mode === 'dead' || a.pen === null || !LARGE_KINDS.has(a.kind)) continue
  const home = penCentre(level, a.pen)
  const eye = behind(a.at, home)
  if (!eye) continue
  const actors = clearOf(eye, a.id).map((o) => (o.id === a.id ? { ...o, mode: 'rest' as const, timer: 60, damaged: true as const, facing: yawToward(o.at, home) } : o))
  write(`large-hurt-${a.kind}`, { ...b, actors }, eye, a.at)
  const big = level.bigOne
  if (big) {
    const bigHome = penCentre(level, big.pen)
    const bigEye = behind(a.at, bigHome)
    if (bigEye) {
      const { until: _u, stunned: _s, damaged: _d, goal: _g, hits: _h, ...rest } = b.headline
      const away = { ...rest, phase: 'away' as const, at: a.at, facing: yawToward(a.at, bigHome), unseenFor: 0 }
      const others = clearOf(bigEye, null)
      write('big-hurt', { ...b, actors: others, headline: { ...away, damaged: true } }, bigEye, a.at)
      write('big-turned', { ...b, actors: others, headline: away }, bigEye, a.at)
    }
  }
  break
}
console.log(`${written} states in ${outDir}`)
