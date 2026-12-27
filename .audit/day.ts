// what each of the six does over some days, hour by hour, as text: node .audit/day.ts SEED DAYS
import { ROSTER } from '../src/core/data/risk.ts'
import { hourAt } from '../src/core/running/clock.ts'
import { HURRIED, playRunning } from '../src/core/running/play.ts'
import { runs, tickRun } from '../src/core/running/step.ts'
import { createSixByDay, lanesOf, ownPen, pairOn } from '../src/game/running/sixByDay.ts'

const [, , seed = '2', days = '2'] = process.argv
const { run } = playRunning(Number(seed), 'optimiser', { pace: HURRIED, days: 9 }), six = createSixByDay(() => {}), from = run.park.day
console.log(run.park.pens.map((p) => `${p.name}: ${ROSTER[p.carer ?? -1]}`).join(', '), 'own', ROSTER.map((_, w) => ownPen({ site: run.park, out: new Set() }, w)?.name).join())
let was = ''
while (runs(run) && run.park.day < from + Number(days)) {
  tickRun(run)
  const lanes = lanesOf(run, 0)
  six.frame({ on: 'zoo', site: run.park, seed: run.seed, day: run.park.day, hour: hourAt(run.tick), lanes, usual: !run.escape, out: new Set(), visit: false, away: null }, 0.1, 0.1, 30, () => true)
  const v = six.views(30, 0), now = ROSTER.map((n, w) => { const m = v.find((x) => x.key === `six:${w}`); return m ? `${n.slice(0, 3)} ${m.clip}${lanes.some((l) => l.who === w) ? '~' : ''}${v.some((x) => x.key === `six:thing:${w}`) ? '*' : ''}` : `${n.slice(0, 3)} -` }).join(' | ') + (v.some((x) => x.key === 'six:tin') ? ' TIN' : '') + (v.some((x) => x.key === 'six:bucket') ? ' BUCKET' : '')
  if (now !== was) { was = now; console.log(run.park.day, hourAt(run.tick).toFixed(1), now, '  pair', pairOn(run.park.day, run.seed).join()) }
}
