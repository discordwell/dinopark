/**
 * What `?areas=1` opens: the zoo a scripted player leaves at the end of its third round, landed on the island
 * (island/islandStart.ts landingZoo), as a player who moved at the lease would land, or the island saved in this
 * browser. `&seed=N` picks the zoo and the island, and opens it new. Main.ts loads this for that address only.
 */
import type { Stage } from '../../gfx/stage.ts'
import { firstBuilderScreen } from '../app/continue.ts'
import { landingZoo } from '../island/islandStart.ts'
import { heartAssets } from '../../assets/looks/brochure/areas/nightHeart.ts'
import { registerAssets } from '../../assets/registry.ts'
import type { BreachAct } from '../../contract/game.ts'
import { landIsle } from '../../core/areas/acts.ts'
import { areaNight, cutArea } from '../../core/areas/night.ts'
import { playIsle } from '../../core/areas/play.ts'
import { monthOf } from '../../core/areas/month.ts'
import { decodeIsle, encodeIsle } from '../../core/areas/save.ts'
import { newArea } from '../../core/areas/site.ts'
import { areaOf, type Isle } from '../../core/areas/state.ts'
import { withWay } from '../../core/breach/mapNight.ts'
import { withOneNight } from '../../core/breach/oneNight.ts'
import { withFace } from '../../core/breach/nightFace.ts'
import { atTheDoor } from '../../core/testing/cut.ts'
import { HEARTS, type HeartId } from '../../core/data/areas.ts'
import type { IslePlayer } from '../../core/areas/players.ts'
import { openAreas, type AreasHooks } from './areasGame.ts'

declare global {
  interface Window { __areas?: AreasHooks }
}

/** The island is kept in the browser as it is played, apart from every other save. */
export const AREAS_KEY = 'dinopark.areas'

function keeper(tellNoSave: () => void): (isle: Isle) => void {
  let works = true
  return (isle) => {
    if (!works) return
    try { window.localStorage.setItem(AREAS_KEY, encodeIsle(isle, Date.now())) } catch { works = false; tellNoSave() }
  }
}
function kept(): { readonly isle: Isle; readonly savedAt: number } | null {
  try {
    const text = window.localStorage.getItem(AREAS_KEY), opened = text === null ? null : decodeIsle(text)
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
  registerAssets(heartAssets)
  const seed = Number(params.get('seed') ?? 1)
  // `&months=N` opens on the island a scripted player has built in N months, and `&cut=stables` on the night of an area
  // as it stands: looks at what comes later, saved nowhere. Nothing on the island's screen leads to the night.
  const months = Number(params.get('months') ?? 0), cut = params.get('cut') as HeartId | null
  const built = months > 0 ? playIsle(seed, landingZoo(seed), (params.get('player') ?? 'sensible') as IslePlayer, months).isle : undefined
  if (cut !== null) {
    // With no seed and no months it is the island last played in this browser: the night on what you built.
    let now = built ?? (params.get('seed') === null ? kept()?.isle : undefined) ?? landIsle(seed, landingZoo(seed))
    if (HEARTS.includes(cut) && !areaOf(now, cut)) now = { ...now, areas: [...now.areas, newArea(seed, cut, 0)] }
    const night = cutArea(now, cut)
    if (night) {
      const act = params.get('attack') === 'door' ? atTheDoor(night.act) : night.act
      // R260: `&night=one` with it, the one night a player sneaks through, its heart's houses standing on the pieces of the day (R279).
      const laid = params.get('way') !== 'map' ? act : params.get('night') === 'one' ? withOneNight(act) : withWay(act, 'map')
      return page.playNight(params.get('face') === 'one' ? withFace(laid, areaNight(now, cut)?.park) : laid)
    }
  }
  const own = page.save && !built
  const found = own && params.get('seed') === null ? kept() : null
  const where = (i: Isle): string => `The island, month ${monthOf(i.day) + 1}, ${i.areas.length === 1 ? 'one area' : `${i.areas.length} areas`}`
  const goOn = found && (await firstBuilderScreen(where(found.isle), found.savedAt, Date.now(), () => window.localStorage.removeItem(AREAS_KEY)))
  window.__areas = openAreas(stage, { seed: goOn ? found.isle.seed : seed, headless: page.headless, zoo: landingZoo(seed), isle: goOn ? found.isle : built, ...(own ? { onChange: keeper(page.tellNoSave) } : {}) })
}
