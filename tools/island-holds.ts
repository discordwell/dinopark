// Usage: node tools/island-holds.ts [--seeds 1-20] [--zoo live|research] [--undo-miss] [--undo-lift] [--players firstTimer,shown] [--months]
// Core nineteen, step 1 (a cold player sat at 73 guests for seven months with money in hand, docs/play/island-local-10):
// for each scripted player over the seeds, at each month's start (before its clicks), what holds the guests at that
// month's end (src/core/island/holds.ts: the beds, the seats or the draw) and whether one buy the money pays for would
// lift them. "Stuck" is a month held by the draw, the open letter short of its ask, a lift paid for, and the month's
// end no higher than the last (the player's own clicks counted): a player with money standing at a cap the beds and
// seats on the top bar do not show. Prints, a player: months held by each term; stuck
// months a game, median [least-most], and the longest run of them; --months lists each seed's stuck months.
import { MONEY_NOTE } from './islandMoneyUndo.ts'
import { LETTERS } from '../src/core/data/island.ts'
import { SEVEN_PLAYERS, type IslandPlayer } from '../src/core/data/islandPlayers.ts'
import { holdsOf, type HeldBy } from '../src/core/island/holds.ts'
import { playIsland, type IslandGame } from '../src/core/island/play.ts'
import type { Island } from '../src/core/island/state.ts'
import { islandClick } from '../src/core/island/view.ts'
import { zooSourceLive } from '../src/core/island/zoo.ts'
import { zooSourceResearch } from './islandResearchZoo.ts'

const arg = (name: string, d: string): string => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1]! : d }
const [s0, s1] = arg('--seeds', '1-20').split('-').map(Number) as [number, number]
const SEEDS = Array.from({ length: s1 - s0 + 1 }, (_, i) => s0 + i)
const ZOO = arg('--zoo', 'live')
const PLAYERS = (process.argv.includes('--players') ? arg('--players', '').split(',') : SEVEN_PLAYERS) as IslandPlayer[]

export interface HeldMonth { readonly month: number; readonly by: HeldBy; readonly stuck: boolean }
/** Each month of a scripted game from its start: what holds the guests at its end, and whether the player was stuck. */
export function heldMonths(g: IslandGame): HeldMonth[] {
  let island: Island = g.landed
  const out: HeldMonth[] = []
  for (const made of g.clicks) {
    if (island.cut) break
    const h = holdsOf(island)
    const L = LETTERS[island.letters.open]
    const short = !!L && (island.history[island.history.length - 1]?.filled ?? 0) < L.ask
    const was = island.history[island.history.length - 1]?.filled ?? 0
    const could = h.by === 'draw' && short && !!h.lift && h.lift.offer.ok
    for (const a of made) { const r = islandClick(island, a); if (!r.ok) throw new Error(`replay: ${r.refusal.code}`); island = r.island }
    if (island.cut) { out.push({ month: island.month, by: h.by, stuck: false }); break }
    const e = islandClick(island, { do: 'endMonth' })
    if (!e.ok) break
    out.push({ month: e.month!.month, by: h.by, stuck: could && e.month!.filled <= was })
    island = e.island
  }
  return out
}

const median = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2 : NaN }
const span = (xs: number[]): string => (xs.length ? `${median(xs)} [${Math.min(...xs)}-${Math.max(...xs)}]` : '-')
if (import.meta.url === `file://${process.argv[1]}`) {
  const t0 = Date.now()
  console.log(`core nineteen step 1: what holds guests, a month at its start; seeds ${s0}-${s1} (${ZOO} zoo; ${MONEY_NOTE})`)
  console.log('player      | months held by beds / seats / draw (all seeds) | stuck months a game, median [least-most] | longest stuck run | seeds with any')
  for (const p of PLAYERS) {
    const runs = SEEDS.map((seed) => ({ seed, months: heldMonths(playIsland(p, seed, ZOO === 'live' ? zooSourceLive(p, seed) : zooSourceResearch(p, seed))) }))
    const all = runs.flatMap((r) => r.months)
    const n = (by: HeldBy): number => all.filter((m) => m.by === by).length
    const stuck = runs.map((r) => r.months.filter((m) => m.stuck).length)
    const longest = runs.map((r) => { let run = 0, top = 0; for (const m of r.months) { run = m.stuck ? run + 1 : 0; top = Math.max(top, run) } return top })
    console.log(`${p.padEnd(11)} | ${`${n('beds')} / ${n('seats')} / ${n('draw')}`.padEnd(46)} | ${span(stuck).padEnd(40)} | ${span(longest).padEnd(17)} | ${stuck.filter((x) => x > 0).length}/${runs.length}`)
    if (process.argv.includes('--months')) for (const r of runs) console.log(`  seed ${r.seed}: ${r.months.filter((m) => m.stuck).map((m) => m.month).join(' ')}`)
  }
  console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s)`)
}
