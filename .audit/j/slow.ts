// Ticks over 150 ms in the first minutes of the journey, from its cut. node .audit/j/slow.ts SEED DAYS MINUTES
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { FRESH_DRIVER, nextDriverStep } from '../../src/core/scripted/driverBot.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
const [seed, days, minutes] = [Number(process.argv[2]), Number(process.argv[3]), Number(process.argv[4] ?? 3)]
const { isle } = playIsle(seed, landingZoo(seed), 'sensible', days)
let act = layLeg(isle, startJourney(isle)), mind = FRESH_DRIVER
for (let i = 1; i <= minutes * 1800; i++) {
  const t0 = performance.now(), s = nextDriverStep(act, 0.7, mind), t1 = performance.now(); mind = s.mind
  const n = advanceBreach(act, s.input), t2 = performance.now(); if (!n.ok || n.state.act !== 'breach') break
  if (t1 - t0 > 150 || t2 - t1 > 150) console.log(`${(i / 30).toFixed(1)} s ${act.breach.phase} ${act.breach.opening?.beat ?? ''}: thinks ${(t1 - t0).toFixed(0)} ms, rules ${(t2 - t1).toFixed(0)} ms; ${n.events.map((e) => e.kind).join(' ')}`)
  act = n.state
}
console.log('done', act.breach.tick)
