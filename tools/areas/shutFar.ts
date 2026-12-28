// How far from where his map has it the shut entrance of a zone stands by the roads of a night (journey/shutGates.ts): the night's roads one after another, each area seen to in the order the night has them.
//   node tools/areas/shutFar.ts [--islands=1-6] [--months=20,42] [--player=squares] [--says=330]
// A line for each gate that stands more than so many metres of the map off, and for each that found no place; then their number, the middle and the farthest.
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { add, distance, forward, scale } from '../../src/core/geom/vec2.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { wayBetween, waysFor } from '../../src/core/journey/place.ts'
import { SHUT_GATE } from '../../src/core/data/dear.ts'
import { metresOf, offLine } from '../../src/core/journey/roadLine.ts'
import { armsOnIsle, placeOnIsle } from '../../src/core/paper/onIsle.ts'
import { seedsOf } from '../play/one-night.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const says = Number(arg('says', '330')), all: number[] = []
let roads = 0, none = 0
for (const seed of seedsOf(arg('islands', '1-6'))) for (const month of arg('months', '20,42').split(',').map(Number)) {
  const isle = playIsle(seed!, landingZoo(seed!), arg('player', 'squares') as IslePlayer, month, { desk: 'good' }).isle, j = startJourney(isle)
  for (let n = 1; n <= j.areas.length; n++) {
    const seen = j.areas.slice(0, n), { level } = layLeg(isle, legAfter(isle, { ...j, seen, done: seen }, 'road')), road = level.road!, { spec } = road, ways = spec.to.map((t) => wayBetween(spec, t)), arms = armsOnIsle(road.lines, road.fork, ways, road.prints)
    roads++
    for (const { area } of spec.shut ?? []) {
      const halt = waysFor(spec).halt(area), gates = (road.shut ?? []).filter((g) => g.area === area)
      const by = ways.some((w) => { const o = offLine(w, halt); return o.d <= SHUT_GATE.passes && o.along >= SHUT_GATE.clearIsle && metresOf(w) - o.along >= SHUT_GATE.clearIsle })
      if (by && gates.length === 0) { none++; console.log(`island ${seed} month ${month}, road from ${spec.from}: his map has ${area} by it, and no gate stands`) }
      for (const g of gates) {
        const off = distance(placeOnIsle(arms, add(g.at, scale(forward(g.yaw), g.off - 2))).at, halt)
        all.push(off)
        if (off > says) console.log(`island ${seed} month ${month}, road from ${spec.from} to ${spec.to.join(', ')}: ${area} ${off.toFixed(0)} m of the map off, ${(spec.shut ?? []).length} shut`)
      }
    }
  }
}
all.sort((a, b) => a - b)
console.log(`${roads} roads, ${all.length} gates: the middle ${all[Math.floor(all.length / 2)]?.toFixed(0)} m of the map off, nine of ten within ${all[Math.floor(all.length * 0.9)]?.toFixed(0)}, the farthest ${all.at(-1)?.toFixed(0)}; ${all.filter((d) => d > says).length} over ${says}; ${none} with no place`)
