// Usage: node tools/night-idle.ts [<park>...] [--seeds 1-3] [--held 05] [--players skilled,firstTimer]
// 05 section 8's stake columns for a step's check (the gameplay lane, round fourteen), switches off or on:
// each night read by the oracle's reader (tools/night-measure.ts `measureNight`), on the table's parks
// (tools/night-parks.ts names: compact, sprawling, exposed, six-follower-1, six-optimiser-30, six-careful-60;
// `ref` and `six` for three each). One line a park and player, the median of its night seeds: minutes,
// the share of minutes with nothing at stake (idle) and with a decision, the longest stretch with nothing at
// stake, seconds to the first shot, rounds at the shelter, men lost, packs passed of those met, kills.
import { holding05 } from '../src/core/breach/held.ts'
import type { Held05 } from '../src/contract/level.ts'
import { ALL_05, HELD_05 } from '../src/core/data/held.ts'
import { measureNight, type NightPlayer, type NightRow } from './night-measure.ts'
import { nightOn, type ParkName } from './night-parks.ts'

const args = process.argv.slice(2)
const opt = (k: string, d: string): string => (args.includes(k) ? (args[args.indexOf(k) + 1] ?? d) : d)
const [lo, hi = lo] = opt('--seeds', '1-3').split('-').map(Number) as [number, number?]
const held: Held05 = opt('--held', 'published') === '05' ? ALL_05 : HELD_05
const players = opt('--players', 'skilled,firstTimer').split(',') as NightPlayer[]
const specs = args.filter((a, i) => !a.startsWith('--') && !['--seeds', '--held', '--players'].includes(args[i - 1] ?? ''))
const expand = (s: string): ParkName[] =>
  s === 'ref' ? ['compact', 'sprawling', 'exposed'] : s === 'six' ? ['six-follower-1', 'six-optimiser-30', 'six-careful-60'] : [s as ParkName]
const median = (xs: readonly number[]): number => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length === 0 ? NaN : s.length % 2 ? s[(s.length - 1) / 2]! : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2
}
const pct = (x: number): string => `${Math.round(x * 100)}%`

console.log(`switches ${held === HELD_05 ? 'off' : 'on'}, night seeds ${lo} to ${hi}, medians: min idle decided quiet(s) 1st(s) rounds men passed kills ended`)
for (const park of (specs.length ? specs : ['ref', 'six']).flatMap(expand)) {
  for (const player of players) {
    const rows: NightRow[] = []
    for (let s = lo; s <= hi; s++) rows.push(measureNight(park, s, holding05(nightOn(park, s), held), player))
    const m = (f: (r: NightRow) => number | null): number => median(rows.map(f).filter((x): x is number => x !== null))
    console.log([
      park.padEnd(17), player.padEnd(10),
      m((r) => r.minutes).toFixed(1).padStart(5),
      pct(m((r) => r.idleShare)).padStart(5),
      pct(m((r) => r.decidedShare)).padStart(5),
      String(Math.round(m((r) => r.quietSeconds))).padStart(5),
      String(Math.round(m((r) => r.firstShot))).padStart(5),
      String(m((r) => r.roundsAtShelter)).padStart(4),
      String(m((r) => r.menLost)).padStart(3),
      pct(m((r) => (r.packsMet === 0 ? 0 : r.packsPassed / r.packsMet))).padStart(5),
      String(m((r) => r.kills)).padStart(4),
      rows.map((r) => r.ending).join(','),
    ].join(' '))
  }
}
