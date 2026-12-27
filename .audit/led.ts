// far-9's case on a real night's ground (R399): node .audit/led.ts SEED DAYS
import { IDLE_INPUT } from '../src/contract/breach.ts'
import type { BreachAct } from '../src/contract/game.ts'
import { advanceBreach } from '../src/core/acts/breach.ts'
import { playIsle } from '../src/core/areas/play.ts'
import { landingZoo } from '../src/core/areas/zoo.ts'
import { withOneNight } from '../src/core/breach/oneNight.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { cutJourney, layingOf } from '../src/core/journey/legs.ts'
import { atTheDoor } from '../src/core/testing/cut.ts'

const [seed, days] = process.argv.slice(2).map(Number) as [number, number]
const { isle } = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }), cut = cutJourney(isle)!
const act: BreachAct = { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }
for (const a of act.level.animals) {
  const own = act.breach.actors.filter((x) => (x.pen as number | null) === (a.pen as number)), hatch = act.level.rooms?.flatMap((r) => r.hatches).find((h) => h.pen === a.pen)
  console.log(`pen ${a.pen} ${a.species} ${a.state} ${a.night ?? ''} own ${own.map((x) => `${x.pack === null ? 'its own' : 'a pack'} ${x.mode} ${x.penned ?? '-'}`).join(', ') || 'none'} hatch ${hatch ? hatch.hold : 'none'}`)
  if (a.state !== 'held' || !hatch || !own.length) continue
  // He stands by its hatch; the first pair that hunts is set down beside him and is after him.
  const mind = act.breach.prowl?.find((m) => act.breach.actors.some((x) => x.pack === m.pack && x.pen === null && x.mode !== 'dead'))
  if (!mind) { console.log('   no pair'); continue }
  let now: BreachAct = { ...act, breach: { ...act.breach, opening: null, player: { ...act.breach.player, at: { x: hatch.at.x + 1.5, z: hatch.at.z }, inside: null, underground: null }, prowl: act.breach.prowl!.map((m) => (m === mind ? { ...m, knows: 'coming' as const } : m)), actors: act.breach.actors.map((x) => (x.pack === mind.pack ? { ...x, at: { x: hatch.at.x + 5, z: hatch.at.z + 1 } } : x)) } }
  let first = -1
  for (let t = 0; t < 4 * TICK_HZ; t++) { const n = advanceBreach(now, IDLE_INPUT); if (!n.ok || n.state.act !== 'breach') break; now = n.state; if (first < 0 && now.journey!.led) first = t }
  console.log(`   led ${JSON.stringify(now.journey!.led ?? null)} after ${first} ticks; its own now ${now.breach.actors.filter((x) => x.pen === a.pen).map((x) => x.penned ?? x.mode).join()}; falls ${now.breach.reloads}`)
}
