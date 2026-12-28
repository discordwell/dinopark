/**
 * The whole game on one page and in one save: the zoo from its first morning on one clock (R245, runGame.ts), the year it has to
 * close on the same clock, the move's last card (src/game/move), the island of areas (src/game/areas/isleDay.ts), the night on it
 * and the morning after. It is what the plain address opens (R314), under its title (R336, src/game/front). The test page's variants of the
 * zoo are testDays.ts's.
 *
 * What comes with the page is the zoo and the title. The control screen, the move, the island and the night are each fetched as they come near
 * (plainAddress.test.ts).
 */
import type { Run } from '../../core/running/state.ts'
import { enter, type RunStart } from '../../core/running/step.ts'
import { stayed } from '../../core/frontback/move.ts'
import { keepZoo, openZoo, openZooLog, type ZooAsLeft } from '../../core/keep/zooKeep.ts'
import type { Gone } from '../../core/keep/keep.ts'
import { goneLine } from '../../core/view/keptWords.ts'
import { WHERE_RUN } from '../../core/view/runWords.ts'
import type { Stage } from '../../gfx/stage.ts'
import { refusedIsle, refusedRun } from '../app/continue.ts'
import { SLOTS, openGames, type Game, type GameSave, type Games, type Says } from '../app/gameSave.ts'
import type { IsleKeeper } from '../areas/isleDay.ts'
import { KEPT, beginNew, nextAsked } from '../front/next.ts'
import { hasBeen } from '../front/settings.ts'
import { nameOver, plateOver, type Before, type Choice, type PlateOver } from '../front/title.ts'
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
const OLDER = 'Your park from the older Dinopark stays, but does not fit here.'

/** The zoo on the page, until it is left. */
export function playZoo(stage: Stage, options: RunGameOptions): RunGame {
  const game = startRunGame(stage, options)
  window.__run = game.hooks
  // Fetched long before the zoo is left, so nothing is waited for between the two.
  void import('../move/moveScreen.ts')
  return game
}
export function endZoo(game: RunGame): void {
  game.dispose()
  window.__run = undefined
}

/** The zoo left behind: the move's last card, with what it carried and what the landing costs, then the island on the same clock. `zoo`: the page it is still on, left as the card stands over a picture of it. */
export async function toIsland(stage: Stage, run: Run, headless: boolean, keep: IsleKeeper | undefined, zoo: RunGame, back: ((left: ZooAsLeft) => void) | null = null): Promise<void> {
  const [{ openMove }, { playIsleDay }, { leftOf }, { eveningsTold }, { COUNCIL_SAYS }, { councilOf }, { lastDayTold }] = await Promise.all([import('../move/moveScreen.ts'), import('../areas/isleDay.ts'), import('../../core/areas/zoo.ts'), import('../../core/view/eveningView.ts'), import('../../core/view/councilView.ts'), import('../../core/running/council.ts'), import('../../core/view/lastDayView.ts')])
  const photo = zoo.hooks.photo(), keepsake = zoo.hooks.keepsake(), fromTown = zoo.hooks.leftBehind(), { entries } = zoo.hooks.log(), stay = { tick: run.tick, kind: 'stay' } as const
  endZoo(zoo)
  openMove(document.body, {
    // The photograph he is given as he leaves is that of the town's last day, where there was one (R382).
    at: run.move!, headless, photo: photo && keepsake ? { seen: photo.seen, whole: keepsake.url } : photo, evenings: [lastDayTold(run.lastDay), eveningsTold((run.evenings ?? []).filter((e) => e.guests !== null))].filter(Boolean).join(' '), council: COUNCIL_SAYS.paidFor(councilOf(run)),
    days: { open: run.past.length, guests: run.past.reduce((n, d) => n + d.guests, run.today.guests), best: Math.max(run.park.best?.guests ?? 0, run.today.guests) },
    onBack: back && stayed(run.move!) ? () => { if (enter(run, stay)) back({ run, entries: [...entries, stay] }) } : null,
    onIsland() {
      // The zoo's letters stay behind.
      keep?.keepsInbox?.(null)
      playIsleDay(stage, { seed: run.seed, headless, zoo: leftOf(run), keep, keepsake, fromTown, towerTold: run.park.nearSpot !== null })
    },
  })
}

