// Usage: node tools/island-grant.ts [--seeds 1-20] [--zoo live|research] [--player firstTimer]
// R161 (2): a letter met pays. For the player who opens every crate on the landing in month 0 and ends the month, per
// seed: the cash left after the crates, the month the council is met, the cash at the start of the next month with no
// grant, the first safari's price (the cheapest zone touching ours, a dozen gallimimus, Tours with its track), and what
// is short. The grant that pays the first safari on every seed is the largest shortfall, rounded up to a whole $M; the
// grant in LETTERS (data/island.ts) is printed beside it, and the cash with it.
import { ANIMAL_BAR, LETTERS, type LetterId } from '../src/core/data/island.ts'
import type { IslandPlayer } from '../src/core/data/islandPlayers.ts'
import { setPriceM } from '../src/core/island/acts.ts'
import { lobbiesOf, zooOf } from '../src/core/island/play.ts'
import { islandStart } from '../src/core/island/start.ts'
import type { Island, OurZone } from '../src/core/island/state.ts'
import { islandClick, type IslandClick } from '../src/core/island/view.ts'
import { zooSourceLive } from '../src/core/island/zoo.ts'
import { touchesOurs } from '../src/core/island/zones.ts'
import { zooSourceResearch } from './islandResearchZoo.ts'

const arg = (name: string, d: string): string => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1]! : d }
const [s0, s1] = arg('--seeds', '1-20').split('-').map(Number) as [number, number]
const SEEDS = Array.from({ length: s1 - s0 + 1 }, (_, i) => s0 + i)
const zoo = arg('--zoo', 'live')
const player = arg('--player', 'firstTimer') as Exclude<IslandPlayer, 'optimiser'>

const click = (island: Island, c: IslandClick): Island => { const r = islandClick(island, c); if (!r.ok) throw new Error(`${JSON.stringify(c)} ${r.refusal.code}`); return r.island }

/** The first safari's price now: the cheapest wild zone touching ours, a dozen gallimimus, and Tours on it (its track; a resort where none is in reach). */
export function firstSafariM(island: Island): number {
  const wild = island.zones.flatMap((z, i) => (z.land === 'wild' && touchesOurs(island, z) ? [i] : []))
  const dozen = ANIMAL_BAR.find((l) => l.kind === 'gallimimus')!
  const prices = wild.map((i) => {
    const z = island.zones[i]!
    const taken = { ...z, land: 'ours', use: { setting: 'locked' }, herd: null, pack: null, pens: [], fields: [], buildings: { resorts: 0, stations: 0, fence: false, moat: false, armoury: false, restaurant: false, stable: false, guestShelter: false, guestEscape: false }, attention: { zone: 0, herd: 0, pack: 0 }, toursSince: null, peak: 0, crashes: 0 } as OurZone
    const after = { ...island, zones: island.zones.map((o, k) => (k === i ? taken : o)) }
    return z.priceM + dozen.heads * 1 + setPriceM(after, taken, 'tours')
  })
  return Math.min(...prices)
}

const councilGrant = LETTERS.find((l) => l.id === 'council')!.grantM
console.log(`R161: the council's grant. ${zoo} zoo, the ${player}'s (lobbied on odd seeds: ${player === 'firstTimer'}); every crate opened in month 0, then the month's end. Grant in LETTERS now: $${councilGrant}M`)
console.log(['seed', 'lobbied', 'cash after crates', 'met at month', 'cash next month, no grant', 'first safari', 'short', 'cash with the grant'].join('\t'))
const shorts: number[] = []
for (const seed of SEEDS) {
  const source = (zoo === 'research' ? zooSourceResearch : zooSourceLive)(player, seed)
  let island = islandStart(seed, zooOf(player, seed, source))
  island = island.crates.reduce((isl, _, i) => click(isl, { do: 'pen', zone: isl.landing, crate: i }), island)
  const afterCrates = island.cashM
  let met: number | null = null
  let grantSeen = 0
  for (let m = 0; m < 6 && met === null; m++) {
    const r = islandClick(island, { do: 'endMonth' })
    if (!r.ok) throw new Error(r.refusal.code)
    island = r.island
    const l = r.month!.letter
    if (l && l.id === ('council' as LetterId) && l.how !== 'bridged' && l.how !== 'missed') { met = r.month!.month; grantSeen = r.month!.grantM }
  }
  const price = firstSafariM(island)
  const without = island.cashM - grantSeen
  const short = Math.max(0, price - without)
  shorts.push(short)
  console.log([seed, lobbiesOf(player, seed) ? 'yes' : 'no', afterCrates.toFixed(1), met ?? '-', without.toFixed(1), price.toFixed(1), short.toFixed(1), island.cashM.toFixed(1)].join('\t'))
}
const most = Math.max(...shorts)
console.log(`largest shortfall $${most.toFixed(2)}M: a grant of $${Math.ceil(most)}M pays the first safari in the month the letter is met on every seed; seeds short with no grant: ${shorts.filter((s) => s > 0).length}/${shorts.length}`)
