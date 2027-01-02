// Whole scripted nights on many islands, and two such counts held against each other, night by night.
//
//   node tools/play/nights.ts play ROWS.txt [--islands=1-96] [--keepers=tunnel|back] [--jobs=6] [--way=shoot] [--arch=open] [--keep=DIR] [any other flag of ways.ts]
//   node tools/play/nights.ts compare BEFORE.txt AFTER.txt
//   node tools/play/nights.ts zones BEFORE.txt [AFTER.txt]
//
// play: one night of `ways.ts sneak` an island (or of `--way`), a row of JSON each, as it writes them. The islands are the same for the same numbers: who built each, with what purse and on which day goes by its number. `--keepers`: whether his player
// digs his keepers' ways or lays them over the ground (areas/play.ts). Eight nights side by side take four minutes on eight processors, 96 some 45; about a gigabyte a job.
// `--keep`: a folder the islands are kept in, each played to its last day once and then opened by every count after it: a count held against another of the same islands has only the nights to play.
// `--builders=sensible,rich`: instead, each number's island as each of these has built it in eighteen days, with keepers' tunnels (tunnelDoors.ts `keptIsle`); `--way` may name several, one after a comma.
// zones: by the zones in the order he comes to them: shots, bites, men lost, deaths, minutes, the rounds he leaves with, and the zones in which nothing that hunts and can get to him was ever within 20 m of him.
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
import { keptIsle } from './tunnelDoors.ts'

const PLAYERS: readonly IslePlayer[] = ['squares', 'zoos', 'breeder', 'hasty'], PURSES = [1, 0.8, 1.3], DAYS = [18, 20, 22, 24]
const [mode, ...rest] = process.argv.slice(2), files = rest.filter((a) => !a.startsWith('--')), flags = rest.filter((a) => a.startsWith('--')), OWN = /^--(islands|keepers|jobs|one|keep|way|builders)=/
const flag = (name: string, or: string): string => flags.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or

interface Leg { readonly leg: string; readonly hurts: number; readonly minutes: number; readonly saves?: number; readonly near?: number; readonly again?: number; readonly fired?: number; readonly left?: number }
interface Row { readonly builder?: string; readonly way?: string; readonly seed: number; readonly days: number; readonly ended: string; readonly legs: readonly Leg[]; readonly by?: Readonly<Record<string, number>>; readonly [k: string]: unknown }
const rowsOf = (file: string): Map<string, Row> => new Map(readFileSync(file, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => { const r = JSON.parse(l) as Row; return [`${r.builder ?? ''}:${r.way ?? ''}:${r.seed}:${r.days}`, r] }))

/** One night on an island as `builder` has it. */
async function built(seed: number, builder: string, way: string): Promise<void> {
  const DAYS_BUILT = 18, isle = await keptIsle(seed, builder, DAYS_BUILT), dir = mkdtempSync(join(tmpdir(), 'isle-'))
  try {
    writeFileSync(join(dir, `${seed}-${DAYS_BUILT}.v8`), serialize(isle))
    const said = execFileSync(process.execPath, [join(import.meta.dirname, 'ways.ts'), way, String(seed), String(DAYS_BUILT), '240', ...flags.filter((a) => !OWN.test(a))], { env: { ...process.env, ISLES: dir }, maxBuffer: 1 << 26, encoding: 'utf8' })
    process.stdout.write(JSON.stringify({ builder, ...(JSON.parse(said) as object) }))
  } finally { rmSync(dir, { recursive: true, force: true }) }
}

function one(seed: number): void {
  const days = DAYS[Math.floor(seed / 12) % 4]!, zoo = landingZoo(seed), keep = flag('keep', ''), dir = keep === '' ? mkdtempSync(join(tmpdir(), 'isle-')) : join(keep, flag('keepers', 'back')), file = join(dir, `${seed}-${days}.v8`)
  try {
    if (keep !== '') mkdirSync(dir, { recursive: true })
    if (!existsSync(file)) writeFileSync(file, serialize(playIsle(seed, { ...zoo, cashM: zoo.cashM * PURSES[Math.floor(seed / 4) % 3]! }, PLAYERS[seed % 4]!, days, { desk: 'good', keepers: flag('keepers', 'back') as 'tunnel' | 'back' }).isle))
    process.stdout.write(execFileSync(process.execPath, [join(import.meta.dirname, 'ways.ts'), flag('way', 'sneak'), String(seed), String(days), '240', ...flags.filter((a) => !OWN.test(a))], { env: { ...process.env, ISLES: dir }, maxBuffer: 1 << 26 }))
  } finally { if (keep === '') rmSync(dir, { recursive: true, force: true }) }
}

