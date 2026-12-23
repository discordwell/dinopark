// R335: the last walk of the one night, over scripted nights: from the last all-clear to the town's gate, what the opening's animal is to it.
//
//   node tools/play/lastWalk.ts [--policy=sneak] [--places=compact,sprawling,exposed] [--seeds=1-4] [--minutes=45] [--jobs=6] [--json] [--say]
//
// - from: metres of way from where he came up (the first tick above ground after the last all-clear) to the gate; walk: the seconds he took over it.
// - near: the nearest it came to him on that walk, metres; heard: the share of it with its feet or voice within hearing; seen: seconds it stood in plain sight within 25 m.
// - between: the share of the walk with it nearer the gate than he, along the way out, and no farther than 90 m from him.
// - charges and blows it made there; `after`: it was after him as he passed the gate.
// - treads: seconds of the whole night in which it is told as walking and gets nowhere (under 0.4 m in two seconds).
// --say prints it second by second. --keep=DIR writes each night as it stands at its last all-clear; --from=FILE,FILE plays on from such files.
import { spawn } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import type { GameEvent, GameState } from '../../src/contract/game.ts'
import { bigHasGone } from '../../src/core/breach/animals/bigWay.ts'
import { bigOneWalks } from '../../src/core/breach/animals/bigOneNight.ts'
import { jobsLeft, wayOut } from '../../src/core/breach/power.ts'
import { costFrom, fieldTo } from '../../src/core/breach/way.ts'
import { BIG_ONE_NIGHT } from '../../src/core/data/animals.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { clear, eyeOf, yourEye } from '../../src/core/ground/sight.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { decodeSave, encodeSave } from '../../src/core/save.ts'
import { createNightPlay } from './nightPlay.ts'
import { policyOf, seedsOf, startOf } from './one-night.ts'

interface Row { place: string; seed: number; ended: string | null; minutes: number; big: string | null; from: number; walk: number; near: number; heard: number; seen: number; between: number; charges: number; blows: number; after: boolean; treads: number }
const r1 = (n: number): number => Math.round(n * 10) / 10

/** A night this tool kept at its last job, whole. */
function keptIn(file: string): BreachAct | null { const opened = decodeSave(readFileSync(file, 'utf8')); return opened.ok && opened.game.act === 'breach' ? opened.game : null }

async function played(policyName: string, place: string, seedArg: number | undefined, minutes: number, say: boolean): Promise<Row | null> {
  const kept = place.endsWith('.json') ? keptIn(place) : null
  const door = kept !== null ? { act: kept, seed: kept.seed as number } : startOf(place, seedArg)
  if (door === null) return null
  const policy = await policyOf(policyName)
  let [came, ticks, heard, seen, between, charges, blows, treads, near, from, after] = [null as number | null, 0, 0, 0, 0, 0, 0, 0, Infinity, 0, false]
  const past: Vec2[] = []
  let legs = '', wrote = false
  const onTick = (state: GameState, events: readonly GameEvent[], tick: number): void => {
    if (state.act !== 'breach' || state.breach.opening !== null) return
    const { breach: b, level } = state
    const h = b.headline, you = b.player.at
    if (b.leaving !== undefined) { after ||= b.leaving.after === 'headline'; return }
    const walks = level.bigOne !== undefined && (bigOneWalks(h, b.tick) || (h.phase === 'away' && h.until === undefined && !bigHasGone(h)))
    past.push(h.at)
    if (past.length > 2 * TICK_HZ) past.shift()
    if (!walks) past.length = 0
    if (walks && past.length === 2 * TICK_HZ && distance(past[0]!, h.at) < 0.4) {
      if (say && treads % TICK_HZ === 0) console.log(`${(tick / TICK_HZ).toFixed(0)} s treads: ${h.phase} ${h.hunt?.leg ?? ''} at ${h.at.x.toFixed(0)},${h.at.z.toFixed(0)} goal ${h.goal?.x.toFixed(0)},${h.goal?.z.toFixed(0)}, ${distance(h.at, you).toFixed(0)} m from him`)
      treads++
    }
    if (say && jobsLeft(level, b.relaysOn).length > 0 && tick % (20 * TICK_HZ) === 0) console.log(`${(tick / TICK_HZ).toFixed(0)} s ${h.phase} ${h.hunt?.leg ?? ''} at ${h.at.x.toFixed(0)},${h.at.z.toFixed(0)}, ${distance(h.at, you).toFixed(0)} m from him at ${you.x.toFixed(0)},${you.z.toFixed(0)} ${b.player.stance}, ${jobsLeft(level, b.relaysOn).length} left`)
    if (jobsLeft(level, b.relaysOn).length > 0) return
    if (keep !== undefined && !wrote) { wrote = true; writeFileSync(`${keep}/${place}-${door.seed}.json`, encodeSave(state, 0)) }
    const leg = `${h.phase} ${h.hunt?.leg ?? ''}`
    if (say && (leg !== legs || tick % (5 * TICK_HZ) === 0)) console.log(`${(tick / TICK_HZ).toFixed(0)} s ${leg} at ${h.at.x.toFixed(0)},${h.at.z.toFixed(0)}, ${distance(h.at, you).toFixed(0)} m from him at ${you.x.toFixed(0)},${you.z.toFixed(0)}${b.player.underground === null ? '' : ' under'} ${b.player.stance}, goal ${h.goal?.x.toFixed(0)},${h.goal?.z.toFixed(0)} by ${(h.way?.left ?? []).slice(0, 3).map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} of ${h.way?.left.length ?? '-'}, feet ${h.feet?.toFixed(1)}`)
    legs = leg
    if (b.player.underground !== null) { if (came !== null && ticks < 5 * TICK_HZ) came = null; return }
    const field = fieldTo(level, wayOut(level), 1), mine = costFrom(level, field, you), its = costFrom(level, field, h.at)
    if (came === null) { came = tick; from = mine; ticks = 0 }
    ticks++
    if (level.bigOne === undefined) return
    const gap = distance(h.at, you)
    near = Math.min(near, gap)
    if (gap <= BIG_ONE_NIGHT.stepsHeardMetres && (walks || h.phase === 'striking')) heard++
    if (gap <= 25 && clear(level, yourEye(level, b.player), eyeOf(level, { at: h.at, kind: level.bigOne.species }))) seen++
    if (its < mine && gap <= 90) between++
    for (const e of events) {
      if (e.kind === 'strikeStart') charges++
      if ((e.kind === 'hurt' || e.kind === 'guardSaves') && e.by === 'headline') blows++
    }
  }
  const night = createNightPlay({ start: door.act, park: place, seed: door.seed, reactionMs: policy.reactionMs ?? 250, out: null, onTick })
  policy.play(night, Math.round(minutes * 60 * TICK_HZ))
  const s = night.end()
  const share = (n: number): number => Math.round((n / Math.max(1, ticks)) * 100) / 100
  return { place, seed: door.seed, ended: s.ended, minutes: r1(s.minutes), big: door.act.level.bigOne?.species ?? null, from: r1(from), walk: r1(ticks / TICK_HZ), near: r1(near), heard: share(heard), seen: r1(seen / TICK_HZ), between: share(between), charges, blows, after, treads: r1(treads / TICK_HZ) }
}

