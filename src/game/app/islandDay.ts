/**
 * The zoo, the move, the island (07 step 10, "the day after"): the game from its first screen with rounds 1 to 3 as
 * live, then the move where the licence's round would begin, then the island's first screen, on one page with no
 * reload. main.ts loads this only with its switch on (today the test page's `?day=island`); nothing of it is on the
 * plain address until step 10 flips that switch.
 *
 * Saved apart from the six rounds' run (fbSaving's ZOO_KEY): the zoo's run, replayed on a reload; a run that stands at
 * the move opens on the move again. The island is saved beside it (ISLAND_KEY, core's encodeIsland) after every change
 * the screen shows; opening it on a reload waits for the island's screen to take a saved island (asks/island.md 12:59Z).
 */
import { encodeIsland } from '../../core/island/save.ts'
import type { Island } from '../../core/island/state.ts'
import { atTheMove, flowReplay, type FbRun, type Flow } from '../../core/view/fbFlow.ts'
import { whereBuilt } from '../../core/view/fbWords.ts'
import type { Stage } from '../../gfx/stage.ts'
import type { IslandHooks } from '../island/islandScreen.ts'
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

/** The island day's island, beside the zoo's run (fbSaving's ZOO_KEY). */
export const ISLAND_KEY = 'dinopark.island'

/** Writes the island under ISLAND_KEY each time the screen's island changes; false once the browser refuses. */
function keepIsland(island: IslandHooks, tellNoSave: () => void): void {
  let last: Island | null = null
  let works = true
  const look = (): void => {
    if (!works || !document.body.contains(document.querySelector('.il'))) return
    const now = island.state()
    if (now !== last) {
      last = now
      try {
        window.localStorage.setItem(ISLAND_KEY, encodeIsland(now, Date.now()))
      } catch {
        works = false
        tellNoSave()
        return
      }
    }
    requestAnimationFrame(look)
  }
  look()
}

declare global {
  interface Window {
    __move?: MoveHooks
    __island?: IslandHooks
  }
}

export async function playIslandDay(stage: Stage, start: IslandDayStart): Promise<void> {
  const saving = start.save ? openFbSaving(start.tellNoSave, ZOO_KEY) : null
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
      onIsland: (island) => {
        window.__move = undefined
        window.__island = island
        if (saving?.works) keepIsland(island, start.tellNoSave)
      },
    })
  }

  const found = saving?.found
  let run: FbRun | undefined
  if (found && !found.ok) await firstScreen({ ok: false, reason: 'otherRules' }, Date.now(), () => {})
  else if (found?.ok) {
    const at = flowReplay(found.run)
    const where = atTheMove(at) ? MOVE_WORDS.whereMove(at.park.pens.length) : whereBuilt(at)
    if (await firstBuilderScreen(where, found.savedAt, Date.now(), () => saving?.clear())) run = found.run
  }
  // A new run's zoo is not the one the saved island came from.
  if (!run && saving) {
    try {
      window.localStorage.removeItem(ISLAND_KEY)
    } catch {
      // The zoo's save already said it cannot keep one.
    }
  }
  if (run && atTheMove(flowReplay(run))) return toMove(flowReplay(run))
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
