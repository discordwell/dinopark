/**
 * The zoo, the move, the island (07 step 10, "the day after"): the game from its first screen with rounds 1 to 3 as
 * live, then the move where the licence's round would begin, then the island's first screen, on one page with no
 * reload. main.ts loads this only with its switch on (today the test page's `?day=island`); nothing of it is on the
 * plain address until step 10 flips that switch.
 *
 * Saved apart from the six rounds' run (fbSaving's ZOO_KEY): the zoo's run, replayed on a reload; a run that stands at
 * the move opens on the move again. The island is saved beside it (ISLAND_KEY, core's encodeIsland) as it lands and
 * whenever the island's screen saves (IslandStart.onSave), and a reload opens the island the save holds (round
 * twenty-two; IslandStart.island).
 */
import { decodeIsland, encodeIsland } from '../../core/island/save.ts'
import type { Island } from '../../core/island/state.ts'
import { atTheMove, flowReplay, type FbRun, type Flow } from '../../core/view/fbFlow.ts'
import { whereBuilt } from '../../core/view/fbWords.ts'
import type { Stage } from '../../gfx/stage.ts'
import type { IslandHooks, IslandStart } from '../island/islandScreen.ts'
import type { IslandView } from '../../core/island/view.ts'
import type { App } from './hooks.ts'
import { ISLAND_KEY, ISLAND_NIGHT_KEY, openSaving } from './saving.ts'
import { openMove, type MoveHooks } from '../move/moveScreen.ts'
import { MOVE_WORDS } from '../move/moveWords.ts'
import { firstBuilderScreen, firstScreen } from './continue.ts'
import { startFbGame, type FbGame } from './fbGame.ts'
import { openFbSaving, ZOO_KEY } from './fbSaving.ts'

export interface IslandDayStart {
  readonly seed: number
  readonly headless: boolean
  /** The plain page saves; a scripted page (`?headless=1`) does not. */
  readonly save: boolean
  /** Said once when the browser will not keep a save. */
  readonly tellNoSave: () => void
}


/** Writes the island under ISLAND_KEY; false once the browser refuses (and says so once). */
function islandKeeper(tellNoSave: () => void): (island: Island) => void {
  let works = true
  return (island) => {
    if (!works) return
    try {
      window.localStorage.setItem(ISLAND_KEY, encodeIsland(island, Date.now()))
    } catch {
      works = false
      tellNoSave()
    }
  }
}

/** The island the save holds, when it opens under these rules; null with none (or one refused: the move again). */
function savedIsland(): Island | null {
  try {
    const text = window.localStorage.getItem(ISLAND_KEY)
    const opened = text === null ? null : decodeIsland(text)
    return opened?.ok ? opened.island : null
  } catch {
    return null
  }
}

/**
 * The island lane's two ends after the island's day (its round three, asks/builder.md 16:21Z, on lane/island 1e63b786):
 * called once at the rules' cut, and the morning the screen opens on. Not on main yet: passed through IslandStart's
 * type until they are; the screen ignores them until then. Round twenty-three: delete this type once IslandStart has both.
 */
type IslandStartPast = IslandStart & { readonly onCut?: (island: Island) => void; readonly morning?: IslandView['morning'] }

declare global {
  interface Window {
    __dino?: App['hooks']
    __move?: MoveHooks
    __island?: IslandHooks
  }
}

