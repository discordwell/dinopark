/**
 * The zoo as the test page opens it (`?day=run` with more in the address), saved nowhere: `&at=move`, a scripted builder's zoo at the
 * move's last card and the island after it; `&played=<builder>&days=<n>`, the zoo as a scripted builder has it on the morning
 * after so many days, to go on from (`&lines=good|careless`: he lays gondolas too; `&coasters=good|careless`: a coaster, the day after it can be had; `&gardens=none`: he lays no scenery; `&keepers=tunnel`: his keepers come from below where that is the usual choice;
 * `&tunnel=<nth pen>|line<nth pen>`: then a coaster, or a gondola, with glass through that pen, from 0; `&cash=<$M>`: what is in the purse);
 * `&kept=1`: the zoo kept under KEPT_ZOO goes on as it is, and where there is none the one asked for is kept there as it opens;
 * `&escape=<kind>`, one escape of that kind after another in any of them, or `none`. A test park on the clock is app/testParks.ts's.
 */
import { cornered } from '../../core/testing/ownZoo.ts'
import { ORDER } from '../../core/control/cases.ts'
import { DAY_TICKS } from '../../core/running/clock.ts'
import { playRunning, type Builder } from '../../core/running/play.ts'
import { keepZoo, openZoo, zooOf, type ZooAsLeft, type ZooKept } from '../../core/keep/zooKeep.ts'
import { createRng } from '../../core/rng.ts'
import { actNow, setPark, settled } from '../../core/running/rounds.ts'
import { tunnelCoaster, tunnelLine } from '../../core/running/tunnelBuilders.ts'
import type { RunLog } from '../../core/running/step.ts'
import type { Stage } from '../../gfx/stage.ts'
import { playZoo, toIsland } from './runDay.ts'
import { ZOO_ENDS_AT } from '../../core/data/running.ts'
import type { RunGameOptions } from './runGame.ts'

/** For a tool that asks the same zoo twice: its months are played once (tools/areas/twoRules/harness.ts). */
export const KEPT_ZOO = 'dinopark.testZoo'
/** The one kind of escape an address asks for. */
export const escapeAsked = (params: URLSearchParams): RunGameOptions['escape'] => (params.get('escape') === 'none' ? 'none' : ORDER.find((k) => k === params.get('escape')))

export function openTestDay(stage: Stage, params: URLSearchParams, seed: number, headless: boolean): void {
  const start = { seed, endsAt: ZOO_ENDS_AT }
  const escape = escapeAsked(params)
  const builder = params.get('played')

  const asked = (left: ZooAsLeft): ZooAsLeft => {
    const { run } = left, tunnel = params.get('tunnel'), cash = params.get('cash')
    // The other word it can be is a look of the keepers' tunnels (builder/staffway.ts).
    if (tunnel !== null && /^(line)?\d+$/.test(tunnel)) {
      const cable = tunnel.startsWith('line'), pen = run.park.pens[Number(cable ? tunnel.slice(4) : tunnel)]?.id, rich = settled(run, { cashM: 1000 }), action = (cable ? tunnelLine : tunnelCoaster)(rich, createRng(seed).fork('tunnel'), 90, pen), had = settled(run).cashM
      if (action) { setPark(run, rich); actNow(run, action); setPark(run, { ...run.park, cashM: had }) }
    }
    if (cash !== null) setPark(run, settled(run, { cashM: Number(cash) }))
    return left
  }
  const goOn = (left?: ZooAsLeft): void => {
    const game = playZoo(stage, { start, ...(left ? { left } : {}), headless, ...(escape ? { escape } : {}), onMoved: (run) => void toIsland(stage, run, headless, undefined, game, goOn) })
  }
  const keeps = params.get('kept') === '1', kept = keeps ? window.localStorage.getItem(KEPT_ZOO) : null, again = kept === null ? null : openZoo(JSON.parse(kept) as ZooKept)
  if (again) return goOn(again)
  const play = (log?: RunLog): void => {
    const left = log && asked(zooOf(log, start))
    if (keeps && left) window.localStorage.setItem(KEPT_ZOO, JSON.stringify(keepZoo(left)))
    goOn(left)
  }
  const from = ({ entries, run }: ReturnType<typeof playRunning>): void => play({ ...start, entries, tick: run.tick })
  if (params.get('at') === 'move') return from(playRunning(seed, 'careful', { leaves: true }))
  if (builder === null) return play()
  const lines = params.get('lines'), coasters = params.get('coasters')
  const built = (days: number): ReturnType<typeof playRunning> => playRunning(seed, builder as Builder, { days, leaves: true, ...(params.get('keepers') === 'tunnel' ? { keepers: 'tunnel' as const } : {}), ...(lines === 'good' || lines === 'careless' ? { lines } : {}), ...(coasters === 'good' || coasters === 'careless' ? { coasters } : {}), ...(params.get('gardens') === 'none' ? { gardens: 'none' as const } : {}) })
  const zoo = built(Number(params.get('days') ?? 8))
  // He has left by then: his last day but one.
  const played = zoo.run.stage === 'moved' ? built(Math.max(1, Math.floor(zoo.run.tick / DAY_TICKS) - 1)) : zoo
  // `&walks=all`: every pen dressed another way with the walk to it, as far as his money goes (R350).
  const worn = params.get('walks') === 'all' ? cornered(played.run.park).pens.map((p) => ({ tick: played.run.tick, kind: 'act' as const, action: { type: 'dress' as const, id: p.id, look: p.look! } })) : []
  from({ ...played, entries: [...played.entries, ...worn] })
}
