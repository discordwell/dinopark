import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { goalsOf } from '../../src/core/journey/areas.ts'
import { cutJourney, layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { distance } from '../../src/core/geom/vec2.ts'
for (const [seed, days] of [[1, 24], [2, 9], [4, 9]] as const) {
  const isle = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle
  let j = cutJourney(isle)!.act.journey!
  for (;;) {
    const act = layLeg(isle, j), leg = j.leg.kind === 'road' ? `road from ${j.seen.at(-1)}` : j.seen.at(-1)!, b = act.breach
    const free = new Map<number, any[]>(); for (const a of b.actors) if (a.pack !== null) { const r = (act.level as any).prowl?.rounds?.find((x: any) => x.pack === a.pack); const k = r?.pen !== undefined ? 'pen' : 'free'; free.set(a.pack as number, [k, a.kind, r?.why ?? '', ...(free.get(a.pack as number) ?? []).slice(0, 0)]) }
    const v = [...free.values()], gate = act.level.way!.town.gate.at, hatches = act.level.rooms?.flatMap((r) => r.hatches) ?? []
    console.log(seed, days, leg.padEnd(20), 'free pairs', v.filter((x) => x[0] === 'free').length, 'in pens', v.filter((x) => x[0] === 'pen').length, v.map((x) => `${x[1][0]}${x[0] === 'pen' ? '*' : ''}`).join(''), 'large', b.actors.filter((a) => a.pack === null).length, 'hatches', hatches.map((h) => `${h.hold}${distance(gate, h.at).toFixed(0)}`).join(' '))
    if (j.leg.kind === 'road') { const to = goalsOf(j)[0]!; if (to === 'town') break; j = legAfter(isle, j, to) } else j = legAfter(isle, { ...j, done: [...j.done, j.seen.at(-1)!] } as never, 'road')
  }
}
