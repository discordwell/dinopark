// The journey's road out of SEEN's last area, walked by the driver: where he stands still and why. node .audit/j/legstuck.ts SEED DAYS SEEN,.. MINUTES
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, legAfter, stepInto } from '../../src/core/journey/legs.ts'
import { FRESH_DRIVER, nextDriverStep } from '../../src/core/scripted/driverBot.ts'
import { wayGoal } from '../../src/core/scripted/mapReader.ts'
import { onwardTo, netOf, nodeNear } from '../../src/core/ground/ways.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
const [seed, days] = [Number(process.argv[2]), Number(process.argv[3])], seen = process.argv[4]!.split(',') as HeartId[], minutes = Number(process.argv[5] ?? 12)
const { isle } = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' })
const j = startJourney(isle), first = layLeg(isle, j)
const last = { ...first, breach: { ...first.breach, armed: true, rounds: 6, opening: null, phase: 'crossing' as const, mapNight: { ...first.breach.mapNight!, armedAt: first.breach.tick } } }
let act = stepInto(last, layLeg(isle, legAfter(isle, { ...j, seen, done: seen }, 'road'))), mind = FRESH_DRIVER, was = act.breach.player.at, still = 0
for (let i = 1; i <= minutes * 1800; i++) {
  const s = nextDriverStep(act, 0.7, mind); mind = s.mind
  const n = advanceBreach(act, s.input); if (!n.ok || n.state.act !== 'breach') { console.log('over'); break }
  act = n.state
  for (const e of n.events) if (e.kind === 'hurt' || e.kind === 'reloaded' || (e.kind === 'jeep' && e.what !== 'struck')) console.log(`${(i / 30).toFixed(0)} s ${e.kind} ${e.kind === 'jeep' ? e.what : ''}`)
  if (act.journey!.through) { console.log('through at', (i / 30).toFixed(0)); break }
  if (i % 300 === 0) {
    const b = act.breach, g = wayGoal(act.level, b, mind.sneak.bot.way)
    still = distance(was, b.player.at) < 1.5 ? still + 1 : 0; was = b.player.at
    if (still < 3 || still > 5) continue
    const here = { ...b.player.at, y: b.player.feet ?? 0 }, net = netOf(act.level)
    console.log(`${i / 30} s me ${b.player.at.x.toFixed(2)},${b.player.at.z.toFixed(2)} feet ${here.y.toFixed(2)} ground ${groundAt(act.level, b.player.at).toFixed(2)} inside ${b.player.inside} jeep ${JSON.stringify(b.player.jeep)} node ${nodeNear(net, 'person', here, 3)} goal ${g ? `${g.at.x.toFixed(0)},${g.at.z.toFixed(0)}` : 'none'} way ${g ? JSON.stringify(onwardTo(act.level, here, { ...g.at, y: groundAt(act.level, g.at) }))?.slice(0, 200) : ''} input ${JSON.stringify(s.input)} mind ${JSON.stringify({ low: mind.low, down: mind.down, over: mind.over, since: mind.since, stoodAt: mind.sneak.stoodAt, heading: mind.sneak.heading, reading: mind.sneak.bot.way?.readingSince })}`)
    console.log('  jeeps', JSON.stringify(b.jeeps), 'part', b.part, 'wants', JSON.stringify(act.level.road!.jeeps[0]?.wants), '| solid', act.level.geometry.colliders.filter((c) => c.blocksMove).map((c) => ({ id: c.id, d: distance(c.shape.kind === 'circle' ? c.shape.center : c.shape.kind === 'wall' ? { x: (c.shape.a.x + c.shape.b.x) / 2, z: (c.shape.a.z + c.shape.b.z) / 2 } : { x: (c.shape.min.x + c.shape.max.x) / 2, z: (c.shape.min.z + c.shape.max.z) / 2 }, b.player.at) })).filter((x) => x.d < 6).map((x) => `${x.id} ${x.d.toFixed(1)}`).join('; '), '| animals', b.actors.filter((a) => distance(a.at, b.player.at) < 40).map((a) => `${a.kind} ${a.mode} ${distance(a.at, b.player.at).toFixed(0)}`).join(', '))
  }
}
console.log('at', act.breach.player.at)
