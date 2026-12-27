// What the four would say after real escapes: node .audit/hunts.ts 3 8 6
import { commander } from '../src/core/control/commanders.ts'
import { evacuationOf } from '../src/core/control/evacuated.ts'
import { playEscape } from '../src/core/control/escape.ts'
import { resultOf } from '../src/core/control/result.ts'
import { areaAct } from '../src/core/areas/acts.ts'
import { huntToday, withCrew } from '../src/core/areas/crew.ts'
import { nextOut } from '../src/core/areas/escapes.ts'
import { broughtBy } from '../src/core/areas/hunt.ts'
import { fieldOf } from '../src/core/areas/night.ts'
import { playIsle } from '../src/core/areas/play.ts'
import { enterIsle, isleRuns, startIsle, tickIsle } from '../src/core/areas/run.ts'
import { LENT_M } from '../src/core/areas/site.ts'
import { areaOf, type Isle } from '../src/core/areas/state.ts'
import { landingZoo } from '../src/core/areas/zoo.ts'
import { TURNS, W } from '../src/core/frontback/park.ts'
import { huntSays } from '../src/core/view/crewWords.ts'
import { BACK_HOME } from '../src/core/view/runWords.ts'

const [, , seed = '3', days = '8', times = '6'] = process.argv, FOUR = ['Reyes', 'Dana', 'Marsh', 'Abara']
let isle: Isle = { ...playIsle(Number(seed), landingZoo(Number(seed)), 'sensible', Number(days)).isle, cashM: LENT_M }
find: for (let corner = 0; corner < 20 * W; corner++) for (const turn of TURNS) { const out = areaAct(isle, { do: 'site', area: 'landing', action: { type: 'building', kind: 'station', corner, turn } }); if (out.ok) { isle = withCrew(out.isle, { men: FOUR, lost: [] }); break find } }
for (let n = 0; n < Number(times); n++) for (const [name, desk] of [['station', commander('good', { straight: true, without: 'keepers' })], ['first-timer', commander('first-timer')], ['good', commander('good')], ['lethal', commander('good', { arms: 'lethal', straight: true })]] as const) {
  const r = startIsle(isle)
  for (let i = 0; i < 300 + n; i++) tickIsle(r)
  r.isle = { ...r.isle, outs: n, cashM: LENT_M, met: r.isle.met.slice(0, n) }
  const out = nextOut(r.isle, r.tick)
  if (!out) continue
  enterIsle(r, { tick: r.tick, kind: 'out', area: out.area, case: out.case })
  while (isleRuns(r)) tickIsle(r)
  const e = playEscape(fieldOf(areaOf(r.isle, out.area)!), out.case, desk), result = resultOf(e)
  enterIsle(r, { tick: r.tick, kind: 'result', result })
  const hunt = huntToday(r.isle)!
  console.log(`\n## ${name}, ${out.area}, ${out.case.kind}: ${result.animals.map((a) => `${a.name} ${e.beasts.find((b) => b.pen === a.pen)!.species} ${a.fate}`).join(', ')}; hurt ${result.hurt}/${result.menHurt}, ${result.seconds} s; ${JSON.stringify(result.went)}`)
  console.log(BACK_HOME(result, () => null, evacuationOf(e), broughtBy(hunt)))
  for (const m of FOUR) console.log(`   ${m}: ${huntSays(hunt, m, FOUR)}`)
}
