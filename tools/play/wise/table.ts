/** The table of zoo.ts's lines: node tools/play/wise/table.ts FILE... [--by=field,field] ; a row a way, the middle and nine in ten of each field. */
import { readFileSync } from 'node:fs'
const files = process.argv.slice(2).filter((a) => !a.startsWith('--')), by = process.argv.find((a) => a.startsWith('--by='))?.slice(5).split(',') ?? ['newsDay', 'newsGuests', 'newsCash', 'month', 'minutes', 'cash', 'animals', 'worth', 'best', 'clicks', 'escapes', 'hurt', 'bill', 'longest', 'open', 'rich']
const rows = files.flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)))
const q = (xs: number[], p: number): number => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * p))] ?? NaN
const get = (r: Record<string, unknown>, f: string): number => f.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], r) as number ?? 0
const f = (x: number): string => (Math.abs(x) >= 100 ? x.toFixed(0) : Math.abs(x) >= 10 ? x.toFixed(0) : x.toFixed(2).replace(/\.?0+$/, ''))
console.log(['way', 'n', 'missed', ...by].join(' | '))
for (const way of [...new Set(rows.map((r) => r.way))]) {
  const of = rows.filter((r) => r.way === way), missed = of.reduce((n, r) => n + (Array.isArray(r.met) ? r.met : []).filter((d: number) => d < 0).length, 0)
  console.log([way, of.length, missed, ...by.map((b) => { const xs = of.map((r) => get(r, b)); return `${f(q(xs, 0.5))} (${f(q(xs, 0.1))}..${f(q(xs, 0.9))})` })].join(' | '))
}
