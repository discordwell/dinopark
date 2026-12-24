// So many rides, each to its end, and what comes of who hides as the driver does: node .audit/j/rides.ts FROM TO
import { oneNight } from '../../src/core/testing/oneNight.ts'
import { roadNight } from '../../src/core/journey/road.ts'
import { stepInto } from '../../src/core/journey/legs.ts'
import { FRESH_DRIVER, nextDriverStep } from '../../src/core/scripted/driverBot.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { tickOf } from '../../src/core/ids.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Goal } from '../../src/contract/journey.ts'
const night = oneNight('compact'), jn = { areas: ['landing' as const], owns: ['landing' as const], seen: ['landing' as const], done: ['landing' as const], leg: { kind: 'area' as const, area: 'landing' as const }, before: tickOf(0), past: [] }
let all = 0, rides = 0, soon = 0
for (let seed = Number(process.argv[2]); seed <= Number(process.argv[3]); seed++) {
  const to: Goal[] = seed % 3 === 0 ? ['stables'] : seed % 3 === 1 ? ['stables', 'hatchery'] : ['aviary', 'stables', 'safari']
  const spec = { seed, from: 'landing' as const, to, late: seed % 3, bad: to.map(() => 1), hunters: ['velociraptor', 'dilophosaurus'] as const, wild: 'triceratops' as const, strays: [] }
  const fresh = roadNight(spec, night)
  let act: BreachAct = stepInto({ ...night, journey: jn, breach: { ...night.breach, armed: true, rounds: 6, opening: null, phase: 'crossing', mapNight: { ...night.breach.mapNight!, armedAt: tickOf(0) } } }, { ...fresh, journey: { ...jn, leg: { kind: 'road', road: spec } } }), mind = FRESH_DRIVER
  const said: string[] = []
  for (let i = 1; i <= 8 * 1800; i++) {
    const s = nextDriverStep(act, 0.7, mind); mind = s.mind
    const n = advanceBreach(act, s.input); if (!n.ok || n.state.act !== 'breach') break
    const j = act.breach.jeeps?.[0], dead = j?.dead === undefined ? null : (act.breach.tick - j.dead) / 30
    for (const e of n.events) { if (e.kind === 'hurt') { said.push(`hurt ${dead === null ? 'before' : `${dead.toFixed(0)}s after`} ${j ? distance(j.at, act.breach.player.at).toFixed(0) : '-'}m`); if (dead !== null && dead < 60) soon++; all++ } if (e.kind === 'jeep' && e.what === 'stops') { rides++; said.push(`stops ${(i / 30).toFixed(0)}s`) } }
    act = n.state
    if (act.journey!.through) { said.push(`through ${(i / 30).toFixed(0)}s`); break }
  }
  console.log(seed, to.length, said.join('; '))
}
console.log(`${rides} rides, ${soon} hurts within a minute of the stop, ${all} in all`)
