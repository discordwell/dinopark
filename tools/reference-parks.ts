// Usage: node tools/reference-parks.ts [nights]
// Builds the test door's three reference parks (the scripted players' parks in the new rules) as the test page does at
// load, and prints what each holds and how long it took. With `nights`, it also cuts to the attack on
// each and prints the night of the skilled and the first-timer scripted players: minutes, metres
// walked and deaths (the difficulty band's numbers). It writes nothing: no copy of a park is kept.
import { encodeSave } from '../src/core/save.ts'
import { cutAt } from '../src/core/testing/cut.ts'
import { nightLine, playNight } from '../src/core/testing/night.ts'
import { REFERENCE_PARK_NAMES } from '../src/core/testing/referenceParks.ts'
import { buildReferencePark } from './test-door/parks.ts'

const nights = process.argv.includes('nights')

for (const name of REFERENCE_PARK_NAMES) {
  const started = performance.now()
  const state = buildReferencePark(name)
  const ms = performance.now() - started
  const { act, supplied } = cutAt(state)
  console.log(`${name}: ${state.park.pens.length} pens, ${state.park.views.length} viewing spots; the cut supplied ${supplied.map((s) => s.what).join(', ') || 'nothing'}; ${(encodeSave(act, 0).length / 1024).toFixed(0)} KB saved at the cut, built in ${ms.toFixed(0)} ms`)
  if (!nights) continue
  for (const profile of ['skilled', 'firstTimer'] as const) console.log(`  the ${profile} player: ${nightLine(playNight(act, profile))}`)
}