async function play(out: string): Promise<void> {
  const rows: string[] = [], ways = flag('way', 'sneak').split(','), builders = flag('builders', '').split(','), todo = seedsOf(flag('islands', '1-96')).flatMap((seed) => builders.flatMap((builder) => ways.map((way) => ({ seed, builder, way }))))
  await Promise.all(Array.from({ length: Number(flag('jobs', '6')) }, async () => {
    for (let task = todo.shift(); task !== undefined; task = todo.shift()) {
      const { seed, builder, way } = task, rest_ = flags.filter((a) => !/^--(way|builders)=/.test(a))
      const row = await new Promise<string>((done) => execFile(process.execPath, [import.meta.filename, 'one', `--one=${seed}`, `--way=${way}`, ...(builder === '' ? [] : [`--builders=${builder}`]), ...rest_], { maxBuffer: 1 << 26 }, (e, said, err) => done(e === null ? said.trim() : `island ${seed}: ${err.slice(-400)}`)))
      rows.push(row)
      writeFileSync(out, `${rows.join('\n')}\n`)
      console.log(row.startsWith('{') ? `${rows.length} of island ${seed}${builder === '' ? '' : ` of ${builder}`}, ${way}: ${(JSON.parse(row) as Row).ended}` : row)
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

/** The zones by their place in the night, one count beside the other. */
function zones(files_: readonly string[]): void {
  const counts = files_.map((f) => { const all = [...rowsOf(f).values()]; return { f, all, of: (n: number): Leg[] => all.flatMap((r) => r.legs.filter((l) => l.leg !== 'road').slice(n, n + 1)) } })
  const sum = (legs: readonly Leg[], of: (l: Leg) => number | undefined): number => legs.reduce((s, l) => s + (of(l) ?? 0), 0), each = (legs: readonly Leg[], of: (l: Leg) => number | undefined): string => (legs.length === 0 ? '-' : (sum(legs, of) / legs.length).toFixed(2))
  for (const { f, all } of counts) console.log(`${f}: ${all.length} nights, ${all.filter((r) => r.ended === 'town').length} out, other ends ${all.filter((r) => r.ended !== 'town').map((r) => `${r.builder ?? ''} ${r.seed} ${r.way ?? ''} ${r.ended}`).join('; ') || 'none'}`)
  console.log(`\nzone      nights  shots  bites  men   deaths  minutes  left   seconds near  nothing near`)
  const line = (name: string, legs: readonly Leg[]): void => console.log(`${name.padEnd(9)} ${String(legs.length).padStart(5)}  ${each(legs, (l) => l.fired).padStart(5)}  ${each(legs, (l) => l.hurts).padStart(5)}  ${each(legs, (l) => l.saves).padStart(4)}  ${each(legs, (l) => l.again).padStart(5)}  ${each(legs, (l) => l.minutes).padStart(6)}  ${each(legs, (l) => l.left).padStart(5)}  ${each(legs, (l) => l.near).padStart(8)}      ${legs.filter((l) => (l.near ?? 0) === 0).length}`)
  const most = Math.max(...counts.flatMap(({ all }) => all.map((r) => r.legs.filter((l) => l.leg !== 'road').length)))
  for (let n = 0; n < most; n++) counts.forEach(({ of }, i) => line(`${n + 1} ${['before', 'after'][i] ?? ''}`, of(n)))
  counts.forEach(({ all }, i) => line(`road ${['bef.', 'aft.'][i] ?? ''}`, all.flatMap((r) => r.legs.filter((l) => l.leg === 'road'))))
  for (const way of new Set(counts.flatMap(({ all }) => all.map((r) => r.way ?? '')))) counts.forEach(({ all }, i) => { const his = all.filter((r) => r.way === way), legs = his.flatMap((r) => r.legs), a = (of: (l: Leg) => number | undefined): string => (sum(legs, of) / Math.max(1, his.length)).toFixed(2); console.log(`${i === 0 ? '\n' : ''}${way.padEnd(8)} ${['before', 'after'][i] ?? ''}: ${his.length} nights, each: shots ${a((l) => l.fired)}, bites ${a((l) => l.hurts)}, men ${a((l) => l.saves)}, deaths ${a((l) => l.again)}, minutes ${a((l) => l.minutes)}`) })
}

if (mode === 'one') { if (flag('builders', '') === '') one(Number(flag('one', '1'))); else await built(Number(flag('one', '1')), flag('builders', ''), flag('way', 'sneak')) }
else if (mode === 'zones' && files.length > 0) zones(files)
else if (mode === 'play' && files.length === 1) await play(files[0]!)
else if (mode === 'compare' && files.length === 2) compare(files[0]!, files[1]!)
else { console.error('node tools/play/nights.ts play ROWS.txt | compare BEFORE.txt AFTER.txt | zones BEFORE.txt [AFTER.txt]'); process.exit(1) }
