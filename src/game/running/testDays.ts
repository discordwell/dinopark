/**
 * The zoo as the test page opens it (`?day=run` with more in the address), saved nowhere: `&at=move`, a scripted builder's zoo at the
 * move's last card and the island after it; `&played=<builder>&days=<n>`, the zoo as a scripted builder has it on the morning
 * after so many days, to go on from (`&lines=good|careless`: he lays gondolas too; `&coasters=good|careless`: a coaster, the day after it can be had; `&gardens=none`: he lays no scenery);
 * `&escape=<kind>`, one escape of that kind after another in any of them, or `none`; `held`: one try after another at an electric fence that holds. A test park on the clock is app/testParks.ts's.
 */
import { cornered } from '../../core/testing/ownZoo.ts'
import { ORDER } from '../../core/control/cases.ts'
import { DAY_TICKS } from '../../core/running/clock.ts'
import { playRunning, type Builder } from '../../core/running/play.ts'
import { zooOf } from '../../core/keep/zooKeep.ts'
import type { RunLog } from '../../core/running/step.ts'
import type { Stage } from '../../gfx/stage.ts'
import { playZoo, toIsland, ZOO_ENDS_AT } from './runDay.ts'
import type { RunGameOptions } from './runGame.ts'

/** The one kind of escape an address asks for. */
export const escapeAsked = (params: URLSearchParams): RunGameOptions['escape'] => (params.get('escape') === 'none' || params.get('escape') === 'held' ? (params.get('escape') as 'none' | 'held') : ORDER.find((k) => k === params.get('escape')))

export function openTestDay(stage: Stage, params: URLSearchParams, seed: number, headless: boolean): void {
  const start = { seed, endsAt: ZOO_ENDS_AT }
  const escape = escapeAsked(params)
  const builder = params.get('played')

  const play = (log?: RunLog): void => {
    const game = playZoo(stage, { start, ...(log ? { left: zooOf(log, start) } : {}), headless, ...(escape ? { escape } : {}), onMoved: (run) => void toIsland(stage, run, headless, undefined, game) })
  }
  const from = ({ entries, run }: ReturnType<typeof playRunning>): void => play({ ...start, entries, tick: run.tick })
  if (params.get('at') === 'move') return from(playRunning(seed, 'careful', { leaves: true }))
  if (builder === null) return play()
  const lines = params.get('lines'), coasters = params.get('coasters')
  const built = (days: number): ReturnType<typeof playRunning> => playRunning(seed, builder as Builder, { days, leaves: true, ...(lines === 'good' || lines === 'careless' ? { lines } : {}), ...(coasters === 'good' || coasters === 'careless' ? { coasters } : {}), ...(params.get('gardens') === 'none' ? { gardens: 'none' as const } : {}) })
  const zoo = built(Number(params.get('days') ?? 8))
  // He has left by then: his last day but one.
  const played = zoo.run.stage === 'moved' ? built(Math.max(1, Math.floor(zoo.run.tick / DAY_TICKS) - 1)) : zoo
  // `&walks=all`: every pen dressed another way with the walk to it, as far as his money goes (R350).
  const worn = params.get('walks') === 'all' ? cornered(played.run.park).pens.map((p) => ({ tick: played.run.tick, kind: 'act' as const, action: { type: 'dress' as const, id: p.id, look: p.look! } })) : []
  from({ ...played, entries: [...played.entries, ...worn] })
}
