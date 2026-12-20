// Usage: node tools/island-costs.ts [--seeds 1-20] [--zoo live|research] [--players follower,shown] [--from 6]
// R187, 06 section 10 (core nineteen, ADDENDUM 31 (C)): the island's running costs (data/island.ts ISLAND_COSTS, here
// switched on) against 06's five targets, for the seven scripted players over the seeds, and each player's day with
// the switch off beside it. Every number printed is the median over the seeds [least-most] unless it says otherwise.
//   1. Takings left over a month (net / takings, months from the landing to the cut): 10 to 20% for the follower.
//   2. Security's share of the costs for a player who keeps every zone at a rating of 5: 15 to 25%. Each player
//      again, topping every zone of ours up to 5 after its own clicks each month (the cheapest piece a point first).
//   3. Cutting security from 5 to 2 frees a wanted buy within three months: from that player's island at the first
//      month from --from with every zone at 5, the security budgets set half or shut until each zone stands at 2 (no
//      lower), then three month's ends with no click on both; the months' nets between them, added up, against the price of the buy the
//      screen names (IslandView.holds' lift; a resort's price when it names none).
//   4. Six idle months survivable, five empty hotels not: from the island at month --from (as played), six month's ends
//      with no click; and from the first month from --from with the money, five resorts built on the landing, then no
//      click until the sale or the cut.
//   5. Below zero three months brings the bridge once and then the forced sale: seen in 4's hotels (Island.debt).
import { BUILD, ISLAND_COSTS, ISLAND_LEASE, SECURITY, SECURITY_BUDGETS } from '../src/core/data/island.ts'
import { PLAYER_RULES, ISLAND_STYLE, READER, SEVEN_PLAYERS, type IslandPlayer } from '../src/core/data/islandPlayers.ts'
import { islandAct } from '../src/core/island/acts.ts'
import { holdsOf } from '../src/core/island/holds.ts'
import { endMonth } from '../src/core/island/month.ts'
import { playIsland } from '../src/core/island/play.ts'
import { planMonth } from '../src/core/island/players.ts'
import { ratingOf } from '../src/core/island/rating.ts'
import { readerMonth } from '../src/core/island/reader.ts'
import { islandStart } from '../src/core/island/start.ts'
import type { Island, IslandAct, MonthReport, OurZone, ZooAtTheMove } from '../src/core/island/state.ts'
import { islandClick } from '../src/core/island/view.ts'
import { oursOf, zoneIndexOf } from '../src/core/island/zones.ts'
import { zooSourceLive } from '../src/core/island/zoo.ts'
import { zooSourceResearch } from './islandResearchZoo.ts'

