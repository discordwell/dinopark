// Where the one night's picture and its walls disagree (2026-12-23, R319: "what is drawn between a knee and a head stops you, and nothing else does").
//
//   node tools/play/walls.ts [--places=compact,sprawling,exposed,built,own,zoo,thin,rich,fenced] [--seeds=1-3] [--jobs=3] [--json=FILE] [--at=x,z,r | --at=below]
//
// A body is stood a quarter metre apart everywhere a person gets to, over the meshes the night really draws (wallsOf.ts), and below in every room and tunnel:
// - through: its middle is inside something drawn between a knee and a head;
// - unseen: it is stopped and nothing is drawn within a quarter metre of it;
// - slit: a gap that looks open, between places a walk round apart, and lets nobody by;
// - fall: a drop with neither rail, bollards nor painted stones before it;
// - pop: a step on to something more than a step up.
// Each row is a cause: how many places, how many of the body's quarter metres, and the first three (x,z,height).
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import type { Place } from './wallsOf.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const seedsOf = (text: string): number[] => text.split(',').flatMap((p) => { const [a, b] = p.split('-').map(Number) as [number, number?]; return Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i) })
interface One { readonly place: string; readonly seed: number | null; readonly stood: number; readonly places: readonly Place[] }

if (process.argv.includes('--one')) {
  // The art gathers its assets with `import.meta.glob`, so it is loaded as Vite loads it.
  const server = await createServer({ configFile: false, root: process.cwd(), logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
  const { disagreements } = (await server.ssrLoadModule('/tools/play/wallsOf.ts')) as typeof import('./wallsOf.ts')
  const { startOf } = (await server.ssrLoadModule('/tools/play/one-night.ts')) as typeof import('./one-night.ts')
  const [place, seed] = arg('places', 'compact').split(':') as [string, string?]
  // `zoo`: the scripted builder's zoo with the whole garden that the night's fresh players of 2026-12-23 were given (/?day=run&seed=N&played=careful&days=9&lines=good&gardens=full).
  const { zooNight } = (await server.ssrLoadModule('/tools/play/wallsOf.ts')) as typeof import('./wallsOf.ts')
  const start = place === 'zoo' ? { act: zooNight(Number(seed ?? 5)) } : startOf(place, seed === undefined ? undefined : Number(seed))
  const at = arg('at', '') === 'below' ? 'below' as const : arg('at', '').split(',').map(Number)
  // Whole before the process ends: a pipe takes 64 KB at a time.
  if (start !== null) await new Promise<void>((done) => { process.stdout.write(`ROW ${JSON.stringify({ place, seed: seed === undefined ? null : Number(seed), ...disagreements(start.act, at === 'below' ? at : at.length === 3 ? { x: at[0]!, z: at[1]!, r: at[2]! } : undefined) } satisfies One)}\n`, () => done()) })
  await server.close()
  process.exit(0)
}

// `leg0` to `leg9`: the legs of the night across an island, each of the seeds' (one-night.ts startOf).
const seeded = new Set(['built', 'own', 'bare', 'zoo'])
const todo = arg('places', 'compact,sprawling,exposed').split(',').flatMap((p) => (seeded.has(p) || /^leg\d$/.test(p) ? seedsOf(arg('seeds', '1-3')).map((s) => `${p}:${s}`) : [p]))
const rows: One[] = []
await Promise.all(Array.from({ length: Number(arg('jobs', '3')) }, async () => {
  for (let next = todo.shift(); next !== undefined; next = todo.shift()) {
    const child = spawn(process.execPath, [import.meta.filename, '--one', `--places=${next}`, `--at=${arg('at', '')}`], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    child.stdout.on('data', (d) => { out += d })
    await new Promise((done) => child.on('close', done))
    const line = out.split('\n').find((l) => l.startsWith('ROW '))
    if (line === undefined) { console.log(`${next}: no such ground, or it failed`); continue }
    rows.push(JSON.parse(line.slice(4)) as One)
  }
}))
const file = arg('json', '')
if (file !== '') writeFileSync(file, JSON.stringify(rows))
const kinds = ['through', 'unseen', 'slit', 'fall', 'pop'] as const
const total = (places: readonly Place[]): string => kinds.map((k) => `${k} ${places.filter((p) => p.kind === k).length}`).join(', ')
for (const r of rows) console.log(`${r.place}${r.seed === null ? '' : ` ${r.seed}`}: stood at ${r.stood}; ${total(r.places)}`)
const sum = new Map<string, { n: number; size: number; at: string[] }>()
for (const r of rows) for (const p of r.places) {
  const key = `${p.kind.padEnd(8)}${p.what}`
  const s = sum.get(key) ?? { n: 0, size: 0, at: [] }
  s.n++
  s.size += p.size
  if (s.at.length < 3) s.at.push(`${r.place}${r.seed ?? ''}:${p.at.x.toFixed(1)},${p.at.z.toFixed(1)},${p.at.y.toFixed(1)}`)
  sum.set(key, s)
}
console.log(`all ${rows.length}: ${total(rows.flatMap((r) => r.places))}`)
for (const [k, s] of [...sum].sort((a, b) => kinds.indexOf(a[0].slice(0, 8).trim() as 'pop') - kinds.indexOf(b[0].slice(0, 8).trim() as 'pop') || b[1].size - a[1].size)) console.log(k.padEnd(52), String(s.n).padStart(5), String(s.size).padStart(6), s.at.join(' '))
