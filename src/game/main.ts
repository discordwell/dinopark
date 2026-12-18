// The app shell (unit `shell`): boots the stage and the app, and installs window.__dino.
// `?headless=1` moves the clock only through window.__dino.step (docs/dev/headless.md).
// `?seed=N` picks the run's seed. `?fixture=breach|ending` opens a hand-built state (src/testing)
// for checking the screens before the acts that lead there exist. `?state=<file>` opens a GameState
// saved as JSON beside the page (a dev and proof tool: open any moment of a run without replaying it).
// A plain page (none of these) saves the run in localStorage and offers to continue it (app/saving.ts).
// `?park=` and `?attack=` open the test door (app/testDoor.ts, listed at public/test/): only then is it loaded.
import type { GameState } from '../contract/game.ts'
import { seedOf, tickOf } from '../core/ids.ts'
import { worthKeeping } from '../core/save.ts'
import { isNotImplemented } from '../core/todo.ts'
import { createStage, type Stage } from '../gfx/stage.ts'
import { firstScreen } from './app/continue.ts'
import { createApp } from './app/hooks.ts'
import { openSaving } from './app/saving.ts'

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

// Round twelve, while it is built: `?frontback` opens the builder of 04 (front and back). Nothing links to it.
if (params.has('frontback')) {
  const { startFbGame } = await import('./app/fbGame.ts')
  const game = startFbGame(stage, seed, { headless })
  ;(window as unknown as { __fb: unknown }).__fb = game.hooks
  say(null)
} else try {
  const own = plain ? openSaving(tellNoSave) : null
  const door = testing ? (await import('./app/testDoor.ts')).openTestDoor(params, own) : null
  const saving = door?.saving ?? own
  let start = door?.start ?? (await saved(params.get('state'))) ?? (await fixture(params.get('fixture')))
  if (saving?.found) {
    say(null)
    start = (await firstScreen(saving.found, Date.now(), () => saving.clear())) ?? undefined
  }
  const app = createApp(stage, seed, { headless, start, saving: saving ?? undefined, ui: door?.ui })
  window.__dino = app.hooks
  // A reload, a closed tab or the mouse's back button would end a run that cannot be saved, so the
  // browser asks first once the park has a building, until the ending card. A run that saves is
  // saved here (and again on pagehide) and waits behind Continue, so nothing is asked.
  if (!headless) {
    window.addEventListener('beforeunload', (e) => {
      const { game } = app.hooks.state()
      saving?.save(game)
      if (!saving?.works && worthKeeping(game)) e.preventDefault()
    })
  }
  say(null)
  if (saving && !saving.works) tellNoSave()
  if (door) door.arm(app, (await import('./app/testDoor.ts')).noteOnPage())
  app.hooks.step(0)
  app.hooks.ready = true
} catch (error) {
  if (!isNotImplemented(error)) throw error
  // The run cannot start until the act it starts in exists.
  say(`Dinopark cannot start yet. Not built: ${error.what}.`)
}
