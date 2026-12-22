// The app shell (unit `shell`): boots the stage and the app, and installs window.__dino.
// `?headless=1` moves the clock only through window.__dino.step (docs/dev/headless.md).
// `?seed=N` picks the run's seed. `?fixture=breach|ending` opens a hand-built state (src/testing)
// for checking the screens before the acts that lead there exist. `?state=<file>` opens a GameState
// saved as JSON beside the page (a dev and proof tool: open any moment of a run without replaying it).
// A plain page (none of these) plays the builder (app/fbGame.ts), then the night on its park, then the
// morning after in the builder, and saves each in localStorage and offers to continue it (app/fbSaving.ts,
// app/saving.ts).
// `?park=` and `?attack=` open the test door (app/testDoor.ts, listed at public/test/): only then is it loaded.
// `?move=1` opens the move on a finished zoo (move/moveScreen.ts, listed at public/test/), loaded only then; its last
// click opens the island's first screen.
// `?island=1` opens the island's first screen at the landing (island/islandScreen.ts, listed at public/test/), loaded only then.
// `?day=island` plays the zoo, the move and the island as one game (app/islandDay.ts, listed at public/test/): 07 step 10's
// switch below, on for that page only.
// `?day=run` plays the zoo on one running clock, the year it has to close on it, and the island after (running/runDay.ts,
// docs/design/round-12/running-days.md); `&park=<name>` a test park on that clock, to its cut. Loaded only then.
// `?desk=1` beside a zoo address (the plain one, or `?park=`) answers each siren on the response screen, the chair's move
// there and back (desk/deskScreen.ts, docs/design/09 section 7, listed at public/test/), loaded only then; it saves nothing.
// `?desk=2` answers it on the control screen (control/controlScreen.ts, docs/design/round-12/control-screen.md) the same way,
// and sounds a siren every day; `&escape=` first, hunter, runner, pair, rain, large or two opens that kind each time.
import type { GameState } from '../contract/game.ts'
import { seedOf, tickOf } from '../core/ids.ts'
import { worthKeeping } from '../core/save.ts'
import { isNotImplemented } from '../core/todo.ts'
import { createStage, type Stage } from '../gfx/stage.ts'
import type { BreachAct } from '../contract/game.ts'
import type { Seed } from '../contract/ids.ts'
import { nightOf } from '../core/frontback/night.ts'
import type { FbPark } from '../core/frontback/park.ts'
import { nightReportOf } from '../core/frontback/night.ts'
import { flowMorning, flowReplay, type FbRun, type Flow } from '../core/view/fbFlow.ts'
import { lostLines } from '../core/view/fbView.ts'
import { whereBuilt } from '../core/view/fbWords.ts'
import { firstBuilderScreen, firstScreen } from './app/continue.ts'
import type { FbGame, FbHooks, FbOptions } from './app/fbGame.ts'
import { openFbSaving } from './app/fbSaving.ts'
import { createApp, type App, type MorningHook } from './app/hooks.ts'
import { openSaving, type Saving } from './app/saving.ts'

const params = new URLSearchParams(location.search)
const headless = params.get('headless') === '1'
const plain = !headless && params.get('state') === null && params.get('fixture') === null
const testing = params.has('park') || params.has('attack') || params.has('islandcut')
const desk = params.get('desk') === '1'
/** The control screen (docs/design/round-12/control-screen.md): `?desk=2`, `&escape=<kind>` for one kind of escape every time. */
const control = params.get('desk') === '2'
/**
 * 07 step 10's switch: the island replaces rounds 4 to 6. Off, the plain address plays the six rounds as live and the
 * test page's "The zoo, the move, the island" (`?day=island`) plays the day after; on, every plain page does. This
 * line is the only place it is read: step 10 flips it here.
 */
