// The moments of a night that the pieces n* open: an island played by the scripted player, its big night by the scripted driver, kept as it stands at each of these ticks.
//   node tools/look/eye/states.ts [seed] [days] [tick,tick,...]      writes .audit/look-states/ol-SEED-TICK.json and says where he is at each, and at every new leg
//   node tools/look/eye/states.ts [seed] [days] cut               ol-SEED-cut.json: the night's first moment, in the control room, for piece n9
// A build empties dist/: copy them to dist/look-states after it. The island is kept in .audit/isles, so that only the first run plays its days.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { withOneNight } from '../../../src/core/breach/oneNight.ts'
import { cutJourney, layingOf } from '../../../src/core/journey/legs.ts'
import { TICK_HZ } from '../../../src/core/data/scale.ts'
import { root } from '../../drive.ts'
import { isleOf, playJourney } from '../../play/journey.ts'

const [seed = 5, days = 20] = process.argv.slice(2, 4).map(Number), from = process.argv[4], ticks = (from ?? '450,13560,26400,139980').split(',').map(Number)
const served = join(root, '.audit', 'look-states')
mkdirSync(served, { recursive: true })
const isle = isleOf(seed, days, join(root, '.audit', 'isles'))
if (from === 'cut') {
  const cut = cutJourney(isle)!, journey = cut.act.journey!
  writeFileSync(join(served, `ol-${seed}-cut.json`), JSON.stringify({ ...withOneNight(cut.act, { built: cut.built, how: layingOf(isle, journey) }), journey }))
  console.log(`kept the cut of seed ${seed}`)
  process.exit(0)
}
let n = 0, leg = ''
playJourney(isle, seed, days, 'driver', 90, () => {}, (act) => {
  const j = act.journey!.leg, here = j.kind === 'area' ? j.area : `road to ${j.road.to.join('/')}`, { at, underground } = act.breach.player
  if (here !== leg) console.log(`${n} ${(leg = here)}`)
  if (ticks.includes(n)) { writeFileSync(join(served, `ol-${seed}-${n}.json`), JSON.stringify(act)); console.log(`  kept ${n} (${(n / TICK_HZ / 60).toFixed(1)} min): ${leg}, at ${at.x.toFixed(0)},${at.z.toFixed(0)}${underground === null ? '' : ' below'}`) }
  if (n++ > Math.max(...ticks)) process.exit(0)
})
