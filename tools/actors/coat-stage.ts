// Usage: node tools/actors/coat-stage.ts <state.json> <out dir> [--metres 20] [--coat rust]
// Lane/actors round fourteen, step 4 (R150, the owner: "if you spent forever painting a dinosaur, then that painted dinosaur
// should show up a lot"): from a played breach state, stages the player `metres` from a living raptor with others of its pack
// beside it, and from a large animal with a second one stood 6 m beside it, facing the pair; the first of each is painted
// `coat` (the state's `_coats`, which tools/actors/scene-frames.ts hands the actors as window.__fpCoats), the others not.
// Nothing else alive is left within 40 m. Writes coat-<tag>-<raptor|large>-<metres>m.json.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Actor } from '../../src/contract/breach.ts'
import type { GameState } from '../../src/contract/game.ts'
import { raycast } from '../../src/core/geom/ray.ts'
import { levelColliders } from '../../src/level/geometry.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const [stateFile, outDir] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!stateFile || !outDir) throw new Error('usage: node tools/actors/coat-stage.ts <state.json> <out dir>')
const dir: string = outDir
const metres = Number(flag('--metres') ?? 20)
const coat = flag('--coat') ?? 'rust'
const tag = stateFile.replace(/^.*\//, '').replace(/\.json$/, '')
const state = JSON.parse(readFileSync(stateFile, 'utf8')) as Extract<GameState, { act: 'breach' }>
const b = state.breach
const colliders = levelColliders(state.level)
mkdirSync(outDir, { recursive: true })
const yawToward = (from: { x: number; z: number }, to: { x: number; z: number }): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))
const LARGE_KINDS = new Set(['triceratops', 'stegosaurus', 'diplodocus'])
const alive = (a: Actor) => a.mode !== 'dead'

/** A place `metres` from `at` with standing room and a clear line, round the circle from `from`; null if none. */
function eyeOn(at: { x: number; z: number }, keep: ReadonlySet<number>): { x: number; z: number } | null {
  for (let i = 0; i < 36; i++) {
    const turn = (2 * Math.PI * i) / 36
    const eye = { x: at.x + Math.sin(turn) * metres, z: at.z + Math.cos(turn) * metres }
    const dir = { x: (at.x - eye.x) / metres, z: (at.z - eye.z) / metres }
    const room = raycast(colliders, eye, { x: 1, z: 0 }, 0.5) ?? raycast(colliders, eye, { x: -1, z: 0 }, 0.5)
    const wall = raycast(colliders, eye, dir, metres - 2, (c) => c.blocksSight)
    if (!room && !wall) return eye
  }
  return null
}
let written = 0
function write(name: string, actors: readonly Actor[], keep: ReadonlySet<number>, painted: number, mid: { x: number; z: number }) {
  const eye = eyeOn(mid, keep)
  if (!eye) return void console.log(`${name}: no clear place ${metres} m off`)
  const moved = actors.map((o) => (!keep.has(o.id) && alive(o) && Math.hypot(o.at.x - eye.x, o.at.z - eye.z) < 40 + metres ? { ...o, at: { x: o.at.x + 2000, z: o.at.z + 2000 } } : o))
  const staged = { ...state, _coats: { [`actor:${painted}`]: coat }, breach: { ...b, actors: moved, holding: null, map: b.map === null ? null : { ...b.map, raisedSeconds: 0, circle: null, knocked: false }, player: { ...b.player, at: eye, yaw: yawToward(eye, mid), pitch: 0 } } }
  writeFileSync(join(dir, `coat-${tag}-${name}-${metres}m.json`), JSON.stringify(staged))
  console.log(`${name}: actor ${painted} painted ${coat}, kept ${[...keep].join(' ')}, player ${eye.x.toFixed(1)},${eye.z.toFixed(1)}`)
  written++
}
// A raptor and the others of its pack.
const raptor = b.actors.find((a) => alive(a) && a.kind === 'velociraptor' && a.pack !== null && b.actors.some((o) => o.id !== a.id && alive(o) && o.pack === a.pack))
if (raptor) {
  const pack = b.actors.filter((o) => alive(o) && o.pack === raptor.pack)
  const mid = { x: pack.reduce((s, o) => s + o.at.x, 0) / pack.length, z: pack.reduce((s, o) => s + o.at.z, 0) / pack.length }
  write('raptor', b.actors, new Set(pack.map((o) => o.id)), raptor.id, mid)
} else console.log('no raptor pack alive')
// A large animal, and another stood 6 m beside it.
const large = b.actors.filter((a) => alive(a) && LARGE_KINDS.has(a.kind))
if (large.length >= 2) {
  const [first, second] = large as [Actor, Actor]
  const right = { x: Math.cos(first.facing), z: -Math.sin(first.facing) }
  const beside = { ...second, at: { x: first.at.x + right.x * 6, z: first.at.z + right.z * 6 }, facing: first.facing, mode: 'wander' as const }
  const actors = b.actors.map((o) => (o.id === second.id ? beside : o))
  write('large', actors, new Set([first.id, second.id]), first.id, { x: first.at.x + right.x * 3, z: first.at.z + right.z * 3 })
} else console.log(`${large.length} large animals alive: none to pair`)
console.log(`${written} states in ${outDir}`)
