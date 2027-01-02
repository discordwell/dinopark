/**
 * What there is to want in the builder, month by month: every single thing he could do with the money he has, what it brings by the rules, whether it is worth doing, and where the page tells him of it.
 *
 *   node tools/areas/wants.ts zoo careful 1                one zoo through its two years, a line a month          (follower, careful, optimiser)
 *   node tools/areas/wants.ts isle squares 1               one island through three years                          (squares, breeder)
 *   node tools/areas/wants.ts zoo careful 1 --list=10      every thing of month 10
 *   node tools/areas/wants.ts kept DIR                     the games that people have kept (DIR/A/games/0101.json.gz)
 *
 * and in steps, for many games and for the same months by other rules:
 *   node tools/areas/wants.ts play MONTHS zoo|isle PLAYER SEED[-SEED] ...   plays them and lays down each month's end
 *   node tools/areas/wants.ts people MONTHS WHO[,WHO] SEED[-SEED] [months]   zoo and island in one go by players who each want something else (wants/people.ts), a line of JSON each
 *   node tools/areas/wants.ts lay MONTHS DIR [A=name ...]                   the same of kept games
 *   node tools/areas/wants.ts count MONTHS FILE [--only=regexp]             counts every month that lies there, a line of JSON each
 *   node tools/areas/wants.ts table FILE [FILE ...]                         the months side by side, the middle game of each
 *   node tools/areas/wants.ts met MONTHS [--only=regexp] [--to=FILE]        what of the game's content they had met by then, and when the rest could first have come
 *   node tools/areas/wants.ts draw zoo|isle OUT.svg TITLE NAME=COUNTED,MET ...   the months as a picture, a column for each sort of player
 *   node tools/areas/wants.ts ends MONTHS [--only=regexp]                   what came of them: goals, the move, the money, the great evening
 *
 * Worth doing (wants/things.ts BAR): a fiftieth more guests or more a month, or a tenth of a month at once, and it does not lose by the time he has; or it meets what is asked. `--bar=0.01,24,0.1` weighs by another.
 * --set=PEN.per=10 other numbers for a run (numbers.ts).
 */
import './numbers.ts'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { atOnce, laid, layKept, playScripted, take, type MonthEnd } from './wants/games.ts'
import { playPerson, type Person } from './wants/people.ts'
import { readIsleWants } from './wants/isle.ts'
import { draw } from './wants/draw.ts'
import { endRow, endTable, type EndRow } from './wants/ends.ts'
import { metRow, metTable, type MetRow } from './wants/met.ts'
import { tableOf } from './wants/table.ts'
import { type Row, rowOf } from './wants/rows.ts'
import { readZoo } from './wants/zoo.ts'
import { BAR, leavesM, verdict, type Bar } from './wants/things.ts'

const TOOL = process.argv[1]!, args = process.argv.slice(2), flag = (name: string): string | undefined => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const [what = '', ...rest] = args.filter((a) => !a.startsWith('--')), sets = args.filter((a) => a.startsWith('--set=') || a.startsWith('--bar=')), [share, months, purse] = (flag('bar') ?? '').split(',').map(Number)
const bar: Bar = flag('bar') ? { share: share!, months: months!, purse: purse! } : BAR

/** One month counted. */
function counted(m: MonthEnd): Row {
  const g = take(m), from = performance.now(), read = g.at === 'zoo' ? readZoo(g.run) : readIsleWants(g.run)
  return rowOf(m, g, read, bar, Math.round(performance.now() - from))
}
/** All months of a folder, in as many processes as there are cores, each with months from all over it, for the late ones take longest. */
async function inLots(how: 'months' | 'metMonths' | 'endMonths', dir: string, only = ''): Promise<string> {
  const all = laid(dir).map((m, i) => ({ m, i })).filter(({ m }) => new RegExp(only).test(`${m.who}.${m.at}.${String(m.month).padStart(2, '0')}`)), some = how === 'months' ? 4 : 24
  const lots = Array.from({ length: Math.ceil(all.length / some) }, (_, k) => all.filter((_x, i) => i % Math.ceil(all.length / some) === k).map(({ i }) => i))
  const text = (await atOnce(TOOL, lots.map((l) => [how, dir, l.join(), ...sets]))).join('')
  return text
}
const linesOf = <T>(text: string): readonly T[] => text.split('\n').filter(Boolean).map((l) => JSON.parse(l) as T)
async function countAll(dir: string, file: string, only?: string): Promise<readonly Row[]> { const text = await inLots('months', dir, only); writeFileSync(file, text); return linesOf<Row>(text) }

