// A journey played natively by a sneaking player: leg by leg, with what came of each. node .audit/j/walk.ts SEED [DAYS] [MINUTES]
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { decodeIsle, encodeIsle } from '../../src/core/areas/save.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { cutJourney, layingOf, nextLeg } from '../../src/core/journey/legs.ts'
import { legOver } from '../../src/core/journey/clock.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { FRESH_SNEAK, nextSneakStep } from '../../src/core/scripted/sneakBot.ts'
import { metresOf } from '../../src/core/journey/roadLies.ts'
const [seed, days, most] = [Number(process.argv[2] ?? 1), Number(process.argv[3] ?? 22), Number(process.argv[4] ?? 90)]
// The island is kept, for the next run of it.
const kept = `.audit/j/isle-${seed}-${days}.json`
let isle: Isle
if (existsSync(kept)) { const o = decodeIsle(readFileSync(kept, 'utf8')); if (!o.ok) throw new Error(o.why); isle = o.log.began } else {
  isle = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle
  writeFileSync(kept, encodeIsle({ began: isle, entries: [], tick: 0 }, 0))
}
/** `skip=N`: the first N legs are taken as walked. */
const skip = Number(process.argv.find((a) => a.startsWith('skip='))?.slice(5) ?? 0)
const cut = cutJourney(isle)!
const trace = process.argv.includes('trace')
console.log(`seed ${seed} day ${isle.day}: ${cut.act.journey!.areas.join(' > ')} of ${isle.areas.map((a) => a.id).join(' ')}; lost ${(isle.lost ?? []).map((l) => l.animal.name).join(' ')}`)
let t0 = Date.now()
let act: BreachAct = { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }
let laid = Date.now() - t0, mind = FRESH_SNEAK, hurts = 0, lost = 0, ticks = 0, legTicks = 0, slow = 0
const say = (): void => {
  const l = act.level, leg = act.journey!.leg
  console.log(`-- ${leg.kind === 'area' ? leg.area : `road ${leg.road.from} to ${leg.road.to.join('/')}`} (laid ${laid} ms): packs ${l.packs.length}, stations ${l.stations.length}, hatches ${l.rooms?.[0]?.hatches.length ?? 0}, tunnels ${l.rooms?.[0]?.hatches.map((h) => Math.round(Math.hypot(h.at.x - l.rooms![0]!.room.at.x, h.at.z - l.rooms![0]!.room.at.z))).join(',') ?? ''}${l.road ? `, metres ${l.road.lines.map((x) => Math.round(metresOf(x))).join('/')}, stands ${l.land?.stands.length}, rounds ${l.prowl?.rounds.length}` : ''}`)
}
for (let i = 0; i < skip; i++) {
  const j = act.journey!, to = j.leg.kind === 'area' ? 'road' as const : j.leg.road.to[0]!
  act = { ...act, journey: { ...j, through: { to, at: act.breach.tick }, ...(j.leg.kind === 'area' ? { done: [...j.done, j.leg.area] } : {}) }, breach: { ...act.breach, mapNight: { ...act.breach.mapNight!, armedAt: act.breach.tick } } }
  t0 = Date.now(); act = nextLeg(isle, act); laid = Date.now() - t0
  if (act.breach.opening !== null) throw new Error('still opening')
  act = { ...act, breach: { ...act.breach, armed: true, rounds: 6 } }
}
say()
for (; ticks < most * 60 * 30; ticks++, legTicks++) {
  const step = nextSneakStep(act, 0.7, mind)
  mind = step.mind
  const t = performance.now()
  const next = advanceBreach(act, step.input)
  slow = Math.max(slow, performance.now() - t)
  if (!next.ok) throw new Error('refused')
  for (const e of next.events) {
    if (e.kind === 'hurt') hurts++
    if (e.kind === 'reloaded') { lost++; console.log(`   lost at ${(legTicks / 30).toFixed(0)} s at ${act.breach.player.at.x.toFixed(0)},${act.breach.player.at.z.toFixed(0)}`) }
    if (['wrecksFound', 'lockdown', 'jobPulled', 'gateOpens', 'gatePassed', 'roomEntered', 'gateShut'].includes(e.kind)) console.log(`   ${(legTicks / 30).toFixed(0)} s ${e.kind} at ${act.breach.player.at.x.toFixed(0)},${act.breach.player.at.z.toFixed(0)}`)
  }
  if (next.state.act !== 'breach') { console.log(`OUT after ${(ticks / 1800).toFixed(1)} min, hurts ${hurts}, lost ${lost}, slowest tick ${slow.toFixed(0)} ms`, next.state.act === 'ending' ? `card ${next.state.card.breachSeconds.toFixed(0)} s` : ''); process.exit() }
  act = next.state
  if (legOver(act)) {
    console.log(`   leg over at ${(legTicks / 30).toFixed(0)} s; hurts so far ${hurts}`)
    t0 = Date.now(); act = nextLeg(isle, act); laid = Date.now() - t0
    mind = FRESH_SNEAK; legTicks = 0
    say()
  }
  if (legTicks > 0 && legTicks % (trace ? 300 : 9000) === 0) console.log(`   ${(legTicks / 30).toFixed(0)} s at ${act.breach.player.at.x.toFixed(0)},${act.breach.player.at.z.toFixed(0)} ${act.breach.player.underground !== null ? 'below' : ''}`)
}
console.log(`NOT OUT in ${most} min, hurts ${hurts}, lost ${lost}; at ${JSON.stringify(act.breach.player.at)}`)
