// The zoo sim.mjs landed each player with (docs/design/round-5/research/parks: the zoo at the end of round 3 at
// 1669aef4), as a ZooSource: its cash with the takings of each month waited, less the lobbyists, and its pens as crates.
import { readFileSync } from 'node:fs'
import type { IslandPlayer } from '../src/core/data/islandPlayers.ts'
import type { ZooSource } from '../src/core/island/play.ts'

interface ResearchPen { species: string; heads: number; name: string; stars: number }
interface ResearchPark { end3: { cashM: number; takingsM: number; upkeepM: number; pens: ResearchPen[] } }

export function zooSourceResearch(player: IslandPlayer, seed: number): ZooSource {
  const name = ['firstTimer', 'neglect', 'noSafari', 'painter', 'idle', 'shown'].includes(player) ? `follower-${seed}` : `${player}-${seed}`
  const park = JSON.parse(readFileSync(new URL(`../docs/design/round-5/research/parks/${name}.json`, import.meta.url), 'utf8')) as ResearchPark
  const e3 = park.end3
  return (movedMonth, lobbied) => ({
    cashM: e3.cashM + movedMonth * (e3.takingsM - e3.upkeepM) - (lobbied ? 10 : 0),
    crates: e3.pens.map((p) => ({ species: p.species as never, heads: p.heads, name: p.name, stars: p.stars, attention: p.stars * 0.7 })),
    leaseMonth: lobbied ? 4 : 7,
    movedMonth,
  })
}
