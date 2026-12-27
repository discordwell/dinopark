/**
 * What the money is worth on the island (R419): what lies in the purse by the day, how much of the day more than three days' bills lie there with nothing the player would do for them, from
 * which day on the town could be bought, and what those who write paid, by what they asked for.
 *
 *   node tools/play/wise/worth.ts <ways of isle.ts> [seeds=24] [first=201] [days=25] [--still]     a line of JSON an island
 *   node tools/play/wise/worth.ts table BEFORE AFTER                                               both files side by side, way by way
 */
import { readFileSync } from 'node:fs'
import { TOWN } from '../../../src/core/data/areas.ts'
import type { Happened } from '../../../src/core/areas/state.ts'
import { DAY_TICKS, ofDay } from '../../../src/core/running/clock.ts'
import { ISLE_WAYS, playWise } from './isle.ts'

const [, , who = 'sensible', ...rest] = process.argv, args = rest.filter((a) => !a.startsWith('--'))
interface Row {
  readonly way: string; readonly seed: number
  /** $M in the purse at each dawn, less what the bank has lent. */
  readonly purse: readonly number[]
  /** Of the hours of each day, the share with more than three days' bills in the purse. */
  readonly lies: readonly number[]
  /** The first day on which the purse holds the town's price; 0: none. */
  readonly town: number
  /** Of what was paid by letter: how many were met and how much they paid, by who wrote. */
  readonly paid: Readonly<Record<string, readonly [number, number]>>
  readonly taken: number; readonly guests: number; readonly areas: number
  /** Days on which he had less than nothing, and how low the purse was. */
  readonly red: number; readonly low: number
}
const mid = (xs: readonly number[]): number => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2 : 0 }
const mean = (xs: readonly number[]): number => xs.reduce((n, x) => n + x, 0) / Math.max(1, xs.length)

if (who === 'table') {
  const [was, is] = args.map((f) => readFileSync(f, 'utf8').trim().split('\n').filter((l) => l).map((l) => JSON.parse(l) as Row))
  for (const way of new Set(was!.map((r) => r.way))) {
    const [a, b] = [was!, is ?? []].map((rows) => rows.filter((r) => r.way === way)) as [Row[], Row[]], both = (f: (rows: Row[]) => string): string => `${f(a)} -> ${b.length ? f(b) : '-'}`
    console.log(`\n${way}: ${a.length} -> ${b.length} islands`)
    for (const d of [3, 6, 9, 12, 15, 18, 21, 24]) console.log(`  day ${String(d).padStart(2)}: purse ${both((rows) => mid(rows.map((r) => r.purse[d - 1] ?? 0)).toFixed(0))} M; more than three days' bills in it ${both((rows) => `${Math.round(100 * mean(rows.map((r) => mean(r.lies.slice(d - 3, d)))))} %`)} of the hours of the three days before`)
    console.log(`  the town could be bought: ${both((rows) => { const t = rows.filter((r) => r.town).map((r) => r.town); return `${t.length} of ${rows.length}${t.length ? `, day ${mid(t)}` : ''}` })}`)
    console.log(`  taken in all ${both((rows) => mid(rows.map((r) => r.taken)).toFixed(0))} M; guests at the end ${both((rows) => mid(rows.map((r) => r.guests)).toFixed(0))}; areas ${both((rows) => mean(rows.map((r) => r.areas)).toFixed(1))}; days in the red ${both((rows) => mean(rows.map((r) => r.red)).toFixed(1))}, lowest purse ${both((rows) => Math.min(...rows.map((r) => r.low)).toFixed(0))} M`)
    for (const k of [...new Set([...a, ...b].flatMap((r) => Object.keys(r.paid)))].sort()) console.log(`    ${k}: ${both((rows) => `${mean(rows.map((r) => r.paid[k]?.[0] ?? 0)).toFixed(1)} an island, ${(rows.reduce((n, r) => n + (r.paid[k]?.[1] ?? 0), 0) / Math.max(1, rows.reduce((n, r) => n + (r.paid[k]?.[0] ?? 0), 0))).toFixed(1)} M each`)}`)
  }
} else {
  const [seeds = '24', first = '201', days = '25'] = args
  for (const way of who.split(',')) for (let seed = Number(first); seed < Number(first) + Number(seeds); seed++) {
    const purse: number[] = [], lies: number[] = [], paid: Record<string, [number, number]> = {}
    let town = 0, over = 0, hours = 0, told = 0, red = 0, low = Infinity
    const out = playWise(seed, way, ISLE_WAYS[way]!, Number(days), (r) => {
      const day = Math.floor(r.tick / DAY_TICKS), t = ofDay(r.tick), { cashM } = r.isle
      if (t === 0) { purse.push(Math.round(cashM - r.isle.loanM)); if (hours) lies.push(Math.round((100 * over) / hours) / 100); over = hours = 0; if (cashM < 0) red++ }
      low = Math.min(low, cashM)
      if (r.tick % 30 === 0) { const bills = r.isle.nights.at(-1)?.outM ?? 0; hours++; if (bills > 0 && cashM > 3 * bills) over++ }
      if (!town && cashM - r.isle.loanM >= TOWN.priceM) town = day + 1
      for (const h of r.events.slice(Math.max(0, r.events.length - (r.told - told))) as Happened[]) {
        const key = h.kind === 'party' && h.how === 'met' ? h.party.said ? (h.party.said.startsWith('great:') ? h.party.said : 'again') : h.party.kind : h.kind === 'letter' && h.paidM > 0 ? 'guests' : h.kind === 'wish' ? 'wish' : null
        if (key) { const p = (paid[key] ??= [0, 0]); p[0]++; p[1] += h.kind === 'party' ? h.party.paysM : 'paidM' in h ? (h.paidM as number) : 0 }
      }
      told = r.told
    })
    console.log(JSON.stringify({ way, seed, purse, lies, town, paid, taken: Math.round(out.taken), guests: Math.round(out.guests), areas: out.areas, red, low: Math.round(low * 10) / 10 } satisfies Row))
  }
}
