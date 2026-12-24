// What the page does on its own thread as a leg comes on: a leg laid, cloned as the worker hands it over, then each thing timed. node --cpu-prof? .audit/j/first.ts SEED DAYS
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, legAfter, stepInto } from '../../src/core/journey/legs.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { IDLE_INPUT } from '../../src/contract/breach.ts'
import { levelColliders, levelNav } from '../../src/level/geometry.ts'
import { worldOf } from '../../src/core/ground/world.ts'
import { netOf } from '../../src/core/ground/ways.ts'
import { postsOf } from '../../src/core/breach/posts.ts'
import { breachScenery } from '../../src/core/view/firstPersonView.ts'
import { viewOf } from '../../src/core/view/screen.ts'
import { haveMade, nightMade } from '../../src/core/ground/made.ts'
import type { BreachAct } from '../../src/contract/game.ts'
const [seed, days] = [Number(process.argv[2]), Number(process.argv[3])]
const { isle } = playIsle(seed, landingZoo(seed), 'sensible', days)
const j = startJourney(isle), first = layLeg(isle, j)
const timed = <T>(what: string, f: () => T): T => { const t = performance.now(), r = f(); console.log(`   ${what} ${(performance.now() - t).toFixed(0)} ms`); return r }
const last: BreachAct = { ...first, breach: { ...first.breach, armed: true, rounds: 6, opening: null, phase: 'crossing', mapNight: { ...first.breach.mapNight!, armedAt: first.breach.tick } } }
const legs = [first, layLeg(isle, legAfter(isle, { ...j, done: ['landing'] }, 'road')), layLeg(isle, { ...j, seen: ['landing', j.areas[1]!], done: ['landing'], leg: { kind: 'area', area: j.areas[1]! } })]
for (const laid of legs) {
  console.log(laid.journey!.leg.kind, laid.journey!.leg.kind === 'area' ? laid.journey!.leg.area : '')
  const text = JSON.stringify(laid).length
  const both = timed(`clone (${(text / 1e6).toFixed(1)} MB of JSON)`, () => structuredClone({ laid, made: nightMade(laid.level) })), got = both.laid
  if (!process.argv.includes('bare')) timed('haveMade', () => haveMade(got.level, both.made))
  let act = laid === first ? got : timed('stepInto', () => stepInto(last, got))
  timed('levelColliders', () => levelColliders(act.level)); timed('levelNav', () => levelNav(act.level)); timed('worldOf', () => worldOf(act.level)); timed('netOf', () => netOf(act.level))
  timed('postsOf', () => postsOf(act)); timed('breachScenery', () => breachScenery(act.level, act.park, act.risk))
  for (let i = 0; i < 4; i++) timed(`tick ${i}`, () => { const n = advanceBreach(act, IDLE_INPUT); if (n.ok && n.state.act === 'breach') act = n.state })
  timed('viewOf', () => viewOf(act, { rebuilding: false } as never, [])); timed('viewOf again', () => viewOf(act, { rebuilding: false } as never, []))
}
