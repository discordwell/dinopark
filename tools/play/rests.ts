// How everything drawn by night stands on its ground (2026-12-25; a playtester: "boulders and a hay wagon hang in the air over the bank", "a dead log floats").
//
//   node tools/play/rests.ts [--islands=1-24] [--legs=areas,roads] [--jobs=3] [--most=3] [--json=FILE]
//
// Over every leg of the night across each island, the areas and the roads between them, each thing as the night really draws it (restsOf.ts):
// - hangs: some side of its foot is over its ground by more than RESTS.hangs; plainly: by more than RESTS.plainly;
// - sunk: more than RESTS.sunk of its height is under its ground.
// By what it is: how many stand, how many hang, plainly, sunk, and where the worst of them are.
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import type { Rest } from './restsOf.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
interface Leg { readonly island: number; readonly leg: string; readonly things: readonly Rest[] }

if (process.argv.includes('--one')) {
  const server = await createServer({ configFile: false, root: process.cwd(), logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
  const { restsOf } = (await server.ssrLoadModule('/tools/play/restsOf.ts')) as typeof import('./restsOf.ts')
  const { legsOfIsland } = (await server.ssrLoadModule('/tools/play/islandLegs.ts')) as typeof import('./islandLegs.ts')
  const island = Number(arg('islands', '1'))
  for (const [leg, lay] of legsOfIsland(island)) {
    if (!arg('legs', 'areas,roads').includes(leg.startsWith('road') ? 'roads' : 'areas')) continue
    const row = `ROW ${JSON.stringify({ island, leg, things: restsOf(lay()) } satisfies Leg)}\n`
    await new Promise<void>((done) => { process.stdout.write(row, () => done()) })
  }
  await server.close()
  process.exit(0)
}

const [a, b] = arg('islands', '1-24').split('-').map(Number) as [number, number?]
const todo = Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i), rows: Leg[] = []
await Promise.all(Array.from({ length: Number(arg('jobs', '3')) }, async () => {
  for (let next = todo.shift(); next !== undefined; next = todo.shift()) {
    const child = spawn(process.execPath, [import.meta.filename, '--one', `--islands=${next}`, `--legs=${arg('legs', 'areas,roads')}`], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    child.stdout.on('data', (d) => { out += d })
    await new Promise((done) => child.on('close', done))
    const mine = out.split('\n').filter((l) => l.startsWith('ROW ')).map((l) => JSON.parse(l.slice(4)) as Leg)
    if (mine.length === 0) console.log(`island ${next}: nothing laid, or it failed`)
    rows.push(...mine)
  }
}))
const LINE = { hangs: 0.2, plainly: 0.45, sunk: 0.6 } as const
const file = arg('json', '')
if (file !== '') writeFileSync(file, JSON.stringify(rows.map((r) => ({ ...r, things: r.things.filter((t) => t.gap > LINE.hangs || t.under > LINE.sunk) }))))
for (const where of ['area', 'road'] as const) {
  const legs = rows.filter((r) => r.leg.startsWith('road') === (where === 'road')), by = new Map<string, { n: number; hangs: number; plainly: number; sunk: number; worst: { gap: number; at: string }[] }>()
  if (legs.length === 0) continue
  for (const r of legs) for (const t of r.things) {
    const s = by.get(t.what) ?? { n: 0, hangs: 0, plainly: 0, sunk: 0, worst: [] }
    s.n++
    if (t.gap > LINE.hangs) s.hangs++
    if (t.gap > LINE.plainly) s.plainly++
    if (t.under > LINE.sunk) s.sunk++
    if (t.gap > LINE.hangs || t.under > LINE.sunk) s.worst.push({ gap: Math.max(t.gap, t.under > LINE.sunk ? 1 : 0), at: `${r.island}/${r.leg} ${t.id} ${t.x},${t.z} ${t.gap} m${t.under > LINE.sunk ? ` ${t.under} under` : ''}` })
    by.set(t.what, s)
  }
  const sum = [...by.values()].reduce((n, s) => ({ n: n.n + s.n, hangs: n.hangs + s.hangs, plainly: n.plainly + s.plainly, sunk: n.sunk + s.sunk }), { n: 0, hangs: 0, plainly: 0, sunk: 0 })
  console.log(`\n${legs.length} ${where}s: ${sum.n} things stand; ${sum.hangs} hang (${(sum.hangs / legs.length).toFixed(1)} a leg), ${sum.plainly} of them plainly (${(sum.plainly / legs.length).toFixed(1)}); ${sum.sunk} sunk`)
  for (const [what, s] of [...by].sort((p, q) => q[1].plainly - p[1].plainly || q[1].hangs - p[1].hangs)) {
    if (s.hangs + s.sunk === 0) continue
    console.log(`  ${what.padEnd(26)}${String(s.n).padStart(6)} stand${String(s.hangs).padStart(6)} hang${String(s.plainly).padStart(6)} plainly${String(s.sunk).padStart(6)} sunk   ${s.worst.sort((p, q) => q.gap - p.gap).slice(0, Number(arg('most', '2'))).map((w) => w.at).join('; ')}`)
  }
  const fine = [...by].filter(([, s]) => s.hangs + s.sunk === 0).map(([w, s]) => `${w} ${s.n}`)
  if (fine.length > 0) console.log(`  and none of: ${fine.join(', ')}`)
}
