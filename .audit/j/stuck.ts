// One leg of an isle by itself, walked, with where he stands and what is about him when he stops. node .audit/j/stuck.ts SEED DAYS SEEN,.. MINUTES
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, stepInto } from '../../src/core/journey/legs.ts'
import { FRESH_DRIVER, nextDriverStep } from '../../src/core/scripted/driverBot.ts'
import { wayGoal } from '../../src/core/scripted/mapReader.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
const [seed, days] = [Number(process.argv[2]), Number(process.argv[3])], seen = process.argv[4]!.split(',') as HeartId[], minutes = Number(process.argv[5] ?? 12)
const { isle } = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' })
const j = startJourney(isle), first = layLeg(isle, j)
const last = { ...first, breach: { ...first.breach, armed: true, rounds: 6, opening: null, phase: 'crossing' as const, mapNight: { ...first.breach.mapNight!, armedAt: first.breach.tick } } }
let act = stepInto(last, layLeg(isle, { ...j, seen, done: seen.slice(0, -1), leg: { kind: 'area', area: seen.at(-1)! } })), mind = FRESH_DRIVER
for (let i = 1; i <= minutes * 1800; i++) {
  const s = nextDriverStep(act, 0.7, mind); mind = s.mind
  const n = advanceBreach(act, s.input); if (!n.ok || n.state.act !== 'breach') { console.log('over'); break }
  act = n.state
  for (const e of n.events) if (/^(jobPulled|roomEntered|gate|hurt|reloaded|strike|bigOne)/.test(e.kind)) console.log(`${(i / 30).toFixed(0)} s ${e.kind}`)
  if (act.journey!.through) { console.log('through at', (i / 30).toFixed(0)); break }
  if (i % 900 === 0) { const b = act.breach, g = wayGoal(act.level, b, mind.sneak.bot.way); console.log(`${i / 30} s me ${b.player.at.x.toFixed(1)},${b.player.at.z.toFixed(1)} feet ${b.player.feet?.toFixed(1)} under ${b.player.underground} goal ${g ? `${g.why} ${g.at.x.toFixed(0)},${g.at.z.toFixed(0)}` : 'none'} input ${JSON.stringify(s.input)} low ${JSON.stringify(mind.low)}; big ${b.headline.phase} ${b.headline.hunt?.leg} ${distance(b.headline.at, b.player.at).toFixed(0)} m; near ${b.actors.filter((a) => distance(a.at, b.player.at) < 25).map((a) => `${a.kind} ${a.mode} ${distance(a.at, b.player.at).toFixed(0)}`).join(', ')}`) }
}
