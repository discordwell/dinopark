// Usage: node tools/night-r139.ts [--held 05] [--window 3]
// R139's column (tools/night-measure.ts `hits`) on the nights tools/actors/strikes.ts plays: the three reference parks
// at the cut (their own seed), both night players. Prints each hit as strikes.ts does (park, player, seconds, striker)
// with the seconds in the frame over `--window` (10 is strikes.ts's look-back, so its `frame` and this one's agree
// hit for hit; a `hurt` on you, which strikes.ts does not read, prints as "on hurt"), the tell's lead and whether R139
// counts it bare, then the hits and the bare ones a row.
import { holding05 } from '../src/core/breach/held.ts'
import { ALL_05, HELD_05 } from '../src/core/data/held.ts'
import { NIGHT_MEASURE } from '../src/core/data/measure.ts'
import { cutAt } from '../src/core/testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../src/core/testing/referenceParks.ts'
import { NIGHT_PLAYERS_MEASURED, nightReader, playNight } from './night-measure.ts'
import { buildReferencePark } from './test-door/parks.ts'

const flag = (name: string): string | null => {
  const i = process.argv.indexOf(name)
  return i >= 0 ? (process.argv[i + 1] ?? null) : null
}
const held = flag('--held') === '05' ? ALL_05 : HELD_05
const window = Number(flag('--window') ?? NIGHT_MEASURE.r139.windowSeconds)

for (const park of REFERENCE_PARK_NAMES) {
  const start = holding05(cutAt(buildReferencePark(park)).act, held)
  for (const player of NIGHT_PLAYERS_MEASURED) {
    const reader = nightReader(start, window)
    const { final, ticks } = playNight(start, player, reader.read)
    const { hits } = reader.row(park, 0, player, final, ticks)
    for (const h of hits)
      console.log(`  ${park} ${player} ${h.t.toFixed(1)} s ${h.by} on ${h.on}: frame ${h.frame.toFixed(2)} s of ${window}, tell ${h.tellLead === null ? 'none' : `${h.tellLead.toFixed(2)} s before`}${h.bare ? ', bare' : ''}`)
    console.log(`${park} ${player}: ${hits.length} hits, ${hits.filter((h) => h.bare).length} bare`)
  }
}
