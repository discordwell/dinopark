// Eyes for tools/look/built-frames.ts in a house's own frame: node .audit/j/eyes.ts SEED DAYS PLAN NAME=x,z,tox,toz[,y] ... ; first line: which leg of the night has it
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { goalsOf } from '../../src/core/journey/areas.ts'
import { cutJourney, layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { placed } from '../../src/level/built.ts'
const [seed, days, plan, ...eyes] = process.argv.slice(2)
const isle = playIsle(Number(seed), landingZoo(Number(seed)), 'sensible', Number(days), { desk: 'good' }).isle
let j = cutJourney(isle)!.act.journey!
for (let k = 0; k < 9; k++) {
  const act = layLeg(isle, j), h = act.level.houses?.houses.find((x) => x.plan === plan)
  if (h !== undefined) {
    console.log(`# leg ${k} ${j.seen.at(-1)}`)
    for (const e of eyes) { const [name, at] = e.split('='), [x, z, tx, tz, y] = at!.split(',').map(Number) as [number, number, number, number, number?]; const p = placed(h, { x, z }), q = placed(h, { x: tx, z: tz }); console.log(name, p.x.toFixed(2), p.z.toFixed(2), Math.atan2(-(q.x - p.x), -(q.z - p.z)).toFixed(3), y ?? 1.65) }
    break
  }
  if (j.leg.kind === 'road') { const to = goalsOf(j)[0]!; if (to === 'town') break; j = legAfter(isle, j, to) } else j = legAfter(isle, { ...j, done: [...j.done, j.seen.at(-1)!] } as never, 'road')
}
