// The ends of his keepers' tunnels by night: what he comes up against out of each arch. No night is played: each zone is laid, and his own body walks up the ramp.
//
//   node tools/play/arches.ts [--islands=1-60] [--keepers=tunnel|back] [--jobs=6] [--all]
//
// The islands, their days and ISLES as in noWayOut.ts. One line an arch that has something (`--all`: every arch), at the end how many of each:
//
// - stopped: from the foot of the ramp straight on he is stopped less than a metre past its head: he comes up against something, and has to see that he can turn.
// - held: he does not get away from there at all.
// - swells: within three metres past the head the ground is a third of a metre off the level: his walk goes on up its roll there, or a pen's floor begins.
import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
import { add, dot, scale, sub, type Vec2 } from '../../src/core/geom/vec2.ts'
import { groundAt, inTheWay, isEdge, worldOf } from '../../src/core/ground/world.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { getsAway, goesOn, stoodAt, turnTo } from './getsOff.ts'
import { seedsOf } from './one-night.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const KEEPERS = arg('keepers', 'tunnel') as 'tunnel' | 'back', DAYS = [18, 20, 22, 24], ALL = process.argv.includes('--all')

if (process.argv.includes('--one')) {
  const seed = Number(arg('one-of', '')), days = DAYS[seed % DAYS.length]!, kept = `${process.env.ISLES}/${seed}-${days}.v8`
  const isle = process.env.ISLES && existsSync(kept) ? deserialize(readFileSync(kept)) as Isle : playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good', keepers: KEEPERS }).isle, j = startJourney(isle)
  for (const [n, area] of j.areas.entries()) {
    const act = layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area } }), { level } = act
    for (const m of level.land?.below?.mouths ?? []) {
      const at = (u: number): Vec2 => add(m.at, scale(m.out, u)), foot = stoodAt(act, at(1), turnTo(m.at, 0, at(1)))
      const up = goesOn(foot, Math.ceil((m.long + 6) * TICK_HZ), (a) => (dot(sub(a.breach.player.at, at(m.long)), m.out) > 3 ? null : { moveZ: 1 })).act, p = up.breach.player.at, past = dot(sub(p, at(m.long)), m.out)
      const swell = Math.max(...[0.8, 1.5, 2, 2.5, 3].map((u) => Math.abs(groundAt(level, at(m.long + u)))))
      const steep = Math.max(...[0.5, 1, 1.5, 2, 2.5].map((u) => Math.abs(groundAt(level, at(m.long + u + 0.5)) - groundAt(level, at(m.long + u))) / 0.5))
      const has = [...(past < 1 ? ['stopped'] : []), ...(past < 1 && !getsAway(up, level.way!.town.at) ? ['held'] : []), ...(swell >= 0.35 ? ['swells'] : [])], ahead = add(p, scale(m.out, 0.3))
      const by = past >= 1 ? [] : [...new Set(collidersIn(worldOf(level).set, { min: sub(ahead, { x: 1, z: 1 }), max: add(ahead, { x: 1, z: 1 }) }, (c) => c.blocksMove && c.lets !== 'person' && !isEdge(c) && inTheWay(c, groundAt(level, p), 1.6)).filter((c) => signedDistance(c.shape, ahead).distance < 0.5).map((c) => c.id))]
      if (ALL || has.length > 0) console.log(`${has.join('+') || 'ok'} ${seed}:${days} ${area} arch ${m.cell} out ${m.out.x},${m.out.z}: ${past.toFixed(2)} m past the head${by.length === 0 ? '' : ` at ${by.join(', ')}`}, ground there ${swell.toFixed(2)}, ${steep.toFixed(2)} a metre at the steepest`)
      console.log(`#${JSON.stringify(has)}`)
    }
  }
  process.exit(0)
}

const todo = seedsOf(arg('islands', '1-60')), count = { arches: 0, stopped: 0, held: 0, swells: 0 }
await Promise.all(Array.from({ length: Number(arg('jobs', '3')) }, async () => {
  for (let seed = todo.shift(); seed !== undefined; seed = todo.shift()) {
    const child = spawn(process.execPath, [import.meta.filename, '--one', `--one-of=${seed}`, `--keepers=${KEEPERS}`, ...(ALL ? ['--all'] : [])], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    child.stdout.on('data', (d) => { out += d })
    const code = await new Promise((done) => child.on('close', done))
    if (code !== 0) console.log(`ERR ${seed}`)
    for (const line of out.split('\n')) if (line.startsWith('#')) { count.arches++; for (const k of JSON.parse(line.slice(1)) as ('stopped' | 'held' | 'swells')[]) count[k]++ } else if (line !== '') console.log(line)
  }
}))
console.log(`${KEEPERS}: ${count.arches} arches; ${count.stopped} he is stopped at, ${count.held} hold him, ${count.swells} swell`)
