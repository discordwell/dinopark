/**
 * The roads of a night by themselves: written down once from their islands, and laid from that alone, a second a road and no island played; so two versions lay the same roads.
 *   node tools/play/roadAlone.ts --keep=FILE [--jobs=6] 861:20:squares:1 ...            every road of the nights on these islands (seed, days, player, his purse in shares of what he has), one JSON a line
 *   node tools/play/roadAlone.ts --keep=FILE --islands=1-50 --players=squares,zoos,breeder,hasty --purses=1,0.8,1.3 [--days=18,20,22,24]      the islands of tools/areas/census.sh
 *   node tools/play/roadAlone.ts FILE [--only=WORDS] [--part=1/4] [--tell]    what of each is not come to from its beginning (its huts, gates and jeep, the dead by it, rounds, shut entrances), and by what; how many
 * `--tell`: of each road its gates, its huts and how far they stand off its arms and off the land's end, whatever is come to.
 */
import { spawn } from 'node:child_process'
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import type { RoadSpec } from '../../src/contract/journey.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { onGround, shutOff, walksOf } from '../../src/core/breach/wayThrough.ts'
import { CELL_WORLD_METRES } from '../../src/core/data/scale.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import { isReached } from '../../src/core/ground/ways.ts'
import { roadFrom, startJourney } from '../../src/core/journey/areas.ts'
import { roadNight } from '../../src/core/journey/road.ts'
import { offLine } from '../../src/core/journey/roadLine.ts'
import { byGate } from '../../src/core/journey/shutGates.ts'
import { oneNight } from '../../src/core/testing/oneNight.ts'
import { seedsOf } from './one-night.ts'

interface Kept { readonly name: string; readonly road: RoadSpec }
const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const files = process.argv.slice(2).filter((a) => !a.startsWith('--')), at = (p: Vec2): string => `${p.x.toFixed(1)},${p.z.toFixed(1)}`

if (process.argv.includes('--one')) {
  const [seed, days, player, purse] = files[0]!.split(':') as [string, string, IslePlayer, string], zoo = landingZoo(Number(seed))
  const isle = playIsle(Number(seed), { ...zoo, cashM: zoo.cashM * Number(purse) }, player, Number(days), { desk: 'good' }).isle, begun = startJourney(isle)
  for (const [n, from] of begun.areas.entries()) { const seen = begun.areas.slice(0, n + 1); console.log(JSON.stringify({ name: `${files[0]} road from ${from}`, road: roadFrom(isle, { ...begun, seen, done: seen }) } satisfies Kept)) }
} else if (arg('keep', '') !== '') {
  // Turn about, as nightGround.ts has them.
  const players = arg('players', 'squares').split(','), purses = arg('purses', '1').split(','), days = arg('days', '18,20,22,24').split(','), [P, U] = [players.length, purses.length], out = arg('keep', '')
  const todo = arg('islands', '') === '' ? files : seedsOf(arg('islands', '')).map(Number).map((s) => `${s}:${days[Math.floor(s / (P * U)) % days.length]}:${players[s % P]}:${purses[Math.floor(s / P) % U]}`)
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, '')
  await Promise.all(Array.from({ length: Number(arg('jobs', '6')) }, async () => {
    for (let next = todo.shift(); next !== undefined; next = todo.shift()) {
      const child = spawn(process.execPath, [import.meta.filename, '--one', next], { stdio: ['ignore', 'pipe', 'inherit'] })
      let text = ''
      child.stdout.on('data', (d) => { text += d })
      await new Promise((done) => child.on('close', done))
      appendFileSync(out, text)
    }
  }))
  console.log(`${readFileSync(out, 'utf8').split('\n').filter(Boolean).length} roads kept`)
} else {
  const [k, of] = arg('part', '1/1').split('/').map(Number) as [number, number], all = readFileSync(files[0]!, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as Kept).filter(({ name }) => name.includes(arg('only', '')))
  const from = oneNight('compact'), sum = { roads: 0, lost: 0, broke: 0 }, kinds = new Map<string, number>()
  for (const { name, road: spec } of all.filter((_, i) => i % of === k - 1)) {
    sum.roads++
    try {
      const { level } = roadNight(spec, from), road = level.road!, { lost, held } = shutOff(level)
      if (process.argv.includes('--tell')) {
        console.log(`${name}, to ${spec.to.join(' ')}`)
        for (const e of road.ends) console.log(`   gate to ${e.to ?? 'where he comes from'} at ${at(e.at)}`)
        for (const s of level.stations) { const c = cellCentreWorld(s.cell, CELL_WORLD_METRES), by = (level.land?.runs ?? []).filter((r) => r.kind !== 'deep').map((r) => ({ r, d: offLine([r.a, r.b], c).d })).sort((a, b) => a.d - b.d)[0]; console.log(`   hut ${s.cell} at ${at(c)}, ${road.lines.map((l) => offLine(l, c).d.toFixed(0)).join(' and ')} m off the arms, the land's end ${by === undefined ? 'nowhere' : `${by.d.toFixed(1)} m off (${by.r.kind} ${by.r.id})`}`) }
        for (const s of road.stubs ?? []) console.log(`   shut road at ${at(s.at)}`)
      }
      for (const g of lost) { console.log(`LOST ${name}: ${g.name} at ${at(g.at)}: ${g.through()}`); const kind = g.name.replace(/ .*/, ''); kinds.set(kind, (kinds.get(kind) ?? 0) + 1) }
      // What else lies there for him, which he is not sent to.
      const { seen } = walksOf(level), gets = (p: Vec2, within: number): boolean => isReached(level, seen, onGround(level, p), within)
      for (const [what, p] of [...(level.lie ?? []).map((l) => ['dead', l.at] as const), ...(level.loose ?? []).map((l) => ['rounds', l.at] as const), ...(road.shut ?? []).map((g) => ['entrance', byGate(g, 0, g.off - 2)] as const)]) if (!gets(p, 2)) { console.log(`LOST ${name}: ${what} at ${at(p)}`); kinds.set(what, (kinds.get(what) ?? 0) + 1) }
      for (const h of held) if (h.square > 3) { console.log(`HELD ${name}: ${h.square.toFixed(0)} m2 at ${at(h.at)}: ${h.through()}`); kinds.set('held', (kinds.get('held') ?? 0) + 1) }
      if (lost.length > 0) sum.lost++
      // A wall of one gate across the opening of another: the town's runs along the whole side its gate stands on.
      const across = road.ends.filter((e) => level.geometry.colliders.some((c) => c.id.startsWith('way:wall') && signedDistance(c.shape, e.at).distance < 1))
      for (const e of across) { console.log(`WALL ${name}: across the gate to ${e.to ?? 'where he comes from'} at ${at(e.at)}`); kinds.set('walled', (kinds.get('walled') ?? 0) + 1) }
      const near = road.ends.flatMap((a, i) => road.ends.slice(i + 1).map((b) => distance(a.at, b.at)))
      if (Math.min(...near) < 40) console.log(`NEAR ${name}: two gates ${Math.min(...near).toFixed(0)} m apart`)
    } catch (e) { sum.broke++; console.log(`ERR ${name}: ${String((e as Error).stack).split('\n').slice(0, 3).join(' | ')}`) }
  }
  console.log(`${sum.roads} roads, ${sum.lost} with something that is not come to, ${sum.broke} broke; ${[...kinds].map(([w, n]) => `${w} ${n}`).join(', ')}`)
}
