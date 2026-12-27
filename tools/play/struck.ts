// What a train or a cabin goes through on its way, over the rides of scripted zoos and islands (R405; struckOf.ts says how they are laid).
//
//   node tools/play/struck.ts [--zoos=1-20] [--islands=1-20] [--jobs=4] [--dir=DIR]      DIR keeps the parks made, and takes them from there the next time
//   node tools/play/struck.ts --keep=DIR      puts those of a folder where struck.test.ts has them
//
// One line for each thing in the way of a ride: where along it, in squares, and where in the area, in metres; then by what they are.
import { spawn } from 'node:child_process'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { createServer } from 'vite'
import type { Rides } from './struckOf.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const one = arg('one', ''), keep = arg('keep', '')
if (keep) {
  writeFileSync(join(import.meta.dirname, 'struck.parks.json.gz'), gzipSync(`{${readdirSync(keep).filter((f) => f.endsWith('.json')).sort().map((f) => `${JSON.stringify(f.slice(0, -5))}:${readFileSync(join(keep, f), 'utf8')}`).join()}}`, { level: 9 }))
  process.exit(0)
}
if (one) {
  const server = await createServer({ configFile: false, root: process.cwd(), logLevel: 'error', server: { middlewareMode: true, ws: false, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } })
  const { struckIn } = (await server.ssrLoadModule('/tools/play/struckOf.ts')) as typeof import('./struckOf.ts')
  const [kind, seed] = one.split(':') as ['zoo' | 'island', string]
  await new Promise<void>((done) => { process.stdout.write(`ROW ${JSON.stringify(struckIn(kind, Number(seed), arg('dir', '')))}\n`, () => done()) })
  await server.close()
  process.exit(0)
}
const range = (kind: string, text: string): string[] => { const [a = 0, b = a] = text.split('-').map(Number); return a > 0 ? Array.from({ length: b - a + 1 }, (_, i) => `${kind}:${a + i}`) : [] }
const todo = [...range('zoo', arg('zoos', '1-20')), ...range('island', arg('islands', '1-20'))], rows: Rides[] = []
await Promise.all(Array.from({ length: Number(arg('jobs', '4')) }, async () => {
  for (let next = todo.shift(); next !== undefined; next = todo.shift()) {
    const child = spawn(process.execPath, [import.meta.filename, `--one=${next}`, `--dir=${arg('dir', '')}`], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    child.stdout.on('data', (d) => { out += d })
    await new Promise((done) => child.on('close', done))
    const row = out.split('\n').find((l) => l.startsWith('ROW '))
    if (!row) { console.log(`${next}: failed`); continue }
    const mine = JSON.parse(row.slice(4)) as Rides[]
    rows.push(...mine)
    for (const r of mine) for (const s of r.struck) console.log(`${r.where} ride ${s.ride} at ${s.s.toFixed(1)}: ${s.what} (${s.at.map((v) => v.toFixed(1)).join(', ')})`)
  }
}))
const kinds = new Map<string, number>()
for (const r of rows) for (const s of r.struck) { const k = s.what.split(' ')[0]!; kinds.set(k, (kinds.get(k) ?? 0) + 1) }
console.log(`${rows.reduce((n, r) => n + r.rides, 0)} rides, ${rows.reduce((n, r) => n + r.glass, 0)} of them through glass; ${rows.reduce((n, r) => n + r.struck.length, 0)} things in their way: ${[...kinds].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ') || 'none'}`)
