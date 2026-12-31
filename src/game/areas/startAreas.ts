/**
 * What `?areas=1` opens: the zoo a scripted player leaves at the end of its third round, landed on the island
 * (core/areas/zoo.ts landingZoo), as a player who moved at the lease would land, or the island saved in this
 * browser. `&seed=N` picks the zoo and the island, and opens it new. Main.ts loads this for that address only; the way
 * through the zoo is the game's own (running/runDay.ts), and both go on in isleDay.ts.
 */
import type { Stage } from '../../gfx/stage.ts'
import type { Keepsake } from '../app/gameSave.ts'
import { offerRun } from '../app/continue.ts'
import { islandKept } from '../app/gameSave.ts'
import { cutJourney, journeyOn, layingOf, layOneNight, legsOf, playNight, whileItIsLaid } from '../app/nightPage.ts'
import { onToLeg } from '../../core/journey/legs.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { DAY_TICKS, months } from '../../core/running/clock.ts'
import { heartAssets } from '../../assets/looks/brochure/areas/nightHeart.ts'
import { registerAssets } from '../../assets/registry.ts'
import { landIsle } from '../../core/areas/acts.ts'
import { cutArea } from '../../core/areas/night.ts'
import { playIsle } from '../../core/areas/play.ts'
import { encodeIsle, openIsle, type IsleOpened } from '../../core/keep/isleKeep.ts'
import { firstOf, type Isle } from '../../core/areas/state.ts'
import { atTheDoor } from '../../core/testing/cut.ts'
import { TUNNELS } from '../../core/data/frontBack.ts'
import { manyOfAKind } from '../../core/testing/manyOfAKind.ts'
import { wellBred } from '../../core/testing/wellBred.ts'
import { wokenAfter } from '../../core/testing/wokenAfter.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { kindOf, type HeartId } from '../../core/data/areas.ts'
import { isKind } from '../../core/squares/zones.ts'
import type { Breeds } from '../../core/areas/breeders.ts'
import type { IslePlayer } from '../../core/areas/players.ts'
import { eggsForHim } from '../../core/areas/hatchery.ts'
import { TOWN_KEEPS } from '../../core/view/broughtWords.ts'
import { WHERE_ISLE } from './areasWords.ts'
import { playIsleDay, type IsleKeeper } from './isleDay.ts'

/** The island is kept in the browser as it is played, apart from every other save. */
export const AREAS_KEY = 'dinopark.areas'

/** Keeps the island there; a night on it comes back as the evening it was cut from. The first refusal of the browser's is told once. */
function keeper(tellNoSave: () => void): IsleKeeper {
  let works = true
  const island = (text: string): void => {
    if (!works) return
    try { window.localStorage.setItem(AREAS_KEY, text) } catch { works = false; tellNoSave() }
  }
  return { works: () => works, island, night: island }
}
const opened = (text: string | null): IsleOpened | null => (text === null ? null : openIsle(text))
function isleKept(): IsleOpened | null {
  try { return opened(window.localStorage.getItem(AREAS_KEY)) } catch { return null }
}

/** A photograph for whoever looks at where one hangs. */
function drawnPhoto(): Keepsake {
  const c = Object.assign(document.createElement('canvas'), { width: 480, height: 300 }), g = c.getContext('2d')!
  for (const [ink, x, y, w, h] of [['#e98a5b', 0, 0, 480, 170], ['#5d7f4a', 0, 170, 480, 130], ['#f6e3b4', 0, 205, 480, 34], ['#123849', 90, 120, 70, 60], ['#7a3f8c', 220, 110, 110, 60], ['#ffd76a', 380, 40, 46, 46]] as const) { g.fillStyle = ink; g.fillRect(x, y, w, h) }
  return { url: c.toDataURL('image/jpeg', 0.8), says: 'Our last evening with the town: 2,521 people, and Max.' }
}

export interface AreasPage {
  readonly headless: boolean
  readonly save: boolean
  readonly tellNoSave: () => void
}

/** Every fence strong, nobody restless, the great one far off, and a storm half a month away. */
function stormy(isle: Isle): Isle {
  const areas = isle.areas.map((a) => ({ ...a, site: { ...a.site, pens: a.site.pens.map((p) => ({ ...p, fence: 'electric' as const })) } })), at = areas.find((a) => kindOf(a.id) === 'stables' && a.site.pens.length) ?? areas[0]!, tick = isle.day * DAY_TICKS
  return { ...isle, areas, unrest: [], outs: 1, lastOver: 0, big: null, storms: { n: 0, since: 0, now: { area: at.id, pen: at.site.pens[0]!.id, on: tick + months(0.5), told: tick } } }
}

