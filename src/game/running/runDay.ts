/**
 * The running day on the page (`?day=run`, R245): the zoo from its first morning on one clock (runGame.ts), the year it
 * has to close on the same clock, then the move's last card and the island of areas on that clock too (src/game/move,
 * src/game/areas/isleDay.ts), with its night and its morning after. `&park=<name>` opens a test park in its round on the clock instead, with the six rounds' own cut, the
 * night on it and its morning after, back on the clock. main.ts loads this only behind the switch: nothing of it is on
 * the plain address (plainAddress.test.ts).
 *
 * Saved apart from every other run (KEY): the log, replayed on a reload, and the island it left for beside it.
 */
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { zooLeft } from '../../core/areas/zoo.ts'
import { withoutLines } from '../../core/frontback/line.ts'
import { nightOf, nightReportOf } from '../../core/frontback/night.ts'
import { isReferencePark, referencePark } from '../../core/testing/referenceParks.ts'
import type { Run } from '../../core/running/state.ts'
import { DAY_TICKS } from '../../core/running/clock.ts'
import { RUN_RULES_STAMP, replay, type RunLog, type RunStart } from '../../core/running/step.ts'
import { WHERE_RUN } from '../../core/view/runWords.ts'
import { WHERE_ISLE } from '../areas/areasWords.ts'
import type { Stage } from '../../gfx/stage.ts'
import { firstBuilderScreen, firstScreen } from '../app/continue.ts'
import { cutNight, whileItIsLaid } from '../app/cutNight.ts'
import type { CaseKind } from '../../core/control/state.ts'
import { createApp, type App } from '../app/hooks.ts'
import type { Builder } from '../../core/running/play.ts'
import { ORDER } from '../../core/control/cases.ts'
import { startRunGame, type RunGame, type RunHooks } from './runGame.ts'

const KEY = 'dinopark.running'
const ISLAND = 'dinopark.running.island'

export interface RunDayStart {
  readonly seed: number
  readonly headless: boolean
  readonly save: boolean
  readonly tellNoSave: () => void
  /** A test park's name (`&park=`), or null for the zoo. */
  readonly park: string | null
  /** `&escape=<kind>`: escapes of that kind alone, one after another; `none`: none at all (the test page). */
  readonly escape?: string | null
  /** `&played=<builder>&days=<n>`: the zoo as a scripted builder has it on the morning after so many days, to go on from (the test page). */
  readonly played?: string | null
  readonly days?: number
  /** `&lines=good|careless`: he lays gondolas too. */
  readonly lines?: string | null
  /** `&at=move`: a scripted builder's zoo at the move's last card, saved nowhere (the test page). */
  readonly at?: string | null
  /** `&gardens=none`: a scripted builder who lays no scenery, so that the player's own is all there is. */
  readonly gardens?: string | null
}

declare global {
  interface Window {
    __run?: RunHooks
  }
}

const readKey = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

/** The log saved in this browser, when it was made under these rules. */
function savedLog(): { readonly log: RunLog; readonly savedAt: number } | 'other' | null {
  const text = readKey(KEY)
  if (text === null) return null
  try {
    const file = JSON.parse(text) as { rules?: unknown; savedAt?: unknown; log?: RunLog }
    if (file.rules !== RUN_RULES_STAMP || typeof file.savedAt !== 'number' || !Array.isArray(file.log?.entries)) return 'other'
    return { log: file.log, savedAt: file.savedAt }
  } catch {
    return 'other'
  }
}

const escapeOf = (start: RunDayStart): CaseKind | 'none' | undefined => (start.escape === 'none' ? 'none' : ORDER.find((k): k is CaseKind => k === start.escape))

