// Usage: node tools/actors/shot-stage.ts <state.json> <out dir> [--metres 10,20,30] [--kind velociraptor,compy] [--per 2] [--aside deg] [--aim] [--from deg]
// Round six, step 2 ("a hit is seen on the animal at once ... on a raptor at 10, 20 and 30 metres"): stands the player,
// armed, at each distance from living animals of the given kinds in a played breach state, on open ground with a clear
// line to the animal (nothing that blocks sight, the rules' fireRay), facing its middle, and writes each as a shot state
// tools/actors/shot-frames.ts draws: shot-<kind>-<metres>m-<tick>-a<actor>-<rounds>.json. The animal is left as the
// rules had it (feeding, resting, walking); the trigger is pulled by shot-frames.ts. --aside turns the eye that many degrees
// right of the animal, so it stands left of the rifle in the frame (tools/actors/feed-frames.ts looks without firing);
// --aim pitches the eye to the animal's eyes (EYES.assets watch height), as one aims at what one means to shoot.
// --from starts the search round the animal that many degrees from its rules facing (180: the side the drawn animal faces).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { GameState } from '../../src/contract/game.ts'
import { PLAYER, SHOT_RADIUS } from '../../src/core/data/breach.ts'
import { EYES } from '../../src/core/data/look.ts'
import { raycast } from '../../src/core/geom/ray.ts'
import { levelColliders } from '../../src/level/geometry.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const [stateFile, outDir] = args
if (!stateFile || !outDir) throw new Error('usage: node tools/actors/shot-stage.ts <state.json> <out dir>')
const metres = (flag('--metres') ?? '10,20,30').split(',').map(Number)
const kinds = (flag('--kind') ?? 'velociraptor').split(',')
const per = Number(flag('--per') ?? 2)
const aside = (Number(flag('--aside') ?? 0) * Math.PI) / 180
const aim = args.includes('--aim')
const from = (Number(flag('--from') ?? 0) * Math.PI) / 180
const state = JSON.parse(readFileSync(stateFile, 'utf8')) as Extract<GameState, { act: 'breach' }>
const b = state.breach
const colliders = levelColliders(state.level)
mkdirSync(outDir, { recursive: true })
/** Round the circle, every 10 degrees, from where the animal faces. */
const TURNS = 36
let written = 0
for (const d of metres) {
  let found = 0
  for (const a of b.actors) {
    if (found >= per) break
    if (a.mode === 'dead' || !kinds.includes(a.kind) || b.opening !== null) continue
    for (let i = 0; i < TURNS; i++) {
      const turn = a.facing + from + (2 * Math.PI * i) / TURNS
      const dir = { x: -Math.sin(turn), z: -Math.cos(turn) }
      const at = { x: a.at.x - dir.x * d, z: a.at.z - dir.z * d }
      // Standing room, and a clear line to the animal's near side (sight-blocking colliders, as fireRay).
      const room = raycast(colliders, at, { x: 1, z: 0 }, 0.4) ?? raycast(colliders, at, { x: -1, z: 0 }, 0.4)
      const wall = raycast(colliders, at, dir, d - SHOT_RADIUS[a.kind as keyof typeof SHOT_RADIUS], (c) => c.blocksSight)
      const others = b.actors.some((o) => o.id !== a.id && o.mode !== 'dead' && Math.hypot(o.at.x - at.x, o.at.z - at.z) < d * 0.6)
      if (room || wall || others) continue
      const yaw = Math.atan2(-dir.x, -dir.z) - aside
      const eyes = (EYES.assets as Record<string, { watch?: readonly number[] }>)[`animal.${a.kind}`]?.watch?.[1]
      const pitch = aim && eyes !== undefined ? Math.atan2(eyes - PLAYER.eyeHeight, d) : 0
      const staged = { ...state, breach: { ...b, armed: true, rounds: Math.max(b.rounds, 12), map: b.map === null ? null : { ...b.map, raisedSeconds: 0, circle: null, knocked: false }, player: { ...b.player, at, yaw, pitch } } }
      const name = `shot-${a.kind}-${d}m-${b.tick}-a${a.id}-${a.rounds}.json`
      writeFileSync(join(outDir, name), JSON.stringify(staged))
      console.log(`${name}: ${a.mode} at ${a.at.x.toFixed(1)},${a.at.z.toFixed(1)}, player ${at.x.toFixed(1)},${at.z.toFixed(1)}`)
      found++
      written++
      break
    }
  }
  if (found === 0) console.log(`no ${kinds.join('/')} with a clear line at ${d} m`)
}
console.log(`${written} states in ${outDir}`)
