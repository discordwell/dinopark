/**
 * The zoo as the test page opens it (`?day=run` with more in the address), saved nowhere: `&at=move`, a scripted builder's zoo at the
 * move's last card and the island after it; `&park=<name>`, a test park in its round on the clock, to the cut its rounds make, with
 * its night and its morning after back on the clock; `&played=<builder>&days=<n>`, the zoo as a scripted builder has it on the morning
 * after so many days, to go on from (`&lines=good|careless`: he lays gondolas too; `&gardens=none`: he lays no scenery);
 * `&escape=<kind>`, one escape of that kind after another in any of them, or `none`.
 */
import type { Seed } from '../../contract/ids.ts'
import { ORDER } from '../../core/control/cases.ts'
import { nightOf } from '../../core/frontback/night.ts'
import { withoutLines } from '../../core/frontback/line.ts'
import { DAY_TICKS } from '../../core/running/clock.ts'
import { playRunning, type Builder } from '../../core/running/play.ts'
import type { Run } from '../../core/running/state.ts'
import type { RunLog, RunStart } from '../../core/running/step.ts'
import { isReferencePark, referencePark } from '../../core/testing/referenceParks.ts'
import type { Stage } from '../../gfx/stage.ts'
import { endZoo, playZoo, toIsland, ZOO_ENDS_AT } from './runDay.ts'

export async function openTestDay(stage: Stage, params: URLSearchParams, seed: number, headless: boolean): Promise<void> {
  if (params.get('at') === 'move') return toIsland(stage, playRunning(seed, 'careful', { leaves: true }).run, headless, undefined)
  const name = params.get('park')
  const named = name !== null && isReferencePark(name) ? referencePark(name) : null
  const start: RunStart = named ? { seed: named.seed, endsAt: null, park: named.park } : { seed, endsAt: ZOO_ENDS_AT }
  const escape = params.get('escape') === 'none' ? 'none' as const : ORDER.find((k) => k === params.get('escape'))
  const builder = params.get('played')

  const play = (log?: RunLog): void => {
    const game = playZoo(stage, {
      start, log, headless, ...(escape ? { escape } : {}),
      onCut: (run) => void toNight(game.hooks.log(), run, () => endZoo(game)),
      onMoved: (run) => void toIsland(stage, run, headless, undefined, () => endZoo(game)),
    })
  }
  const toNight = async (log: RunLog, { park }: Run, leave: () => void): Promise<void> => {
    if (!headless) void Promise.resolve(stage.renderer.domElement.requestPointerLock()).catch(() => {})
    const { layOneNight, nightReportOf, playNight, whileItIsLaid } = await import('../app/nightPage.ts')
    whileItIsLaid(layOneNight(nightOf(park, log.seed as Seed).act, withoutLines(park)), (night) => {
      let after: RunLog | null = null
      const app = playNight(stage, night, {
        headless, byClick: !headless,
        morning: {
          ended(level, card) {
            after = { ...log, entries: [...log.entries, { tick: log.tick, kind: 'night', report: nightReportOf(park, level, card) }] }
            return []
          },
          go() {
            app.dispose()
            window.__dino = undefined
            if (after) play(after)
          },
        },
      })
    })
    leave()
  }
  if (builder === null) return play()
  const lines = params.get('lines')
  const built = (days: number): ReturnType<typeof playRunning> => playRunning(seed, builder as Builder, { days, leaves: true, ...(lines === 'good' || lines === 'careless' ? { lines } : {}), ...(params.get('gardens') === 'none' ? { gardens: 'none' as const } : {}) })
  let zoo = built(Number(params.get('days') ?? 8))
  // He has left by then: his last day but one.
  if (zoo.run.stage === 'moved') zoo = built(Math.max(1, Math.floor(zoo.run.tick / DAY_TICKS) - 1))
  play({ seed, endsAt: ZOO_ENDS_AT, entries: zoo.entries, tick: zoo.run.tick })
}
