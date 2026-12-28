// What goes through what in the night, how deep and how often a player has it before him (the owner, 2026-12-27: "Some minor things I noticed, like clipping"; "Fix clipping").
//
//   node tools/play/clips.ts [--places=compact,sprawling,exposed,own:2] [--journeys=3:16,5:16] [--kept=FILE,FILE] [--minutes=12] [--jobs=3] [--json=FILE] [--only=hands] [--top=40]
//   node tools/play/clips.ts --read=FILE,FILE     the table of runs kept with --json, together
//
// The nights are played by the scripted driver (clipsNight.ts), and every tenth of a second what is drawn is measured (clipsOf.ts): his eye nearer to a thing than the lens cuts; his hands and gun behind a wall they are drawn
// over; an animal's skin through walls, fences, doors, trees, one another, the ground, or over it. A row is one thing in one other: seconds in an hour that a player has it on the screen, unhidden and within ten metres (by which the rows
// stand), seconds in an hour within sixteen metres of him, how deep at the worst and in the mean, in how many of the nights, and where the worst was. ISLES: the folder islands are kept in.
import { spawn } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import type { NightClips } from './clipsNight.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or

if (process.argv.includes('--one')) {
  const server = await createServer({ configFile: false, root: process.cwd(), logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true } })
  const { clipsOfNight } = (await server.ssrLoadModule('/tools/play/clipsNight.ts')) as typeof import('./clipsNight.ts')
  const night = clipsOfNight(arg('what', 'compact'), Number(arg('minutes', '12')))
  process.stdout.write(`=${JSON.stringify(night)}\n`)
  await server.close()
  process.exit(0)
}

const nights: NightClips[] = arg('read', '').split(',').filter((f) => f !== '').flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as NightClips[])
const todo = nights.length > 0 ? [] : [...arg('places', '').split(','), ...arg('journeys', '').split(',').map((j) => j.replace(':', '>')), ...arg('kept', '').split(',').map((f) => (f === '' ? '' : `kept=${f}`))].filter((w) => w !== '')
await Promise.all(Array.from({ length: Number(arg('jobs', '3')) }, async () => {
  for (let what = todo.shift(); what !== undefined; what = todo.shift()) {
    const child = spawn(process.execPath, ['--max-old-space-size=3000', import.meta.filename, '--one', `--what=${what}`, `--minutes=${arg('minutes', '12')}`], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    child.stdout.on('data', (d) => { out += d })
    const code = await new Promise((done) => child.on('close', done)), line = out.split('\n').find((l) => l.startsWith('='))
    if (line === undefined) { console.error(`${what}: nothing came of it (${code})`); continue }
    const night = JSON.parse(line.slice(1)) as NightClips
    nights.push(night)
    console.error(`${what}: ${night.minutes.toFixed(1)} min, ${night.clips.length} kinds`)
    if (arg('json', '') !== '') writeFileSync(arg('json', ''), JSON.stringify(nights))
  }
}))

const hours = nights.reduce((n, x) => n + x.minutes, 0) / 60, rows = new Map<string, { kind: string; what: string; ticks: number; seen: number; sum: number; worst: number; at: string; nights: number }>()
for (const night of nights) for (const c of night.clips) {
  if (!c.kind.includes(arg('only', ''))) continue
  const key = `${c.kind}|${c.what}`, r = rows.get(key) ?? { kind: c.kind, what: c.what, ticks: 0, seen: 0, sum: 0, worst: 0, at: '', nights: 0 }
  r.ticks += c.ticks; r.seen += c.seen; r.sum += c.sum; r.nights++
  if (c.worst > r.worst) { r.worst = c.worst; r.at = c.at }
  rows.set(key, r)
}
const s = (ticks: number): string => (ticks / TICK_HZ / hours).toFixed(1)
console.log(`${nights.length} nights, ${(hours * 60).toFixed(0)} minutes\n`)
const kinds = new Map<string, { seen: number; ticks: number; rows: number }>()
for (const r of rows.values()) { const k = kinds.get(r.kind) ?? { seen: 0, ticks: 0, rows: 0 }; k.seen += r.seen; k.ticks += r.ticks; k.rows++; kinds.set(r.kind, k) }
console.log('by kind (seconds an hour; a second with two of a kind counts twice)')
for (const [kind, k] of [...kinds].sort((a, b) => b[1].seen - a[1].seen)) console.log(`  ${s(k.seen).padStart(7)} seen ${s(k.ticks).padStart(7)} near  ${kind} (${k.rows})`)
console.log('\n   seen    near  worst   mean nights  what')
for (const r of [...rows.values()].sort((a, b) => b.seen * Math.min(0.5, b.worst) - a.seen * Math.min(0.5, a.worst)).slice(0, Number(arg('top', '40')))) console.log(`${s(r.seen).padStart(7)} ${s(r.ticks).padStart(7)} ${(r.worst * 100).toFixed(0).padStart(4)}cm ${((r.sum / r.ticks) * 100).toFixed(0).padStart(4)}cm ${String(r.nights).padStart(4)}    ${r.kind}: ${r.what}   [${r.at}]`)
