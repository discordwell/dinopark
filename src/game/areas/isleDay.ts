/**
 * The island's days with the night in them (R274): the island on its clock, the big one when it comes, the night on the
 * area where the player's chair is, and the morning after on the same island. Every way onto the island opens it here: the game
 * itself (running/runDay.ts), and the test page's `?areas=1` (startAreas.ts).
 */
import type { BreachAct } from '../../contract/game.ts'
import { chairIn } from '../../core/areas/bigOne.ts'
import { cutArea } from '../../core/areas/night.ts'
import { enterIsle, type IsleRun } from '../../core/areas/run.ts'
import { encodeIsle, openIsle, type IsleAsLeft } from '../../core/keep/isleKeep.ts'
import type { Isle, ZooLeft } from '../../core/areas/state.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import { encodeNight, journeyIn } from '../../core/keep/nightKeep.ts'
import { heartAssets } from '../../assets/looks/brochure/areas/nightHeart.ts'
import { registerAssets } from '../../assets/registry.ts'
import type { Stage } from '../../gfx/stage.ts'
import { cutJourney, journeyOn, keptBy, layLegLeft, layNextLeg, layNightLeft, layOneNight, legsOf, morningsOf, nightReportOf, playNight, whileItIsLaid } from '../app/nightPage.ts'
import type { Photo, Says } from '../app/gameSave.ts'
import { hasNowBeen } from '../front/settings.ts'
import { SAYS_ISLE, SAYS_NIGHT } from './areasWords.ts'
import { openAreas, type AreasHooks } from './areasGame.ts'

declare global {
  interface Window { __areas?: AreasHooks }
}

/** Where the island is kept while it is played, and the night on it: both as text (gameSave.ts `Stands`). */
export interface IsleKeeper {
  readonly works: () => boolean
  readonly island: (isle: string, says: Says) => void
  readonly night: (isle: string, night: string, says: Says) => void
  /** What it looks like, each morning. */
  readonly picture?: (photo: Photo) => void
}

export interface IsleDayStart {
  readonly seed: number
  readonly headless: boolean
  /** The zoo it is landed with, or the island it goes on from. */
  readonly zoo: ZooLeft
  readonly isle?: Isle | undefined
  readonly left?: IsleAsLeft | undefined
  /** `encodeNight`'s text of the night it was left in the middle of; `left` is then the island at its cut. */
  readonly night?: string | undefined
  readonly keep?: IsleKeeper | undefined
  /** The tower was spoken of in the zoo. */
  readonly towerTold?: boolean
}

export { openIsle }

export function playIsleDay(stage: Stage, start: IsleDayStart): void {
  registerAssets(heartAssets)
  const { keep } = start
  const textOf = (isle: IsleAsLeft): string => encodeIsle(isle, Date.now())
  let game: AreasHooks | null = null
  const play = (from: Pick<IsleDayStart, 'zoo' | 'isle' | 'left'>): void => {
    game = openAreas(stage, { seed: start.seed, headless: start.headless, ...from, ...(keep ? { onKeep: (isle) => keep.island(textOf(isle), SAYS_ISLE(isle.run)), onPicture: keep.picture } : {}), towerTold: start.towerTold, onCut: toNight })
    window.__areas = game
  }
  const toNight = (r: IsleRun): void => {
    if (!start.headless) void Promise.resolve(stage.renderer.domElement.requestPointerLock()).catch(() => {})
    // R339: across the island, or the landing alone.
    const far = journeyOn() ? cutJourney(r.isle) : null
    const { act, park } = far === null ? cutArea(r.isle, chairIn(r.isle))! : { act: far.act, park: far.built }
    // The glass of the control screen is black by now.
    whileItIsLaid(far === null ? layOneNight(act, park) : layNextLeg(r.isle, far.act.journey!), (night) => playTheNight(r, night, park, !start.headless), true)
    game?.dispose()
    game = null
    window.__areas = undefined
  }
  /** The night cut from the island `r`, new or as it was left, on the area's `park`, and the morning after it. */
  const playTheNight = (r: IsleRun, night: BreachAct, park: FbPark, byClick: boolean): Promise<void> => {
    const isle = textOf({ run: r }), says = SAYS_NIGHT(r)
    let after: IsleAsLeft | null = null
    const app = playNight(stage, night, {
      headless: start.headless,
      byClick,
      ...(night.journey === undefined ? {} : { legs: legsOf(r.isle) }),
      saving: keep && keptBy((act) => keep.night(isle, encodeNight(act, Date.now()), says), keep.works),
      morning: {
        ended(level, card, journey) {
          // R339: of every area the night went through.
          const [first, ...others] = journey === undefined ? [] : morningsOf(r.isle, journey, card)
          const report = first?.report ?? nightReportOf(park, level, card)
          enterIsle(r, { tick: r.tick, kind: 'morning', report, ...(others.length === 0 ? {} : { others }) })
          if (!start.headless) hasNowBeen('through')
          after = { run: r, night: report }
          keep?.island(textOf(after), SAYS_ISLE(r))
          return []
        },
        go() {
          app.dispose()
          window.__dino = undefined
          if (after) play({ zoo: start.zoo, left: after })
        },
      },
    })
    return app.settled
  }
  const { left, night } = start
  if (!left || night === undefined) return play(start)
  // One this build can make nothing of is lost: the evening it was cut from is played again, and cuts to a new one.
  const { isle } = left.run, { act, park } = cutArea(isle, chairIn(isle))!
  // A night kept from before there was a journey (R339) is on the landing alone, and is played there to its end.
  const journey = journeyIn(night, isle)
  whileItIsLaid(journey === null ? layNightLeft(night, act, park) : layLegLeft(night, isle, journey), (laid) => (laid ? playTheNight(left.run, laid, park, false) : play(start)), true)
}
