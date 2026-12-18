// Usage: node tools/reference-parks.ts [nights]
// Writes the test door's three reference parks (tools/test-door/parks.ts) to public/test/parks/ as
// browser saves (src/core/save.ts), each at the moment the bell would ring. Run it again when the
// rules change: src/core/testing/referenceParks.test.ts fails when a park no longer loads.
// With `nights`, it also cuts to the attack on each and prints the night of the skilled and the
// first-timer scripted players: minutes, metres walked and deaths (the difficulty band's numbers).
import { writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { encodeSave } from '../src/core/save.ts'
import { cutAt } from '../src/core/testing/cut.ts'
import { nightLine, playNight } from '../src/core/testing/night.ts'
import { REFERENCE_PARK_NAMES, referenceParkFile } from '../src/core/testing/referenceParks.ts'
import { buildReferencePark } from './test-door/parks.ts'

const root = resolve(import.meta.dirname, '..')
const nights = process.argv.includes('nights')

for (const name of REFERENCE_PARK_NAMES) {
  const started = performance.now()
  const state = buildReferencePark(name)
  const file = join(root, 'public', referenceParkFile(name))
  // savedAt 0: the file is the same whenever it is written.
  const text = encodeSave(state, 0)
  writeFileSync(file, text + '\n')
  console.log(`${name}: ${state.park.pens.length} pens, ${state.park.stations.length} stations, day ${state.ops.day} of ${state.ops.lastDay}, ${(text.length / 1024).toFixed(0)} KB, ${((performance.now() - started) / 1000).toFixed(1)} s -> public/${referenceParkFile(name)}`)
  if (!nights) continue
  const { act } = cutAt(state)
  for (const profile of ['skilled', 'firstTimer'] as const) console.log(`  the ${profile} player: ${nightLine(playNight(act, profile))}`)
}