const ISLAND_REPLACES_ROUNDS_4_TO_6 = false
const islandDay = (ISLAND_REPLACES_ROUNDS_4_TO_6 || params.get('day') === 'island') && !testing
const runningDay = params.get('day') === 'run' && params.get('state') === null && params.get('fixture') === null
// A person's new run gets a site of its own, so "Play again" is not the same map. Scripted pages
// (`?headless=1`, `?state=`, `?fixture=`) stay on seed 1 unless `?seed=N` says otherwise. The range
// is the seeds the scripted players and the placement tests cover.
const PLAYED_SEEDS = 60
const seed = seedOf(Number(params.get('seed') ?? (plain ? 1 + Math.floor(Math.random() * PLAYED_SEEDS) : 1)))

async function fixture(name: string | null): Promise<GameState | undefined> {
  if (name === null) return undefined
  const [{ buildPark, PLANS, riskOf }, { corridorLevel, corridorBreachState }] = await Promise.all([
    import('../testing/parks.ts'),
    import('../testing/levels.ts'),
  ])
  const park = buildPark(PLANS.THRILL_SEEKER)
  const base = { version: 1, seed, park, risk: riskOf(PLANS.THRILL_SEEKER) } as const
  switch (name) {
    case 'breach': {
      const level = corridorLevel()
      return { ...base, act: 'breach', level, breach: corridorBreachState(level) }
    }
    case 'ending': {
      const [first] = park.detail
      return {
        ...base,
        act: 'ending',
        card: {
          ending: 'escape',
          valuationM: 900,
          sold: false,
          sharePercent: 25,
          fates: park.detail.map((m, i) => ({ member: m.id, name: m.name, fate: i === 0 ? 'died' : 'survived' })),
          hits: first ? [{ tick: tickOf(0), cause: { kind: 'headline' }, takenBy: first.id, died: true }] : [],
          reloads: 1,
          breachSeconds: 754,
          causedShare: 1,
        },
      }
    }
  }
  throw new Error(`no fixture named ${name}; try breach or ending`)
}

async function saved(file: string | null): Promise<GameState | undefined> {
  if (file === null) return undefined
  const response = await fetch(new URL(file, location.href))
  if (!response.ok) throw new Error(`cannot load the state ${file}: ${response.status}`)
  return (await response.json()) as GameState
}

/** One plain line over the game (index.html's #status): why it cannot start, or what happened to it. Null takes it away. */
function say(text: string | null): void {
  let line = document.getElementById('status')
  if (text === null) return line?.remove()
  if (!line) {
    line = document.createElement('p')
    line.id = 'status'
    document.body.append(line)
  }
  line.textContent = text
}

let stage: Stage
try {
  stage = createStage()
} catch (error) {
  say('Dinopark needs WebGL, and this browser could not start it. Turn on hardware acceleration in the browser settings, or try another browser.')
  throw error
}
// After the WebGL check, so its sentence stays. A frame that throws stops the frame loop; without
// this the player would look at a frozen picture.
window.addEventListener('error', (e) => {
  const what = e.error instanceof Error ? e.error.message : e.message
  say(`Dinopark hit an error (${what}). If the game has stopped, reload the page.`)
})
const canvas = stage.renderer.domElement
canvas.addEventListener('webglcontextlost', () => say('The graphics card stopped drawing the game. It may come back by itself; if it does not, reload the page.'))
canvas.addEventListener('webglcontextrestored', () => say(null))
// Every button the game makes, on every screen: one clicked with the mouse or a finger gives its
// focus back, so Space or Enter never presses it again. A button reached with Tab keeps it.
document.addEventListener('click', (e) => {
  if (e.detail > 0 && e.target instanceof Element) e.target.closest('button')?.blur()
})
const NO_SAVE = 'This browser will not let Dinopark save (a private window, or site data turned off): a reload or a closed tab ends the run.'
let toldNoSave = false
function tellNoSave(): void {
  if (toldNoSave) return
  toldNoSave = true
  say(NO_SAVE)
  setTimeout(() => {
    if (document.getElementById('status')?.textContent === NO_SAVE) say(null)
  }, 15_000)
}

