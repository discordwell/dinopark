// Usage: node tools/look/even-night.ts OUT.json [SEED] [DAYS] [SECONDS]
// The minute of a night in which he runs the most with the most of them about him, for tools/look/even.ts: the scripted player plays the first zone of that island's night, running wherever he walks, and
// the night as it stood at the beginning of that minute is written with his every input after it.
import { writeFileSync } from 'node:fs'
import { serialize } from 'node:v8'
import type { FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { legOver } from '../../src/core/journey/clock.ts'
import { cutJourney, layingOf } from '../../src/core/journey/legs.ts'
import { FRESH_DRIVER, nextDriverStep, type DriverMind } from '../../src/core/scripted/driverBot.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'

const [out = '.audit/night.json', seed_ = '39', days_ = '34', seconds_ = '60'] = process.argv.slice(2), seed = Number(seed_), days = Number(days_), long = Number(seconds_) * TICK_HZ
/** Metres within which one of them counts as about him. */
const ABOUT = 60
const { isle } = playIsle(seed, landingZoo(seed), 'squares', days, { desk: 'good' }), cut = cutJourney(isle)
if (!cut) throw new Error('no night on that island')
let act: BreachAct = { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }, mind: DriverMind = FRESH_DRIVER
const inputs: FirstPersonInput[] = [], worth: number[] = [], kept = new Map<number, BreachAct>()
for (let tick = 0; tick < 20 * 60 * TICK_HZ && !legOver(act); tick++) {
  if (tick % (5 * TICK_HZ) === 0) kept.set(tick, act)
  const step = nextDriverStep(act, 0.7, mind, false)
  mind = step.mind
  const input = { ...step.input, ...(step.input.moveZ > 0.5 ? { sprint: true, crouch: false } : {}) }, next = advanceBreach(act, input)
  if (!next.ok || next.state.act !== 'breach') break
  const was = act.breach.player.at, { breach } = next.state, here = breach.player
  inputs.push(input)
  // Metres run in the open in this tick, and more for whoever is about.
  worth.push(here.underground !== null || here.inside != null ? 0 : distance(was, here.at) * (1 + breach.actors.filter((a) => a.mode !== 'dead' && distance(a.at, here.at) < ABOUT).length))
  act = next.state
}
let best = 0, most = -1
for (const from of kept.keys()) { const v = worth.slice(from, from + long).reduce((n, w) => n + w, 0); if (from + long <= inputs.length && v > most) { most = v; best = from } }
const from = kept.get(best)!
writeFileSync(out, JSON.stringify(from))
writeFileSync(out.replace(/\.json$/, '-inputs.json'), JSON.stringify(inputs.slice(best, best + long)))
console.log(`island ${seed}, month ${days}: ${inputs.length / TICK_HZ} s played, the minute from ${best / TICK_HZ} s; he at ${from.breach.player.at.x.toFixed(0)},${from.breach.player.at.z.toFixed(0)}; ${from.breach.actors.filter((a) => a.mode !== 'dead').length} of them alive; ${(serialize(from).length / 1e6).toFixed(1)} MB`)
