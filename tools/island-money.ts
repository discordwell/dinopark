// Usage: node tools/island-money.ts [--seeds 1-20] [--zoo research|live] [--undo] [--undo-eggs] [--undo-miss] [--undo-lift] [--players follower,shown]
// Core seventeen, step 3 ("money that buys nothing"; stranger X ended the day with $301M and nothing to buy). For the
// six scripted players of 07 section 20 and the seventh who sets zones by the switch's numbers (players.ts shownPlan),
// over the seeds: the money in hand at each letter's outcome and at the cut, beside the price of everything still to be
// bought then that would raise guests or safety (useful(), below), median [least-most], and the share of the money
// that spend would use. --undo plays core eighteen's step 2 mend (ISLAND_TOWN) at its undo, --undo-eggs core
// seventeen's step 3 mend (ISLAND_EGGS) (islandMoneyUndo.ts). Core eighteen: beside the cut's column, how many islands
// hold a zone beside the town at the cut, and the money paid for land in the investors' letter.
import { MONEY_NOTE } from './islandMoneyUndo.ts'
import { LETTERS, SECURITY } from '../src/core/data/island.ts'
import { SEVEN_PLAYERS, type IslandPlayer } from '../src/core/data/islandPlayers.ts'
import { priceOfAct } from '../src/core/island/acts.ts'
import { endMonth } from '../src/core/island/month.ts'
import { playIsland, type IslandGame } from '../src/core/island/play.ts'
import { ratingOf } from '../src/core/island/rating.ts'
import type { Island, IslandAct, OurZone } from '../src/core/island/state.ts'
import { islandClick } from '../src/core/island/view.ts'
import { besideTown } from '../src/core/island/zones.ts'
import { zooSourceLive } from '../src/core/island/zoo.ts'
import { bundles } from './islandIdle.ts'
import { zooSourceResearch } from './islandResearchZoo.ts'

const arg = (name: string, d: string): string => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1]! : d }
const [s0, s1] = arg('--seeds', '1-20').split('-').map(Number) as [number, number]
const SEEDS = Array.from({ length: s1 - s0 + 1 }, (_, i) => s0 + i)
const ZOO = arg('--zoo', 'research')
const PLAYERS = (process.argv.includes('--players') ? arg('--players', '').split(',') : SEVEN_PLAYERS) as IslandPlayer[]

const HORIZON = 3
function ends(island: Island): { filled: number[]; netM: number } {
  const filled: number[] = []
  let at = island, netM = 0
  for (let k = 0; k < HORIZON && !at.cut; k++) { const e = endMonth(at); filled.push(e.report.filled); netM = e.report.netM; at = e.island }
  return { filled, netM }
}

const MOST = 40
/**
 * What could still usefully be bought, cash aside, bought one bundle at a time (tools/islandIdle.ts's sensible bundles,
 * each tried on the island as the last ones left it): the bundle that raises the guests in beds at the third month's
 * end most for its price, else a safety piece (a rating that rises in a zone holding animals under 7), the cheapest;
 * until none raises either (or MOST bundles). Pay alone is not counted: a pen more always adds a little. Its price, and how many.
 */
export function useful(island: Island): { n: number; priceM: number } {
  if (island.cut && island.morning === null) return { n: 0, priceM: 0 }
  let at: Island = { ...island, cashM: 1e9 }
  let n = 0, priceM = 0
  for (; n < MOST; n++) {
    const base = ends(at)
    let top: { island: Island; cost: number; score: number; tier: number } | null = null
    for (const b of bundles(at)) {
      let to: Island | null = at, cost = 0
      for (const a of b.acts) {
        const p = priceOfAct(to!, a)
        const r = islandClick(to!, a)
        if (!r.ok || !p.ok) { to = null; break }
        cost += p.priceM
        to = r.island
      }
      if (!to || to.cut) continue
      const e = ends(to)
      const guests = e.filled.length === base.filled.length ? e.filled[e.filled.length - 1]! - base.filled[base.filled.length - 1]! : 0
      const z = b.acts[0] && 'zone' in b.acts[0] ? (b.acts[0] as Extract<IslandAct, { zone: number }>).zone : -1
      const was = z >= 0 ? at.zones[z] : undefined, now = z >= 0 ? to.zones[z] : undefined
      const safer = b.acts[0]?.do === 'build' && was?.land === 'ours' && now?.land === 'ours' && ratingOf(to, now as OurZone) > ratingOf(at, was as OurZone) && ratingOf(at, was as OurZone) < SECURITY.bandHigh && !!((was as OurZone).herd || (was as OurZone).pack || (was as OurZone).pens.length)
      const [tier, score] = guests >= 1 ? [3, guests / Math.max(0.5, cost)] : safer ? [1, -cost] : [0, 0]
      if (tier > 0 && (!top || tier > top.tier || (tier === top.tier && score > top.score))) top = { island: to, cost, score, tier }
    }
    if (!top) break
    at = { ...top.island, cashM: 1e9 }
    priceM += top.cost
  }
  return { n, priceM }
}