const keeperIn = (save: GameSave): IsleKeeper => ({
  works: () => save.works,
  island: (isle, says) => save.put({ at: 'island', isle }, says),
  night: (isle, night, says) => save.put({ at: 'night', isle, night }, says),
  picture: (photo) => save.picture(photo),
  wall: () => save.wall,
  hangs: (all) => save.hangs(all),
  ownDay: () => save.ownDay, keepsOwnDay: (kept) => save.keepsOwnDay(kept), keeps: (kept) => save.keeps(kept),
  left: () => save.left, keepsLeft: (left) => save.keepsLeft(left),
  inbox: () => save.inbox, keepsInbox: (text) => save.keepsInbox(text),
})

/** What the title says of a zoo. */
const saysOf = (run: Run): Says => {
  const animals = run.park.pens.length, yesterday = run.past.at(-1)?.guests
  return { where: run.move ? WHERE_RUN.closing(run.move.month + 1, animals) : WHERE_RUN.zoo(run.park.day + 1, animals), ...(yesterday ? { guests: WHERE_RUN.guests(yesterday) } : {}) }
}

type Zoo = (from: RunStart, left?: ZooAsLeft) => void
/** The game, from its first morning or from where it was left. */
export async function playGame(stage: Stage, start: RunDayStart): Promise<void> {
  const games = start.save ? openGames(start.tellNoSave) : null
  const next = games ? nextAsked() : null
  KEPT.games = games
  const zooIn = (save: GameSave | null): Zoo => (from, left) => {
    const game = playZoo(stage, {
      start: from, left, headless: start.headless,
      // A zoo with nothing done in it is not worth a question on the next visit.
      onKeep: (z) => { if (z.entries?.length !== 0) save?.put({ at: 'zoo', zoo: keepZoo(z) }, saysOf(z.run)) },
      onPicture: save ? (photo) => save.picture(photo) : undefined,
      keepsake: save?.keepsake ?? null, onKeepsake: save ? (kept) => save.keeps(kept) : undefined,
      inbox: save?.inbox ?? null, onInbox: save ? (text) => save.keepsInbox(text) : undefined,
      onMoved: (run) => void toIsland(stage, run, start.headless, save ? keeperIn(save) : undefined, game, (z) => {
        // The zoo once more, as it stood: kept as that at once, or the next visit would open on the farewell again.
        save?.put({ at: 'zoo', zoo: keepZoo(z) }, saysOf(z.run))
        zooIn(save)({ seed: run.seed, endsAt: run.endsAt }, z)
      }),
    })
  }
  if (games && next !== 'begin') {
    for (let last = games.last(); last; last = games.last()) {
      const went = await goesOn(stage, start, games, last, zooIn, next === 'open')
      if (went === true) return
      // This build can make nothing of it.
      games.putAside(last.n)
      const other = games.last()?.stands.at ?? null
      await (went === 'before squares' ? refusedIsle(other === 'night' ? 'island' : other) : refusedRun())
    }
    if (games.spoilt) await refusedRun()
  }
  const free = games && (next === 'begin' ? games.lastPlace : SLOTS.find((_, i) => games.all()[i] === null) ?? games.lastPlace)
  const fresh = free ? games.play(free) : null
  // Nothing of the game that was in this place before.
  fresh?.keeps(null)
  fresh?.keepsLeft(null)
  fresh?.keepsInbox(null)
  fresh?.hangs([])
  zooIn(fresh)({ seed: start.seed, endsAt: ZOO_ENDS_AT })
  if (!start.headless) nameOver()
  if (games?.older && !games.all().some((g) => g)) start.tell(OLDER)
}