if (what === 'months') { const all = laid(rest[0]!); for (const i of rest[1]!.split(',')) console.log(JSON.stringify(counted(all[Number(i)]!))) }
else if (what === 'metMonths') { const all = laid(rest[0]!); for (const i of rest[1]!.split(',')) { const m = all[Number(i)]!; console.log(JSON.stringify(metRow(m, take(m)))) } }
else if (what === 'draw') {
  const [at, out, title, ...columns] = rest as [('zoo' | 'isle'), string, string, ...string[]]
  writeFileSync(out, draw(at, title, columns.map((c) => { const [name, files] = c.split('=') as [string, string], [counted, met] = files.split(',') as [string, string]; return { name, rows: linesOf<Row>(readFileSync(counted, 'utf8')).filter((r) => r.at === at), met: linesOf<MetRow>(readFileSync(met, 'utf8')).filter((r) => r.at === at) } })))
}
else if (what === 'endMonths') { const all = laid(rest[0]!); for (const i of rest[1]!.split(',')) { const m = all[Number(i)]!; console.log(JSON.stringify(endRow(m, take(m)))) } }
else if (what === 'ends') console.log(endTable(linesOf<EndRow>(await inLots('endMonths', rest[0]!, flag('only')))))
else if (what === 'met') { const text = await inLots('metMonths', rest[0]!, flag('only')), rows = linesOf<MetRow>(text); if (flag('to')) writeFileSync(flag('to')!, text); for (const at of ['zoo', 'isle'] as const) if (rows.some((r) => r.at === at)) console.log(`${metTable(rows, at)}\n`) }
else if (what === 'one') playScripted(rest[0]!, rest[1] as 'zoo', rest[2]!, Number(rest[3]), rest[4] ? Number(rest[4]) : undefined)
else if (what === 'play') {
  const [dir, at, player, seeds = '1'] = rest, [a, b] = seeds.split('-').map(Number) as [number, number?]
  await atOnce(TOOL, player!.split(',').flatMap((p) => Array.from({ length: (b ?? a) - a + 1 }, (_, i) => ['one', dir!, at!, p, String(a + i), ...(rest[4] ? [rest[4]] : []), ...sets])))
} else if (what === 'person') console.log(JSON.stringify(playPerson(rest[0]!, rest[1] as Person, Number(rest[2]), Number(rest[3] ?? 24))))
else if (what === 'people') {
  const [dir, who, seeds = '1', months = '24'] = rest, [a, b] = seeds.split('-').map(Number) as [number, number?]
  process.stdout.write((await atOnce(TOOL, who!.split(',').flatMap((w) => Array.from({ length: (b ?? a) - a + 1 }, (_, i) => ['person', dir!, w, String(a + i), months, ...sets])))).join(''))
}
else if (what === 'lay') { const as = new Map(rest.slice(2).map((x) => x.split('=') as [string, string])); layKept(rest[0]!, rest[1]!, (p) => as.get(p) ?? p) }
else if (what === 'count') console.log(tableOf(await countAll(rest[0]!, rest[1]!, flag('only'))))
else if (what === 'table') console.log(tableOf(rest.flatMap((f) => linesOf<Row>(readFileSync(f, 'utf8')))))
else if (what === 'zoo' || what === 'isle' || what === 'kept') {
  const dir = mkdtempSync(join(tmpdir(), 'wants-')), list = flag('list')
  if (what === 'kept') layKept(dir, rest[0]!, (p) => p)
  else playScripted(dir, what, rest[0]!, Number(rest[1] ?? 1), rest[2] ? Number(rest[2]) : undefined)
  if (list) for (const m of laid(dir).filter((x) => x.month === Number(list))) {
    const g = take(m), { things, stand } = g.at === 'zoo' ? readZoo(g.run) : readIsleWants(g.run)
    console.log(`\n${m.who}, ${m.at}, month ${m.month}: $${stand.cashM.toFixed(0)}M, $${stand.monthM.toFixed(0)}M a month, ${stand.guests.toFixed(0)} guests`)
    for (const t of [...things].sort((x, y) => y.guests - x.guests || leavesM(y, stand, bar) - leavesM(x, stand, bar))) console.log(`${verdict(t, stand, bar).padEnd(7)}${t.kind.padEnd(30)}${t.says.slice(0, 62).padEnd(64)}$${t.priceM.toFixed(1).padStart(5)}M ${t.guests.toFixed(t.guests < 20 ? 1 : 0).padStart(6)} guests ${t.monthM.toFixed(2).padStart(7)} a month ${t.onceM ? `${t.onceM.toFixed(1)} once` : ''} ${t.meets ?? ''} [${t.found}]`)
  } else console.log(tableOf(await countAll(dir, join(dir, 'rows.ndjson'))))
} else console.log(readFileSync(TOOL, 'utf8').split('*/')[0]!.replace('/**\n', ''))
