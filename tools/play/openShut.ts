/**
 * At night, what looks open is open, and what looks shut is shut: where the picture and the ground say two things (the four nights of 2027-01-01: a round door he looked out by and could not go, a walkway and steps that stopped him, turf across a tunnel, a stair that ended at slats, a wall he
 * stood inside of). No night is played: each zone is laid, he is stood every half metre wherever he gets to, above and below, and what is drawn before him is held against what the rules let him do there (openShutOf.ts). Advice, run with each release; it stops nothing.
 *
 *   node tools/play/openShut.ts [--islands=sensible:6,sensible:9,rich:1241-1243] [--jobs=5] [--legs=landing,road] [--json=FILE] [--top=40]
 *   node tools/play/openShut.ts --night=FILE.json[.gz] [--r=14] [--lay]         one kept night (`?state=`'s), so far round where he stands (`--r=all`: all of it); `--lay`: its zone laid again by today's rules, for a kept night holds its ground as it was
 *   node tools/play/openShut.ts compare BEFORE.json AFTER.json                   two such counts side by side, by what it is
 *   node tools/play/openShut.ts draw OUT FILE.json [--what=REGEX] [--n=12]       pictures of its longest finds on the page, each from where he stands (wants `pnpm vite build`)
 *
 * Two lists, each find with its place, what is drawn there or what stops him, and how many metres of it there are:
 * - seen open, and he is stopped: `walk` nothing is drawn from his knees to his eyes where something holds him; `round` a round ends in the air; `stair` a stair at whose end he cannot go on; `sinks` a wall he begins to climb and sinks back from;
 * - seen solid, and he goes through: `walk` his body; `hand` his hand takes hold of something behind it; `hangs` what comes down into his tunnel; `body` an animal's body stands out through the wall of its stall.
 * `*`: only with what opens standing open. What the game means to be so is left out by kind, each with its reason: openShutOf.ts `MEANT`.
 *
 * Three islands take some two minutes with five jobs, each about a gigabyte and a half. Islands and their days as in tunnelDoors.ts (ISLES: the folder they are kept in).
 */
import { fork, type ChildProcess } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Find } from './openShutOf.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const has = (name: string): boolean => process.argv.includes(`--${name}`)
export interface Row extends Find { readonly isle: string; readonly leg: string }
interface Task { readonly isle: string; readonly n: number; readonly leg: string }
interface Done { readonly task: Task; readonly finds: readonly Find[]; readonly stood: number; readonly seconds: number; readonly said: readonly string[] }

/** The kept night of a file; with `lay`, on its zone as it is laid today. */
export async function nightOf(file: string, lay: boolean): Promise<BreachAct> {
  const raw = readFileSync(file), act = JSON.parse((file.endsWith('.gz') ? gunzipSync(raw) : raw).toString()) as BreachAct
  if (!lay || act.journey === undefined) return act
  const { keptIsle } = await import('./tunnelDoors.ts'), { layLeg } = await import('../../src/core/journey/legs.ts')
  return { ...act, level: layLeg(await keptIsle(act.seed as number, arg('builder', 'sensible')), act.journey).level }
}

