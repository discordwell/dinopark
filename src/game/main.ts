// The app shell (unit `shell`): boots the stage and the app, and installs window.__dino.
// `?headless=1` moves the clock only through window.__dino.step (docs/dev/headless.md).
// `?seed=N` picks the run's seed. `?fixture=breach|ending` opens a hand-built state (src/testing)
// for checking the screens before the acts that lead there exist. `?state=<file>` opens a GameState
// saved as JSON beside the page (a dev and proof tool: open any moment of a run without replaying it).
// A plain page (none of these) plays the builder (app/fbGame.ts), then the night on its park, and
// saves each in localStorage and offers to continue it (app/fbSaving.ts, app/saving.ts).
// `?park=` and `?attack=` open the test door (app/testDoor.ts, listed at public/test/): only then is it loaded.
import type { GameState } from '../contract/game.ts'
import { seedOf, tickOf } from '../core/ids.ts'
import { worthKeeping } from '../core/save.ts'
import { isNotImplemented } from '../core/todo.ts'
import { createStage, type Stage } from '../gfx/stage.ts'
import type { BreachAct } from '../contract/game.ts'
import type { Seed } from '../contract/ids.ts'
import { nightOf } from '../core/frontback/night.ts'
import type { FbPark } from '../core/frontback/park.ts'
import { flowReplay, type FbRun } from '../core/view/fbFlow.ts'
import { whereBuilt } from '../core/view/fbWords.ts'
import { firstBuilderScreen, firstScreen } from './app/continue.ts'
import type { FbHooks } from './app/fbGame.ts'
import { openFbSaving } from './app/fbSaving.ts'
import { createApp, type App } from './app/hooks.ts'
import { openSaving, type Saving } from './app/saving.ts'

const params = new URLSearchParams(location.search)
const headless = params.get('headless') === '1'
const plain = !headless && params.get('state') === null && params.get('fixture') === null
const testing = params.has('park') || params.has('attack')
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

/**
 * The night and the morning after: the app of acts (app/hooks.ts) on a breach or an ending. It saves
 * the night when `saving` is given; `arm` is the test door's, when the address opened it.
 */
function playNight(start: GameState, nightSeed: Seed, saving: Saving | undefined, cutByClick = false): App {
  const app = createApp(stage, nightSeed, { headless, start, saving, cutByClick })
  window.__dino = app.hooks
  // A reload, a closed tab or the mouse's back button would end a night that cannot be saved, so the
  // browser asks first, until the ending card. A night that saves is saved here (and on pagehide).
  if (!headless) {
    window.addEventListener('beforeunload', (e) => {
      const { game } = app.hooks.state()
      saving?.save(game)
      if (!saving?.works && worthKeeping(game)) e.preventDefault()
    })
  }
  if (saving && !saving.works) tellNoSave()
  app.hooks.step(0)
  app.hooks.ready = true
  return app
}

say(null)
try {
  if (params.get('state') !== null || params.get('fixture') !== null) {
    // Dev and proof tools: a hand-built or saved state of the night or the morning after.
    const start = (await saved(params.get('state'))) ?? (await fixture(params.get('fixture')))
    if (start) playNight(start, seed, undefined)
  } else {
    // The game: the builder (app/fbGame.ts) on the new rules, Seed and Series A, then the cut to the
    // night on that park (the core's nightOf), and the morning after. The builder's run and the night
    // are saved apart; the cut clears the builder's.
    const ownNight = plain ? openSaving(tellNoSave) : null
    const ownBuilder = plain ? openFbSaving(tellNoSave) : null
    const testDoor = testing ? await import('./app/testDoor.ts') : null
    const door = testDoor ? testDoor.openTestDoor(params, { night: ownNight, builder: ownBuilder }) : null
    const nightSaving = door ? door.nightSaving : (ownNight ?? undefined)
    const builderSaving = door ? door.builderSaving : ownBuilder
    const show = testDoor ? testDoor.noteOnPage() : null

    let night = door?.night
    // A night saved in this browser comes first: the builder's run was cleared at its cut.
    if (!night && !door && ownNight?.found) {
      say(null)
      night = ((await firstScreen(ownNight.found, Date.now(), () => ownNight.clear())) ?? undefined) as BreachAct | undefined
    }
    if (night) {
      playNight(night, night.seed, nightSaving)
      if (door && show) door.arm(() => {}, show, true)
    } else {
      let run: FbRun | undefined
      const found = builderSaving?.found
      if (found && !found.ok) await firstScreen({ ok: false, reason: 'otherRules' }, Date.now(), () => {})
      else if (found?.ok) {
        const where = whereBuilt(flowReplay(found.run))
        if (await firstBuilderScreen(where, found.savedAt, Date.now(), () => builderSaving?.clear())) run = found.run
      }
      const { startFbGame } = await import('./app/fbGame.ts')
      const toNight = (park: FbPark, parkSeed: number, atDoor: boolean, byClick: boolean): void => {
        // The verdict's click is the cut, as the IPO card's was: it holds the mouse, and the night starts
        // at once. Asked first, while the click's gesture lasts: making the night takes a while.
        if (byClick && !headless) void Promise.resolve(stage.renderer.domElement.requestPointerLock()).catch(() => {})
        // The cut clears the builder's save; a test door's B leaves the player's own run as it was before it.
        if (!door) builderSaving?.clear()
        game.dispose()
        const act = door ? door.cut(park, parkSeed, atDoor) : nightOf(park, parkSeed as Seed).act
        playNight(act, act.seed, nightSaving, byClick)
      }
      const game = startFbGame(stage, run?.seed ?? seed, {
        headless,
        run,
        at: door?.park,
        onStep: (r) => builderSaving?.save(r),
        onCut: (park) => toNight(park, game.seed, false, true),
      })
      window.__fb = game.hooks
      // A run that cannot be saved is lost on a reload, so the browser asks first once something is built.
      if (!headless) {
        window.addEventListener('beforeunload', (e) => {
          if (game.hooks.phase() !== 'end' && builderSaving && !builderSaving.works && game.run().steps.some((s) => s.kind === 'act')) e.preventDefault()
        })
      }
      if (builderSaving && !builderSaving.works) tellNoSave()
      if (door && show) door.arm((atDoor) => toNight(game.park(), game.seed, atDoor, false), show, false)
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
