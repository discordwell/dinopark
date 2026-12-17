// Usage: node tools/look/tableau.ts <from state> <to state> x,z yawDegrees "<animal>" ...
// Sets out animals for tools/look/frames.ts to photograph as drawn (it steps no tick, so nothing
// moves and the attention stays as set): from a saved breach state, the player at x,z facing
// yawDegrees (0 faces -z), and in place of its animals the ones listed, each
//   kind:state:metres:bearing[:count[:mode[:timer]]]
// e.g. "velociraptor:warning:12:-10:3": three raptors 12 m off, 10 degrees left of where you look,
// warned (by sight), facing you and standing at their mark. `state` is ignoring (feeding, side on),
// looking (feeding, its sight clock running), warning or hostile (coming, mode stalk). A pack stands
// spread across, a metre and a half apart; `mode` and `timer` set the rules' mode outright (a
// diplodocus in `swing` 0.1 s before its stamp lands, say). Nothing else of the state changes.
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Actor, ActorAttention } from '../../src/contract/breach.ts'
import type { GameState } from '../../src/contract/game.ts'
import { HUNTER_SIGHT } from '../../src/core/data/animals.ts'
import { COMPANION } from '../../src/core/data/breach.ts'
import { forward, right } from '../../src/core/geom/vec2.ts'
import { actorId, packId } from '../../src/core/ids.ts'
import { root } from '../drive.ts'

// `--warned-for s` (default 2): the companion clock stands this many seconds past its warning, how far a warned animal's warn has played.
const argv = process.argv.slice(2)
const flagAt = argv.indexOf('--warned-for')
const warnedFor = flagAt >= 0 ? Number(argv.splice(flagAt, 2)[1]) : 2
const [from, to, where, yawDegrees, ...animals] = argv
if (!from || !to || !where || yawDegrees === undefined) throw new Error('usage: node tools/look/tableau.ts <from> <to> x,z yawDegrees "kind:state:metres:bearing[:count]" ...')
const dir = join(root, '.audit', 'look-states')
const game = JSON.parse(await readFile(join(dir, from), 'utf8')) as GameState
if (game.act !== 'breach') throw new Error(`${from} is not a breach state`)
const [x, z] = where.split(',').map(Number) as [number, number]
const yaw = (Number(yawDegrees) * Math.PI) / 180
const PACKED = new Set(['compy', 'velociraptor', 'dilophosaurus'])
const actors: Actor[] = []
const attention: ActorAttention[] = []
animals.forEach((spec, group) => {
  const [kind, state, metres, bearing, count = '1', mode, timer = '0'] = spec.split(':') as [Actor['kind'], string, string, string, string?, Actor['mode']?, string?]
  const turn = yaw - (Number(bearing) * Math.PI) / 180
  const ahead = forward(turn)
  const side = right(turn)
  for (let i = 0; i < Number(count); i++) {
    const across = (i - (Number(count) - 1) / 2) * 1.5
    const at = { x: x + ahead.x * Number(metres) + side.x * across, z: z + ahead.z * Number(metres) + side.z * across }
    // Its yaw toward you (the rules' facing; 0 faces -z), or side on while it feeds.
    const toYou = Math.atan2(-(x - at.x), -(z - at.z))
    const feeding = state === 'ignoring' || state === 'looking'
    actors.push({ id: actorId(actors.length), kind, at, facing: state === 'ignoring' ? toYou + Math.PI / 2 : toYou, mode: mode ?? (feeding ? 'feeding' : 'stalk'), timer: Number(timer), rounds: 1, pack: PACKED.has(kind) ? packId(group) : null, pen: null, cause: null } as Actor)
    attention.push(
      state === 'ignoring' ? { state: 'ignoring', seconds: 0, by: null, noticed: 0 }
      : state === 'looking' ? { state: 'ignoring', seconds: 0, by: null, noticed: HUNTER_SIGHT.warnSeconds / 2 }
      : { state: state as 'warning' | 'hostile', seconds: state === 'hostile' ? HUNTER_SIGHT.hostileForSeconds : 0, by: 'companion', noticed: 0 },
    )
  }
})
const staged: GameState = { ...game, breach: { ...game.breach, player: { ...game.breach.player, at: { x, z }, yaw, pitch: 0 }, actors, attention, party: [], withYou: [], companion: attention.some((a) => a.state === 'warning') ? { ...game.breach.companion, seconds: COMPANION.warnSeconds + warnedFor, stage: 'warning' } : game.breach.companion } }
await writeFile(join(dir, to), JSON.stringify(staged))
console.log(`${to}: you at ${x}, ${z} facing ${yawDegrees}; ${actors.length} animals`)
