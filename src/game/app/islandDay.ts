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
import type { Island, ZooAtTheMove } from '../../core/island/state.ts'
import { atTheMove, flowReplay, type FbRun, type Flow } from '../../core/view/fbFlow.ts'
import { whereBuilt } from '../../core/view/fbWords.ts'
import type { Stage } from '../../gfx/stage.ts'
import type { IslandHooks, IslandStart } from '../island/islandScreen.ts'
import type { App } from './hooks.ts'
import { ISLAND_KEY, ISLAND_NIGHT_KEY, openSaving, type Saving } from './saving.ts'
import { openMove, type MoveHooks } from '../move/moveScreen.ts'
import { ISLAND_CUT, MOVE_WORDS } from '../move/moveWords.ts'
import { firstBuilderScreen, firstScreen } from './continue.ts'
import { startFbGame, type FbGame } from './fbGame.ts'
import { openFbSaving, ZOO_KEY, type FbFound, type FbSaving } from './fbSaving.ts'
import { fromSixRounds } from './fromSixRounds.ts'

export interface IslandDayStart {
  readonly seed: number
  readonly headless: boolean
  /** The plain page saves; a scripted page (`?headless=1`) does not. */
  readonly save: boolean
  /** Said once when the browser will not keep a save. */
  readonly tellNoSave: () => void
  /** The island has replaced rounds 4 to 6 (07 step 10's switch, the plain address): a six rounds' save it reads is moved, not copied. */
  readonly takesTheSixRounds: boolean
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

/** The island the save holds and when, when it opens under these rules; null with none (or one refused: the move again). */
function savedIsland(): { readonly island: Island; readonly savedAt: number } | null {
  try {
    const text = window.localStorage.getItem(ISLAND_KEY)
    const opened = text === null ? null : decodeIsland(text)
    return opened?.ok ? opened : null
  } catch {
    return null
  }
}

declare global {
  interface Window {
    __dino?: App['hooks']
    __move?: MoveHooks
    __island?: IslandHooks
    /** Checks only (tools/first-half-check.ts): ends the night over the island as the test door's N ends a night (endNight). */
    __islandNight?: { end(): Promise<void> }
  }
}

/** How the night over an island is played, and where its morning goes. */
interface NightOver {
  readonly headless: boolean
  /** The night's own save (ISLAND_NIGHT_KEY), or none (the island's test page, a scripted page). */
  readonly saving: Saving | null
  /** Saves the island (the cut, then its morning), or none. */
  readonly keep: ((island: Island) => void) | null
  /** The island the night leaves, on its morning. */
  readonly toMorning: (island: Island) => void
}

/**
 * The cut on the island: the night over it (islandNightOf.ts, with its stand-ins), saved apart from the island
 * (ISLAND_NIGHT_KEY) so a reload in the night opens the night; its ending card's button opens the island's morning.
 * A fresh cut passes to the night with no card and no line (R185), as the zoo's breach does (main.ts toNight): a cut by
 * a click (the Ice Age's last part staked, or Next month into the bell) holds the mouse while that click's gesture lasts,
 * asked before the night is made; a cut by the clock opens the night on its "click the view" sign. With
 * `ISLAND_CUT.card` the card over the island's last frame comes first, and its button is the click. A night the save
 * already began opens as it stood: the Continue card has said it is the night.
 */
async function playIslandNight(stage: Stage, island: Island, over: NightOver): Promise<void> {
  over.keep?.(island)
  /** The mouse held for the night, in a click's gesture: the night's first look then needs no other click. */
  const hold = (): true => {
    if (!over.headless) void Promise.resolve(stage.renderer.domElement.requestPointerLock()).catch(() => {})
    return true
  }
  const resumed = over.saving?.found?.ok === true && over.saving.found.game.act === 'breach'
  let held = !resumed && !ISLAND_CUT.card && navigator.userActivation?.isActive === true && hold()
  const [{ islandCutNight, islandMorningOf }, { createApp }, { nightCard }] = await Promise.all([import('./islandNightOf.ts'), import('./hooks.ts'), import('./morningCard.ts')])
  const { night, act } = islandCutNight(island)
  const found = over.saving?.found
  const begin = found?.ok && found.game.act === 'breach' && found.game.seed === act.seed ? found.game : act
  if (begin === act && ISLAND_CUT.card) await nightCard(island, () => void (held = hold()))
  window.__island?.dispose()
  window.__island = undefined
  let morning: Island | null = null
  const app = createApp(stage, {
    headless: over.headless,
    start: begin,
    saving: over.saving ?? undefined,
    cutByClick: held,
    morning: {
      ended(level, card) {
        const after = islandMorningOf(island, night, level, card)
        morning = after.island
        // The morning is saved as the night ends, so a reload on its card opens the morning, not the night again.
        over.keep?.(after.island)
        over.saving?.clear()
        return after.lost
      },
      go() {
        if (!morning) return
        app.dispose()
        window.__dino = undefined
        window.__islandNight = undefined
        over.toMorning(morning)
      },
    },
  })
  window.__dino = app.hooks
  window.__islandNight = {
    async end() {
      const game = app.hooks.state().game
      if (game.act !== 'breach') return
      const { endNight } = await import('./testDoor.ts')
      app.replace(endNight(game, night.park))
    },
  }
  app.hooks.step(0)
  app.hooks.ready = true
}

/**
 * A run the six rounds saved (fbSaving's own key), when the island day holds none of its own (round twenty-four, step
 * 3; fromSixRounds.ts): written under the island day's key and offered as the island day's own run; one from rounds 4
 * to 6 with the zoo it lands at the lease, which opens on the island's landing (its line said, as after the move). The
 * six rounds' save is taken off only once the island has replaced them (`take`, the plain address); the test page
 * reads it and leaves it to the six rounds.
 */
function fromTheSixRounds(saving: FbSaving, take: boolean): { readonly found: FbFound; readonly lease: ZooAtTheMove | null } | null {
  const six = openFbSaving(() => {})
  if (!six.found?.ok) return null
  const moved = fromSixRounds(six.found.run)
  if (!moved) return null
  saving.save(moved.run)
  if (take) six.clear()
  return { found: { ok: true, run: moved.run, savedAt: six.found.savedAt }, lease: moved.at === 'lease' ? moved.zoo : null }
}

/** Where a run on the island stands, for the Continue card: the island by its month, the night, or the morning after. */
function whereOnIsland(island: Island): string {
  if (island.cut && !island.morning) return MOVE_WORDS.whereNight
  return onItsMorning(island) ? MOVE_WORDS.whereMorning(island.month) : MOVE_WORDS.whereIsland(island.month)
}

/** The morning after stands on the island until its first month ends (core's islandMorningAfter keeps the cut's month). */
const onItsMorning = (island: Island): boolean => island.morning !== null && island.cut !== null && island.month === island.cut.month

/**
 * The island's screen on `island`: a new one's landing, one the save holds, or the morning the night left, which opens
 * on the morning's card (round twenty-four, step 1). The island's cut goes to the night over it.
 */
async function openIslandOn(stage: Stage, start: { readonly seed: number; readonly island: Island; readonly headless: boolean; readonly keep: ((island: Island) => void) | null; readonly onCut: (island: Island) => void }): Promise<void> {
  const [{ openIsland }, { islandView }, { morningCard }] = await Promise.all([import('../island/islandScreen.ts'), import('../../core/island/view.ts'), import('./morningCard.ts')])
  const { island } = start
  // openIsland reads `zoo` only when it is not given an island: the island's own crates and lease stand in for it.
  const zoo = { cashM: island.cashM, crates: island.crates, ...island.lease }
  const opened: IslandStart = { seed: start.seed, zoo, island, onSave: start.keep ?? undefined, onCut: start.onCut, ...(island.morning ? { morning: islandView(island).morning } : {}) }
  window.__island = openIsland(stage, opened, start.headless)
  if (onItsMorning(island)) await morningCard(island)
}

/**
 * The island's own test page (`?island=1&seed=N`, main.ts) at its cut: the same night and morning as the island day's,
 * saved nowhere (round twenty-four, step 1), and the island on after it.
 */
export function islandAloneAtItsCut(stage: Stage, island: Island, headless: boolean): Promise<void> {
  const toNight = (cut: Island): Promise<void> =>
    playIslandNight(stage, cut, { headless, saving: null, keep: null, toMorning: (morning) => void openIslandOn(stage, { seed: cut.seed, island: morning, headless, keep: null, onCut: (i) => void toNight(i) }) })
  return toNight(island)
}

export async function playIslandDay(stage: Stage, start: IslandDayStart): Promise<void> {
  const saving = start.save ? openFbSaving(start.tellNoSave, ZOO_KEY) : null
  const keep = saving?.works ? islandKeeper(start.tellNoSave) : null
  const nightSaving = start.save ? openSaving(start.tellNoSave, ISLAND_NIGHT_KEY) : null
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
  /** A six rounds' run at the lease (fromTheSixRounds): the island's landing with its zoo, saved as it lands. */
  const toLease = async (seed: number, zoo: ZooAtTheMove): Promise<void> => {
    const { openIsland } = await import('../island/islandScreen.ts')
    window.__island = openIsland(stage, { seed, zoo, onSave: keep ?? undefined, onCut: (cut) => void toNight(cut) }, start.headless)
    keep?.(window.__island.state())
  }
  /** The island on the page: one the save holds, or the island the night has just left, on its morning. */
  const toSavedIsland = (seed: number, island: Island): Promise<void> =>
    island.cut && !island.morning ? toNight(island) : openIslandOn(stage, { seed, island, headless: start.headless, keep, onCut: (cut) => void toNight(cut) })
  /** The cut on the island: the night over it, and its morning on the island again. */
  const toNight = (island: Island): Promise<void> =>
    playIslandNight(stage, island, { headless: start.headless, saving: nightSaving, keep, toMorning: (morning) => void toSavedIsland(island.seed, morning) })

  const six = saving && !saving.found ? fromTheSixRounds(saving, start.takesTheSixRounds) : null
  const found = saving?.found ?? six?.found ?? null
  let run: FbRun | undefined
  if (found && !found.ok) await firstScreen({ ok: false, reason: 'otherRules' }, Date.now(), () => {})
  else if (found?.ok) {
    const at = flowReplay(found.run)
    const held = atTheMove(at) ? savedIsland() : null
    const where = !atTheMove(at) ? whereBuilt(at) : held ? whereOnIsland(held.island) : six?.lease ? MOVE_WORDS.whereIsland(0) : MOVE_WORDS.whereMove(at.park.pens.length)
    // Hand play, round twenty-four: in the night the card said "Saved 41 minutes ago", the zoo's last save at the move.
    // The run was last saved by whichever of the zoo, the island and the night wrote last.
    const night = held && nightSaving?.found?.ok ? nightSaving.found.savedAt : 0
    if (await firstBuilderScreen(where, Math.max(found.savedAt, held?.savedAt ?? 0, night), Date.now(), () => saving?.clear())) run = found.run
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
    const held = savedIsland()
    if (held) return toSavedIsland(run.seed, held.island)
    if (six?.lease) return toLease(run.seed, six.lease)
    return toMove(flowReplay(run))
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
