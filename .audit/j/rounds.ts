// What rounds a journey holds and where: node .audit/j/rounds.ts SEED DAYS
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { goalsOf } from '../../src/core/journey/areas.ts'
import { cutJourney, layLeg, legAfter } from '../../src/core/journey/legs.ts'
for (const [seed, days] of [[1, 24], [2, 9], [3, 6]] as const) {
  const isle = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }).isle
  let j = cutJourney(isle)!.act.journey!
  for (;;) {
    const act = layLeg(isle, j), area = j.leg.kind === 'road' ? `road from ${j.seen.at(-1)}` : j.seen.at(-1)!
    console.log(seed, days, area.padEnd(20), 'posts', act.level.stations.map((s: any) => `${s.rounds}${s.dark ? 'd' : ''}${s.woundRounds !== undefined ? '/' + s.woundRounds : ''}`).join(' '), '| left', JSON.stringify(act.breach.racksLeft.map((r) => r.rounds)), '| loose', (act.level.loose ?? []).map((l) => `${l.what}${(l as any).rounds ?? ''}`).join(' '))
    if (j.leg.kind === 'road') { const to = goalsOf(j)[0]!; if (to === 'town') break; j = legAfter(isle, j, to) } else j = legAfter(isle, { ...j, done: [...j.done, j.seen.at(-1)!] } as never, 'road')
  }
}