const flags: ReadonlyMap<string, string | undefined> = new Map(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=') as [string, string | undefined]))
const keep = flags.get('keep')
const policy = flags.get('policy') ?? 'sneak', minutes = Number(flags.get('minutes') ?? 45)
const nights = flags.has('from') ? flags.get('from')!.split(',').map((place) => ({ place, seed: undefined as number | undefined })) : (flags.get('places') ?? 'compact,sprawling,exposed').split(',').flatMap((place) => seedsOf(flags.get('seeds') ?? '1-4').map((seed) => ({ place, seed })))
if (flags.has('one')) for (const n of nights) process.stdout.write(JSON.stringify(await played(policy, n.place, n.seed, minutes, flags.has('say'))) + '\n')
else {
  const rows: Row[] = []
  let next = 0
  await Promise.all(Array.from({ length: Math.min(Number(flags.get('jobs') ?? Math.max(1, availableParallelism() - 1)), nights.length) }, async () => {
    while (next < nights.length) {
      const n = nights[next++]!
      const text = await new Promise<string>((done) => {
        const child = spawn(process.execPath, [process.argv[1]!, '--one', `--policy=${policy}`, `--minutes=${minutes}`, `--places=${n.place}`, `--seeds=${n.seed ?? '-'}`, ...(flags.has('say') ? ['--say'] : []), ...(keep === undefined ? [] : [`--keep=${keep}`])], { stdio: ['ignore', 'pipe', 'inherit'] })
        let out = ''
        child.stdout.on('data', (d: Buffer) => (out += d.toString()))
        child.on('close', () => done(out))
      })
      const lines = text.trim().split('\n'), last = lines.pop() ?? 'null'
      if (flags.has('say')) console.log(`-- ${n.place} ${n.seed}\n${lines.join('\n')}`)
      const row = last.startsWith('{') ? (JSON.parse(last) as Row) : null
      if (row !== null) rows.push(row)
      if (flags.has('json') || flags.has('say')) console.log(last)
    }
  }))
  const mean = (f: (r: Row) => number, some = rows): string => (some.reduce((t, r) => t + f(r), 0) / Math.max(1, some.length)).toFixed(2)
  console.log('place | nights | out | from m | walk s | nearest m | heard | seen s | between | charges | blows | after him at the gate | treads s')
  for (const p of [...new Set(rows.map((r) => r.place)), 'all']) {
    const m = p === 'all' ? rows : rows.filter((r) => r.place === p)
    console.log([p, m.length, m.filter((r) => r.ended === 'escape').length, mean((r) => r.from, m), mean((r) => r.walk, m), mean((r) => Math.min(r.near, 300), m), mean((r) => r.heard, m), mean((r) => r.seen, m), mean((r) => r.between, m), mean((r) => r.charges, m), mean((r) => r.blows, m), m.filter((r) => r.after).length, mean((r) => r.treads, m)].join(' | '))
  }
}
