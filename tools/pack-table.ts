// Usage: node tools/pack-table.ts <rows.jsonl> [...]
// lane/pack, 2026-12-19: the two fights' table from tools/pack-fight.ts's rows: for each fight, bot and park, the means a
// night over its seeds (hurts, men lost, deaths, rounds fired, dry clicks, kills, wounds, minutes), the lowest rounds held
// (the median night's lowest, and how many nights stood at 0), nights ended, and under the second fight (R162) the kills in
// the leap and by a second round, the mates that cried and came and what they landed, the followers that came in (on the
// empty rifle or a hit) and all a turned pair landed. Then the same over the three parks, a bot a line.
import { readFileSync } from 'node:fs'

interface Row {
  fight: string; park: string; seed: number; who: string
  hurts: number; men: number; deaths: number; fired: number; dry: number; lowest: number | null; kills: number; wounds: number
  leapKills?: number; finishKills?: number; cries?: number; comes?: Record<string, number>; avengerLanded?: number
  runs: number; rises: Record<string, number>; cameIn: number; landedByTurned: number; minutes: number; ended: string; bad: string[]
  lost?: { by: string; with?: number; seen?: number }[]; mostWith?: number; witnessTurns?: number; witnessSeen?: number
}

const rows: Row[] = process.argv.slice(2).flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as Row))
const mean = (xs: number[]): string => (xs.length === 0 ? '-' : (xs.reduce((s, x) => s + x, 0) / xs.length).toFixed(2))
const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length === 0 ? NaN : (s[Math.floor((s.length - 1) / 2)]! + s[Math.ceil((s.length - 1) / 2)]!) / 2
}

const HEAD = '| fight | bot | park | nights | hurts | men | deaths | fired | dry | lowest (median; at 0) | kills (leap / 2nd round) | wounds | minutes | ended | mate cried | mate came / landed | followers came in (empty / hit) | landed by turned |'
function line(g: Row[], fight: string, who: string, park: string): string {
  const low = g.map((r) => r.lowest ?? 0)
  const f = (k: keyof Row) => mean(g.map((r) => (r[k] as number | undefined) ?? 0))
  const c = (why: string) => mean(g.map((r) => r.comes?.[why] ?? 0))
  return `| ${fight} | ${who} | ${park} | ${g.length} | ${f('hurts')} | ${f('men')} | ${f('deaths')} | ${f('fired')} | ${f('dry')} | ${median(low)}; ${low.filter((x) => x === 0).length} | ${f('kills')} (${f('leapKills')} / ${f('finishKills')}) | ${f('wounds')} | ${f('minutes')} | ${g.filter((r) => r.ended !== 'none').length} | ${f('cries')} | ${c('avenge')} / ${f('avengerLanded')} | ${c('empty')} / ${c('hurt')} | ${f('landedByTurned')} |`
}

console.log(HEAD)
console.log(HEAD.replace(/[^|]+/g, '---'))
for (const key of [...new Set(rows.map((r) => `${r.fight}|${r.who}|${r.park}`))]) {
  const [fight, who, park] = key.split('|') as [string, string, string]
  console.log(line(rows.filter((r) => r.fight === fight && r.who === who && r.park === park), fight, who, park))
}
console.log('\nOver the parks:\n')
console.log(HEAD)
console.log(HEAD.replace(/[^|]+/g, '---'))
for (const key of [...new Set(rows.map((r) => `${r.fight}|${r.who}`))]) {
  const [fight, who] = key.split('|') as [string, string]
  console.log(line(rows.filter((r) => r.fight === fight && r.who === who), fight, who, 'all'))
}
// R169 (1): at each night lost, the pairs walking with the player and how many of those it could have seen turn; the
// most that walked with it at once in a night; the witnesses that turned, and how many of those it could have seen.
console.log('\nAt each death (R169 (1)):\n')
console.log('| fight | bot | deaths | by | pairs with the player (seen turn) | most at once (mean; max) | witnesses turned (seen) |')
console.log('|---|---|---|---|---|---|---|')
for (const key of [...new Set(rows.map((r) => `${r.fight}|${r.who}`))]) {
  const [fight, who] = key.split('|') as [string, string]
  const g = rows.filter((r) => r.fight === fight && r.who === who)
  const lost = g.flatMap((r) => r.lost ?? [])
  const by = [...new Set(lost.map((x) => x.by))].map((b) => `${b} ${lost.filter((x) => x.by === b).length}`).join(', ') || '-'
  const most = g.map((r) => r.mostWith ?? 0)
  const sum = (k: 'witnessTurns' | 'witnessSeen'): number => g.reduce((n, r) => n + (r[k] ?? 0), 0)
  console.log(`| ${fight} | ${who} | ${lost.length} | ${by} | ${lost.map((x) => `${x.with ?? '?'} (${x.seen ?? '?'})`).join(', ') || '-'} | ${mean(most)}; ${Math.max(0, ...most)} | ${sum('witnessTurns')} (${sum('witnessSeen')}) |`)
}
const bad = rows.flatMap((r) => r.bad)
console.log(`\n${rows.length} nights; check failures: ${bad.length}`)
for (const b of bad.slice(0, 20)) console.log(`- ${b}`)
