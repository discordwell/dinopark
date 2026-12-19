// Usage: node tools/pack-table.ts <rows.jsonl> [...]
// lane/pack, 2026-12-19: the two fights' table from tools/pack-fight.ts's rows: for each fight, bot and park, the means a
// night over its seeds (hurts, men lost, deaths, rounds fired, dry clicks, kills, wounds, minutes), the lowest rounds held
// (the median night's lowest, and how many nights stood at 0), nights ended, and under the second fight the rises by what
// brought them, the pairs that came in and the hits they landed.
import { readFileSync } from 'node:fs'

interface Row {
  fight: string; park: string; seed: number; who: string
  hurts: number; men: number; deaths: number; fired: number; dry: number; lowest: number | null; kills: number; wounds: number
  runs: number; rises: Record<string, number>; cameIn: number; landedByTurned: number; minutes: number; ended: string; bad: string[]
}

const rows: Row[] = process.argv.slice(2).flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as Row))
const mean = (xs: number[]): string => (xs.length === 0 ? '-' : (xs.reduce((s, x) => s + x, 0) / xs.length).toFixed(2))
const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length === 0 ? NaN : (s[Math.floor((s.length - 1) / 2)]! + s[Math.ceil((s.length - 1) / 2)]!) / 2
}
const keys = [...new Set(rows.map((r) => `${r.fight}|${r.who}|${r.park}`))]
console.log('| fight | bot | park | nights | hurts | men | deaths | fired | dry | lowest (median; at 0) | kills | wounds | minutes | ended | rises empty / hurt | came in | landed by turned |')
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
for (const key of keys) {
  const [fight, who, park] = key.split('|') as [string, string, string]
  const g = rows.filter((r) => r.fight === fight && r.who === who && r.park === park)
  const low = g.map((r) => r.lowest ?? 0)
  const f = (k: keyof Row) => mean(g.map((r) => r[k] as number))
  console.log(`| ${fight} | ${who} | ${park} | ${g.length} | ${f('hurts')} | ${f('men')} | ${f('deaths')} | ${f('fired')} | ${f('dry')} | ${median(low)}; ${low.filter((x) => x === 0).length} | ${f('kills')} | ${f('wounds')} | ${f('minutes')} | ${g.filter((r) => r.ended !== 'none').length} | ${mean(g.map((r) => r.rises.empty ?? 0))} / ${mean(g.map((r) => r.rises.hurt ?? 0))} | ${f('cameIn')} | ${f('landedByTurned')} |`)
}
const bad = rows.flatMap((r) => r.bad)
console.log(`\n${rows.length} nights; check failures: ${bad.length}`)
for (const b of bad.slice(0, 20)) console.log(`- ${b}`)
