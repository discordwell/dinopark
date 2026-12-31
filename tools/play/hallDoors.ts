// The doors by which he goes down to a hall from above the ground, counted: how many there are and where they stand, and which of them he does not come to, does not come away from, or finds in an animal's pen. No night is played: each zone is laid, and the
// net and his own body are asked.
//
//   node tools/play/hallDoors.ts [--islands=1-60] [--keepers=back|tunnel] [--players=sensible,squares,zoos,breeder] [--days=18,20,22,24] [--jobs=3] [--all]
//
// Islands, days and players go by turns as in noWayOut.ts. ISLES: a folder the islands are kept in, one for each kind of keepers' ways; noWayOut.ts reads the same with the same `--players`. One line a door that has something (`--all`: every door), at the end how many of each kind:
// own (the zone's own way, its feed stall or nest or nets), second (that of a hall that has such a way or lies under its cable), only (the one door of its hall); each at the front of a yard (yard), beside its hall (beside)
// or at the mast's foot (mast).
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { deserialize, serialize } from 'node:v8'
import type { Isle } from '../../src/core/areas/state.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { shutOff, walksOf } from '../../src/core/breach/wayThrough.ts'
import { add, distance, forward, scale } from '../../src/core/geom/vec2.ts'
import { cellOfWorld } from '../../src/core/ids.ts'
import { netOf, nodeNear } from '../../src/core/ground/ways.ts'
import { spotOf } from '../../src/core/ground/world.ts'
import { floorBelow } from '../../src/core/land/place/below.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { getsAway, stoodAt } from './getsOff.ts'
import { seedsOf } from './one-night.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const KEEPERS = arg('keepers', 'back') as 'tunnel' | 'back', DAYS = arg('days', '18,20,22,24').split(',').map(Number), PLAYERS = arg('players', 'sensible,squares,zoos,breeder').split(',') as IslePlayer[], ALL = process.argv.includes('--all')

function isleOf(seed: number): Isle {
  const days = DAYS[seed % DAYS.length]!, player = PLAYERS[seed % PLAYERS.length]!, dir = process.env.ISLES, file = `${dir}/${seed}-${days}.v8`
  if (dir && existsSync(file)) return deserialize(readFileSync(file)) as Isle
  const { isle } = playIsle(seed, landingZoo(seed), player, days, { desk: 'good', keepers: KEEPERS })
  if (dir) { mkdirSync(dir, { recursive: true }); writeFileSync(`${file}.${process.pid}`, serialize(isle)); renameSync(`${file}.${process.pid}`, file) }
  return isle
}

if (process.argv.includes('--one')) {
  const seed = Number(arg('one-of', '')), isle = isleOf(seed), j = startJourney(isle)
  for (const [n, area] of j.areas.entries()) {
    const act = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area } }), { level } = act, { lost } = shutOff(level)
    for (const [z, { room, mast, ways }] of (level.rooms ?? []).entries()) for (const w of ways) {
      if (floorBelow(level.land?.below, w.door.before.x, w.door.before.z) !== undefined) continue
      const kind = w.own !== undefined ? 'own' : ways.length > 1 || distance(room.at, mast.at) < 1 ? 'second' : 'only', stands = w.own !== undefined ? w.own : distance(w.door.at, mast.at) < 3 ? 'mast' : act.park.laid?.houses.some((h) => h.what === 'yard' && [0, 1, 2].some((k) => h.cells.includes(cellOfWorld(add(w.door.at, scale(forward(w.door.facing), k * 12)), level.cellWorldMetres)!))) === true ? 'yard' : 'beside'
      const s = stoodAt(act, w.door.before, w.door.facing + Math.PI), home = nodeNear(netOf(level), 'person', spotOf(level, s.breach.player), 1.5)
      const comes = !lost.some((g) => g.name === 'the door of a hall' && distance(g.at, w.door.before) < 0.1), leaves = home !== -1 && walksOf(level).home[home] === 1 && getsAway(s, level.way!.town.at)
      const cell = cellOfWorld(w.door.before, level.cellWorldMetres), has = [...(comes ? [] : ['not-come-to']), ...(leaves ? [] : ['not-left']), ...(level.animals.some((a) => a.cells.includes(cell!)) ? ['in-a-pen'] : [])]
      if (ALL || has.length > 0) console.log(`${has.join('+') || 'ok'} ${seed} ${area} hall ${z} ${kind}${kind === 'own' ? '' : `, ${ways.length} doors`} door ${w.id} ${stands} at ${w.door.before.x.toFixed(1)},${w.door.before.z.toFixed(1)}`)
      console.log(`#${JSON.stringify([kind, stands, ...has])}`)
    }
  }
  process.exit(0)
}

const todo = seedsOf(arg('islands', '1-60')), count = new Map<string, number>(), add1 = (k: string): void => { count.set(k, (count.get(k) ?? 0) + 1) }
await Promise.all(Array.from({ length: Number(arg('jobs', '3')) }, async () => {
  for (let seed = todo.shift(); seed !== undefined; seed = todo.shift()) {
    const child = spawn(process.execPath, [import.meta.filename, '--one', `--one-of=${seed}`, `--keepers=${KEEPERS}`, `--players=${PLAYERS.join(',')}`, `--days=${DAYS.join(',')}`, ...(ALL ? ['--all'] : [])], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    child.stdout.on('data', (d) => { out += d })
    if ((await new Promise((done) => child.on('close', done))) !== 0) console.log(`ERR ${seed}`)
    for (const line of out.split('\n')) if (line.startsWith('#')) { const [kind, stands, ...has] = JSON.parse(line.slice(1)) as string[]; add1(`${kind} door, ${stands}`); for (const h of has) add1(`${kind} door, ${stands}: ${h}`) } else if (line !== '') console.log(line)
  }
}))
console.log(`${KEEPERS}: ${[...count].sort().map(([k, n]) => `${k} ${n}`).join('; ')}`)
