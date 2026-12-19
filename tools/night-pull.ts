// Usage: node tools/night-pull.ts <label>=<rows.json> <label>=<rows.json> ...
// R134 (the band's pull, a number from 0.3 to 0.5, judged on the real night's quiet stretches): night-table's rows
// (`--json`) of the same night at different pulls, side by side on what the ruling and the brief ask: idle minutes, the
// longest idle stretch, first nights lost, rounds left (skilled) and nights dry (first-timer), and the order of the
// three builders. Medians and means as night-table takes them (src/core/data/measure.ts holds every target).
import { readFileSync } from 'node:fs'
import { NIGHT_MEASURE, NIGHT_TARGETS as T } from '../src/core/data/measure.ts'
import { NIGHT_PLAYERS_MEASURED, type NightRow } from './night-measure.ts'
import { TABLE_PARKS } from './night-parks.ts'

type Kept = Omit<NightRow, 'perMinute'>
const runs = process.argv.slice(2).map((a) => {
  const [label, file] = a.split('=') as [string, string]
  return { label, nights: JSON.parse(readFileSync(file, 'utf8')) as Kept[] }
})
const median = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length ? (s[Math.floor((s.length - 1) / 2)] as number) : NaN
}
const mean = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
const cost = (n: Kept): number => n.menLost + (n.lostFirst ? NIGHT_MEASURE.lostNightMen : 0)

console.log(`| park | player | ${runs.map((r) => `${r.label}: idle / longest s / lost / left or dry`).join(' | ')} |`)
console.log(`|---|---|${runs.map(() => '---').join('|')}|`)
for (const park of TABLE_PARKS)
  for (const player of NIGHT_PLAYERS_MEASURED) {
    const cells = runs.map(({ nights }) => {
      const x = nights.filter((n) => n.park === park && n.player === player)
      const idle = mean(x.map((n) => n.idleShare))
      const quiet = median(x.map((n) => n.quietSeconds))
      const lost = x.filter((n) => n.lostFirst).length
      const last = player === 'skilled' ? `left ${median(x.flatMap((n) => (n.roundsAtShelter === null ? [] : [n.roundsAtShelter])))}` : `dry ${x.filter((n) => n.dry > 0).length}/${x.length}`
      return `${Math.round(100 * idle)}% / ${Math.round(quiet)} / ${lost}/${x.length} / ${last}`
    })
    console.log(`| ${park} | ${player} | ${cells.join(' | ')} |`)
  }
console.log('')
for (const { label, nights } of runs) {
  const all = TABLE_PARKS.flatMap((park) => NIGHT_PLAYERS_MEASURED.map((player) => nights.filter((n) => n.park === park && n.player === player)))
  const idle = mean(all.map((x) => mean(x.map((n) => n.idleShare))))
  const quiet = all.map((x) => median(x.map((n) => n.quietSeconds)))
  const lost = all.reduce((s, x) => s + x.filter((n) => n.lostFirst).length, 0)
  const order = NIGHT_PLAYERS_MEASURED.map((player) => {
    const c = (['careful', 'follower', 'optimiser'] as const).map((b) => mean(nights.filter((n) => n.player === player && n.park.startsWith(`six-${b}-`)).map(cost)))
    const [careful, ...rest] = c as [number, number, number]
    return `${player} careful ${careful.toFixed(2)}, follower ${c[1]!.toFixed(2)}, optimiser ${c[2]!.toFixed(2)} ${rest.every((x) => careful <= x + T.orderSlack) ? 'kept' : '**broken**'}`
  })
  console.log(`- ${label}: idle minutes ${Math.round(100 * idle)}% (mean of rows), longest idle stretch ${Math.round(Math.min(...quiet))} to ${Math.round(Math.max(...quiet))} s (row medians), first nights lost ${lost} of ${all.reduce((s, x) => s + x.length, 0)}; the order: ${order.join('; ')}`)
}