export async function startAreas(stage: Stage, params: URLSearchParams, page: AreasPage): Promise<void> {
  const seed = Number(params.get('seed') ?? 1)
  // `&kept=1`: the one that is kept here goes on as it is, with no question; where there is none, the one asked for is kept as it opens. For a tool that asks the same island twice: its months are played once (tools/areas/twoRules/harness.ts).
  const again = params.get('kept') === '1' ? isleKept() : null
  if (again) return playIsleDay(stage, { seed: again.run.isle.seed, headless: page.headless, zoo: { cashM: 0, crates: [] }, left: again })
  // `&days=N` opens on the island a scripted player has built in N days, and `&cut=stables` (the first of his) or `&cut=stables1@1,1` on the night of an area as it
  // stands: looks at what comes later, saved nowhere. `&big=1` has the big one come that evening, and nothing before it.
  // `&coasters=good`: the zoo left had a scripted player's coaster, whose drawing came along.
  const days = Number(params.get('days') ?? 0), asked = params.get('cut')
  // `&cash=123`: with so many millions in hand at the landing, whatever that zoo brought.
  const left = landingZoo(seed, undefined, params.get('coasters') === 'good' ? 'good' : undefined), cash = params.get('cash')
  const zoo = cash === null ? left : { ...left, cashM: Number(cash), councilM: 0 }
  const keepers = TUNNELS.offered ? 'tunnel' as const : 'back' as const
  // `&many=1`: with a second stables and three zoos from the first day (core/testing/manyOfAKind.ts).
  let built: Isle | undefined = params.get('many') === '1' ? manyOfAKind(seed, days, keepers) : days > 0 ? playIsle(seed, zoo, (params.get('player') ?? 'squares') as IslePlayer, days, { keepers, breeds: (params.get('breeds') ?? 'none') as Breeds }).isle : undefined
  if (built) built = eggsForHim(built)
  if (built && params.get('big') === '1') built = { ...built, big: { on: built.day + 1, came: null }, lastOver: built.day * DAY_TICKS }
  // `&storm=1`: with strong fences round everybody, and a storm told over the stables (else the landing) as the page opens.
  if (built && params.get('storm') === '1') built = stormy(built)
  // `&bred=1`: its animals bred with care, to look at (core/testing/wellBred.ts).
  if (built && params.get('bred') === '1') built = wellBred(built)
  if (asked !== null) {
    registerAssets(heartAssets)
    // With no seed and no days it is the player's own, of the game in this browser, or else the one last played here: the night on what you built.
    const kept = params.get('seed') === null ? opened(islandKept()) ?? isleKept() : null
    const now = built ?? kept?.run.isle ?? landIsle(seed, zoo), cut = isKind(asked) ? firstOf(now, asked)?.id ?? 'landing' : (asked as HeartId)
    // `&journey=1`: the night across the island from its first area on (R339), whichever `cut` names.
    const isle = now, far = journeyOn(params) ? cutJourney(isle) : null
    if (far) {
      const { act, built: park } = far, { journey } = act
      // `&leg=N`: the first N legs taken as walked, by the first arm of each road: 1 is the road out of the landing, 2 the area after it.
      const legs = Number(params.get('leg') ?? 0)
      const laid = layOneNight(params.get('attack') === 'door' || legs > 0 ? atTheDoor(act) : act, park, layingOf(isle, journey!)).then((night) => (legs === 0 ? night : onToLeg(isle, night, legs)))
      return whileItIsLaid(laid, (night, due) => playNight(stage, night, { headless: page.headless, byClick: false, legs: legsOf(isle), due }).settled, true, page.headless ? 0 : undefined)
    }
    const night = cutArea(now, cut)
    if (night) {
      // R260: the one night a player sneaks through, its heart's houses standing on the pieces of the day (R279).
      return whileItIsLaid(layOneNight(params.get('attack') === 'door' ? atTheDoor(night.act) : night.act, night.park), (laid, due) => playNight(stage, laid, { headless: page.headless, byClick: false, due }).settled, true, page.headless ? 0 : undefined)
    }
  }
  // `&morning=Reyes,Dana`: the morning after its big night, with these come home (`&morning=nobody`).
  const men = params.get('morning')
  // `&photo=1`: with a photograph of the zoo's last evening, a drawn one, to look at where it hangs (D295). `&town=1`: the same comes with the post, as the town's picture of the zoo he left (R420).
  const fromTown = params.get('town') === '1' ? { fromTown: { ...drawnPhoto(), says: TOWN_KEEPS } } : {}
  if (built && men !== null) return playIsleDay(stage, { seed, headless: page.headless, zoo, ...fromTown, ...(params.get('photo') === '1' ? { keepsake: drawnPhoto() } : {}), left: wokenAfter(built, men.split(',').filter((n) => ROSTER.includes(n))) })
  const own = page.save && !built
  const found = own && params.get('seed') === null ? isleKept() : null
  const goOn = found && (await offerRun(WHERE_ISLE(found.run), found.savedAt, Date.now(), () => window.localStorage.removeItem(AREAS_KEY)))
  playIsleDay(stage, { seed: goOn ? found.run.isle.seed : seed, headless: page.headless, zoo, ...fromTown, ...(goOn ? { left: found } : { isle: built }), ...(own ? { keep: keeper(page.tellNoSave) } : {}) })
  if (params.get('kept') === '1' && window.__areas) window.localStorage.setItem(AREAS_KEY, encodeIsle({ run: window.__areas.run() }, 0))
}
