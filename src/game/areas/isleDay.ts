/**
 * The island's days with the night in them (R274): the island on its clock, the big one when it comes, the night on the
 * area where the player's chair is, and the morning after on the same island. Both ways onto the island open it here: the
 * test page's `?areas=1` (startAreas.ts) and the running zoo's move (running/runDay.ts).
 */
import type { BreachAct } from '../../contract/game.ts'
import type { ZooLeft, Isle } from '../../core/areas/state.ts'
import { chairIn } from '../../core/areas/bigOne.ts'
import { cutArea } from '../../core/areas/night.ts'
import type { IsleEntry, IsleLog, IsleRun } from '../../core/areas/run.ts'
import { withWay } from '../../core/breach/mapNight.ts'
import { nightReportOf } from '../../core/frontback/night.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { heartAssets } from '../../assets/looks/brochure/areas/nightHeart.ts'
import { registerAssets } from '../../assets/registry.ts'
import type { Stage } from '../../gfx/stage.ts'
import { cutNight, whileItIsLaid } from '../app/cutNight.ts'
import { createApp, type App } from '../app/hooks.ts'
import { openAreas, type AreasHooks } from './areasGame.ts'

declare global {
  interface Window { __areas?: AreasHooks }
}

export interface IsleDayStart {
  readonly seed: number
  readonly headless: boolean
  /** The zoo it is landed with, or the island it goes on from. */
  readonly zoo: ZooLeft
  readonly isle?: Isle | undefined
  readonly log?: IsleLog | undefined
  readonly onLog?: (log: IsleLog) => void
  /** AreasStart's: the tower was spoken of in the zoo. */
  readonly towerTold?: boolean
}

export function playIsleDay(stage: Stage, start: IsleDayStart): void {
  registerAssets(heartAssets)
  const theNight = cutNight()
  let game: AreasHooks | null = null
  const play = (from: Pick<IsleDayStart, 'zoo' | 'isle' | 'log'>): void => {
    game = openAreas(stage, { seed: start.seed, headless: start.headless, ...from, onLog: start.onLog, towerTold: start.towerTold, onCut: toNight })
    window.__areas = game
  }
  const toNight = (r: IsleRun, log: IsleLog): void => {
    if (!start.headless) void Promise.resolve(stage.renderer.domElement.requestPointerLock()).catch(() => {})
    game?.dispose()
    game = null
    window.__areas = undefined
    const night = cutArea(r.isle, chairIn(r.isle))!
    void theNight.then((n) => {
      const laid = n.lay(night.act, night.park, (act) => withWay(act, 'map'))
      if (laid instanceof Promise) whileItIsLaid(laid, (act) => playTheNight(log, night.park, act))
      else playTheNight(log, night.park, laid)
    })
  }
  const playTheNight = (log: IsleLog, park: FbPark, act: BreachAct): void => {
    let after: IsleLog | null = null
    const app: App = createApp(stage, {
      headless: start.headless, start: act, saving: undefined, cutByClick: !start.headless,
      morning: {
        ended(level, card) {
          const over: IsleEntry = { tick: log.tick, kind: 'morning', report: nightReportOf(park, level, card) }
          after = { ...log, entries: [...log.entries, over] }
          start.onLog?.(after)
          return []
        },
        go() {
          app.dispose()
          window.__dino = undefined
          if (after) play({ zoo: start.zoo, log: after })
        },
      },
    })
    window.__dino = app.hooks
    app.hooks.step(0)
    app.hooks.ready = true
  }
  play(start)
}
