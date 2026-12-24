// A road by itself, walked: where he stops and why. node .audit/j/roadstuck.ts SEED FROM TO,TO LATE MINUTES
import type { Goal } from '../../src/contract/journey.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { oneNight } from '../../src/core/testing/oneNight.ts'
import { roadNight } from '../../src/core/journey/road.ts'
import { stepInto } from '../../src/core/journey/legs.ts'
import { FRESH_DRIVER, nextDriverStep } from '../../src/core/scripted/driverBot.ts'
import { wayGoal } from '../../src/core/scripted/mapReader.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { onwardTo } from '../../src/core/ground/ways.ts'
import { tickOf } from '../../src/core/ids.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
const [seed, from, to, late, minutes] = [Number(process.argv[2]), process.argv[3] as HeartId, process.argv[4]!.split(',') as Goal[], Number(process.argv[5] ?? 0), Number(process.argv[6] ?? 6)]
const night = oneNight('compact')
const spec = { seed, from, to, late, bad: to.map(() => 1), hunters: ['velociraptor'] as const, wild: 'triceratops' as const, strays: [] }
const fresh = roadNight(spec, night)
const jn = { areas: [from], owns: [from], seen: [from], done: [from], leg: { kind: 'area' as const, area: from }, before: tickOf(0), past: [] }
let act: BreachAct = stepInto({ ...night, journey: jn, breach: { ...night.breach, armed: true, rounds: 6, opening: null, phase: 'crossing', mapNight: { ...night.breach.mapNight!, armedAt: tickOf(0) } } }, { ...fresh, journey: { ...jn, leg: { kind: 'road', road: spec } } })
let mind = FRESH_DRIVER, still = 0, was = act.breach.player.at
for (let i = 1; i <= minutes * 1800; i++) {
  const s = nextDriverStep(act, 0.7, mind); mind = s.mind
  const n = advanceBreach(act, s.input); if (!n.ok || n.state.act !== 'breach') { console.log('over'); break }
  act = n.state
  if (act.journey!.through) { console.log('through at', (i / 30).toFixed(0)); break }
  if (i % 300 === 0) {
    const b = act.breach, g = wayGoal(act.level, b, mind.sneak.bot.way)
    still = distance(was, b.player.at) < 1 ? still + 1 : 0; was = b.player.at
    if (still !== 2) continue
    const here = { ...b.player.at, y: b.player.feet ?? groundAt(act.level, b.player.at) }
    console.log(`${i / 30} s me ${b.player.at.x.toFixed(2)},${b.player.at.z.toFixed(2)} feet ${here.y.toFixed(2)} ground ${groundAt(act.level, b.player.at).toFixed(2)} stance ${b.player.stance} goal ${g ? `${g.at.x.toFixed(0)},${g.at.z.toFixed(0)}` : 'none'} way ${g ? JSON.stringify(onwardTo(act.level, here, { ...g.at, y: groundAt(act.level, g.at) }))?.slice(0, 200) : ''} input ${JSON.stringify(s.input)} mind ${JSON.stringify({ low: mind.low, stoodAt: mind.sneak.stoodAt, heading: mind.sneak.heading, bot: { reading: mind.sneak.bot.way?.readingSince } })}`)
    console.log('  near', act.level.geometry.colliders.filter((c) => c.blocksMove).map((c) => ({ id: c.id, d: distance(c.shape.kind === 'circle' ? c.shape.center : c.shape.kind === 'wall' ? { x: (c.shape.a.x + c.shape.b.x) / 2, z: (c.shape.a.z + c.shape.b.z) / 2 } : { x: (c.shape.min.x + c.shape.max.x) / 2, z: (c.shape.min.z + c.shape.max.z) / 2 }, b.player.at) })).filter((x) => x.d < 5).map((x) => `${x.id} ${x.d.toFixed(1)}`).join('; '), '| animals', b.actors.filter((a) => distance(a.at, b.player.at) < 40).map((a) => `${a.kind} ${a.mode} ${distance(a.at, b.player.at).toFixed(0)}`).join(', '))
  }
}
console.log('at', act.breach.player.at)
