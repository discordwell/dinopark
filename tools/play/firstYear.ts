/**
 * How hard the first year is: when the zoo's asks are met and what money there is month by month, and the same of an island's first twelve months. Run on two versions, or with two ways of
 * keeping, it says what a rule did to it.
 *   node tools/play/firstYear.ts [keepers=tunnel|back] [zoos=8] [islands=8] [whole, for a trial: 0.4]      zoos: seeds 1 to so many, each by three builders; islands: seeds, each by two
 */
import * as data from '../../src/core/data/frontBack.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { LAND_PLAYERS } from '../../src/core/areas/landPlayers.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { reading } from '../../src/core/frontback/hand.ts'
import { isLane } from '../../src/core/frontback/park.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { cashOf } from '../../src/core/running/state.ts'
import { MONTH_TICKS } from '../../src/core/running/clock.ts'

const [keepers = 'tunnel', zoos = '8', islands = '8', whole] = process.argv.slice(2), as = { keepers: keepers as 'tunnel' | 'back' }
const { ROUNDS } = data
// Asked of the whole table: an older version, to compare with, has not got it.
if (whole !== undefined) (data.ALL_ROUND as { whole: number }).whole = Number(whole)
const MONTHS = 12
const sorted = (a: readonly number[]): number[] => [...a].sort((x, y) => x - y)
const at = (a: readonly number[], share: number): number => { const s = sorted(a); return s.length ? s[Math.min(s.length - 1, Math.floor(share * s.length))]! : NaN }
const mean = (a: readonly number[]): number => a.reduce((n, x) => n + x, 0) / Math.max(1, a.length)
const f = (n: number, d = 1): string => (Number.isFinite(n) ? n.toFixed(d) : '-').padStart(7)
/** The sum of a game's months over all games, and how far the mean of so many may be off. */
const year = (by: readonly (readonly number[])[]): string => { const all = by[0]!.map((_, i) => by.reduce((n, m) => n + (m[i] ?? 0), 0)), m = mean(all), spread = Math.sqrt(mean(all.map((x) => (x - m) * (x - m))) / Math.max(1, all.length - 1)); return `${m.toFixed(1)} (give or take ${spread.toFixed(1)}); each: ${all.map((x) => x.toFixed(0)).join(' ')}` }
const row = (name: string, by: readonly (readonly number[])[], d = 1): void => console.log(name.padEnd(30) + by.map((a) => f(mean(a), d)).join(''))

const met = ROUNDS.map(() => [] as number[]), missed = ROUNDS.map(() => 0), cash = Array.from({ length: MONTHS }, () => [] as number[]), guests = Array.from({ length: MONTHS }, () => [] as number[]), taken = Array.from({ length: MONTHS }, () => [] as number[])
const ends = { pens: [] as number[], tunnels: [] as number[], rounds: [] as number[], lanes: [] as number[], dug: [] as number[], promised: [] as number[] }
for (let seed = 1; seed <= Number(zoos); seed++) for (const builder of ['follower', 'optimiser', 'careful'] as const) {
  let month = 0
  const { run } = playRunning(seed, builder, { days: MONTHS, leaves: true, ...as, onTick: (r) => {
    const m = Math.floor(r.tick / MONTH_TICKS)
    if (m <= month || m > MONTHS) return
    const last = r.past.at(-1)
    cash[m - 1]!.push(cashOf(r)); guests[m - 1]!.push(last?.guests ?? 0); taken[m - 1]!.push(last?.takenM ?? 0)
    month = m
  } })
  ROUNDS.forEach((_, i) => { const is = run.park.record.find((r) => r.round === i && r.met); if (is) met[i]!.push(is.day); else missed[i]!++ })
  const { park } = run, read = reading(park)
  ends.pens.push(park.pens.length)
  ends.tunnels.push(park.pens.filter((p) => (p as { tunnel?: true }).tunnel).length)
  ends.rounds.push(read.pens.filter((p) => p.allRound).length)
  ends.lanes.push([...park.kind].filter(isLane).length)
  ends.dug.push((park as { below?: Int16Array }).below?.reduce((n, p) => n + (p === -2 ? 0 : 1), 0) ?? 0)
  ends.promised.push(read.guests)
}
console.log(`${Number(zoos) * 3} zoos, ${keepers}`)
ROUNDS.forEach((r, i) => { if (met[i]!.length) console.log(`  ask ${r.guests} guests: met in month ${f(mean(met[i]!), 2)} (a tenth by ${f(at(met[i]!, 0.1), 0)}, half by ${f(at(met[i]!, 0.5), 0)}, nine tenths by ${f(at(met[i]!, 0.9), 0)}); ${met[i]!.length} of ${Number(zoos) * 3}`) })
console.log(''.padEnd(30) + cash.map((_, i) => String(i + 1).padStart(7)).join(''))
row('  cash at the end, $M', cash); row('  taken in the month, $M', taken); row('  guests in the month', guests, 0)
console.log(`  taken in the year, $M: ${year(taken)}`)
console.log(`  at the end: ${Object.entries(ends).map(([k, a]) => `${k} ${mean(a).toFixed(1)}`).join(', ')}\n`)

const iCash = Array.from({ length: MONTHS }, () => [] as number[]), iIn = Array.from({ length: MONTHS }, () => [] as number[]), iGuests = Array.from({ length: MONTHS }, () => [] as number[]), iEnds = { pens: [] as number[], tunnels: [] as number[], areas: [] as number[], lanes: [] as number[], dug: [] as number[] }
for (let seed = 1; seed <= Number(islands); seed++) for (const player of LAND_PLAYERS.slice(0, 2)) {
  const game = playIsle(seed, landingZoo(seed), player, MONTHS, as)
  for (const [i, r] of game.rows.slice(0, MONTHS).entries()) { iCash[i]!.push(r.cashM); iIn[i]!.push(r.inM - r.outM); iGuests[i]!.push(r.guests) }
  const sites = game.isle.areas.map((a) => a.site)
  iEnds.areas.push(sites.length)
  iEnds.pens.push(sites.reduce((n, s) => n + s.pens.length, 0))
  iEnds.tunnels.push(sites.reduce((n, s) => n + s.pens.filter((p) => (p as { tunnel?: true }).tunnel).length, 0))
  iEnds.lanes.push(sites.reduce((n, s) => n + [...s.kind].filter(isLane).length, 0))
  iEnds.dug.push(sites.reduce((n, s) => n + ((s as { below?: Int16Array }).below?.reduce((m, p) => m + (p === -2 ? 0 : 1), 0) ?? 0), 0))
}
console.log(`${Number(islands) * 2} islands, ${keepers}`)
console.log(''.padEnd(30) + iCash.map((_, i) => String(i + 1).padStart(7)).join(''))
row('  cash at the end, $M', iCash); row('  earned in the month, $M', iIn); row('  guests on the island', iGuests, 0)
console.log(`  earned in the year, $M: ${year(iIn)}`)
console.log(`  at the end: ${Object.entries(iEnds).map(([k, a]) => `${k} ${mean(a).toFixed(1)}`).join(', ')}`)
