// How good the hand's first way round is: over the zoos and islands of the scripted players, at every open spot (a place
// where the animal fits some way round), the way the hand takes against the best of the four.
//   node tools/areas/facing.ts [seeds=1-5] [days=12]
// `south`: the hand as it was, which came to hand facing south and was turned by the player. `hand`: R312's.
// Counted for each: spots where it is refused; where it goes hungry though another way would be fed; where guests see the
// works though another fed way would be clear; and where it brings at least as many guests a day as the best way, less half a guest.
import { bestWay, waysAt, type IsleWay } from '../../src/core/areas/facing.ts'
import { fitCorners } from '../../src/core/areas/fits.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { FB_SPECIES } from '../../src/core/data/frontBack.ts'
import type { SpeciesId } from '../../src/contract/park.ts'
import { TURNS, cellOf, endsOf, type Turn } from '../../src/core/frontback/park.ts'
import { stepsWithFood, type Way } from '../../src/core/frontback/facing.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { drawsOf } from '../../src/core/running/sights.ts'
import { bestTurn, waysHere } from '../../src/core/view/bestTurn.ts'

const [from, to = from] = (process.argv[2] ?? '1-5').split('-').map(Number) as [number, number?], days = Number(process.argv[3] ?? 12)
const seeds = Array.from({ length: to! - from + 1 }, (_, i) => from + i)
const KINDS: readonly SpeciesId[] = ['gallimimus', 'triceratops', 'velociraptor', 'tyrannosaurus']

interface Count { spots: number; refused: number; hungry: number; works: number; best: number; whole: number }
const none = (): Count => ({ spots: 0, refused: 0, hungry: 0, works: 0, best: 0, whole: 0 })
const table = new Map<string, Count>()
function count(row: string, ways: readonly Way[], turn: Turn): void {
  const c = table.get(row) ?? none()
  table.set(row, c)
  c.spots++
  const mine = ways.find((w) => w.turn === turn), most = Math.max(...ways.map((w) => w.guests))
  const fed = ways.some((w) => w.fed > 0), clear = ways.some((w) => w.fed > 0 && w.clear)
  if (!mine) c.refused++
  else if (fed && !mine.fed) c.hungry++
  else if (clear && !mine.clear) c.works++
  if (mine && mine.guests >= most - 0.5) c.best++
  if (mine && mine.guests >= most - 0.5 && !(fed && !mine.fed) && !(clear && !mine.clear) && mine.priceM <= Math.min(...ways.filter((w) => w.guests >= most - 0.5).map((w) => w.priceM)) + 0.1) c.whole++
}
/** The reach that is lit against what the click does: squares told right. */
let told = 0, right = 0
const ms: number[] = []
for (const seed of seeds) {
  const isle = playIsle(seed, landingZoo(seed), 'sensible', days).isle
  for (const a of isle.areas) for (const species of KINDS) {
    const corners = new Map(TURNS.map((t) => [t, new Set(fitCorners(a, { pen: species }, t))])), walk = stepsWithFood(a.site)
    for (const corner of new Set([...corners.values()].flatMap((s) => [...s]))) {
      const t0 = performance.now()
      const ways: IsleWay[] = waysAt(isle, a.id, a.site.nextId, (turn) => ({ do: 'site', area: a.id, action: { type: 'pen', species, corner, turn, fence: 'wire' } }))
      ms.push(performance.now() - t0)
      if (!ways.length) continue
      for (const w of ways) { const n = walk[endsOf(corner, FB_SPECIES[species].side, w.turn).back]!; told++; if ((n >= 0 && n <= FB_SPECIES[species].reach) === w.fed > 0) right++ }
      count(`island ${species} south`, ways, 'south')
      count(`island ${species} hand`, ways, bestWay(ways, 'south')!.turn)
    }
  }
  const { park } = playRunning(seed, 'follower').run
  for (const species of KINDS) {
    const held = { kind: 'part', part: { type: 'pen', species, fence: 'wire' } } as const, side = FB_SPECIES[species].side, gain = (a: typeof park, b: typeof park) => drawsOf(b) - drawsOf(a)
    for (let y = 0; y + side <= 20; y++) for (let x = 0; x + side <= 30; x++) {
      const cell = cellOf(x + (side >> 1), y + (side >> 1)), ways = waysHere(park, held, cell, gain)
      if (!ways.length) continue
      count(`zoo ${species} south`, ways, 'south')
      count(`zoo ${species} hand`, ways, bestTurn(park, held, cell, 'south', gain))
    }
  }
}
const pc = (n: number, of: number): string => `${((100 * n) / Math.max(1, of)).toFixed(0)}%`
console.log(`seeds ${from} to ${to}, island day ${days}\n${'way'.padEnd(34)}spots  refused  hungry for nothing  works for nothing  as many guests  and as cheap`)
for (const [k, c] of table) console.log(`${k.padEnd(34)}${String(c.spots).padStart(5)}  ${pc(c.refused, c.spots).padStart(7)}  ${pc(c.hungry, c.spots).padStart(18)}  ${pc(c.works, c.spots).padStart(17)}  ${pc(c.best, c.spots).padStart(14)}  ${pc(c.whole, c.spots).padStart(12)}`)
for (const who of ['south', 'hand']) { const all = [...table].filter(([k]) => k.endsWith(who)).map(([, c]) => c), sum = (f: (c: Count) => number) => all.reduce((n, c) => n + f(c), 0); console.log(`all, ${who}: as many guests ${pc(sum((c) => c.best), sum((c) => c.spots))}, and fed, clear and as cheap ${pc(sum((c) => c.whole), sum((c) => c.spots))} of ${sum((c) => c.spots)} spots`) }
ms.sort((a, b) => a - b)
console.log(`the reach the ground is lit by is what the click does at ${pc(right, told)} of ${told} ways; four ways tried in ${ms[ms.length >> 1]!.toFixed(1)} ms (median), ${ms[Math.floor(ms.length * 0.99)]!.toFixed(1)} (99th of 100)`)