const arg = (name: string, d: string): string => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1]! : d }
const [s0, s1] = arg('--seeds', '1-20').split('-').map(Number) as [number, number]
const SEEDS = Array.from({ length: s1 - s0 + 1 }, (_, i) => s0 + i)
const ZOO = arg('--zoo', 'live')
const FROM = Number(arg('--from', '6'))
const TRACE = Number(arg('--trace', '0'))
const CUT_TO = Number(arg('--cutTo', '2'))
// 'reader' is the follower who reads the bill (core twenty, src/core/island/reader.ts), played on the follower's zoo.
type Who = IslandPlayer | 'reader'
const PLAYERS = (process.argv.includes('--players') ? arg('--players', '').split(',') : [...SEVEN_PLAYERS, 'reader']) as Who[]
const playerOf = (w: Who): IslandPlayer => (w === 'reader' ? 'follower' : w)
const source = (p: IslandPlayer, seed: number) => (ZOO === 'live' ? zooSourceLive(p, seed) : zooSourceResearch(p, seed))
const costs = (on: boolean): void => void Object.assign(ISLAND_COSTS as { on: boolean }, { on })
// --set leaseM=2,budgetM.resort=3: try other numbers without editing the table (tuning).
for (const kv of process.argv.includes('--set') ? arg('--set', '').split(',') : []) {
  const [path, v] = kv.split('=') as [string, string]
  const keys = path.split('.')
  const box = keys.slice(0, -1).reduce((o: Record<string, unknown>, k) => o[k] as Record<string, unknown>, ISLAND_COSTS as unknown as Record<string, unknown>)
  box[keys.at(-1)!] = typeof box[keys.at(-1)!] === 'boolean' ? v === '1' || v === 'true' : Number(v)
}
// --comfort 0.35,0.55,...: the comfort curve with costs on (ISLAND_COSTS.comfort), eleven shares for ratings 0 to 10.
if (process.argv.includes('--comfort')) Object.assign(ISLAND_COSTS as { comfort: readonly number[] | null }, { comfort: arg('--comfort', '').split(',').map(Number) })
// --lease flat|rising: the lease flat (leaseM, leasePerZoneM) or by the years held (ISLAND_LEASE, ADDENDUM 33).
if (process.argv.includes('--lease')) Object.assign(ISLAND_COSTS as { leaseRises: boolean }, { leaseRises: arg('--lease', 'flat') === 'rising' })
// --leaseYears 0.25:0.25,1:2,2:3: the rising lease's rows, a year each (the lease and its share a zone).
if (process.argv.includes('--leaseYears')) Object.assign(ISLAND_LEASE as { years: unknown }, { years: arg('--leaseYears', '').split(',').map((y) => { const [leaseM, perZoneM] = y.split(':').map(Number); return { leaseM: leaseM!, perZoneM: perZoneM! } }) })
// --bill 4,3,2,0.5,...: the breakout bill by rating 0 to 10 (SECURITY.bill), to try one without editing 07's table.
if (process.argv.includes('--bill')) Object.assign(SECURITY as { bill: readonly number[] }, { bill: arg('--bill', '').split(',').map(Number) })
// --reserve 1: the bill reader's reserve in months of running costs (READER.reserveMonths).
if (process.argv.includes('--reserve')) Object.assign(READER as { reserveMonths: number }, { reserveMonths: Number(arg('--reserve', '2')) })
// --security 1.5: every security budget (SECURITY_BUDGETS) times this.
if (process.argv.includes('--security')) {
  const k = Number(arg('--security', '1'))
  const b = ISLAND_COSTS.budgetM as Record<string, number>
  for (const what of SECURITY_BUDGETS) b[what] = +(b[what]! * k).toFixed(3)
}

const median = (xs: readonly number[]): number => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2 : NaN }
const f = (x: number, d = 0): string => (Number.isFinite(x) ? x.toFixed(d) : '-')
const mr = (xs: readonly number[], d = 0): string => (xs.length ? `${f(median(xs), d)} [${f(Math.min(...xs), d)}-${f(Math.max(...xs), d)}]` : '-')
const pct = (x: number): string => (Number.isFinite(x) ? `${Math.round(100 * x)}%` : '-')
const mrPct = (xs: readonly number[]): string => (xs.length ? `${pct(median(xs))} [${pct(Math.min(...xs))}-${pct(Math.max(...xs))}]` : '-')

const tookOf = (r: MonthReport): number => (r.costs ? Object.values(r.costs.tookM).reduce((s, m) => s + m, 0) : 0)
const ended = (i: Island): boolean => !!i.cut || i.debt?.sold != null

interface Run { readonly before: Island[]; readonly months: MonthReport[]; readonly after: Island[]; readonly end: Island }
/** One player's day as playIsland plays it (planMonth through islandClick), keeping the island before each month's end; `after` adds clicks of its own. */
function play(who: Who, seed: number, zoo: ZooAtTheMove, after?: (i: Island) => Island): Run {
  const player = playerOf(who)
  const reader = who === 'reader'
  let island = islandStart(seed, zoo)
  const before: Island[] = []
  const months: MonthReport[] = []
  const afterEnds: Island[] = []
  while (!ended(island) && island.month < PLAYER_RULES.monthsMost) {
    if (reader) island = readerMonth(island, months)
    else for (const a of planMonth(player, island)) {
      if (island.cut) break
      const r = islandClick(island, a)
      if (!r.ok) { if (ISLAND_STYLE[player].waits && r.refusal.code === 'cash') break; continue }
      island = r.island
    }
    if (island.cut) break
    if (after) island = after(island)
    before.push(island)
    const e = endMonth(island)
    island = e.island
    months.push(e.report)
    afterEnds.push(island)
  }
  return { before, months, after: afterEnds, end: island }
}

const act = (i: Island, a: IslandAct): Island => { const r = islandAct(i, a); return r.ok ? r.island : i }

