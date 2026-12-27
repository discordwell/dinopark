// how many different sentences of the six somebody meets in ten days: node .audit/measure.ts   (scripted zoos; he goes to all six each day, to one a day, only opens a card a day for its fence, or never)
import { ROSTER } from '../src/core/data/risk.ts'
import { hears } from '../src/core/running/keeperTalk.ts'
import { playRunning } from '../src/core/running/play.ts'
import { ofDay } from '../src/core/running/clock.ts'
import { saysToday, zooTalk } from '../src/core/view/keeperTalk.ts'
import { carerSays } from '../src/core/view/carerWords.ts'

const kinds = ['all six each day', 'one of them a day', 'one card a day', 'nobody, no card'] as const
for (const builder of ['careless', 'follower', 'optimiser'] as const) for (const [k, kind] of kinds.entries()) {
  const met: number[] = [], again: number[] = [], days: number[] = []
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const said = new Set<string>()
    let from = -1, last = -1, repeats = 0, n = 0
    playRunning(seed, builder, { leaves: true, onTick(run) {
      if (from < 0 && run.carers) from = run.park.day
      if (from < 0 || run.park.day >= from + 10 || run.park.day === last || ofDay(run.tick) < 600) return
      last = run.park.day
      n++
      if (k === 3) return
      const whom = k === 0 ? [...ROSTER.keys()] : [last % 6]
      for (const who of whom) {
        const his = run.park.pens.filter((p) => p.carer === who), pen = k === 2 ? run.park.pens[last % Math.max(1, run.park.pens.length)] : his[last % Math.max(1, his.length)], w = pen?.carer ?? who
        const says = saysToday(zooTalk(run), w, pen?.carer === undefined ? null : { on: 'zoo', pen: pen.id }), text = says?.text ?? (pen && carerSays(run, pen)?.text)
        if (says?.told) run.heard = hears(run.heard, says.told, run.park.day) ?? run.heard
        if (text) { if (said.has(text)) repeats++; said.add(text) }
      }
    } })
    met.push(said.size); again.push(repeats); days.push(n)
  }
  console.log(builder.padEnd(10), kind.padEnd(18), 'different', met.join(' ').padEnd(20), 'said again', again.join(' ').padEnd(18), 'days', days.join(' '))
}
