/**
 * The page's entry (unit `shell`). A plain page is the whole game in one save (R314, running/runDay.ts): the zoo that runs by itself and
 * all that comes after it. Everything else an address can ask for is the test page's (public/test/) or a tool's, each fetched only then:
 *
 *   ?day=run              the game too; with &park=, &at= or &escape= a variant of the zoo (running/testDays.ts)
 *   ?park= ?islandcut=    a test park or a test island (app/testParks.ts)
 *   ?areas=1              the island of areas at the landing (areas/startAreas.ts)
 *   ?move=1               the move on a scripted zoo (move/moveScreen.ts), then the island
 *   ?state=<file> ?fixture=breach|ending   a saved or hand-built moment (app/devStates.ts)
 *
 * `?seed=N` picks the run's seed. `?headless=1` moves the clock only through the page's hooks and saves nothing (docs/dev/headless.md).
 */
import { seedOf } from '../core/ids.ts'
import { isNotImplemented } from '../core/todo.ts'
import { createStage, type Stage } from '../gfx/stage.ts'

const params = new URLSearchParams(location.search)
const headless = params.get('headless') === '1'
// A person's new run gets a site of its own, so "Play again" is not the same map; a scripted page stays on seed 1. The range is the
// seeds the scripted players and the placement tests cover.
const PLAYED_SEEDS = 60
const seed = seedOf(Number(params.get('seed') ?? (headless ? 1 : 1 + Math.floor(Math.random() * PLAYED_SEEDS))))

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
/** A line that goes away by itself. */
function tell(text: string): void {
  say(text)
  setTimeout(() => {
    if (document.getElementById('status')?.textContent === text) say(null)
  }, 15_000)
}
let toldNoSave = false
function tellNoSave(): void {
  if (toldNoSave) return
  toldNoSave = true
  tell('This browser will not let Dinopark save (a private window, or site data turned off): a reload or a closed tab ends the run.')
}

say(null)
try {
  if (params.has('move')) {
    const [{ openMove }, { playIsleDay }, { zooLeft }] = await Promise.all([import('./move/moveScreen.ts'), import('./areas/isleDay.ts'), import('../core/areas/zoo.ts')])
    const moveSeed = Number(params.get('seed') ?? 1)
    ;(window as unknown as { __move?: unknown }).__move = openMove(document.body, stage, {
      seed: moveSeed,
      headless,
      onIsland: (moved) => playIsleDay(stage, { seed: moveSeed, headless, zoo: zooLeft(moved.park, moved.moved!.cashM) }),
    })
  } else if (params.has('areas')) {
    const { startAreas } = await import('./areas/startAreas.ts')
    await startAreas(stage, params, { headless, save: !headless, tellNoSave })
  } else if (params.has('state') || params.has('fixture')) {
    const { openDevState } = await import('./app/devStates.ts')
    await openDevState(stage, params, headless)
  } else if (params.has('day') && ['park', 'at', 'escape', 'played'].some((k) => params.has(k))) {
    const { openTestDay } = await import('./running/testDays.ts')
    await openTestDay(stage, params, seed, headless)
  } else if (['park', 'attack', 'islandcut'].some((k) => params.has(k))) {
    const { openTestPark } = await import('./app/testParks.ts')
    await openTestPark(stage, params, seed, headless)
  } else {
    const { playGame } = await import('./running/runDay.ts')
    await playGame(stage, { seed, headless, save: !headless, tellNoSave, tell })
  }
} catch (error) {
  if (!isNotImplemented(error)) throw error
  // The run cannot start until the act it starts in exists.
  say(`Dinopark cannot start yet. Not built: ${error.what}.`)
}
