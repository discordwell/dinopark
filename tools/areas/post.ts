// What a scripted player is written on the island, day by day (R395): letters that count guests, and those that ask for something else, by who writes; how many are met; what they bring.
//   node tools/areas/post.ts [seeds 1-20] [days 30] [player sensible] [--at=3] [--set=LETTER_ONCE.from=999]     the last: as it was, every letter a number
import { spawn } from 'node:child_process'
import './numbers.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { letterNow } from '../../src/core/areas/state.ts'
import { DAY_TICKS } from '../../src/core/running/clock.ts'

const FROM = 8
interface Row { readonly counts: readonly { readonly id: string; readonly day: number; readonly ask: number }[]; readonly parties: readonly { readonly what: string; readonly day: number; readonly how: string; readonly paysM: number }[]; readonly silent: number; readonly most: number; readonly aDay: number; readonly cash: number; readonly guests: number; readonly big: number }
const args = process.argv.slice(2).filter((x) => !x.startsWith('--')), flags = process.argv.slice(2).filter((x) => x.startsWith('--') && x !== '--one'), at = Number(flags.find((x) => x.startsWith('--at='))?.slice(5) ?? 3)
const [a, b] = (args[0] ?? '1-20').split('-').map(Number) as [number, number?], days = Number(args[1] ?? 30), player = (args[2] ?? 'sensible') as IslePlayer

function rowOf(seed: number): Row {
  const counts: { id: string; day: number; ask: number }[] = [], open: boolean[] = []
  let was = ''
  const g = playIsle(seed, landingZoo(seed), player, days, { onTick(r) {
    const l = letterNow(r.isle), key = l ? `${l.id}` : ''
    if (l && key !== was) counts.push({ id: l.id, day: r.isle.day + 1, ask: l.ask })
    if (l) was = key
    if (l || r.isle.party) open[r.isle.day] = true
  } })
  const parties = g.happened.flatMap((h) => (h.kind === 'party' && h.how !== 'comes' ? [{ what: h.party.said ?? `${h.party.kind}${h.party.friend ? ' (from the zoo)' : ''}`, day: Math.floor(h.tick / DAY_TICKS) + 1, how: h.how, paysM: h.party.paysM }] : []))
  let silent = 0, most = 0, run = 0
  for (let d = FROM - 1; d < days; d++) { if (open[d]) run = 0; else { silent++; run++; most = Math.max(most, run) } }
  const last = g.rows.slice(-5)
  return { counts, parties, silent, most, aDay: last.reduce((n, r) => n + r.inM - r.outM, 0) / last.length, cash: g.isle.cashM - g.isle.loanM, guests: g.isle.guests, big: g.isle.big?.on ?? 0 }
}
if (process.argv.includes('--one')) console.log(JSON.stringify(rowOf(a)))
else {
  const seeds = Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i), rows: Row[] = []
  const one = (seed: number): Promise<Row> => new Promise((done, fail) => {
    const p = spawn(process.execPath, [process.argv[1]!, String(seed), String(days), player, '--one', ...flags], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    p.stdout.on('data', (d) => { out += d })
    p.on('close', (code) => (code === 0 ? done(JSON.parse(out) as Row) : fail(new Error(`seed ${seed}: exit ${code}`))))
  })
  let next = 0
  await Promise.all(Array.from({ length: at }, async () => { for (let i = next++; i < seeds.length; i = next++) rows.push(await one(seeds[i]!)) }))
  const median = (v: readonly number[]): number => [...v].sort((x, y) => x - y)[v.length >> 1] ?? NaN, mean = (v: readonly number[]): number => v.reduce((n, x) => n + x, 0) / Math.max(1, v.length)
  const late = rows.map((r) => r.counts.filter((c) => c.day >= FROM).length), after = rows.flatMap((r) => r.parties.filter((p) => p.day >= FROM)), what = [...new Set(after.map((p) => p.what))].sort()
  console.log(`${player}, seeds ${seeds[0]} to ${seeds.at(-1)}, ${days} days ${flags.filter((x) => x.startsWith('--set')).join(' ')}\nletters that count guests, opened from day ${FROM} on: ${mean(late).toFixed(2)} an island (${Math.min(...late)} to ${Math.max(...late)}); the most: ${rows.map((r) => r.counts.filter((c) => c.day >= FROM).map((c) => `${c.id} ${c.ask}`).join(' ')).sort((x, y) => y.length - x.length)[0]}`)
  console.log(`others from day ${FROM} on: ${(after.length / rows.length).toFixed(2)} an island, met ${after.filter((p) => p.how === 'met').length}, missed ${after.filter((p) => p.how === 'missed' || p.how === 'not').length}, told no ${after.filter((p) => p.how === 'no').length}; they bring $${(after.reduce((n, p) => n + (p.how === 'met' ? p.paysM : 0), 0) / rows.length).toFixed(0)}M an island`)
  for (const w of what) { const v = after.filter((p) => p.what === w); console.log(`  ${w.padEnd(24)} ${String(v.length).padStart(3)}  met ${v.filter((p) => p.how === 'met').length}`) }
  console.log(`days from ${FROM} on with nobody waiting for anything: ${mean(rows.map((r) => r.silent)).toFixed(1)} of ${days - FROM + 1}, the longest run ${Math.max(...rows.map((r) => r.most))}\nat the end: $${median(rows.map((r) => r.aDay)).toFixed(1)}M a day, ${median(rows.map((r) => r.guests))} guests, $${median(rows.map((r) => r.cash)).toFixed(0)}M in hand; the big one on day ${median(rows.map((r) => r.big))} (${Math.min(...rows.map((r) => r.big))} to ${Math.max(...rows.map((r) => r.big))})`)
}