/** The night on the page now: its beforeunload reads it, and the morning after takes it off. */
let nightApp: { readonly app: App; readonly saving: Saving | undefined } | null = null
if (!headless) {
  // A reload, a closed tab or the mouse's back button would end a night that cannot be saved, so the
  // browser asks first, until the ending card. A night that saves is saved here (and on pagehide).
  window.addEventListener('beforeunload', (e) => {
    if (!nightApp) return
    const { game } = nightApp.app.hooks.state()
    nightApp.saving?.save(game)
    if (!nightApp.saving?.works && worthKeeping(game)) e.preventDefault()
  })
}

/**
 * The night: the app of acts (app/hooks.ts) on a breach or an ending. It saves the night when `saving`
 * is given; `morning` hands the park back when the night ends (round fourteen).
 */
function playNight(start: GameState, saving: Saving | undefined, cutByClick = false, morning?: MorningHook): App {
  const app = createApp(stage, { headless, start, saving, cutByClick, morning })
  performance.mark('night:app')
  window.__dino = app.hooks
  nightApp = { app, saving }
  if (saving && !saving.works) tellNoSave()
  app.hooks.step(0)
  app.hooks.ready = true
  return app
}

say(null)
try {
  if (params.has('move')) {
    // The move (R148 step 4, R150), from the test page only: loaded here and nowhere else (plainAddress.test.ts).
    const { openMove } = await import('./move/moveScreen.ts')
    ;(window as unknown as { __move?: unknown }).__move = openMove(document.body, stage, {
      seed: Number(params.get('seed') ?? 1),
      headless,
      onIsland: (island) => void ((window as unknown as { __island?: unknown }).__island = island),
      // Round twenty-four: past the island's cut, the night and the morning, as on ?island=1, saved nowhere.
      onCut: (island) => void import('./app/islandDay.ts').then((day) => day.islandAloneAtItsCut(stage, island, headless)),
    })
  } else if (params.has('island')) {
    // The island's first screen (07 step 7, R158), from the test page only: loaded here and nowhere else (island/islandPlainAddress.test.ts).
    const [{ openIsland }, { landingZoo }] = await Promise.all([import('./island/islandScreen.ts'), import('./island/islandStart.ts')])
    const islandSeed = Number(params.get('seed') ?? 1)
    // Round twenty-four, step 1: past its cut, the island day's night and morning (app/islandDay.ts), saved nowhere.
    // `&nonight=1` (the checks' own, tools/island-screen-check.ts): no onCut, so the day stops on its last frame and the
    // island stays readable at the cut.
    ;(window as unknown as { __island?: unknown }).__island = openIsland(stage, {
      seed: islandSeed,
      zoo: landingZoo(islandSeed),
      onCut: params.has('nonight') ? undefined : (island) => void import('./app/islandDay.ts').then((day) => day.islandAloneAtItsCut(stage, island, headless)),
    }, headless)
  } else if (islandDay && params.get('state') === null && params.get('fixture') === null) {
    // The zoo, the move, the island (07 step 10), loaded only with the switch on: nothing of it is on the plain address.
    const { playIslandDay } = await import('./app/islandDay.ts')
    // The test page's ?day=island copies a six rounds' save and leaves it; the plain address, once switched, moves it.
    await playIslandDay(stage, { seed, headless, save: plain, tellNoSave, takesTheSixRounds: params.get('day') !== 'island' })
  } else if (runningDay) {
    // The zoo on one running clock (R245, docs/design/round-12/running-days.md), from the test page only: loaded here and nowhere else.
    const { playRunDay } = await import('./running/runDay.ts')
    await playRunDay(stage, { seed, headless, save: plain, tellNoSave, park: params.get('park'), desk: desk ? (await import('./desk/deskScreen.ts')).openDesk : undefined })
  } else if (params.get('state') !== null || params.get('fixture') !== null) {
    // Dev and proof tools: a hand-built or saved state of the night or the morning after.
    const start = (await saved(params.get('state'))) ?? (await fixture(params.get('fixture')))
    if (start) playNight(start, undefined)
  } else {
    // The game: the builder (app/fbGame.ts) on the new rules, the cut to the night on that park (the
    // core's nightOf), and the morning after in the builder again. The builder's run and the night are
    // saved apart: the builder's stands at the cut while the night is played, and takes the night's report
    // when it ends (round fourteen).
    const ownNight = plain && !desk && !control ? openSaving(tellNoSave) : null
    const ownBuilder = plain && !desk && !control ? openFbSaving(tellNoSave) : null
    const testDoor = testing ? await import('./app/testDoor.ts') : null
    const door = testDoor ? testDoor.openTestDoor(params, { night: ownNight, builder: ownBuilder }) : null
    const nightSaving = door ? door.nightSaving : (ownNight ?? undefined)
    const builderSaving = door ? door.builderSaving : ownBuilder
    // Fetched while the first screen is up, not before it: the first screen comes first.
    const fbGameModule = import('./app/fbGame.ts')
    // The response screen (09 section 7), from the test page only: loaded here and nowhere else (plainAddress.test.ts).
    const deskOpen = desk ? (await import('./desk/deskScreen.ts')).openDesk : undefined
    const controlOpen = control ? (await import('./control/controlScreen.ts')).controlDesk(params.get('escape')) : undefined
    let startFbGame: typeof import('./app/fbGame.ts').startFbGame

    let game: FbGame | null = null
    // A run that cannot be saved is lost on a reload, so the browser asks first once something is built.
    if (!headless) {
      window.addEventListener('beforeunload', (e) => {
        if (game && game.hooks.phase() !== 'end' && builderSaving && !builderSaving.works && game.run().steps.some((s) => s.kind === 'act')) e.preventDefault()
      })
    }
    /** The builder on the page, from `options`; the cut takes it off for the night. */
    const playBuilder = (options: Pick<FbOptions, 'run' | 'at' | 'flow'>, seedOfRun: number): void => {
      const started = startFbGame(stage, seedOfRun, {
        ...options,
        headless,
        desk: deskOpen ?? controlOpen,
        sirenEveryDay: control,
        onStep: (r) => builderSaving?.save(r),
        onCut: () => toNight(started.flow(), false, true),
      })
      game = started
      window.__fb = started.hooks
      if (builderSaving && !builderSaving.works) tellNoSave()
    }
    /**
     * The morning after the night cut from `cut` (04 8.5): when the night ends its report goes into the run
     * (fbFlow's 'night' step) and the run is saved then, when `save`; the ending card's button opens the
     * builder on it. A night not cut by the rules (the test door's B before the project's cut) has none.
     */
    const morningAfterNight = (cut: Flow, save: boolean): MorningHook => {
      let morning: Flow | null = null
      return {
        ended(level, card) {
          morning = flowMorning(cut, nightReportOf(cut.park, level, card))
          if (morning && save) builderSaving?.save({ seed: morning.seed, steps: morning.steps })
          return morning && lostLines(morning.park)
        },
        go() {
          if (!morning) return
          nightApp?.app.dispose()
          nightApp = null
          window.__dino = undefined
          playBuilder({ flow: morning }, morning.seed)
        },
      }
    }
    /**
     * The cut: the night on the park of `cut`, the builder taken off. `real`: the cut the rules made (the
     * player's click, or a saved run that stands at it), whose morning is saved; the test door's B is not.
     */
    const toNight = (cut: Flow, atDoor: boolean, byClick: boolean, real = byClick): void => {
      // The verdict's click is the cut, as the IPO card's was: it holds the mouse, and the night starts
      // at once. Asked first, while the click's gesture lasts: making the night takes a while.
      if (byClick && !headless) void Promise.resolve(stage.renderer.domElement.requestPointerLock()).catch(() => {})
      // The cut's beats, marked for tools/cut-freeze.ts (round sixteen: the page stood still while the night was made).
      performance.mark('cut')
      game?.dispose()
      game = null
      window.__fb = undefined
      performance.mark('cut:builder-gone')
      const act = door ? door.cut(cut.park, cut.seed, atDoor) : nightOf(cut.park, cut.seed as Seed).act
      performance.mark('cut:level')
      // The builder's save stays as it was at the cut (round fourteen): the night's own save comes first on a
      // reload, and the morning is written into the builder's run when the night ends. B's night saves nothing.
      playNight(act, nightSaving, byClick, morningAfterNight(cut, real))
      performance.mark('cut:mounted')
      armN(cut)
    }
    /** Behind the test door, N ends the night on the page (testDoor's endNight): its card, and the morning after `cut`. */
    const armN = (cut: Flow | undefined): void => {
      if (!testDoor || !door) return
      door.armNight(() => {
        const g = nightApp?.app.hooks.state().game
        if (g?.act === 'breach') nightApp!.app.replace(testDoor.endNight(g, cut?.park))
      })
    }

    const builderFound = builderSaving?.found
    /** The builder's saved run, replayed, when it stands at the cut: the night a saved night belongs to. */
    const cutSaved = builderFound?.ok ? flowReplay(builderFound.run) : null
    let night = door?.night
    // A night saved in this browser comes first; its builder's run, saved at the cut, gives its morning.
    if (!night && !door && ownNight?.found) {
      say(null)
      night = ((await firstScreen(ownNight.found, Date.now(), () => { ownNight.clear(); ownBuilder?.clear() })) ?? undefined) as BreachAct | undefined
    }
    if (night) {
      ;({ startFbGame } = await fbGameModule)
      const cutOf = door ? door.cutFlow : cutSaved?.beat.kind === 'end' ? cutSaved : undefined
      playNight(night, nightSaving, false, cutOf ? morningAfterNight(cutOf, !door) : undefined)
      armN(cutOf)
    } else if (door?.morning) {
      ;({ startFbGame } = await fbGameModule)
      playBuilder({ flow: door.morning }, door.morning.seed)
    } else {
      let run: FbRun | undefined
      if (builderFound && !builderFound.ok) await firstScreen({ ok: false, reason: 'otherRules' }, Date.now(), () => {})
      else if (builderFound?.ok && cutSaved && !(!door && ownNight?.found)) {
        if (await firstBuilderScreen(whereBuilt(cutSaved), builderFound.savedAt, Date.now(), () => builderSaving?.clear())) run = builderFound.run
      }
      ;({ startFbGame } = await fbGameModule)
      // (A night found and not continued was discarded with its builder's run, or refused.)
      // A run saved at the cut with no night saved after it (the night's save was lost): the night again, from the door.
      if (run && cutSaved?.beat.kind === 'end') toNight(cutSaved, false, false, true)
      else {
        // The control screen's test parks stand at the end of their round, one of them past it: they are given days to run.
        const at = control && door?.park ? { ...door.park, park: { ...door.park.park, over: false, deadline: door.park.park.day + 12 } } : door?.park
        playBuilder({ run, at }, run?.seed ?? seed)
        if (door) door.arm((atDoor) => game && toNight(game.flow(), atDoor, false))
      }
    }
  }
} catch (error) {
  if (!isNotImplemented(error)) throw error
  // The run cannot start until the act it starts in exists.
  say(`Dinopark cannot start yet. Not built: ${error.what}.`)
}

declare global {
  interface Window {
    /** The builder's checks (app/fbGame.ts), while the builder is on screen. */
    __fb?: FbHooks
  }
}
