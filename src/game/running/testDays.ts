/**
 * The zoo as the test page opens it (`?day=run` with more in the address), saved nowhere: `&at=move`, a scripted builder's zoo at the
 * move's last card and the island after it; `&park=<name>`, a test park in its round on the clock, to the cut its rounds make, with
 * its night and its morning after back on the clock; `&escape=<kind>`, one escape of that kind after another in either.
 */
import type { Seed } from '../../contract/ids.ts'
import { ORDER } from '../../core/control/cases.ts'
import { nightOf } from '../../core/frontback/night.ts'
import { playRunning } from '../../core/running/play.ts'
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
  const escape = ORDER.find((k) => k === params.get('escape'))

  const play = (log?: RunLog): void => {
    const game = playZoo(stage, {
      start, log, headless, ...(escape ? { escape } : {}),
      onCut: (run) => {
        const at = game.hooks.log()
        endZoo(game)
        void toNight(at, run)
      },
      onMoved: (run) => void toIsland(stage, run, headless, undefined, () => endZoo(game)),
    })
  }
  const toNight = async (log: RunLog, { park }: Run): Promise<void> => {
    if (!headless) void Promise.resolve(stage.renderer.domElement.requestPointerLock()).catch(() => {})
    const { layOneNight, nightReportOf, playNight, whileItIsLaid } = await import('../app/nightPage.ts')
    whileItIsLaid(layOneNight(nightOf(park, log.seed as Seed).act, park), (night) => {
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
  }
  play()
}
