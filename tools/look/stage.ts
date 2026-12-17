// Usage: node tools/look/stage.ts <from state> <to state> x,z yawDegrees [--members n] [--breaks n]
// Sets a scene for tools/look/walk.ts: takes a saved breach state (.audit/look-states) and puts the
// player at x,z (world metres) facing yawDegrees (0 faces -z, 180 faces +z), with the first n
// members of the detail with you (default: those already with you) walking your trail behind you,
// the companion clock at rest (with `--breaks n` it has broken n times before: R55's second time). Nothing else changes: the animals, the relays and the clock are the
// saved run's. Real keys then play the scene from there.
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { GameState } from '../../src/contract/game.ts'
import { COMPANION } from '../../src/core/data/breach.ts'
import { forward } from '../../src/core/geom/vec2.ts'
import { root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? null) : null
}
const [from, to, where, yawDegrees] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!from || !to || !where || yawDegrees === undefined) throw new Error('usage: node tools/look/stage.ts <from> <to> x,z yawDegrees [--members n]')
const dir = join(root, '.audit', 'look-states')
const game = JSON.parse(await readFile(join(dir, from), 'utf8')) as GameState
if (game.act !== 'breach') throw new Error(`${from} is not a breach state`)
const [x, z] = where.split(',').map(Number) as [number, number]
const yaw = (Number(yawDegrees) * Math.PI) / 180
const ahead = forward(yaw)
const b = game.breach
const n = flag('--members')
const withYou = n === null ? b.withYou : game.park.detail.slice(0, Number(n)).map((d) => d.id)
// The trail runs back from you the way you came, one point a metre, oldest first.
const steps = COMPANION.trailPoints
const first = b.trail.length > 0 ? b.trail[0]!.seq : 0
const trail = Array.from({ length: steps }, (_, i) => {
  const back = steps - 1 - i
  return { seq: first + i, at: { x: x - ahead.x * back * COMPANION.trailStepMetres, z: z - ahead.z * back * COMPANION.trailStepMetres } }
})
const party = withYou.map((member, i) => {
  const back = COMPANION.followMetres * (i + 1)
  const seq = first + steps - 1 - Math.round(back / COMPANION.trailStepMetres)
  return { member, at: { x: x - ahead.x * back, z: z - ahead.z * back }, facing: yaw, next: seq + 1 }
})
const staged: GameState = {
  ...game,
  breach: {
    ...b,
    player: { ...b.player, at: { x, z }, yaw, pitch: 0 },
    withYou,
    waiting: b.waiting.map((w) => ({ ...w, members: w.members.filter((m) => !withYou.includes(m)) })),
    party,
    trail,
    companion: { seconds: 0, stage: 'quiet', breaks: Number(flag('--breaks') ?? 0) },
  },
}
await writeFile(join(dir, to), JSON.stringify(staged))
console.log(`${to}: you at ${x}, ${z} facing ${yawDegrees}, with ${withYou.join(', ')}`)
