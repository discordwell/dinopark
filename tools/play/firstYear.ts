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
/** What each game took month by month. One who moves to the island within the year has fewer months: put in rows by month alone they had each later game's month in the place of the one before it (2026-12-29). */
type Months = readonly number[]
/** Two versions are compared on these, game by game, over the months both have. */
const games = (all: readonly Months[]): string => all.map((g) => g.map((x) => x.toFixed(2)).join(' ')).join('; ')
/** The sum of a game's months over all games, and how far the mean of so many may be off. */
const year = (of: readonly Months[]): string => { const all = of.map((g) => g.reduce((n, x) => n + x, 0)), m = mean(all), spread = Math.sqrt(mean(all.map((x) => (x - m) * (x - m))) / Math.max(1, all.length - 1)); return `${m.toFixed(1)} (give or take ${spread.toFixed(1)}); each: ${all.map((x) => x.toFixed(0)).join(' ')}` }
const row = (name: string, by: readonly (readonly number[])[], d = 1): void => console.log(name.padEnd(30) + by.map((a) => f(mean(a), d)).join(''))

const met = ROUNDS.map(() => [] as number[]), missed = ROUNDS.map(() => 0), cash = Array.from({ length: MONTHS }, () => [] as number[]), guests = Array.from({ length: MONTHS }, () => [] as number[]), taken = Array.from({ length: MONTHS }, () => [] as number[])
const zooYears: number[][] = [], isleYears: number[][] = []
/** The least each game had in its purse in the year, $M, and whether it ever stood under nothing: whether whoever takes every way that pays can run out of money (2026-12-31). */
const zooLeast: number[] = [], isleLeast: number[] = [], least = (name: string, all: readonly number[]): void => console.log(`  ${name}: the least in the purse in the year, $M: ${f(at(all, 0), 2)} at the worst, ${f(at(all, 0.1), 2)} a tenth, ${f(at(all, 0.5), 2)} half; under nothing ${all.filter((m) => m < 0).length} of ${all.length}`)
const ends = { pens: [] as number[], tunnels: [] as number[], rounds: [] as number[], lanes: [] as number[], dug: [] as number[], promised: [] as number[] }
for (let seed = 1; seed <= Number(zoos); seed++) for (const builder of ['follower', 'optimiser', 'careful'] as const) {
  let month = 0
  const its: number[] = []
  let low = Infinity
  zooYears.push(its)
  const { run } = playRunning(seed, builder, { days: MONTHS, leaves: true, ...as, onTick: (r) => {
    if (Math.floor(r.tick / MONTH_TICKS) < MONTHS) low = Math.min(low, cashOf(r))
    const m = Math.floor(r.tick / MONTH_TICKS)
    if (m <= month || m > MONTHS) return
    const last = r.past.at(-1)
    cash[m - 1]!.push(cashOf(r)); guests[m - 1]!.push(last?.guests ?? 0); taken[m - 1]!.push(last?.takenM ?? 0); its.push(last?.takenM ?? 0)
    month = m
  } })
  zooLeast.push(low)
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
console.log(`  taken in the year, $M: ${year(zooYears)}`)
least('zoos', zooLeast)
console.log(`  moved to the island before its end: ${zooYears.filter((g) => g.length < MONTHS).length}`)
console.log(`  zoos by month: ${games(zooYears)}`)
console.log(`  at the end: ${Object.entries(ends).map(([k, a]) => `${k} ${mean(a).toFixed(1)}`).join(', ')}\n`)

const iCash = Array.from({ length: MONTHS }, () => [] as number[]), iIn = Array.from({ length: MONTHS }, () => [] as number[]), iGuests = Array.from({ length: MONTHS }, () => [] as number[]), iEnds = { pens: [] as number[], tunnels: [] as number[], areas: [] as number[], lanes: [] as number[], dug: [] as number[] }
for (let seed = 1; seed <= Number(islands); seed++) for (const player of LAND_PLAYERS.slice(0, 2)) {
  let low = Infinity
  const game = playIsle(seed, landingZoo(seed), player, MONTHS, { ...as, onTick: (r) => { low = Math.min(low, r.isle.cashM) } })
  isleLeast.push(low)
  isleYears.push(game.rows.slice(0, MONTHS).map((r) => r.inM - r.outM))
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
console.log(`  earned in the year, $M: ${year(isleYears)}`)
least('islands', isleLeast)
console.log(`  islands by month: ${games(isleYears)}`)
console.log(`  at the end: ${Object.entries(iEnds).map(([k, a]) => `${k} ${mean(a).toFixed(1)}`).join(', ')}`)
