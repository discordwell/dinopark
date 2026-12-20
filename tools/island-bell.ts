// Usage: node tools/island-bell.ts [--seeds 1-20] [--zoo live|research] [--undo-miss] [--undo-lift]
// Core nineteen, step 4 (a cold player played 22 months and "it didn't end"): for each scripted player and the idle
// player who chases nothing (pens its crates, builds only beds), the month the day is cut, median [least-most], and by
// what: the Ice Age's part N ('part') or the last letter's bell ('bell', month.ts bellRung: the investors' letter decided,
// at its date and its bridge's two months). Beside it the latest the bell can ring on that island: the investors'
// letter's own date from the landing plus the bridge.
import { MONEY_NOTE } from './islandMoneyUndo.ts'
import { ISLAND_BRIDGE, LETTERS } from '../src/core/data/island.ts'
import { SEVEN_PLAYERS, type IslandPlayer } from '../src/core/data/islandPlayers.ts'
import { letterDate } from '../src/core/island/month.ts'
import { playIsland } from '../src/core/island/play.ts'
import { zooSourceLive } from '../src/core/island/zoo.ts'
import { zooSourceResearch } from './islandResearchZoo.ts'

const arg = (name: string, d: string): string => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1]! : d }
const [s0, s1] = arg('--seeds', '1-20').split('-').map(Number) as [number, number]
const SEEDS = Array.from({ length: s1 - s0 + 1 }, (_, i) => s0 + i)
const ZOO = arg('--zoo', 'live')
const median = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2 : NaN }
const span = (xs: number[]): string => (xs.length ? `${median(xs)} [${Math.min(...xs)}-${Math.max(...xs)}]` : '-')
console.log(`core nineteen step 4: when the day is cut, seeds ${s0}-${s1} (${ZOO} zoo; ${MONEY_NOTE})`)
console.log('player      | cut month (from the landing) | by part / bell | investors\' date + bridge | bell rung at its latest | letters decided (met/missed) council, tourism, investors')
for (const p of [...SEVEN_PLAYERS, 'idle'] as IslandPlayer[]) {
  const games = SEEDS.map((seed) => playIsland(p, seed, ZOO === 'live' ? zooSourceLive(p, seed) : zooSourceResearch(p, seed)))
  const cut = games.map((g) => g.island.cut?.month ?? Infinity)
  const latest = games.map((g) => letterDate(g.island, LETTERS.length - 1) + ISLAND_BRIDGE.months)
  const atLatest = games.filter((g, i) => g.island.cut?.by === 'bell' && g.island.cut.month === latest[i]).length
  const ice = games.filter((g) => g.island.cut?.by === 'part').length
  const dec = LETTERS.map((L) => { const o = games.map((g) => g.island.letters.decided.find((d) => d.id === L.id)?.how); return `${o.filter((h) => h === 'first' || h === 'bridge').length}/${o.filter((h) => h === 'missed').length}` }).join(', ')
  console.log(`${p.padEnd(11)} | ${span(cut).padEnd(28)} | ${`${ice} / ${games.length - ice}`.padEnd(13)} | ${span(latest).padEnd(24)} | ${String(atLatest).padEnd(23)} | ${dec}`)
}
