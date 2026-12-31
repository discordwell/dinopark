// The rails of his coasters by night: where nothing is seen to hold them. No night is played: a scripted builder's zoo is laid, and its rails are gone along two metres at a time.
//
//   node tools/play/railsHeld.ts [--zoos=240-279] [--jobs=6]
//
// The zoos are those of testing/coasterNight.ts, whatever stands in them. A line for each stretch that has no post near and no girder under it, over a man's reach: from and to, how high over the ground it goes; at the end how many of
// how many coasters. ZOOS: a folder where the played zoos are kept, and found again. `hangs`: four metres up and more, as coaster.test.ts asks it; `breaks`: a girder broken off lower than that.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { deserialize, serialize } from 'node:v8'
import type { Seed } from '../../src/contract/ids.ts'
import { onRails } from '../../src/core/breach/coasters.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { COASTER_STANDS as K } from '../../src/core/data/ownNight.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { seedsOf } from './one-night.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
/** Over a man's reach, metres; and as high as coaster.test.ts asks it. */
const REACH = 2.6, HIGH = 4

if (process.argv.includes('--one')) {
  const seed = Number(arg('one-of', '')), kept = `${process.env.ZOOS}/${seed}.v8`, park = process.env.ZOOS && existsSync(kept) ? deserialize(readFileSync(kept)) as FbPark : playRunning(seed, 'follower', { days: 16, leaves: true, lines: 'good', coasters: 'good', answers: 'closed' }).run.park
  if (process.env.ZOOS && !existsSync(kept)) { mkdirSync(process.env.ZOOS, { recursive: true }); writeFileSync(kept, serialize(park)) }
  if (!park.coasters?.length) process.exit(0)
  const { level } = withOneNight(atTheDoor(nightOf(park, seed as Seed).act)), P = K.platform.half, glass = level.own?.glass ?? []
  for (const [k, c] of (level.own?.coasters ?? []).entries()) {
    const near = c.of.look === 'timber' ? 17 : 46, out: { from: number; to: number; least: number; most: number }[] = []
    for (let m = P + 1; m <= c.long - P - 1; m += 1) {
      const p = onRails(c, m), up = p.y - groundAt(level, p), by = Math.min(Infinity, ...c.bents.map((q) => { const d = Math.abs(q.m - m); return Math.min(d, c.long - d) }))
      const held = by <= near || c.girders.some((g) => m >= g.from - 0.1 && m <= g.to + 0.1) || glass.some((g) => g.ribs.some((r) => distance(r.at, p) < 3))
      if (held || up < REACH) continue
      const last = out.at(-1)
      if (last !== undefined && last.to === m - 1) { last.to = m; last.least = Math.min(last.least, up); last.most = Math.max(last.most, up) } else out.push({ from: m, to: m, least: up, most: up })
    }
    for (const s of out) console.log(`${s.most >= HIGH ? 'hangs' : 'breaks'} zoo ${seed} coaster ${k} (${c.of.look}, ${c.long.toFixed(0)} m): ${s.from.toFixed(0)} to ${s.to.toFixed(0)} m, ${s.least.toFixed(1)} to ${s.most.toFixed(1)} m up`)
    console.log(`#${JSON.stringify([out.some((s) => s.most >= HIGH), out.length > 0])}`)
  }
  process.exit(0)
}

const todo = seedsOf(arg('zoos', '240-279')), count = { coasters: 0, hang: 0, any: 0 }
await Promise.all(Array.from({ length: Number(arg('jobs', '3')) }, async () => {
  for (let seed = todo.shift(); seed !== undefined; seed = todo.shift()) {
    const child = spawn(process.execPath, [import.meta.filename, '--one', `--one-of=${seed}`], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    child.stdout.on('data', (d) => { out += d })
    const code = await new Promise((done) => child.on('close', done))
    if (code !== 0) console.log(`ERR ${seed}`)
    for (const line of out.split('\n')) if (line.startsWith('#')) { const [hang, any] = JSON.parse(line.slice(1)) as [boolean, boolean]; count.coasters++; if (hang) count.hang++; if (any) count.any++ } else if (line !== '') console.log(line)
  }
}))
console.log(`${count.coasters} coasters: ${count.hang} with a stretch that hangs four metres up or more, ${count.any} with one over a man's reach`)
