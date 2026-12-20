// Usage: node tools/way-leave.ts [built parks, default WAY_PARKS.built]
// lane/way, 2026-12-20 (round three, step 4): on the reference parks and the built ones, the straight line from where
// control comes back at the checkpoint toward each first ring (src/core/breach/wayApproach.ts `leavings`): where
// something stops it, whether that is water, and the walk there against the straight metres. One line a park and ring,
// then the count stopped by water within each of 30, 60 and 120 m.
import { leavings } from '../src/core/breach/wayApproach.ts'
import { WAY_PARKS } from '../src/core/data/mapNight.ts'
import { wayParks } from '../src/core/testing/wayParks.ts'

const count = Number(process.argv[2] ?? WAY_PARKS.built)
const wet: number[] = []
let rings = 0
for (const p of wayParks(count)) {
  for (const l of leavings(p.act.level)) {
    rings++
    if (l.by === 'water') wet.push(l.stoppedAfter!)
    console.log([p.name.padEnd(13), l.to.kind.padEnd(8), (l.by === null ? 'unstopped' : `${l.by} after ${l.stoppedAfter} m`).padEnd(20), `walk ${Math.round(l.walk)} / straight ${Math.round(l.straight)} m (${(l.walk / l.straight).toFixed(2)})`].join(' '))
  }
}
console.log(`\nstopped by water, of ${rings} first rings: within 30 m ${wet.filter((m) => m <= 30).length}, 60 m ${wet.filter((m) => m <= 60).length}, 120 m ${wet.filter((m) => m <= 120).length}, at all ${wet.length}`)
