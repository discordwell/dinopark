// Where each pen's keepers' gate stands by night, beside where his lane comes to that pen by day (R445).
//   node tools/areas/laneGates.ts [--islands=1-8] [--days=20] [--player=squares]
// A line for each zone the night leads through, and at the end how many pens have a lane, and at how many of those the night's gate stands where it comes.
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { areaOf } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { isLane, penEnds, xOf, yOf } from '../../src/core/frontback/park.ts'
import { CELL_WORLD_METRES as M } from '../../src/core/data/scale.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { seedsOf } from '../play/one-night.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const all = { pens: 0, hatches: 0, lanes: 0, there: 0, front: 0 }
for (const seed of seedsOf(arg('islands', '1-8'))) {
  const isle = playIsle(seed!, landingZoo(seed!), arg('player', 'squares') as IslePlayer, Number(arg('days', '20')), { desk: 'good' }).isle, begun = startJourney(isle)
  for (const id of begun.areas) {
    const { site } = areaOf(isle, id)!, { level } = layLeg(isle, id === begun.areas[0] ? begun : legAfter(isle, { ...begun, done: [begun.areas[0]!] }, id)), hatches = level.rooms?.flatMap((r) => r.hatches) ?? [], told: string[] = []
    for (const p of site.pens) {
      const { front, back } = penEnds(p), lane = back >= 0 && isLane(site.kind[back]!), h = hatches.find((x) => x.pen === p.id && x.stall === undefined)
      all.pens++
      if (h === undefined) continue
      all.hatches++
      // Anywhere on the edge that square has with the pen, and not at its middle alone.
      const by = (c: number): boolean => c >= 0 && Math.max(Math.abs((xOf(c) + 0.5) * M - h.gate.at.x), Math.abs((yOf(c) + 0.5) * M - h.gate.at.z)) < M / 2 + 0.01
      if (lane) all.lanes++
      if (lane && by(back)) all.there++
      if (by(front)) all.front++
      told.push(`${p.id}${lane ? (by(back) ? ' at his lane' : ' NOT at his lane') : ' no lane'}${by(front) ? ' at its front' : ''}`)
    }
    console.log(`${seed} ${id}: ${site.pens.length} pens, ${told.join('; ')}`)
  }
}
console.log(JSON.stringify(all))