export async function playIslandDay(stage: Stage, start: IslandDayStart): Promise<void> {
  const saving = start.save ? openFbSaving(start.tellNoSave, ZOO_KEY) : null
  const keep = saving?.works ? islandKeeper(start.tellNoSave) : null
  const nightSaving = start.save ? openSaving(start.tellNoSave, ISLAND_NIGHT_KEY) : null
  /** The night on the page, saved as the page goes (as main.ts saves the six rounds' night). */
  let nightOn: App | null = null
  if (!start.headless) window.addEventListener('pagehide', () => nightOn && nightSaving?.save(nightOn.hooks.state().game))
  let game: FbGame | null = null
  if (!start.headless) {
    // A run that cannot be saved is lost on a reload, so the browser asks first once something is built.
    window.addEventListener('beforeunload', (e) => {
      if (game && saving && !saving.works && game.run().steps.some((s) => s.kind === 'act')) e.preventDefault()
    })
  }

  /** The move on the zoo as `flow` left it, and the island after it. */
  const toMove = (flow: Flow): void => {
    game?.dispose()
    game = null
    window.__fb = undefined
    window.__move = openMove(document.body, stage, {
      seed: flow.seed,
      zoo: flow.park,
      headless: start.headless,
      onSave: keep ?? undefined,
      onIsland: (island) => {
        window.__move = undefined
        window.__island = island
        // Saved as it lands: a reload before the first click opens the landing, not the move.
        keep?.(island.state())
      },
      onCut: (island) => void toNight(island),
    })
  }
  /**
   * The island on the page: a new one from the move, or one the save holds (its landing line not said again), or the
   * island the night has just left, on its morning (round twenty-three, step 3). Its cut (the Ice Age's part N or the
   * last letter's bell: IslandStart.onCut, the island lane's) goes to the night over it.
   */
  const toSavedIsland = async (seed: number, island: Island): Promise<void> => {
    if (island.cut && !island.morning) return toNight(island)
    const [{ openIsland }, { islandView }] = await Promise.all([import('../island/islandScreen.ts'), import('../../core/island/view.ts')])
    // openIsland reads `zoo` only when it is not given an island: the island's own crates and lease stand in for it.
    const zoo = { cashM: island.cashM, crates: island.crates, ...island.lease }
    const opened: IslandStartPast = { seed, zoo, island, onSave: keep ?? undefined, onCut: toNight, ...(island.morning ? { morning: islandView(island).morning } : {}) }
    window.__island = openIsland(stage, opened as IslandStart, start.headless)
  }
  /**
   * The cut on the island: the night over it (islandNightOf.ts, with its stand-ins), saved apart from the island
   * (ISLAND_NIGHT_KEY) so a reload in the night opens the night; its ending card's button opens the island's morning.
   */
  const toNight = async (island: Island): Promise<void> => {
    keep?.(island)
    window.__island?.dispose()
    window.__island = undefined
    const [{ islandCutNight, islandMorningOf }, { createApp }] = await Promise.all([import('./islandNightOf.ts'), import('./hooks.ts')])
    const { night, act } = islandCutNight(island)
    const found = nightSaving?.found
    const begin = found?.ok && found.game.act === 'breach' && found.game.seed === act.seed ? found.game : act
    let morning: Island | null = null
    const app = createApp(stage, {
      headless: start.headless,
      start: begin,
      saving: nightSaving ?? undefined,
      cutByClick: false,
      morning: {
        ended(level, card) {
          const after = islandMorningOf(island, night, level, card)
          morning = after.island
          // The morning is saved as the night ends, so a reload on its card opens the morning, not the night again.
          keep?.(after.island)
          nightSaving?.clear()
          return after.lost
        },
        go() {
          if (!morning) return
          app.dispose()
          nightOn = null
          window.__dino = undefined
          void toSavedIsland(island.seed, morning)
        },
      },
    })
    nightOn = app
    window.__dino = app.hooks
    app.hooks.step(0)
    app.hooks.ready = true
  }

  const found = saving?.found
  let run: FbRun | undefined
  if (found && !found.ok) await firstScreen({ ok: false, reason: 'otherRules' }, Date.now(), () => {})
  else if (found?.ok) {
    const at = flowReplay(found.run)
    const where = !atTheMove(at) ? whereBuilt(at) : savedIsland() ? MOVE_WORDS.whereIsland(savedIsland()!.month) : MOVE_WORDS.whereMove(at.park.pens.length)
    if (await firstBuilderScreen(where, found.savedAt, Date.now(), () => saving?.clear())) run = found.run
  }
  // A new run's zoo is not the one the saved island came from.
  if (!run && saving) {
    try {
      window.localStorage.removeItem(ISLAND_KEY)
      nightSaving?.clear()
    } catch {
      // The zoo's save already said it cannot keep one.
    }
  }
  if (run && atTheMove(flowReplay(run))) {
    const island = savedIsland()
    return island ? toSavedIsland(run.seed, island) : toMove(flowReplay(run))
  }
  const started = startFbGame(stage, run?.seed ?? start.seed, {
    run,
    headless: start.headless,
    onStep: (r) => saving?.save(r),
    onMove: toMove,
  })
  game = started
  window.__fb = started.hooks
  if (saving && !saving.works) start.tellNoSave()
}
