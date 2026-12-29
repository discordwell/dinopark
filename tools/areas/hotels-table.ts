// Is transport a way to play? (the coordinator, 2026-12-29: "a scripted player who builds his hotels only by the landing and joins his zones by lines, against one who puts a hotel beside every zone.
// Within a tenth of each other is what I want".) The same islands played by both, each with gondolas from zone to zone and without, and what they have at a third, two thirds and the end of the time.
//   node tools/areas/hotels-table.ts [seeds 1-20] [months 36] [player squares] [--set=ROAD.line=1] [--only=landing+lines,beside]
// Nobody has a hotel manager here: he would choose the places himself. An island is a process of its own, as many at once as there are cores.
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import './numbers.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Hotels, IslePlayer } from '../../src/core/areas/players.ts'
import { readIsle } from '../../src/core/areas/reading.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'

const args = process.argv.slice(2).filter((x) => !x.startsWith('--')), flags = process.argv.slice(2).filter((x) => x.startsWith('--'))
const [a, b] = (args[0] ?? '1-20').split('-').map(Number) as [number, number?], months = Number(args[1] ?? 36), player = (args[2] ?? 'squares') as IslePlayer
const WAYS = [['landing+lines', 'landing', true], ['landing', 'landing', false], ['beside', 'beside', false], ['beside+lines', 'beside', true]] as const satisfies readonly (readonly [string, Hotels, boolean])[]
const only = flags.find((f) => f.startsWith('--only='))?.slice(7).split(',') ?? WAYS.map(([w]) => w)

interface At { readonly month: number; readonly guests: number; readonly netM: number; readonly handM: number; readonly inM: number; readonly zones: number; readonly hotels: number; /** Of his zones with something to see, how many have a hotel in them. */ readonly near: number; readonly lines: number; readonly heldBy: string }
interface Row { readonly seed: number; readonly way: string; readonly at: readonly At[] }

function rowOf(seed: number, way: string): Row {
  const [, hotels, far] = WAYS.find(([w]) => w === way)!, looks = [Math.round(months / 3), Math.round((2 * months) / 3), months], at: At[] = []
  let inM = 0, day = 0
  const look = (isle: Isle): void => {
    const read = readIsle(isle), shows = isle.areas.filter((z) => z.site.pens.length >= 3 || z.ranges.length)
    at.push({ month: isle.day, guests: isle.guests, netM: read.takesM - read.costsM, handM: isle.cashM - isle.loanM, inM, zones: isle.areas.length, hotels: isle.areas.reduce((n, z) => n + z.resorts.length, 0), near: shows.filter((z) => z.resorts.length).length / Math.max(1, shows.length), lines: isle.far?.length ?? 0, heldBy: read.heldBy ?? '' })
  }
  const { isle } = playIsle(seed, landingZoo(seed), player, months, { hotels, far, onTick({ isle }) { if (isle.day === day) return; day = isle.day; const r = readIsle(isle); inM += r.takesM - r.costsM; if (looks.includes(day) && day < months) look(isle) } })
  look(isle)
  return { seed, way, at }
}

if (flags.includes('--one')) { console.log(JSON.stringify(rowOf(a, args[3]!))); process.exit(0) }
const todo = Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i).flatMap((seed) => only.map((way) => ({ seed, way }))), rows: Row[] = []
const one = ({ seed, way }: { readonly seed: number; readonly way: string }): Promise<void> => new Promise((done) => {
  const p = spawn(process.execPath, [import.meta.filename, String(seed), String(months), player, way, ...flags, '--one'], { stdio: ['ignore', 'pipe', 'inherit'] })
  let out = ''
  p.stdout.on('data', (d) => { out += String(d) })
  p.on('close', () => { try { rows.push(JSON.parse(out) as Row) } catch { console.log(`island ${seed}, ${way}: broke off`) } done() })
})
await Promise.all(Array.from({ length: Math.min(todo.length, Math.max(1, availableParallelism() - 1)) }, async () => { for (let t = todo.shift(); t !== undefined; t = todo.shift()) await one(t) }))

const f = (n: number, d = 0): string => n.toFixed(d), mean = (of: readonly number[]): number => of.reduce((p, q) => p + q, 0) / Math.max(1, of.length)
console.log(`${new Set(rows.map((r) => r.seed)).size} islands, ${months} months, ${player}${flags.filter((x) => x.startsWith('--set')).join(' ')}; means`)
console.log('hotels         month  guests  $M a month  $M in hand, less loan  $M earned in all  zones  hotels  sights with one in them  lines   held by rooms')
for (const way of only) for (const [i, look] of (rows.find((r) => r.way === way)?.at ?? []).entries()) {
  const of = rows.filter((r) => r.way === way).map((r) => r.at[i]!)
  console.log(`${way.padEnd(14)} ${String(look.month).padStart(4)}   ${f(mean(of.map((x) => x.guests))).padStart(4)}     ${f(mean(of.map((x) => x.netM)), 1).padStart(5)}          ${f(mean(of.map((x) => x.handM))).padStart(5)}               ${f(mean(of.map((x) => x.inM))).padStart(5)}        ${f(mean(of.map((x) => x.zones)), 1).padStart(4)}   ${f(mean(of.map((x) => x.hotels)), 1).padStart(4)}          ${f(100 * mean(of.map((x) => x.near)))}%              ${f(mean(of.map((x) => x.lines)), 1)}      ${of.filter((x) => x.heldBy === 'beds').length}`)
}
const [first, second] = [only[0]!, only.find((w) => w === 'beside') ?? only.at(-1)!], pairs = rows.filter((r) => r.way === first).flatMap((r) => { const q = rows.find((x) => x.seed === r.seed && x.way === second); return q ? [{ seed: r.seed, p: r.at.at(-1)!, q: q.at.at(-1)! }] : [] })
/** The mean of what the one has more on the same island, and how far off that mean may be by the luck of these islands. */
const more = (of: readonly number[], d = 0): string => { const m = mean(of); return `${m >= 0 ? '+' : ''}${f(m, d)} (give or take ${f(Math.sqrt(of.reduce((n, x) => n + (x - m) ** 2, 0) / Math.max(1, of.length - 1) / of.length), d)})` }
console.log(`\n${first} against ${second} at month ${months}, the same islands: guests ${more(pairs.map(({ p, q }) => p.guests - q.guests))}, $M a month ${more(pairs.map(({ p, q }) => p.netM - q.netM), 1)}, $M earned ${more(pairs.map(({ p, q }) => p.inM - q.inM))}`)
console.log(`island by island, ${first} / ${second}: guests, $M a month, $M earned`)
for (const { seed, p, q } of pairs.sort((x, y) => x.seed - y.seed)) console.log(`${String(seed).padStart(4)}   ${f(p.guests)} / ${f(q.guests)}   ${f(p.netM, 1)} / ${f(q.netM, 1)}   ${f(p.inM)} / ${f(q.inM)}`)