/** The money in hand and the useful spend at each letter's outcome (met or missed) and at the cut. */
function points(g: IslandGame): Record<string, { cashM: number; usefulM: number; n: number }> {
  let island: Island = g.landed
  const at: Record<string, { cashM: number; usefulM: number; n: number }> = {}
  const take = (k: string, i: Island): void => { const u = useful(i); at[k] = { cashM: i.cashM, usefulM: u.priceM, n: u.n } }
  for (const made of g.clicks) {
    for (const a of made) { const r = islandClick(island, a); if (!r.ok) throw new Error(`replay: ${r.refusal.code}`); island = r.island }
    if (island.cut) break
    const e = islandClick(island, { do: 'endMonth' })
    if (!e.ok) break
    island = e.island
    const L = e.month!.letter
    if (L && L.how !== 'bridged' && !island.cut) take(L.id, island)
  }
  // At the cut: the island the night starts from, read as the month before it would be (what was left to buy).
  take('cut', { ...g.island, cut: null })
  return at
}

/** Core eighteen: a zone beside the town at the cut, and the land bought while the investors' letter was open, $M. */
function townOf(g: IslandGame): { beside: boolean; landM: number } {
  let island: Island = g.landed, landM = 0
  for (const made of g.clicks) {
    for (const a of made) {
      if (a.do === 'take' && island.letters.open === 2) { const p = priceOfAct(island, a); if (p.ok) landM += p.priceM }
      const r = islandClick(island, a); if (!r.ok) throw new Error(`replay: ${r.refusal.code}`); island = r.island
    }
    if (island.cut) break
    const e = islandClick(island, { do: 'endMonth' })
    if (!e.ok) break
    island = e.island
  }
  return { beside: besideTown(g.island), landM }
}

const median = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2 : NaN }
const span = (xs: number[]): string => (xs.length ? `${Math.round(median(xs))} [${Math.round(Math.min(...xs))}-${Math.round(Math.max(...xs))}]` : '-')
const t0 = Date.now()
console.log(`core seventeen step 3 and eighteen step 2: money in hand against the price of all that would still raise guests or safety; seeds ${s0}-${s1} (${ZOO} zoo; ${MONEY_NOTE})`)
console.log('player      | at: cash $M / useful spend $M (things) / cash used by it %, median [least-most]; ... council | tourism | investors | cut')
for (const p of PLAYERS) {
  const games = SEEDS.map((seed) => playIsland(p, seed, ZOO === 'live' ? zooSourceLive(p, seed) : zooSourceResearch(p, seed)))
  const runs = games.map(points)
  const towns = games.map(townOf)
  const cols = [...LETTERS.map((L) => L.id), 'cut'].map((k) => {
    const xs = runs.flatMap((r) => (r[k] ? [r[k]!] : []))
    if (!xs.length) return `${k} -`
    return `${k} ${xs.length}: ${span(xs.map((x) => x.cashM))} / ${span(xs.map((x) => x.usefulM))} (${Math.round(median(xs.map((x) => x.n)))}) / ${Math.round(median(xs.map((x) => (100 * Math.min(x.cashM, x.usefulM)) / Math.max(1, x.cashM))))}%`
  })
  console.log(`${p.padEnd(11)} | ${cols.join(' | ')} | beside the town at the cut ${towns.filter((t) => t.beside).length}/${towns.length}, land in the investors' letter $M ${span(towns.map((t) => t.landM))}`)
}
console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s)`)