/** The art gathers its assets with `import.meta.glob`, so what reads it is loaded as Vite loads it. */
async function throughVite(): Promise<typeof import('./openShutOf.ts')> {
  const { createServer } = await import('vite')
  const server = await createServer({ configFile: false, root: join(import.meta.dirname, '..', '..'), logLevel: 'silent', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
  return (await server.ssrLoadModule('/tools/play/openShutOf.ts')) as typeof import('./openShutOf.ts')
}

const pad = (n: number, w: number): string => n.toFixed(1).padStart(w)
const line = (f: Find): string => `${f.list === 'open' ? 'seen open, stopped ' : 'seen solid, through'} ${(f.how + (f.opened ? '*' : '')).padEnd(7)}${pad(f.metres, 6)} m  ${f.what.padEnd(48)} ${f.at.x.toFixed(1)},${f.at.z.toFixed(1)},${f.at.y.toFixed(1)} -> ${f.to.x.toFixed(1)},${f.to.z.toFixed(1)},${f.to.y.toFixed(1)}`

/** What it is, however many of them: a house's own name and numbers left out. */
const kindOf = (f: Find): string => `${f.list === 'open' ? 'seen open, stopped ' : 'seen solid, through'} ${(f.how + (f.opened ? '*' : '')).padEnd(7)} ${f.what.replace(/#\d+/g, '').replace(/built:[^:]+:[^:]+:/, 'built:').replace(/#\.#/g, '#')}`
interface Sum { n: number; metres: number; where: string }
function summed(rows: readonly Row[]): Map<string, Sum> {
  const by = new Map<string, Sum>()
  for (const r of [...rows].sort((a, b) => b.metres - a.metres)) {
    const k = kindOf(r), s = by.get(k)
    if (s === undefined) by.set(k, { n: 1, metres: r.metres, where: `${r.isle} ${r.leg} ${r.at.x.toFixed(0)},${r.at.z.toFixed(0)}` })
    else { s.n++; s.metres += r.metres }
  }
  return by
}
const total = (rows: readonly Row[], list: Find['list']): string => { const its = rows.filter((r) => r.list === list); return `${its.length} places, ${its.reduce((a, r) => a + r.metres, 0).toFixed(0)} m` }

if (process.argv.includes('--work')) {
  const { openShut } = await throughVite(), { keptIsle } = await import('./tunnelDoors.ts'), { legsOfIsle } = await import('./islandLegs.ts')
  process.on('message', (task: Task) => {
    void (async () => {
      const from = performance.now(), [builder, seed] = task.isle.split(':') as [string, string], said: string[] = []
      let n = 0
      for (const [, lay] of legsOfIsle(await keptIsle(Number(seed), builder))) if (n++ === task.n) { const r = openShut(lay(), { say: (l) => said.push(l) }); process.send!({ task, ...r, said, seconds: (performance.now() - from) / 1000 } satisfies Done); break }
    })()
  })
  process.send!('ready')
} else if (process.argv[2] === 'compare') {
  const [a, b] = [3, 4].map((i) => JSON.parse(readFileSync(process.argv[i]!, 'utf8')) as Row[]) as [Row[], Row[]], [was, is] = [summed(a), summed(b)]
  console.log(`seen open, and stopped:       before ${total(a, 'open')}; after ${total(b, 'open')}\nseen solid, and he goes through: before ${total(a, 'shut')}; after ${total(b, 'shut')}`)
  for (const k of [...new Set([...was.keys(), ...is.keys()])].sort((x, y) => Math.max(was.get(y)?.metres ?? 0, is.get(y)?.metres ?? 0) - Math.max(was.get(x)?.metres ?? 0, is.get(x)?.metres ?? 0)).slice(0, Number(arg('top', '60')))) {
    const [p, q] = [was.get(k), is.get(k)]
    console.log(`${k.padEnd(78)} ${String(p?.n ?? 0).padStart(4)} ${(p?.metres ?? 0).toFixed(0).padStart(6)} m   -> ${String(q?.n ?? 0).padStart(4)} ${(q?.metres ?? 0).toFixed(0).padStart(6)} m  ${q?.where ?? p?.where}`)
  }
} else if (process.argv[2] === 'draw') {
  const { drawn } = await import('./openShutLook.ts'), [out, file] = [process.argv[3]!, process.argv[4]!], what = new RegExp(arg('what', '.'))
  mkdirSync(out, { recursive: true })
  const rows = (JSON.parse(readFileSync(file, 'utf8')) as Row[]).filter((r) => what.test(kindOf(r))).sort((a, b) => b.metres - a.metres).slice(0, Number(arg('n', '12')))
  const acts = new Map<string, BreachAct>()
  for (const r of rows) if (!acts.has(`${r.isle} ${r.leg}`)) acts.set(`${r.isle} ${r.leg}`, r.isle.includes(':') ? await laidLeg(r.isle, r.leg) : await nightOf(r.isle, has('lay')))
  await drawn(rows.map((r, i) => ({ name: String(i + 1).padStart(2, '0'), act: acts.get(`${r.isle} ${r.leg}`)!, at: r.at, to: r.to })), out)
  rows.forEach((r, i) => console.log(`${String(i + 1).padStart(2, '0')}.png ${r.isle} ${r.leg}: ${line(r)}`))
} else if (arg('night', '') !== '') {
  const file = arg('night', ''), act = await nightOf(file, has('lay')), { openShut } = await throughVite(), p = act.breach.player.at, r = arg('r', '14')
  const { finds, stood } = openShut(act, { ...(has('say') ? { say: (l: string) => console.log(`  ${l}`) } : {}), ...(r === 'all' ? {} : { only: { x: p.x, z: p.z, r: Number(r) } }) })
  console.log(`${file}: stood at ${stood} places ${r === 'all' ? '' : `within ${r} m of `}${p.x.toFixed(1)},${p.z.toFixed(1)}`)
  for (const f of [...finds].sort((a, b) => b.metres - a.metres).slice(0, Number(arg('top', '60')))) console.log(line(f))
  if (arg('json', '') !== '') writeFileSync(arg('json', ''), JSON.stringify(finds.map((f) => ({ ...f, isle: file, leg: 'kept' }))))
  process.exit(0)
} else if (process.argv[1] === import.meta.filename) {
  const { keptIsle } = await import('./tunnelDoors.ts'), { legsOfIsle } = await import('./islandLegs.ts')
  const isles = arg('islands', 'sensible:6,sensible:9,sensible:10').split(',').flatMap((t) => { const [who, which] = t.split(':') as [string, string], [a, z] = which.split('-').map(Number) as [number, number?]; return Array.from({ length: (z ?? a) - a + 1 }, (_, i) => `${who}:${a + i}`) })
  const wants = arg('legs', '').split(',').filter(Boolean), tasks: Task[] = []
  for (const isle of isles) { const [who, seed] = isle.split(':') as [string, string]; let n = 0; for (const [leg] of legsOfIsle(await keptIsle(Number(seed), who))) { if (wants.length === 0 ? !leg.startsWith('road') : wants.some((q) => leg.startsWith(q))) tasks.push({ isle, n, leg }); n++ } }
  // The landings first: they are the largest, and the last to end is waited for.
  tasks.sort((a, b) => Number(b.leg === 'landing') - Number(a.leg === 'landing'))
  const rows: Row[] = [], left = [...tasks], from = performance.now()
  let stood = 0, done = 0
  await Promise.all(Array.from({ length: Math.min(Number(arg('jobs', '5')), tasks.length) }, () => new Promise<void>((end, fail) => {
    const child: ChildProcess = fork(import.meta.filename, ['--work'], { execArgv: ['--max-old-space-size=4096'] })
    const next = (): void => { const t = left.shift(); if (t === undefined) { child.kill(); end() } else child.send(t) }
    child.on('message', (m: 'ready' | Done) => {
      if (m !== 'ready') {
        rows.push(...m.finds.map((f) => ({ ...f, isle: m.task.isle, leg: m.task.leg })))
        stood += m.stood
        if (has('say')) console.log(`${++done}/${tasks.length} ${m.task.isle} ${m.task.leg}: ${m.finds.length} finds, ${m.seconds.toFixed(0)} s (${m.said.join(', ')})`)
      }
      next()
    })
    child.on('exit', (code) => { if (code !== null && code !== 0) fail(new Error(`a worker ended with ${code}`)) })
  })))
  rows.sort((a, b) => a.isle.localeCompare(b.isle) || a.leg.localeCompare(b.leg) || b.metres - a.metres)
  if (arg('json', '') !== '') writeFileSync(arg('json', ''), JSON.stringify(rows))
  if (has('rows')) for (const r of rows) console.log(`${r.isle} ${r.leg}: ${line(r)}`)
  console.log(`${isles.length} islands, ${tasks.length} zones, stood at ${stood} places, ${((performance.now() - from) / 1000).toFixed(0)} s. Seen open, and stopped: ${total(rows, 'open')}. Seen solid, and he goes through: ${total(rows, 'shut')}.`)
  for (const [k, s] of [...summed(rows)].sort((a, b) => b[1].metres - a[1].metres).slice(0, Number(arg('top', '40')))) console.log(`${k.padEnd(78)} ${String(s.n).padStart(4)} ${s.metres.toFixed(0).padStart(6)} m  ${s.where}`)
}

export async function laidLeg(isle: string, leg: string): Promise<BreachAct> {
  const { keptIsle } = await import('./tunnelDoors.ts'), { legsOfIsle } = await import('./islandLegs.ts'), [who, seed] = isle.split(':') as [string, string]
  for (const [name, lay] of legsOfIsle(await keptIsle(Number(seed), who))) if (name === leg) return lay()
  throw new Error(`no ${leg} on ${isle}`)
}
