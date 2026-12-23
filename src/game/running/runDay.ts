/**
 * The whole game on one page and in one save: the zoo from its first morning on one clock (R245, runGame.ts), the year it has to
 * close on the same clock, the move's last card (src/game/move), the island of areas (src/game/areas/isleDay.ts), the night on it
 * and the morning after. It is what the plain address opens (R314). The test page's variants of the zoo are testDays.ts's.
 *
 * What comes with the page is the zoo. The control screen, the move, the island and the night are each fetched as they come near
 * (plainAddress.test.ts).
 */
import type { Run } from '../../core/running/state.ts'
import { replay, type RunLog, type RunStart } from '../../core/running/step.ts'
import { WHERE_RUN } from '../../core/view/runWords.ts'
import type { Stage } from '../../gfx/stage.ts'
import { offerRun, refusedRun } from '../app/continue.ts'
import { openGameSave, type GameSave, type Stands } from '../app/gameSave.ts'
import type { IsleKeeper } from '../areas/isleDay.ts'
import { startRunGame, type RunGame, type RunGameOptions, type RunHooks } from './runGame.ts'

declare global {
  interface Window {
    __run?: RunHooks
  }
}

export interface RunDayStart {
  readonly seed: number
  readonly headless: boolean
  readonly save: boolean
  readonly tellNoSave: () => void
  /** One plain line over the game for a while. */
  readonly tell: (line: string) => void
}

/** The zoo's rounds end where the closure begins (its letter in place of the fourth). */
export const ZOO_ENDS_AT = 3
/** Said once as a new game begins beside a save of the game there was before this one (R314). */
const OLDER = 'The park you built in the older Dinopark stays in this browser, but it does not fit this one: here you begin with a new zoo.'

/** The zoo on the page, until it is left. */
export function playZoo(stage: Stage, options: RunGameOptions): RunGame {
  const game = startRunGame(stage, options)
  window.__run = game.hooks
  // Fetched long before the zoo is left, so nothing is waited for between the two.
  void import('../move/moveScreen.ts')
  return game
}
export function endZoo(game: RunGame | null): void {
  game?.dispose()
  window.__run = undefined
}

/** The zoo left behind: the move's last card, with what it carried and what the landing costs, then the island on the same clock. `zoo`: the page it is still on, left as the card stands over it. */
export async function toIsland(stage: Stage, run: Run, headless: boolean, keep: IsleKeeper | undefined, zoo: RunGame | null = null): Promise<void> {
  const [{ openMove }, { playIsleDay }, { zooLeft }] = await Promise.all([import('../move/moveScreen.ts'), import('../areas/isleDay.ts'), import('../../core/areas/zoo.ts')])
  const photo = zoo?.hooks.photo() ?? null
  endZoo(zoo)
  openMove(document.body, stage, {
    seed: run.seed, zoo: run.park, at: run.move!, headless, photo,
    days: { open: run.past.length, guests: run.past.reduce((n, d) => n + d.guests, run.today.guests), best: Math.max(run.park.best?.guests ?? 0, run.today.guests) },
    onIsland: (moved) => playIsleDay(stage, { seed: run.seed, headless, zoo: zooLeft(run.park, moved.moved!.cashM, run.met), keep, towerTold: run.park.nearSpot !== null }),
  })
}

const keeperIn = (save: GameSave): IsleKeeper => ({
  works: () => save.works,
  island: (isle) => save.put({ at: 'island', isle }),
  night: (isle, night) => save.put({ at: 'night', isle, night }),
})

/** The game, from its first screen or from where it was left. */
export async function playGame(stage: Stage, start: RunDayStart): Promise<void> {
  const save = start.save ? openGameSave(start.tellNoSave) : null
  const keep = save ? keeperIn(save) : undefined
  const zoo = (from: RunStart, log?: RunLog): void => {
    const game = playZoo(stage, {
      start: from, log, headless: start.headless,
      // A zoo with nothing done in it is not worth a question on the next visit.
      onLog: (l) => { if (l.entries.length) save?.put({ at: 'zoo', log: l }) },
      onMoved: (run) => void toIsland(stage, run, start.headless, keep, game),
    })
  }
  const found = save?.found
  if (found?.ok && (await goesOn(stage, start, found.stands, found.savedAt, save!, keep!, zoo))) return
  if (found?.ok === false) await refusedRun()
  if (!found && save?.older) start.tell(OLDER)
  zoo({ seed: start.seed, endsAt: ZOO_ENDS_AT })
}

/** Offers the game as it was left, and opens it there. False: a new one is wanted, or this build cannot open that one. */
async function goesOn(stage: Stage, start: RunDayStart, stands: Stands, savedAt: number, save: GameSave, keep: IsleKeeper, zoo: (from: RunStart, log: RunLog) => void): Promise<boolean> {
  const offer = (where: string): Promise<boolean> => offerRun(where, savedAt, Date.now(), () => save.clear())
  if (stands.at === 'zoo') {
    const { log } = stands
    const run = replay(log)
    const animals = run.park.pens.length
    if (!(await offer(run.move ? WHERE_RUN.closing(run.move.month, animals) : WHERE_RUN.zoo(run.park.day + 1, animals)))) return false
    zoo({ seed: log.seed, endsAt: log.endsAt }, log)
    return true
  }
  const [{ isleLeft, playIsleDay }, { WHERE_ISLE, WHERE_NIGHT }] = await Promise.all([import('../areas/isleDay.ts'), import('../areas/areasWords.ts')])
  const log = isleLeft(stands.isle)
  if (!log) {
    save.clear()
    await refusedRun()
    return false
  }
  if (!(await offer(stands.at === 'night' ? WHERE_NIGHT(log) : WHERE_ISLE(log)))) return false
  playIsleDay(stage, { seed: log.began.seed, headless: start.headless, zoo: { cashM: 0, crates: [] }, log, ...(stands.at === 'night' ? { night: stands.night } : {}), keep })
  return true
}
