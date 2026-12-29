// What a gondola from zone to zone is worth (docs/design/13, "From zone to zone"): each island played twice by a scripted player, with such lines and without; and in the one without, at a third, two thirds and
// the end of the time, what the best line he finds between any two of its zones would cost and bring, by how many steps the road between them has.
//   node tools/areas/far-table.ts [seeds 1-20] [months 36] [player squares] [--set=ROAD.line=0.95]
// `LINES=3,0.5,1,0.05,0.01` in front of it: other numbers: a station, a low and a high tower, a square of its cable, and a cabin a month, $M. An island is a process of its own, as many at once as there are cores.
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import './numbers.ts'
import { LINE, LINE_DRAW } from '../../src/core/data/gondola.ts'
import { farOffer } from '../../src/core/areas/farPlayers.ts'
import { readFar } from '../../src/core/areas/farRead.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { readIsle } from '../../src/core/areas/reading.ts'
import { waysOn, type Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'

const args = process.argv.slice(2).filter((x) => !x.startsWith('--')), flags = process.argv.slice(2).filter((x) => x.startsWith('--'))
const [a, b] = (args[0] ?? '1-20').split('-').map(Number) as [number, number?], months = Number(args[1] ?? 36), player = (args[2] ?? 'squares') as IslePlayer
if (process.env.LINES) { const [station, low, high, farCable, farCabinUpkeepM] = process.env.LINES.split(',').map(Number) as [number, number, number, number, number]; Object.assign(LINE.priceM, { station, low, high, farCable }); Object.assign(LINE_DRAW, { farCabinUpkeepM }) }

interface End { readonly cashM: number; readonly loanM: number; readonly guests: number; readonly netM: number; readonly zones: number; readonly inM: number }
interface Pair { /** The month it was looked at. */ readonly at: number; readonly steps: number; readonly priceM: number; readonly wanted: number; readonly guests: number; readonly netM: number; readonly view: number; readonly long: number }
interface Row { readonly seed: number; readonly without: End; readonly with: End; readonly lines: readonly { readonly day: number; readonly steps: number; readonly priceM: number }[]; readonly pairs: readonly Pair[]; readonly none: readonly number[] }
/** The months at which the lines between its zones are looked at. */
const LOOKS = [Math.round(months / 3), Math.round((2 * months) / 3), months]

function rowOf(seed: number): Row {
  const pairs: Pair[] = [], none: number[] = [], seen = new Set<number>()
  /** Between any two of its zones the best line he finds. */
  const look = (isle: Isle): void => {
    const { steps } = waysOn(isle), ids = isle.areas.map((x) => x.id)
    for (const [i, from] of ids.entries()) for (const to of ids.slice(i + 1)) {
      const t = farOffer(isle, from, to)?.tried
      if (!t) { none.push(steps(from, to)); continue }
      const r = readFar(t.isle, t.isle.far!.at(-1)!)
      pairs.push({ at: isle.day, steps: steps(from, to), priceM: t.priceM, wanted: t.wanted, guests: t.guests, netM: t.netM, view: r.view, long: r.long })
    }
  }
  const play = (far: boolean): { readonly end: End; readonly game: ReturnType<typeof playIsle> } => {
    let inM = 0
    const game = playIsle(seed, landingZoo(seed), player, months, { host: true, far, onTick({ isle }) { if (!far && LOOKS.includes(isle.day) && !seen.has(isle.day)) { seen.add(isle.day); look(isle) } } }), { isle } = game, read = readIsle(isle)
    for (const n of game.rows) inM += n.inM
    return { game, end: { cashM: isle.cashM, loanM: isle.loanM, guests: isle.guests, netM: read.takesM - read.costsM, zones: isle.areas.length, inM } }
  }
  const plain = play(false), far = play(true)
  if (!seen.has(months)) look(plain.game.isle)
  const on = far.game.isle, steps = waysOn(on).steps
  return {
    seed, without: plain.end, with: far.end, pairs, none,
    lines: far.game.acts.flatMap((x) => { if (x.act.do !== 'far' || x.act.what !== 'lay') return []; const stops = x.act.posts.filter((p) => p.post.what === 'station').map((p) => p.zone); return [{ day: Math.round(x.tick / 1080), steps: steps(stops[0]!, stops.at(-1)!), priceM: x.priceM }] }),
  }
}

if (flags.includes('--one')) { console.log(JSON.stringify(rowOf(a))); process.exit(0) }
const seeds = Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i), rows: Row[] = []
const one = (seed: number): Promise<void> => new Promise((done) => {
  const p = spawn(process.execPath, [import.meta.filename, String(seed), String(months), player, ...flags, '--one'], { stdio: ['ignore', 'pipe', 'inherit'], env: process.env })
  let out = ''
  p.stdout.on('data', (d) => { out += String(d) })
  p.on('close', () => { try { rows.push(JSON.parse(out) as Row) } catch { console.log(`island ${seed} broke off`) } done() })
})
const left = [...seeds]
await Promise.all(Array.from({ length: Math.min(seeds.length, Math.max(1, availableParallelism() - 1)) }, async () => { for (let s = left.shift(); s !== undefined; s = left.shift()) await one(s) }))
rows.sort((p, q) => p.seed - q.seed)

