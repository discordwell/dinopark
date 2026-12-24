// What is laid where the ways are emptiest: node .audit/j/finds.ts SEED DAYS
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { goalsOf } from '../../src/core/journey/areas.ts'
import { cutJourney, layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { distance } from '../../src/core/geom/vec2.ts'
const [seed, days] = process.argv.slice(2).map(Number) as [number, number]
const isle = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle
let j = cutJourney(isle)!.act.journey!
for (let k = 0; k < 9; k++) {
  if (j.leg.kind === 'area') {
    const t = performance.now(), act = layLeg(isle, j), { level } = act
    console.log(seed, days, `leg ${k}`, j.seen.at(-1), `${((performance.now() - t) / 1000).toFixed(1)} s`, (level.finds ?? []).map((f) => `${f.kind} at ${f.at.x.toFixed(0)},${f.at.z.toFixed(0)} y ${groundAt(level, f.at).toFixed(1)} (${Math.min(...level.rooms!.flatMap((r) => r.hatches.map((h) => distance(h.at, f.at)))).toFixed(0)} m from a hatch)`).join('; ') || 'none', 'loose', level.loose?.length)
    j = legAfter(isle, { ...j, done: [...j.done, j.seen.at(-1)!] } as never, 'road')
  } else { const to = goalsOf(j)[0]!; if (to === 'town') break; j = legAfter(isle, j, to) }
}
