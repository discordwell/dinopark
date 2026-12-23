/**
 * The island's days with the night in them (R274): the island on its clock, the big one when it comes, the night on the
 * area where the player's chair is, and the morning after on the same island. Every way onto the island opens it here: the game
 * itself (running/runDay.ts), and the test page's `?areas=1` (startAreas.ts).
 */
import type { BreachAct } from '../../contract/game.ts'
import { chairIn } from '../../core/areas/bigOne.ts'
import { cutArea } from '../../core/areas/night.ts'
import { replayIsle, type IsleEntry, type IsleLog, type IsleRun } from '../../core/areas/run.ts'
import { decodeIsle, encodeIsle } from '../../core/areas/save.ts'
import type { Isle, ZooLeft } from '../../core/areas/state.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { encodeSave } from '../../core/save.ts'
import { heartAssets } from '../../assets/looks/brochure/areas/nightHeart.ts'
import { registerAssets } from '../../assets/registry.ts'
import type { Stage } from '../../gfx/stage.ts'
import { cutJourney, journeyOn, keptBy, layingOf, layNightLeft, layOneNight, legsOf, morningsOf, nightReportOf, playNight, whileItIsLaid } from '../app/nightPage.ts'
import { openAreas, type AreasHooks } from './areasGame.ts'

declare global {
  interface Window { __areas?: AreasHooks }
}

/** Where the island is kept while it is played, and the night on it: both as text (gameSave.ts `Stands`). */
export interface IsleKeeper {
  readonly works: () => boolean
  readonly island: (isle: string) => void
  readonly night: (isle: string, night: string) => void
}

export interface IsleDayStart {
  readonly seed: number
  readonly headless: boolean
  /** The zoo it is landed with, or the island it goes on from. */
  readonly zoo: ZooLeft
  readonly isle?: Isle | undefined
  readonly log?: IsleLog | undefined
  /** `encodeSave`'s text of the night it was left in the middle of; `log` is then the island at its cut. */
  readonly night?: string | undefined
  readonly keep?: IsleKeeper | undefined
  /** The tower was spoken of in the zoo. */
  readonly towerTold?: boolean
}

/** An island as it was kept, or null where this build's rules are others. */
export function isleLeft(text: string): IsleLog | null {
  const opened = decodeIsle(text)
  return opened.ok ? opened.log : null
}

export function playIsleDay(stage: Stage, start: IsleDayStart): void {
  registerAssets(heartAssets)
  const { keep } = start
  const textOf = (log: IsleLog): string => encodeIsle(log, Date.now())
  let game: AreasHooks | null = null
  const play = (from: Pick<IsleDayStart, 'zoo' | 'isle' | 'log'>): void => {
    game = openAreas(stage, { seed: start.seed, headless: start.headless, ...from, ...(keep ? { onLog: (log) => keep.island(textOf(log)) } : {}), towerTold: start.towerTold, onCut: toNight })
    window.__areas = game
  }
  const toNight = (r: IsleRun, log: IsleLog): void => {
    if (!start.headless) void Promise.resolve(stage.renderer.domElement.requestPointerLock()).catch(() => {})
    // R339: across the island, or the landing alone.
    const far = journeyOn() ? cutJourney(r.isle) : null
    const { act, park } = far === null ? cutArea(r.isle, chairIn(r.isle))! : { act: far.act, park: far.built }
    // The glass of the control screen is black by now.
    const laid = layOneNight(act, park, far === null ? undefined : layingOf(r.isle, far.act.journey!))
    whileItIsLaid(laid, (night) => playTheNight(log, night, () => park, !start.headless), true)
    game?.dispose()
    game = null
    window.__areas = undefined
  }
  /** The night cut from the island as `log` leaves it, new or as it was left, on the area's `park`, and the morning after it. */
  const playTheNight = (log: IsleLog, night: BreachAct, park: () => FbPark, byClick: boolean): void => {
    const isle = textOf(log)
    let after: IsleLog | null = null
    const app = playNight(stage, night, {
      headless: start.headless,
      byClick,
      ...(night.journey === undefined ? {} : { legs: legsOf(replayIsle(log).isle) }),
      saving: keep && keptBy((act) => keep.night(isle, encodeSave(act, Date.now())), keep.works),
      morning: {
        ended(level, card, journey) {
          const [first, ...others] = journey === undefined ? [] : morningsOf(replayIsle(log).isle, journey, card)
          const over: IsleEntry = { tick: log.tick, kind: 'morning', ...(first === undefined ? { report: nightReportOf(park(), level, card) } : { report: first.report, others }) }
          after = { ...log, entries: [...log.entries, over] }
          keep?.island(textOf(after))
          return []
        },
        go() {
          app.dispose()
          window.__dino = undefined
          if (after) play({ zoo: start.zoo, log: after })
        },
      },
    })
  }
  const { log, night } = start
  if (!log || night === undefined) return play(start)
  // One this build cannot open is lost with its rules: the evening it was cut from is played again, and cuts to a new one.
  const parkOf = (): FbPark => {
    const { isle } = replayIsle(log)
    return cutArea(isle, chairIn(isle))!.park
  }
  whileItIsLaid(layNightLeft(night), (left) => (left ? playTheNight(log, left, parkOf, false) : play(start)), true)
}
