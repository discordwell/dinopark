// The road to the town by itself, with the opening's animal on it: the sneaker walks it. node .audit/j/last.ts SEED [trace]
import { advanceBreach } from '../../src/core/acts/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { nightAtTheDoor } from '../../tools/play/night.ts'
import { roadNight } from '../../src/core/journey/road.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { FRESH_DRIVER, nextDriverStep } from '../../src/core/scripted/driverBot.ts'
import { stepInto } from '../../src/core/journey/legs.ts'
import type { Journey } from '../../src/contract/journey.ts'
import { tickOf } from '../../src/core/ids.ts'
const seed = Number(process.argv[2] ?? 17), drives = process.argv.includes('drive')
const door = nightAtTheDoor('compact', 1, { way: 'map' })!
const fresh = roadNight({ seed, from: (process.argv.find((a) => a.startsWith('from='))?.slice(5) ?? 'hatchery') as 'hatchery', to: ['town'], late: Number(process.argv.find((a) => a.startsWith('late='))?.slice(5) ?? 2), bad: [0], hunters: ['velociraptor', 'dilophosaurus'], wild: 'triceratops', strays: [], big: { species: 'tyrannosaurus' } }, door.act)
const jn: Journey = { areas: ['landing'], owns: ['landing'], seen: ['landing'], done: ['landing'], leg: { kind: 'area', area: 'landing' }, before: tickOf(0), past: [] }
const was: BreachAct = { ...door.act, journey: jn, breach: { ...door.act.breach, armed: true, rounds: 6, opening: null, phase: 'crossing', mapNight: { ...door.act.breach.mapNight!, armedAt: tickOf(0) } } }
let act: BreachAct = stepInto(was, { ...fresh, journey: { ...jn, leg: { kind: 'road', road: fresh.level.road!.spec } } })
import { wayGoal } from '../../src/core/scripted/mapReader.ts'
if (process.argv.includes('goal')) console.log(wayGoal(act.level, act.breach, undefined), act.level.way!.town, act.breach.phase, act.level.road!.ends)
let d = FRESH_DRIVER, t = 0, hurts = 0
for (; t < 30 * 60 * 12; t++) {
  const step = nextDriverStep(act, 0.7, d, drives)
  d = step.mind
  const n = advanceBreach(act, step.input)
  if (!n.ok) throw new Error('refused')
  for (const e of n.events) {
    if (e.kind === 'hurt') hurts++
    if (['hurt', 'reloaded', 'bigOneCalls', 'bigOneLeaves', 'strikeStart', 'strikeEnd', 'gateOpens', 'gatePassed', 'gateStruck'].includes(e.kind) || (e.kind === 'jeep' && e.what !== 'struck')) console.log(`${(t / 30).toFixed(0)} s ${e.kind}${e.kind === 'jeep' ? ` ${e.what}` : ''}; the big one ${distance(act.breach.headline.at, act.breach.player.at).toFixed(0)} m off, ${act.breach.headline.phase} ${act.breach.headline.hunt?.leg ?? ''}`)
  }
  if (n.state.act !== 'breach') { console.log(`OUT after ${(t / 1800).toFixed(1)} min, hurts ${hurts}`); process.exit() }
  act = n.state
  if (t % 300 === 0 && process.argv.includes('trace')) console.log(`  ${t / 30} s me ${act.breach.player.at.x.toFixed(0)},${act.breach.player.at.z.toFixed(0)} big ${act.breach.headline.at.x.toFixed(0)},${act.breach.headline.at.z.toFixed(0)} ${act.breach.headline.phase} ${act.breach.headline.hunt?.leg}, ${distance(act.breach.headline.at, act.breach.player.at).toFixed(0)} m`)
}
console.log('NOT OUT', act.breach.player.at, hurts)
