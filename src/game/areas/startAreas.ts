/**
 * What `?areas=1` opens: the zoo a scripted player leaves at the end of its third round, landed on the island
 * (core/areas/zoo.ts landingZoo), as a player who moved at the lease would land, or the island saved in this
 * browser. `&seed=N` picks the zoo and the island, and opens it new. Main.ts loads this for that address only; the way
 * through the zoo is `?day=run` (running/runDay.ts), and both go on in isleDay.ts.
 */
import type { Stage } from '../../gfx/stage.ts'
import { firstBuilderScreen } from '../app/continue.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { DAY_TICKS } from '../../core/running/clock.ts'
import { heartAssets } from '../../assets/looks/brochure/areas/nightHeart.ts'
import { registerAssets } from '../../assets/registry.ts'
import type { BreachAct } from '../../contract/game.ts'
import { landIsle } from '../../core/areas/acts.ts'
import { areaNight, cutArea } from '../../core/areas/night.ts'
import { playIsle } from '../../core/areas/play.ts'
import { decodeIsle, encodeIsle } from '../../core/areas/save.ts'
import { newArea } from '../../core/areas/site.ts'
import { areaOf, type Isle } from '../../core/areas/state.ts'
import { replayIsle, type IsleLog } from '../../core/areas/run.ts'
import { withWay } from '../../core/breach/mapNight.ts'
import { withOneNight } from '../../core/breach/oneNight.ts'
import { atTheDoor } from '../../core/testing/cut.ts'
import { wellBred } from '../../core/testing/wellBred.ts'
import { OURS, type HeartId } from '../../core/data/areas.ts'
import type { Breeds } from '../../core/areas/breeders.ts'
import type { IslePlayer } from '../../core/areas/players.ts'
import { WHERE_ISLE } from './areasWords.ts'
import { playIsleDay } from './isleDay.ts'

/** The island is kept in the browser as it is played, apart from every other save. */
export const AREAS_KEY = 'dinopark.areas'

/** Keeps the island's log under `key`; the first refusal of the browser's is told once. */
export function isleKeeper(key: string, tellNoSave: () => void): (log: IsleLog) => void {
  let works = true
  return (log) => {
    if (!works) return
    try { window.localStorage.setItem(key, encodeIsle(log, Date.now())) } catch { works = false; tellNoSave() }
  }
}
export function isleKept(key: string): { readonly log: IsleLog; readonly savedAt: number } | null {
  try {
    const text = window.localStorage.getItem(key), opened = text === null ? null : decodeIsle(text)
    return opened?.ok ? opened : null
  } catch { return null }
}

export interface AreasPage {
  readonly headless: boolean
  readonly save: boolean
  readonly tellNoSave: () => void
  readonly playNight: (act: BreachAct) => void
}

export async function startAreas(stage: Stage, params: URLSearchParams, page: AreasPage): Promise<void> {
  const seed = Number(params.get('seed') ?? 1)
  // `&days=N` opens on the island a scripted player has built in N days, and `&cut=stables` on the night of an area as it
  // stands: looks at what comes later, saved nowhere. `&big=1` has the big one come that evening, and nothing before it.
  const days = Number(params.get('days') ?? 0), cut = params.get('cut') as HeartId | null
  let built: Isle | undefined = days > 0 ? playIsle(seed, landingZoo(seed), (params.get('player') ?? 'sensible') as IslePlayer, days, { breeds: (params.get('breeds') ?? 'none') as Breeds }).isle : undefined
  if (built && params.get('big') === '1') built = { ...built, big: { on: built.day + 1, came: null }, lastOver: built.day * DAY_TICKS }
  // `&bred=1`: its animals bred with care, to look at (core/testing/wellBred.ts).
  if (built && params.get('bred') === '1') built = wellBred(built)
  if (cut !== null) {
    registerAssets(heartAssets)
    // With no seed and no days it is the island last played in this browser: the night on what you built.
    const kept = params.get('seed') === null ? isleKept(AREAS_KEY) : null
    let now = built ?? (kept ? replayIsle(kept.log).isle : undefined) ?? landIsle(seed, landingZoo(seed))
    if (OURS.includes(cut) && !areaOf(now, cut)) now = { ...now, areas: [...now.areas, newArea(seed, cut, 0)] }
    const night = cutArea(now, cut)
    if (night) {
      const act = params.get('attack') === 'door' ? atTheDoor(night.act) : night.act
      // R260: `&night=one` with it, the one night a player sneaks through.
      return page.playNight(params.get('way') !== 'map' ? act : params.get('night') === 'one' ? withOneNight(act, { built: areaNight(now, cut)?.park }) : withWay(act, 'map'))
    }
  }
  const own = page.save && !built
  const found = own && params.get('seed') === null ? isleKept(AREAS_KEY) : null
  const goOn = found && (await firstBuilderScreen(WHERE_ISLE(found.log), found.savedAt, Date.now(), () => window.localStorage.removeItem(AREAS_KEY)))
  playIsleDay(stage, { seed: goOn ? found.log.began.seed : seed, headless: page.headless, zoo: landingZoo(seed), ...(goOn ? { log: found.log } : { isle: built }), ...(own ? { onLog: isleKeeper(AREAS_KEY, page.tellNoSave) } : {}) })
}
