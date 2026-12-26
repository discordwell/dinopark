/** For each animal that got out unnamed: what changed between eight o'clock and its going. node .audit/why.ts seeds first player */
import { FB_FENCE } from '../src/core/data/frontBack.ts'
import { RUN_CLOCK } from '../src/core/data/running.ts'
import { STAR_ROUND } from '../src/core/frontback/rules.ts'
import { penById } from '../src/core/frontback/park.ts'
import { DAY_TICKS, ofDay, tickAt, hourAt } from '../src/core/running/clock.ts'
import { PERSON, playRunning, type Builder } from '../src/core/running/play.ts'
import { enter } from '../src/core/running/step.ts'
import { cashOf } from '../src/core/running/state.ts'
import { caseNow } from '../src/core/running/escapes.ts'
import { threatView } from '../src/core/view/runView.ts'

const [, , n = '6', from = '101', player = 'follower'] = process.argv, S = RUN_CLOCK.ticksASecond
for (let seed = Number(from); seed < Number(from) + Number(n); seed++) {
  let log: string[] = [], outs = 0, holds = 0, was = '', known: readonly number[] = [], pens = 0
  const { entries } = playRunning(seed, player as Builder, { pace: PERSON, leaves: true, onTick(run) {
    const name = (id: number): string => { const p = penById(run.park, id); return p ? `${p.name}/${p.species}/${p.fence}` : `${id}` }
    const at = `d${Math.floor(run.tick / DAY_TICKS) + 1} ${hourAt(run.tick).toFixed(1)}h`
    const c = run.escape ? null : caseNow(run), now = c ? `${c.kind} ${c.pens.map(name).join(' + ')}` : ''
    if (now && now !== was) { log.push(`${at} next: ${now} (pens ${run.park.pens.length}${run.park.pens.length !== pens ? ', a new one' : ''}, met ${run.met.join()}, holds ${run.holds?.length ?? 0})`); was = now; pens = run.park.pens.length }
    if ((run.holds?.length ?? 0) > holds) { holds = run.holds!.length; log.push(`${at} HELD ${name(run.holds!.at(-1)!.pen)}`) }
    if (run.met.length > outs) {
      outs = run.met.length
      const who = run.escape!.case.pens
      console.log(`seed ${seed} ${at} OUT ${run.escape!.case.kind} ${who.map(name).join(' + ')}: ${who.every((p) => known.includes(p)) ? 'named' : `NOT NAMED (known ${known.map(name).join(', ')})\n    ${log.slice(-6).join('\n    ')}`}`)
    }
    if (run.escape || ofDay(run.tick) !== tickAt(8)) return
    const look = () => threatView(run, (run.tick - run.lastOver) / S)
    known = [...(look()?.pens ?? []), ...(look()?.then ?? [])]
    log.push(`${at} card: ${look()?.says}`)
    if (run.park.round < STAR_ROUND.kept) return
    const wire = known.find((p) => penById(run.park, p)?.fence === 'wire')
    if (wire !== undefined && cashOf(run) >= FB_FENCE.electric.priceM && enter(run, { tick: run.tick, kind: 'act', action: { type: 'fence', id: wire, fence: 'electric' } })) { known = [...known, ...(look()?.pens ?? []), ...(look()?.then ?? [])]; log.push(`${at} buys for ${name(wire)}; card: ${look()?.says}`) }
  } })
  void entries
}
