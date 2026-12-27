import { groundAt } from '../src/core/ground/world.ts'
import { byGate } from '../src/core/journey/shutGates.ts'
import { roadNight } from '../src/core/journey/road.ts'
import { oneNight } from '../src/core/testing/oneNight.ts'
const laid = oneNight('compact'), out: string[] = []
for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) { const act = roadNight({ seed: seed * 16 + 2, from: 'landing', to: ['stables', 'hatchery', 'safari'], late: 1, bad: [1, 1, 1], hunters: ['velociraptor'], wild: 'stegosaurus', strays: [], shut: (['aviary', 'high'] as const).map((area) => ({ area })) }, laid); for (const g of act.level.road!.shut!) out.push(groundAt(act.level, byGate(g, 4, -8)).toFixed(2)) }
console.log(out.join(' '))