const f = (n: number, d = 1): string => n.toFixed(d), mid = (of: readonly number[]): number => { const s = [...of].sort((p, q) => p - q); return s.length ? s[s.length >> 1]! : NaN }, sum = (of: readonly number[]): number => of.reduce((p, q) => p + q, 0)
console.log(`${rows.length} islands, ${months} months, ${player}: without such lines and with them`)
console.log('island  zones   guests        $M a month      $M in hand, less loan    $M in, all months   lines (month, steps, $M)')
for (const r of rows) console.log(`${String(r.seed).padStart(4)}  ${r.without.zones} ${r.with.zones}   ${f(r.without.guests, 0)} -> ${f(r.with.guests, 0)}   ${f(r.without.netM)} -> ${f(r.with.netM)}   ${f(r.without.cashM - r.without.loanM, 0)} -> ${f(r.with.cashM - r.with.loanM, 0)}   ${f(r.without.inM, 0)} -> ${f(r.with.inM, 0)}   ${r.lines.map((l) => `${l.day}:${l.steps}:${f(l.priceM)}`).join(' ')}`)
const all = (of: (r: Row) => number): string => f(sum(rows.map(of)) / rows.length)
console.log(`mean    guests ${all((r) => r.without.guests)} -> ${all((r) => r.with.guests)}; $M a month ${all((r) => r.without.netM)} -> ${all((r) => r.with.netM)}; $M in ${all((r) => r.without.inM)} -> ${all((r) => r.with.inM)}; ${all((r) => r.lines.length)} lines an island`)
console.log('\nOne line between two zones of the island without any, by the steps of the road between them (medians):')
console.log('steps  pairs  no way   $M    long  View  guests+   $M a month   pays in months   within 24   within 12   the best such pair of an island, months')
const months_ = (p: Pair): number => (p.netM > 0 ? p.priceM / p.netM : 999)
for (const steps of [1, 2, 3]) {
  const fits = (n: number): boolean => (steps === 3 ? n >= 3 : n === steps), of = rows.flatMap((r) => r.pairs.filter((p) => fits(p.steps))), back = of.map(months_), none = sum(rows.map((r) => r.none.filter(fits).length))
  const best = rows.flatMap((r) => LOOKS.flatMap((at) => { const here = r.pairs.filter((p) => p.at === at && fits(p.steps)); return here.length ? [Math.min(...here.map(months_))] : [] }))
  if (of.length) console.log(`${steps === 3 ? '3+' : ` ${steps}`}    ${String(of.length).padStart(4)}   ${String(none).padStart(4)}   ${f(mid(of.map((p) => p.priceM)))}  ${f(mid(of.map((p) => p.long)), 0)}   ${f(mid(of.map((p) => p.view)))}   ${f(mid(of.map((p) => p.wanted)))}      ${f(mid(of.map((p) => p.netM)), 2)}          ${f(mid(back))}            ${Math.round((100 * back.filter((m) => m <= 24).length) / of.length)}%        ${Math.round((100 * back.filter((m) => m <= 12).length) / of.length)}%        ${f(mid(best), 0)} (${Math.round((100 * best.filter((m) => m <= 24).length) / best.length)}% within 24)`)
}
