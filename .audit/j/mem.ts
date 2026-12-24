// What the legs of a journey leave in memory: each laid after the last, nothing walked. node --expose-gc .audit/j/mem.ts SEED DAYS
import type { BreachAct } from '../../src/contract/game.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { cutJourney, layingOf, nextLeg } from '../../src/core/journey/legs.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
const say = (t: string): void => { globalThis.gc!(); globalThis.gc!(); const m = process.memoryUsage(); console.log(t, `heap ${(m.heapUsed / 1e6).toFixed(0)} MB, buffers ${(m.arrayBuffers / 1e6).toFixed(0)} MB, rss ${(m.rss / 1e6).toFixed(0)} MB`) }
say('start')
const { isle } = playIsle(Number(process.argv[2]), landingZoo(Number(process.argv[2])), 'sensible', Number(process.argv[3]), { desk: 'good' })
say('isle')
const cut = cutJourney(isle)!
let act: BreachAct = { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }
for (let i = 0; i < 7; i++) {
  for (let t = 0; t < 60; t++) { const n = advanceBreach(act, IDLE_INPUT); if (n.ok && n.state.act === 'breach') act = n.state }
  const j = act.journey!
  say(j.leg.kind === 'area' ? j.leg.area : `road to ${j.leg.road.to.join('/')}`)
  const to = j.leg.kind === 'area' ? 'road' as const : j.leg.road.to[0]!
  if (to === 'town') break
  act = { ...act, journey: { ...j, through: { to, at: act.breach.tick }, ...(j.leg.kind === 'area' ? { done: [...j.done, j.leg.area] } : {}) }, breach: { ...act.breach, mapNight: { ...act.breach.mapNight!, armedAt: act.breach.tick } } }
  act = nextLeg(isle, act)
}