const ORDER = ['fence', 'station', 'guestShelter', 'moat', 'guestEscape', 'armoury'] as const
/** Every zone of ours up to a rating of 5, as the cash pays: the cheapest piece a point first. */
function topUp(island: Island): Island {
  let i = island
  for (const z0 of oursOf(island)) {
    const at = zoneIndexOf(z0)
    for (let tries = 0; tries < 8; tries++) {
      const z = i.zones[at] as OurZone
      if (ratingOf(i, z) >= 5) break
      let next = i
      for (const what of ORDER) { next = act(i, { do: 'build', zone: at, what }); if (next !== i) break }
      if (next === i) break
      i = next
    }
  }
  return i
}

const allAt = (i: Island, r: number): boolean => oursOf(i).every((z) => ratingOf(i, z) >= r)

/** Security budgets half or shut, zone by zone, until each stands at `floor` (none pushed below `floor` that stood at `to` or more). */
function cutTo(island: Island, floor: number): Island {
  let i = island
  for (let changed = true; changed;) {
    changed = false
    for (const z of oursOf(i)) {
      const at = zoneIndexOf(z)
      for (const to of ['shut', 'half'] as const) {
        for (const what of SECURITY_BUDGETS) {
          if (ratingOf(i, i.zones[at] as OurZone) <= floor) break
          // Only ever down: full to shut or half (a shut piece set to half would rise again).
          if ((i.zones[at] as OurZone).budget?.[what]) continue
          const next = act(i, { do: 'budget', zone: at, what, to })
          if (next === i) continue
          if (oursOf(next).every((o) => ratingOf(next, o) >= Math.min(floor, ratingOf(i, i.zones[zoneIndexOf(o)] as OurZone)))) { i = next; changed = true }
        }
      }
    }
  }
  return i
}

/** The month's reports of `n` month's ends with no click. */
function idleReports(island: Island, n: number): MonthReport[] {
  const out: MonthReport[] = []
  let i = island
  for (let k = 0; k < n && !ended(i); k++) { const e = endMonth(i); i = e.island; out.push(e.report) }
  return out
}

/** No click for up to `n` month's ends (or until the cut or the sale). */
function idle(island: Island, n: number): Island[] {
  const out: Island[] = []
  let i = island
  for (let k = 0; k < n && !ended(i); k++) { i = endMonth(i).island; out.push(i) }
  return out
}

