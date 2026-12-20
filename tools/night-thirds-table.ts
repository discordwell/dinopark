// Usage: node tools/night-thirds-table.ts <rows.jsonl> [...] [--vs <base rows.jsonl> ...]
// lane/pack, 2026-12-20: tools/night-thirds.ts's rows as a table: per night (today's or the map's), scripted player and
// place, the means a night over its seeds: fights in the first, middle and last third, the longest quiet stretch
// (seconds; its median), minutes, men lost, nights lost, rounds fired, hurts, the pairs the jobs woke, and nights ended.
// Then one line per night and player over the six places. With --vs, the same lines for the base and the change in the
// last third and in minutes beside them, and the last third's fights begun with no round and the minutes dry (Addendum 33
// item 5: rows without the dry fields read as 0).
import { readFileSync } from 'node:fs'
import type { ThirdsRow } from './night-thirds.ts'

const args = process.argv.slice(2)
const at = args.indexOf('--vs')
const read = (files: readonly string[]): ThirdsRow[] => files.flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as ThirdsRow))
const rows = read(at < 0 ? args : args.slice(0, at))
const base = at < 0 ? [] : read(args.slice(at + 1))

const mean = (xs: readonly number[]): number => (xs.length === 0 ? NaN : xs.reduce((s, x) => s + x, 0) / xs.length)
const median = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length === 0 ? NaN : ((s[Math.floor((s.length - 1) / 2)] as number) + (s[Math.ceil((s.length - 1) / 2)] as number)) / 2
}
const f2 = (x: number): string => (Number.isNaN(x) ? '-' : x.toFixed(2))
const f1 = (x: number): string => (Number.isNaN(x) ? '-' : x.toFixed(1))

const HEAD = '| night | player | place | nights | fights first / middle / last | longest quiet s (mean; median) | minutes | men | nights lost | fired | hurts | woke | ended |'
function line(g: readonly ThirdsRow[], way: string, who: string, park: string): string {
  const th = [0, 1, 2].map((i) => f2(mean(g.map((r) => r.thirds[i] as number))))
  const q = g.map((r) => r.longestQuiet)
  return `| ${way} | ${who} | ${park} | ${g.length} | ${th.join(' / ')} | ${Math.round(mean(q))}; ${Math.round(median(q))} | ${f1(mean(g.map((r) => r.minutes)))} | ${f2(mean(g.map((r) => r.men)))} | ${f2(mean(g.map((r) => r.deaths)))} | ${f1(mean(g.map((r) => r.fired)))} | ${f2(mean(g.map((r) => r.hurts)))} | ${f2(mean(g.map((r) => r.woke)))} | ${g.filter((r) => r.ended !== 'none').length} |`
}
const keys = (rs: readonly ThirdsRow[], f: (r: ThirdsRow) => string): string[] => [...new Set(rs.map(f))]

console.log(HEAD)
console.log(HEAD.replace(/[^|]+/g, '---'))
for (const k of keys(rows, (r) => `${r.way}|${r.who}|${r.park}`)) {
  const [way, who, park] = k.split('|') as [string, string, string]
  console.log(line(rows.filter((r) => r.way === way && r.who === who && r.park === park), way, who, park))
}
console.log('\nOver the places:\n')
console.log(HEAD)
console.log(HEAD.replace(/[^|]+/g, '---'))
for (const k of keys(rows, (r) => `${r.way}|${r.who}`)) {
  const [way, who] = k.split('|') as [string, string]
  console.log(line(rows.filter((r) => r.way === way && r.who === who), way, who, 'all'))
}
if (base.length > 0) {
  console.log('\nAgainst the base (the same nights and seeds), over the places:\n')
  console.log('| night | player | nights | last third: base -> now (change) | minutes: base -> now (change) | men: base -> now | rounds fired: base -> now | nights lost: base -> now | last third, fights begun dry: base -> now | dry minutes (last third): base -> now |')
  console.log('|---|---|---|---|---|---|---|---|---|---|')
  for (const k of keys(rows, (r) => `${r.way}|${r.who}`)) {
    const [way, who] = k.split('|') as [string, string]
    const now = rows.filter((r) => r.way === way && r.who === who)
    const was = base.filter((r) => r.way === way && r.who === who)
    const last = (g: readonly ThirdsRow[]): number => mean(g.map((r) => r.thirds[2]))
    const mins = (g: readonly ThirdsRow[]): number => mean(g.map((r) => r.minutes))
    const m = (g: readonly ThirdsRow[], key: 'men' | 'fired' | 'deaths'): number => mean(g.map((r) => r[key]))
    const change = (mins(now) - mins(was)) / mins(was)
    // Addendum 33 item 5: fights in the last third begun with no round in either gun, and minutes dry (in the last third).
    const lastDry = (g: readonly ThirdsRow[]): number => mean(g.map((r) => r.fightsAt.filter((t, i) => 3 * t >= 2 * r.minutes * 60 && r.fightsDry?.[i] === true).length))
    const dryMin = (g: readonly ThirdsRow[]): string => `${f1(mean(g.map((r) => (r.drySeconds ?? 0) / 60)))} (${f1(mean(g.map((r) => (r.dryLastSeconds ?? 0) / 60)))})`
    console.log(`| ${way} | ${who} | ${was.length} / ${now.length} | ${f2(last(was))} -> ${f2(last(now))} (${last(now) - last(was) >= 0 ? '+' : ''}${f2(last(now) - last(was))}) | ${f1(mins(was))} -> ${f1(mins(now))} (${change >= 0 ? '+' : ''}${(100 * change).toFixed(0)}%) | ${f2(m(was, 'men'))} -> ${f2(m(now, 'men'))} | ${f1(m(was, 'fired'))} -> ${f1(m(now, 'fired'))} | ${f2(m(was, 'deaths'))} -> ${f2(m(now, 'deaths'))} | ${f2(lastDry(was))} -> ${f2(lastDry(now))} | ${dryMin(was)} -> ${dryMin(now)} |`)
  }
}
