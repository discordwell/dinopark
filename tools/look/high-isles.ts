// The islands tools/look/high.ts looks at, each kept as the browser keeps one: a scripted player's, quiet, with one that is about to get out, and with an evening of his own on its last hour.
//   node tools/look/high-isles.ts [OUT=.audit/high] [N=SEED:DAYS ...]        3=1:2 7=5:12 13=1:36: three zones, seven and thirteen; some minutes the first time, for they are played (kept in .audit/isles)
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { startIsle, type IsleRun } from '../../src/core/areas/run.ts'
import type { OwnDay } from '../../src/core/areas/ownDay.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { MONTH_TICKS } from '../../src/core/data/breaks.ts'
import { encodeIsle } from '../../src/core/keep/isleKeep.ts'
import { isleSet } from '../areas/goesSoon.ts'
import { root } from '../drive.ts'
import { isleOf } from '../play/journey.ts'

const args = process.argv.slice(2), out = args.find((a) => !a.includes('=')) ?? join(root, '.audit', 'high'), all = args.filter((a) => a.includes('='))
mkdirSync(out, { recursive: true })
for (const a of all.length ? all : ['3=1:2', '7=5:12', '13=1:36']) {
  const [name, of] = a.split('=') as [string, string], [seed, days] = of.split(':').map(Number) as [number, number], isle = isleOf(seed, days, join(root, '.audit', 'isles'))
  // Its night has been: else it may come while the pictures are taken. Nobody is restless.
  const calm: Isle = { ...isle, big: { on: isle.day, came: isle.day }, unrest: [], lastOver: startIsle(isle).tick }, keep = (what: string, run: IsleRun): void => writeFileSync(join(out, `${name}${what}.txt`), encodeIsle({ run }, 0))
  keep('', startIsle(calm))
  const run = startIsle(calm), set = isleSet(calm, run.tick)
  if (set) keep('-alarm', { ...startIsle({ ...set.isle, big: calm.big }), tick: run.tick })
  const who = isle.areas[0]!.site.pens[0]!, day: OwnDay = { on: isle.day, hung: isle.day, name: who.name, words: '', area: 'landing', who: { area: 'landing', pen: who.id, name: who.name, species: who.species }, walk: [], past: [], sky: [], water: [], ride: null, rideName: null, paidM: 0, guests: null }
  keep('-evening', { ...startIsle({ ...calm, ownDays: [day] }), tick: run.tick + Math.round(MONTH_TICKS * 0.74) })
  console.log(`${name}: seed ${seed} after ${days} days, ${isle.areas.length} zones${set ? `; ${set.set.pen.name} in ${set.area} goes (${set.set.cause})` : ''}`)
}