console.log(`R187 running costs, ISLAND_COSTS on (comfort ${ISLAND_COSTS.comfort ? ISLAND_COSTS.comfort.join(',') : 'SECURITY.comfort'}; lease ${ISLAND_COSTS.leaseRises ? `by the year held ${ISLAND_LEASE.years.map((y) => `$${y.leaseM}M + $${y.perZoneM}M`).join(', ')} a zone` : `$${ISLAND_COSTS.leaseM}M + $${ISLAND_COSTS.leasePerZoneM}M a zone`}; budgets ${JSON.stringify(ISLAND_COSTS.budgetM)}; food $${ISLAND_COSTS.foodSmallM}M/$${ISLAND_COSTS.foodLargeM}M a small/large head; half ${ISLAND_COSTS.half}; breakout bill ${SECURITY.bill.join(',')})`)
console.log(`seeds ${s0}-${s1}, zoo ${ZOO}, --from ${FROM}; median over the seeds [least-most]`)
for (const player of PLAYERS) {
  const T: Record<string, number[]> = {}
  const put = (k: string, x: number): void => { if (Number.isFinite(x)) (T[k] ??= []).push(x) }
  for (const seed of SEEDS) {
    costs(false)
    const off = playIsland(playerOf(player), seed, source(playerOf(player), seed))
    put('offCash', off.island.cashM)
    put('offCut', off.island.cut?.month ?? NaN)
    put('offMet', off.island.letters.decided.filter((d) => d.how === 'first' || d.how === 'bridge').length)
    costs(true)
    const zoo = off.zoo
    const r = play(player, seed, zoo)
    if (TRACE === seed) {
      console.log(`${player} seed ${seed}, a month at a time: took (rooms pens loose hunt kitchen sales gate) | lease budgets (security) food | net cash zones`)
      r.months.forEach((m, k) => {
        const c = m.costs!, t = c.tookM
        const bud = Object.values(c.budgetM).reduce((x, y) => x + y, 0)
        console.log(`  ${m.month}`.padEnd(5), f(tookOf(m), 1).padStart(6), `(${[t.rooms, t.pens, t.loose, t.hunt, t.kitchen, t.sales, t.gate].map((x) => f(x, 1)).join(' ')})`.padEnd(34), '|', f(c.leaseM, 1), f(bud, 1), `(${f(c.securityM, 1)})`, f(c.foodM, 1), '|', f(m.netM, 1), f(r.before[k + 1]?.cashM ?? r.end.cashM, 0), oursOf(r.before[k]!).length)
      })
    }
    const lefts = r.months.filter((m) => tookOf(m) > 0).map((m) => m.netM / tookOf(m))
    put('left', median(lefts))
    put('inBand', lefts.filter((x) => x >= 0.1 && x <= 0.2).length / Math.max(1, lefts.length))
    put('negMonths', lefts.filter((x) => x < 0).length)
    // ADDENDUM 33: what is left over in the first year held and after it (the lease that rises with the years).
    const leftIn = (from: number, to: number): number => median(r.months.filter((m) => m.month >= from && m.month < to && tookOf(m) > 0).map((m) => m.netM / tookOf(m)))
    put('left0', leftIn(0, ISLAND_LEASE.monthsAYear))
    put('left1', leftIn(ISLAND_LEASE.monthsAYear, Infinity))
    put('neg0', r.months.filter((m) => m.month < ISLAND_LEASE.monthsAYear && m.netM < 0).length)
    put('secShare', median(r.months.map((m) => m.costs!.securityM / m.costs!.totalM)))
    put('costs', median(r.months.map((m) => m.costs!.totalM)))
    put('took', median(r.months.map(tookOf)))
    put('cash', r.end.cashM)
    put('cut', r.end.cut?.month ?? NaN)
    put('met', r.end.letters.decided.filter((d) => d.how === 'first' || d.how === 'bridge').length)
    put('rescued', r.end.debt?.rescued != null ? 1 : 0)
    put('sold', r.end.debt?.sold != null ? 1 : 0)
    put('guests', Math.max(0, ...r.months.map((m) => m.filled)))
    // 2 and 3: every zone at 5.
    const r5 = play(player, seed, zoo, topUp)
    const at5 = r5.months.filter((m) => m.zones.every((z) => z.rating >= 5))
    put('sec5', median(at5.map((m) => m.costs!.securityM / m.costs!.totalM)))
    put('at5Months', at5.length)
    const k5 = r5.before.findIndex((i) => i.month >= FROM && allAt(i, 5))
    if (k5 >= 0) {
      const keep = r5.before[k5]!
      const cut = cutTo(keep, CUT_TO)
      put('ratingAfterCut', median(oursOf(cut).map((z) => ratingOf(cut, z))))
      // The night's side of the cut: posts with fewer men (stations at half) and with nobody (shut).
      put('postsHalf', oursOf(cut).filter((z) => z.buildings.stations && z.budget?.station === 'half').reduce((s, z) => s + z.buildings.stations, 0))
      put('postsShut', oursOf(cut).filter((z) => z.buildings.stations && z.budget?.station === 'shut').reduce((s, z) => s + z.buildings.stations, 0))
      put('secAt5', keep.month >= 0 ? (() => { const c = endMonth(keep).report.costs!; return c.securityM / c.totalM })() : NaN)
      const lift = holdsOf(keep).lift
      const priceM = lift?.offer.ok ? lift.offer.priceM : BUILD.resort.priceM
      put('buyPrice', priceM)
      const ra = idleReports(keep, 3), rb = idleReports(cut, 3)
      // What the cut frees by each month's end: the months' nets between them, added up (takings less running costs
      // and the breakout bill; a letter's grant and the investors' bridge are apart, so a bridge on one side does not
      // count as money the cut freed).
      const gains = ra.map((_, k) => (rb[k] ? rb.slice(0, k + 1).reduce((s, m) => s + m.netM, 0) - ra.slice(0, k + 1).reduce((s, m) => s + m.netM, 0) : NaN))
      const sum = (rs: MonthReport[], g: (m: MonthReport) => number): number => rs.reduce((s, m) => s + g(m), 0)
      if (rb.length === 3 && ra.length === 3) {
        put('budget3', sum(ra, (m) => m.costs!.totalM) - sum(rb, (m) => m.costs!.totalM))
        put('lost3', sum(ra, tookOf) - sum(rb, tookOf))
        put('bill3', sum(rb, (m) => m.zones.reduce((s, z) => s + z.billM, 0)) - sum(ra, (m) => m.zones.reduce((s, z) => s + z.billM, 0)))
      }
      put('saved1', gains[0] ?? NaN)
      put('saved3', gains[2] ?? NaN)
      put('freedBy3', gains.some((g) => g >= priceM) ? 1 : 0)
      // ADDENDUM 33's target 3: a trim inside his band comes out ahead (the three months' nets, added up, above).
      if (Number.isFinite(gains[2]!)) put('aheadBy3', gains[2]! > 0 ? 1 : 0)
      if (process.argv.includes('--perSeed')) console.log(`  ${player} seed ${seed} month ${keep.month}: ratings ${oursOf(keep).map((z) => ratingOf(keep, z)).join(',')} -> ${oursOf(cut).map((z) => ratingOf(cut, z)).join(',')}; security ${f(endMonth(keep).report.costs!.securityM, 1)} -> ${f(endMonth(cut).report.costs!.securityM, 1)}; gains ${gains.map((g) => f(g, 1)).join(',')} against ${f(priceM, 1)}; ratings at the months' ends cut ${rb.map((m) => m.zones.map((z) => z.rating).join(',')).join(' ')}, kept ${ra.map((m) => m.zones.map((z) => z.rating).join(',')).join(' ')}${lift?.offer.ok ? ` (${lift.click.do}${'what' in lift.click ? ' ' + lift.click.what : ''})` : ' (a resort)'}`)
      const monthsTo = gains.findIndex((g) => g >= priceM)
      put('monthsToBuy', monthsTo >= 0 ? monthsTo + 1 : NaN)
    }
    // 4. Six idle months; five empty hotels.
    const from = r.before.find((i) => i.month >= FROM)
    if (from) {
      const six = idle(from, 6)
      put('idleMin', Math.min(from.cashM, ...six.map((i) => i.cashM)))
      put('idleBroke', six.some((i) => i.cashM < 0) ? 1 : 0)
      put('idleDone', six.length)
    }
    // Core twenty: five resorts more than demand, against building to demand. The same player, and from month --from a
    // resort more on the landing each month the cash pays for one, until five more stand; below zero at a month's end
    // within the twelve months from --from (or before the cut), with them and without them.
    let extra = 0
    const over = play(player, seed, zoo, (i) => {
      if (i.month < FROM || extra >= 5 || i.cashM < BUILD.resort.priceM) return i
      const j = act(i, { do: 'build', zone: i.landing, what: 'resort' })
      if (j !== i) extra++
      return j
    })
    const year = (x: Run): Island[] => x.after.filter((i) => i.month > FROM && i.month <= FROM + 12)
    if (year(r).length) {
      put('demandYearBelow', year(r).some((i) => i.cashM < 0) ? 1 : 0)
      put('overYearBelow', year(over).some((i) => i.cashM < 0) ? 1 : 0)
      put('overBuilt', extra)
      put('overYearSold', year(over).some((i) => i.debt?.sold != null) ? 1 : 0)
      const net = (x: Run): number => median(x.months.filter((m) => m.month >= FROM && m.month < FROM + 12).map((m) => m.netM))
      put('demandNet', net(r))
      put('overNet', net(over))
      // ADDENDUM 33's target 4: five empty resorts lose money on their cards, for every player, slowly. A card is one
      // resort: the landing's card over its resorts. Its months in the year, and whether it lost in most of them.
      const card = (x: Run): number[] => x.months.flatMap((m, k) => {
        const i = x.before[k]!, c = m.costs?.resorts.find((q) => q.zone === i.landing), n = (i.zones[i.landing] as OurZone).buildings.resorts
        return m.month > FROM && m.month <= FROM + 12 && c && n ? [(c.tookM - c.costM) / n] : []
      })
      const co = card(over), cd = card(r)
      if (co.length) { put('overCard', median(co)); put('overCardLoses', co.filter((x) => x < 0).length > co.length / 2 ? 1 : 0) }
      if (cd.length) { put('demandCard', median(cd)); put('demandCardLoses', cd.filter((x) => x < 0).length > cd.length / 2 ? 1 : 0) }
    }
    // Five hotels nobody sleeps in: built in a month whose beds already hold everyone who wants to come.
    const rich = r.before.find((i, k) => i.month >= FROM && i.cashM >= 5 * BUILD.resort.priceM && r.months[k]!.filled >= r.months[k]!.wanted)
    if (rich) {
      let h = rich
      for (let k = 0; k < 5; k++) h = act(h, { do: 'build', zone: h.landing, what: 'resort' })
      const e = endMonth(h)
      const card = e.report.costs!.resorts.find((c) => c.zone === h.landing)!
      put('hotelTook', card.tookM)
      put('hotelCost', card.costM)
      put('hotelNet', e.report.netM)
      const rest = [e.island, ...idle(e.island, 40)]
      const firstNeg = rest.findIndex((i) => i.cashM < 0)
      put('hotelBelow', firstNeg >= 0 ? firstNeg + 1 : NaN)
      const last = rest[rest.length - 1]!
      put('hotelRescued', last.debt?.rescued != null ? last.debt.rescued - rich.month + 1 : NaN)
      put('hotelSold', last.debt?.sold != null ? last.debt.sold - rich.month + 1 : NaN)
      put('hotelSoldSeeds', last.debt?.sold != null ? 1 : 0)
      put('hotelCutFirst', last.cut ? 1 : 0)
    }
  }
  const n = (k: string): number => (T[k] ?? []).reduce((s, x) => s + x, 0)
  const L = (k: string, d = 0): string => mr(T[k] ?? [], d)
  console.log(`\n${player}`)
  console.log(`  off: cash at the cut ${L('offCash')}, cut ${L('offCut')}, letters met ${L('offMet')}`)
  console.log(`  on:  cash at the end ${L('cash')}, cut ${L('cut')}, letters met ${L('met')}, best guests ${L('guests')}; rescued ${n('rescued')}/${SEEDS.length}, sold ${n('sold')}/${SEEDS.length}`)
  console.log(`  1. left over a month ${mrPct(T.left ?? [])}; months in 10-20% ${mrPct(T.inBand ?? [])}; months below zero ${L('negMonths')}; takings ${L('took', 1)}, costs ${L('costs', 1)} $M a month`)
  console.log(`     left over in the first year held ${mrPct(T.left0 ?? [])} (months below zero ${L('neg0')}), after it ${mrPct(T.left1 ?? [])}`)
  console.log(`     security's share as played ${mrPct(T.secShare ?? [])}`)
  console.log(`  2. every zone at 5: security's share ${mrPct(T.sec5 ?? [])} (months with all at 5 ${L('at5Months')})`)
  console.log(`  3. cut 5 to ${CUT_TO} (rating after ${L('ratingAfterCut', 1)}): saved after 1 month ${L('saved1', 1)}, after 3 ${L('saved3', 1)}; the buy ${L('buyPrice', 1)}; freed by 3 months on ${n('freedBy3')}/${(T.saved3 ?? []).length} (months ${L('monthsToBuy')}); ahead after 3 months on ${n('aheadBy3')}/${(T.aheadBy3 ?? []).length}`)
  console.log(`     over the 3 months: budgets saved ${L('budget3', 1)}, takings lost ${L('lost3', 1)}, breakout bill added ${L('bill3', 1)}`)
  console.log(`     security's share the month before the cut ${mrPct(T.secAt5 ?? [])}; posts at half ${L('postsHalf')}, posts shut ${L('postsShut')}`)
  console.log(`  4. six idle months from ${FROM}: least cash ${L('idleMin', 1)}, below zero on ${n('idleBroke')}/${(T.idleMin ?? []).length}`)
  console.log(`     five hotels: a month's net after ${L('hotelNet', 1)}, the landing's resorts took ${L('hotelTook', 1)} cost ${L('hotelCost', 1)}; below zero after ${L('hotelBelow')} months; on ${(T.hotelTook ?? []).length} seeds`)
  console.log(`     five more than demand from ${FROM} (built ${L('overBuilt')}): below zero within a year on ${n('overYearBelow')}/${(T.overYearBelow ?? []).length} (sold ${n('overYearSold')}); to demand ${n('demandYearBelow')}/${(T.demandYearBelow ?? []).length}; net a month ${L('overNet', 1)} against ${L('demandNet', 1)}`)
  console.log(`     a resort's card in that year (took less cost): ${L('overCard', 2)}, losing in most months on ${n('overCardLoses')}/${(T.overCardLoses ?? []).length}; to demand ${L('demandCard', 2)}, losing on ${n('demandCardLoses')}/${(T.demandCardLoses ?? []).length}`)
  console.log(`  5. the hotels' bridge after ${L('hotelRescued')} months, the sale after ${L('hotelSold')} (sold on ${n('hotelSoldSeeds')}, cut first on ${n('hotelCutFirst')})`)
}
