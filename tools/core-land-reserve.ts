// Usage: node tools/core-land-reserve.ts [--seeds 1-40] [--reserves 0,5,10,15,20,25,30]
// Core round thirteen, step 4: the careful player's land reserve (FB_PLAYERS.carefulLandReserveM) re-measured. For
// each reserve, the careful player on each seed: how often he buys each plot, and how often each round is met by its
// first deadline. The reserve is set on the table in this process only.
import { FB_PLAYERS, ROUNDS } from '../src/core/data/frontBack.ts'
import { playGame } from '../src/core/frontback/play.ts'

const arg = (name: string, d: string): string => { const i = process.argv.indexOf(`--${name}`); return i >= 0 ? process.argv[i + 1]! : d }
const [lo, hi] = arg('seeds', '1-40').split('-').map(Number) as [number, number]
const reserves = arg('reserves', '0,5,10,15,20,25,30').split(',').map(Number)
const pct = (n: number, d: number): string => `${Math.round((100 * n) / d)}%`.padStart(5)
const table = FB_PLAYERS as { carefulLandReserveM: number }
console.log(`the careful player, seeds ${lo}-${hi}: plot 1 / plot 2 bought; then each round met by its first deadline (${ROUNDS.map((r) => r.name).join(', ')})`)
for (const r of reserves) {
  table.carefulLandReserveM = r
  let p1 = 0
  let p2 = 0
  const first = ROUNDS.map(() => 0)
  const n = hi - lo + 1
  for (let seed = lo; seed <= hi; seed++) {
    const g = playGame(seed, 'careful')
    if (g.park.bought >= 1) p1++
    if (g.park.bought >= 2) p2++
    ROUNDS.forEach((_, i) => { if (g.park.record.find((x) => x.round === i)?.firstDeadline) first[i]!++ })
  }
  console.log(`  reserve $${String(r).padStart(2)}M: ${pct(p1, n)} /${pct(p2, n)};  ${first.map((f) => pct(f, n)).join(' ')}`)
}
