/**
 * The island's first ten days of money for whole zoos of the scripted players: with what each lands, and day by day what comes in, who
 * comes and what is in the purse. Run under older rules too, to set the two side by side: what the closing year's cargo (animals
 * bought straight into crates, a coaster taken along) does to the start: `yes`, he buys all of it that he can.
 *
 *   node tools/areas/firstDays.ts [seeds=12] [first=1] [zoo player=careful] [days=10] [cargo=no|yes]
 */
import { playIsle } from '../../src/core/areas/play.ts'
import { zooLeft } from '../../src/core/areas/zoo.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'

const [, , n = '12', f = '1', builder = 'careful', d = '10', cargo = 'no'] = process.argv
const mid = (xs: readonly number[]): number => { const s = [...xs].sort((a, b) => a - b), i = s.length >> 1; return s.length % 2 ? s[i]! : (s[i - 1]! + s[i]!) / 2 }
const row = (name: string, of: readonly (readonly number[])[], digits = 0): string => `${name.padEnd(22)} ${of.map((xs) => mid(xs).toFixed(digits).padStart(6)).join(' ')}`
const days = Number(d), inM: number[][] = [], guests: number[][] = [], cash: number[][] = [], areas: number[][] = [], sum: number[] = []
const start: number[] = [], crates: number[] = [], ships: number[] = [], left: number[] = []
for (let seed = Number(f); seed < Number(f) + Number(n); seed++) {
  const { run } = playRunning(seed, builder as Builder, { leaves: true, coasters: 'good', ...(cargo === 'yes' ? { cargo: true } : {}) }), zoo = zooLeft(run.park, run.move!.moved!.cashM, run.met, run.move!.moved!.councilM)
  start.push(zoo.cashM); crates.push(zoo.crates.length); left.push(run.past.length)
  ships.push(zoo.drawings?.filter((x) => (x as { shipped?: unknown }).shipped).length ?? 0)
  const { rows } = playIsle(seed, zoo, 'sensible', days)
  rows.forEach((r, i) => { (inM[i] ??= []).push(r.inM); (guests[i] ??= []).push(r.guests); (cash[i] ??= []).push(r.cashM); (areas[i] ??= []).push(r.areas) })
  sum.push(rows.reduce((k, r) => k + r.inM, 0))
}
console.log(`cargo ${cargo}: ${n} zoos of the ${builder} player, left after ${mid(left)} days: ${mid(start).toFixed(1)}M in hand at the landing (${Math.min(...start).toFixed(0)} to ${Math.max(...start).toFixed(0)}), ${mid(crates)} animals (${Math.min(...crates)} to ${Math.max(...crates)}), a coaster sent along by ${ships.filter((x) => x).length}`)
console.log(row('day', Array.from({ length: days }, (_, i) => [i + 1])))
console.log(row('comes in, $M', inM, 1))
console.log(row('guests at its end', guests))
console.log(row('in the purse, $M', cash, 1))
console.log(row('areas', areas))
console.log(`in all in ${days} days: ${mid(sum).toFixed(0)}M in the middle (${Math.min(...sum).toFixed(0)} to ${Math.max(...sum).toFixed(0)})`)
console.log(`zoo by zoo, landed with and took in ${days} days: ${start.map((m, i) => `${m.toFixed(0)}: ${sum[i]!.toFixed(0)}`).join(', ')}`)
