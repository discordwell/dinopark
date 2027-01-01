// Whole scripted nights on many islands, and two such counts held against each other, night by night.
//
//   node tools/play/nights.ts play ROWS.txt [--islands=1-96] [--keepers=tunnel|back] [--jobs=6] [--way=shoot] [--arch=open] [--keep=DIR] [any other flag of ways.ts]
//   node tools/play/nights.ts compare BEFORE.txt AFTER.txt
//
// play: one night of `ways.ts sneak` an island (or of `--way`), a row of JSON each, as it writes them. The islands are the same for the same numbers: who built each, with what purse and on which day goes by its number. `--keepers`: whether his player
// digs his keepers' ways or lays them over the ground (areas/play.ts). Eight nights side by side take four minutes on eight processors, 96 some 45; about a gigabyte a job.
// `--keep`: a folder the islands are kept in, each played to its last day once and then opened by every count after it: a count held against another of the same islands has only the nights to play.
// compare: out or not, hurts, minutes and more, the mean difference and what it is good for (one standard error); then where the hurts fell, by the kind of leg, and who did them. Ninety-six nights tell a tenth of the hurts from none
// only just: 0.2 to 0.25 of some 3 a night is the error, and two counts of one and the same rules came out 0.15 apart.
import { execFile, execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { serialize } from 'node:v8'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { seedsOf } from './one-night.ts'

const PLAYERS: readonly IslePlayer[] = ['squares', 'zoos', 'breeder', 'hasty'], PURSES = [1, 0.8, 1.3], DAYS = [18, 20, 22, 24]
const [mode, ...rest] = process.argv.slice(2), files = rest.filter((a) => !a.startsWith('--')), flags = rest.filter((a) => a.startsWith('--')), OWN = /^--(islands|keepers|jobs|one|keep|way)=/
const flag = (name: string, or: string): string => flags.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or

interface Leg { readonly leg: string; readonly hurts: number; readonly minutes: number }
interface Row { readonly seed: number; readonly days: number; readonly ended: string; readonly legs: readonly Leg[]; readonly by?: Readonly<Record<string, number>>; readonly [k: string]: unknown }
const rowsOf = (file: string): Map<string, Row> => new Map(readFileSync(file, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => { const r = JSON.parse(l) as Row; return [`${r.seed}:${r.days}`, r] }))

function one(seed: number): void {
  const days = DAYS[Math.floor(seed / 12) % 4]!, zoo = landingZoo(seed), keep = flag('keep', ''), dir = keep === '' ? mkdtempSync(join(tmpdir(), 'isle-')) : join(keep, flag('keepers', 'back')), file = join(dir, `${seed}-${days}.v8`)
  try {
    if (keep !== '') mkdirSync(dir, { recursive: true })
    if (!existsSync(file)) writeFileSync(file, serialize(playIsle(seed, { ...zoo, cashM: zoo.cashM * PURSES[Math.floor(seed / 4) % 3]! }, PLAYERS[seed % 4]!, days, { desk: 'good', keepers: flag('keepers', 'back') as 'tunnel' | 'back' }).isle))
    process.stdout.write(execFileSync(process.execPath, [join(import.meta.dirname, 'ways.ts'), flag('way', 'sneak'), String(seed), String(days), '240', ...flags.filter((a) => !OWN.test(a))], { env: { ...process.env, ISLES: dir }, maxBuffer: 1 << 26 }))
  } finally { if (keep === '') rmSync(dir, { recursive: true, force: true }) }
}

async function play(out: string): Promise<void> {
  const todo = seedsOf(flag('islands', '1-96')), rows: string[] = []
  await Promise.all(Array.from({ length: Number(flag('jobs', '6')) }, async () => {
    for (let seed = todo.shift(); seed !== undefined; seed = todo.shift()) {
      const row = await new Promise<string>((done) => execFile(process.execPath, [import.meta.filename, 'one', `--one=${seed}`, ...flags], { maxBuffer: 1 << 26 }, (e, said, err) => done(e === null ? said.trim() : `island ${seed}: ${err.slice(-400)}`)))
      rows.push(row)
      writeFileSync(out, `${rows.join('\n')}\n`)
      console.log(row.startsWith('{') ? `${rows.length} of island ${seed}: ${(JSON.parse(row) as Row).ended}` : row)
    }
  }))
}

function compare(before: string, after: string): void {
  const a = rowsOf(before), b = rowsOf(after), pairs = [...a].flatMap(([k, x]) => (b.has(k) ? [[x, b.get(k)!] as const] : [])), n = pairs.length, out = (r: Row): boolean => r.ended === 'town'
  console.log(`${n} pairs; out ${pairs.filter(([x]) => out(x)).length} and ${pairs.filter(([, y]) => out(y)).length}; other ends ${pairs.filter(([x, y]) => !out(x) || !out(y)).map(([x, y]) => `${x.seed}: ${x.ended}, ${y.ended}`).join('; ') || 'none'}`)
  const mean = (of: readonly number[]): number => of.reduce((s, v) => s + v, 0) / of.length
  for (const what of ['hurts', 'again', 'minutes', 'below', 'tunnel', 'found', 'leftLying', 'dry', 'unloaded', 'bled', 'fired', 'pens', 'followed', 'inThere', 'bitThere', 'growled', 'gives', 'brokeIn', 'brokeOn', 'climbed']) {
    // One counted before there was such a thing has none of it.
    if (!pairs.some((r) => r.some((x) => typeof x[what] === 'number'))) continue
    const [p, q] = [pairs.map(([x]) => (x[what] as number | undefined) ?? 0), pairs.map(([, y]) => (y[what] as number | undefined) ?? 0)], d = q.map((v, i) => v - p[i]!), m = mean(d), error = Math.sqrt(d.reduce((s, v) => s + (v - m) ** 2, 0) / (n - 1) / n)
    console.log(`${what.padEnd(8)} ${mean(p).toFixed(2).padStart(6)} -> ${mean(q).toFixed(2).padStart(6)}   ${m >= 0 ? '+' : ''}${m.toFixed(2)} give or take ${error.toFixed(2)}`)
  }
  const kinds = new Map<string, readonly [number[], number[]]>(), kind = (leg: string): string => leg.replace(/\d*@.*/, '')
  for (const [x, y] of pairs) [x, y].forEach((r, i) => { for (const l of r.legs) { const k = kinds.get(kind(l.leg)) ?? [[0, 0, 0], [0, 0, 0]] as const; kinds.set(kind(l.leg), k); k[i as 0 | 1][0]! += 1; k[i as 0 | 1][1]! += l.hurts; k[i as 0 | 1][2]! += l.minutes } })
  console.log('\nleg           legs         hurts in all   a leg            minutes a leg')
  for (const [k, [p, q]] of [...kinds].sort(([, x], [, y]) => Math.abs(y[1][1]! - y[0][1]!) - Math.abs(x[1][1]! - x[0][1]!))) {
    const each = (of: readonly number[], i: number): string => (of[0]! === 0 ? '-' : (of[i]! / of[0]!).toFixed(i === 1 ? 2 : 1))
    console.log(`${k.padEnd(12)} ${String(p[0]).padStart(4)} ${String(q[0]).padStart(4)}    ${String(p[1]).padStart(4)} -> ${String(q[1]).padStart(4)}   ${each(p, 1)} -> ${each(q, 1)}     ${each(p, 2)} -> ${each(q, 2)}`)
  }
  const by = new Map<string, [number, number]>()
  for (const [x, y] of pairs) [x, y].forEach((r, i) => { for (const [who, k] of Object.entries(r.by ?? {})) { const at = by.get(who) ?? [0, 0]; at[i as 0 | 1] += k; by.set(who, at) } })
  console.log(`\nby ${[...by].sort(([, x], [, y]) => Math.abs(y[1] - y[0]) - Math.abs(x[1] - x[0])).map(([who, [p, q]]) => `${who} ${p} -> ${q}`).join(', ')}`)
}

if (mode === 'one') one(Number(flag('one', '1')))
else if (mode === 'play' && files.length === 1) await play(files[0]!)
else if (mode === 'compare' && files.length === 2) compare(files[0]!, files[1]!)
else { console.error('node tools/play/nights.ts play ROWS.txt | compare BEFORE.txt AFTER.txt'); process.exit(1) }