export async function playRunDay(stage: Stage, start: RunDayStart): Promise<void> {
  const theNight = await cutNight()
  if (start.played) {
    const { playRunning } = await import('../../core/running/play.ts')
    const play = (days: number): ReturnType<typeof playRunning> => playRunning(start.seed, start.played as Builder, { days, leaves: true, ...(start.lines === 'good' || start.lines === 'careless' ? { lines: start.lines } : {}), ...(start.gardens === 'none' ? { gardens: 'none' as const } : {}) })
    let game = play(start.days ?? 8)
    // He has left by then: his last day but one.
    if (game.run.stage === 'moved') game = play(Math.max(1, Math.floor(game.run.tick / DAY_TICKS) - 1))
    const { run, entries } = game
    window.__run = startRunGame(stage, { start: { seed: start.seed, endsAt: 3 }, log: { seed: start.seed, endsAt: 3, entries, tick: run.tick }, headless: start.headless, escape: escapeOf(start) }).hooks
    return
  }
  const named = start.park !== null && isReferencePark(start.park) ? referencePark(start.park) : null
  // The zoo's rounds end where the closure begins; a test park plays the six rounds on to their cut.
  const rules: RunStart = named ? { seed: named.seed, endsAt: null, park: named.park } : { seed: start.seed, endsAt: 3 }
  let works = start.save && named === null && start.at !== 'move'
  const write = (key: string, text: string | null): void => {
    if (!works) return
    try {
      if (text === null) window.localStorage.removeItem(key)
      else window.localStorage.setItem(key, text)
    } catch {
      works = false
      start.tellNoSave()
    }
  }

  let game: RunGame | null = null
  const play = (from: RunStart, log?: RunLog): void => {
    game = startRunGame(stage, {
      start: from,
      log,
      headless: start.headless,
      escape: escapeOf(start),
      onLog: (l) => { if (l.entries.length) write(KEY, JSON.stringify({ rules: RUN_RULES_STAMP, savedAt: Date.now(), log: l })) },
      onCut: (run) => toNight(from, run),
      onMoved: (run) => void toIsland(run),
    })
    window.__run = game.hooks
    // Fetched long before the zoo is left, so nothing is waited for between the two.
    void import('../move/moveScreen.ts')
  }
  const leave = (): void => {
    game?.dispose()
    game = null
    window.__run = undefined
  }

  /** The big one, from this clock: the night on the park as it stands, and the morning after on the clock again. */
  const toNight = (from: RunStart, run: Run): void => {
    if (!start.headless) void Promise.resolve(stage.renderer.domElement.requestPointerLock()).catch(() => {})
    const log = game!.hooks.log()
    const { park } = run
    leave()
    const laid = theNight.lay(nightOf(park, run.seed as Seed).act, withoutLines(park))
    if (laid instanceof Promise) whileItIsLaid(laid, (night) => playTheNight(from, log, park, night))
    else playTheNight(from, log, park, laid)
  }
  const playTheNight = (from: RunStart, log: RunLog, park: Run['park'], night: BreachAct): void => {
    const app: App = createApp(stage, {
      headless: start.headless,
      start: night,
      saving: undefined,
      cutByClick: !start.headless,
      morning: {
        ended(level, card) {
          const report = nightReportOf(park, level, card)
          after = { ...log, entries: [...log.entries, { tick: log.tick, kind: 'night', report }] }
          return []
        },
        go() {
          app.dispose()
          window.__dino = undefined
          if (after) play(from, after)
        },
      },
    })
    let after: RunLog | null = null
    window.__dino = app.hooks
    app.hooks.step(0)
    app.hooks.ready = true
  }

  /** The zoo left behind: the move's last card, with what it carried and what the landing costs, then the island, on the same clock and in the same save. */
  const isle = (): Promise<[typeof import('../areas/isleDay.ts'), typeof import('../areas/startAreas.ts')]> => Promise.all([import('../areas/isleDay.ts'), import('../areas/startAreas.ts')])
  const toIsland = async (run: Run): Promise<void> => {
    const [{ openMove }, [{ playIsleDay }, { isleKeeper }]] = await Promise.all([import('../move/moveScreen.ts'), isle()])
    const photo = game?.hooks.photo() ?? null
    leave()
    const keeps = works ? isleKeeper(ISLAND, start.tellNoSave) : undefined
    openMove(document.body, stage, {
      seed: run.seed, zoo: run.park, at: run.move!, headless: start.headless, photo,
      days: { open: run.past.length, guests: run.past.reduce((n, d) => n + d.guests, run.today.guests), best: Math.max(run.park.best?.guests ?? 0, run.today.guests) },
      onIsland: (moved) => playIsleDay(stage, { seed: run.seed, headless: start.headless, zoo: zooLeft(run.park, moved.moved!.cashM, run.met), onLog: keeps }),
    })
  }

  if (start.at === 'move') {
    const { playRunning } = await import('../../core/running/play.ts')
    return toIsland(playRunning(start.seed, 'careful', { leaves: true }).run)
  }
  const found = works ? savedLog() : null
  if (found === 'other') {
    write(KEY, null)
    write(ISLAND, null)
    await firstScreen({ ok: false, reason: 'otherRules' }, Date.now(), () => {})
  } else if (found) {
    const run = replay(found.log)
    const [{ playIsleDay }, { isleKeeper, isleKept }] = await isle()
    const held = run.stage === 'moved' ? isleKept(ISLAND) : null
    const where = held ? WHERE_ISLE(held.log) : WHERE_RUN.zoo(run.park.day + 1, run.park.pens.length)
    if (await firstBuilderScreen(where, held ? held.savedAt : found.savedAt, Date.now(), () => { write(KEY, null); write(ISLAND, null) })) {
      if (held) return playIsleDay(stage, { seed: held.log.began.seed, headless: start.headless, zoo: { cashM: 0, crates: [] }, log: held.log, onLog: isleKeeper(ISLAND, start.tellNoSave) })
      return play({ seed: found.log.seed, endsAt: found.log.endsAt }, found.log)
    }
  }
  write(ISLAND, null)
  play(rules)
}