/** Opens a game where it was left, under the plate with its name. False: this build cannot open it, and nothing of it is on the page. `straight`: he has chosen it already. */
async function goesOn(stage: Stage, start: RunDayStart, games: Games, last: Game, zooIn: (save: GameSave) => Zoo, straight: boolean): Promise<boolean | 'before squares'> {
  const { stands } = last, before = (says: Says): Before => ({ where: says.where, guests: says.guests, savedAt: last.savedAt, games: games.all().filter((g) => g).length })
  /** What an update could not leave as it was, said once the game is his again. */
  const said = (gone: readonly Gone[]): void => { const line = goneLine(gone); if (line) start.tell(line) }
  const room = !straight && (stands.at === 'night' || hasBeen('through'))

  if (stands.at === 'zoo') {
    const left = 'log' in stands ? openZooLog(stands.log, stands.rules) : openZoo(stands.zoo)
    if (!left) return false
    const save = games.play(last.n), open = (): void => { zooIn(save)({ seed: left.run.seed, endsAt: left.run.endsAt }, left); }
    if (straight) { open(); said(left.gone) } else await under(stage, games, last, before(saysOf(left.run)), room, open, () => said(left.gone))
    return true
  }
  // Its picture and what was said of it are here before the island is.
  const early = !room && !straight && last.says ? plateFor(games, last, before(last.says)) : null
  const [{ beforeSquares, openIsle, playIsleDay, workAheadLeft },{ SAYS_ISLE, SAYS_NIGHT }] = await Promise.all([import('../areas/isleDay.ts'), import('../areas/areasWords.ts')])
  const left = openIsle(stands.isle)
  if (!left || beforeSquares(left.run.isle)) { early?.plate.away(); return left ? 'before squares' : false }
  const mine = games.play(last.n), keep = keeperIn(mine), says = stands.at === 'night' ? SAYS_NIGHT(left.run) : SAYS_ISLE(left.run)
  const open = (): void => playIsleDay(stage, { seed: left.run.isle.seed, headless: start.headless, zoo: { cashM: 0, crates: [] }, left, keepsake: mine.keepsake, ...(stands.at === 'night' ? { night: stands.night } : {}), keep })
  if (straight) { open(); said(left.gone) } else {
    if (stands.at === 'night' && !start.headless) workAheadLeft(left, stands.night)
    await under(stage, games, last, before(says), room, open, () => said(left.gone), early)
  }
  return true
}

/** A plate whose buttons do what they say; `on` settles when he goes on. */
function plateFor(games: Games, last: Game, before: Before): { readonly plate: PlateOver; readonly on: Promise<void> } {
  let on!: () => void
  const gone = new Promise<void>((done) => { on = done })
  return { plate: plateOver(before, last.photo?.seen ?? null, (c) => does(games, last, c, on)), on: gone }
}
/** The pages are fetched as they are asked for: what is on them comes with nobody's first load. */
function does(games: Games, last: Game, choice: Choice, on: () => void): void {
  if (choice === 'on') on()
  // As the corner's gear opens them, once there is one: with what each loudness sounds like.
  else if (choice === 'settings') KEPT.settings ? KEPT.settings() : void import('../front/settingsPage.ts').then(({ openSettings }) => openSettings())
  else if (choice === 'games' || !beginNew(games)) void import('../front/gamesPage.ts').then(({ openGamesPage }) => openGamesPage(games, last.n, choice === 'new'))
}
/** The game opened behind its plate, which waits for him; or, for who knows the room (`room`), seen on the monitor in it until he goes on. */
async function under(stage: Stage, games: Games, last: Game, before: Before, room: boolean, open: () => void, then: () => void, early: ReturnType<typeof plateFor> | null = null): Promise<void> {
  if (room) {
    const { monitorOn } = await import('../front/monitor.ts')
    await new Promise<void>((on) => monitorOn(stage, before, last.photo, (c) => does(games, last, c, on)).gone.then(on, on))
    open()
    return then()
  }
  const { plate, on } = early ?? plateFor(games, last, before)
  open()
  // Two frames: what is behind is drawn by then.
  requestAnimationFrame(() => requestAnimationFrame(() => plate.ready()))
  await on
  plate.away()
  then()
}
