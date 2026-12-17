/**
 * Unit `shell`. The app: one GameState, the fixed-step loop (src/game/tech/loop.ts), the act flow
 * that mounts the right screen for `viewOf`, and window.__dino (src/contract/hooks.ts,
 * docs/dev/headless.md).
 */
import type { DinoAct, DinoHooks } from '../../contract/hooks.ts'
import type { Advance, GameEvent, GameInput, GameState } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { ConsoleCommand } from '../../contract/operations.ts'
import type { ScreenUi, ScreenView, SoundCue } from '../../contract/view.ts'
import { advanceGame, newGame } from '../../core/game.ts'
import { isNotImplemented } from '../../core/todo.ts'
import { breachScenery, penWalkScenery } from '../../core/view/firstPersonView.ts'
import { IDLE_UI, screenOf, viewOf } from '../../core/view/screen.ts'
import { soundsFor } from '../../core/view/sounds.ts'
import type { Stage } from '../../gfx/stage.ts'
import { mountBuilder } from '../builder/builderScreen.ts'
import { mountConsole } from '../console/consoleScreen.ts'
import { mountFirstPerson } from '../fp/fpScreen.ts'
import type { Screen, ScreenHost } from '../screens.ts'
import { createSoundPlayer, type Listener, type SoundPlayer } from '../sound/sound.ts'
import { bindInput, createInput, firstPersonOf, type Input } from '../tech/input.ts'
import { createLoop } from '../tech/loop.ts'
import { mountCard } from './cards.ts'

// ---------------------------------------------------------------- the session: state and input, no DOM

/** The game as the shell holds it: the state, the screens' UI state, held input and queued console commands. */
export interface Session {
  readonly game: GameState
  readonly ui: ScreenUi
  readonly input: Input
  /** Events of the advances since the last `takeEvents`. */
  readonly events: readonly GameEvent[]
  /** `window.__dino.act`: a discrete input is applied at once; first-person and console input is held for the next ticks. */
  act(input: DinoAct): Advance | null
  /** A discrete input, applied at once. */
  apply(input: GameInput): Advance
  /** A console command for the next operations tick; several go one per tick, in order. */
  console(command: ConsoleCommand): void
  setUi(ui: Partial<ScreenUi>): void
  /** One 30 Hz tick: the held input (and its presses) to a pen walk or the breach, or the next command to operations. */
  tick(): void
  takeEvents(): GameEvent[]
}

export function createSession(start: GameState, advance: (state: GameState, input: GameInput) => Advance = advanceGame): Session {
  let game = start
  let ui = IDLE_UI
  let events: GameEvent[] = []
  const commands: ConsoleCommand[] = []
  const input = createInput()

  const run = (gameInput: GameInput): Advance => {
    const result = advance(game, gameInput)
    if (!result.ok) return result
    game = result.state
    events.push(...result.events)
    for (const event of result.events) {
      // A new act starts with the screens' UI at rest; a new day closes the rebuild (r56).
      if (event.kind === 'actChanged') ui = IDLE_UI
      if (event.kind === 'dayStarted') ui = { ...ui, rebuilding: false }
    }
    return result
  }

  const tick = (): void => {
    const fp = firstPersonOf(input.take())
    switch (game.act) {
      case 'seed':
        if (game.walk) run({ act: 'seed', input: { kind: 'walk', input: fp } })
        return
      case 'build':
        if (game.walk) run({ act: 'build', input: { kind: 'walk', input: fp } })
        return
      case 'operations':
        // During the test ride the day runs on walk ticks; console commands wait for the console.
        if (game.walk) run({ act: 'operations', input: { kind: 'walk', input: fp } })
        else run({ act: 'operations', input: { kind: 'tick', input: { command: commands.shift() ?? null } } })
        return
      case 'breach':
        run({ act: 'breach', input: fp })
        return
      case 'demoDay':
      case 'ipo':
      case 'ending':
        return
    }
  }

  return {
    get game() {
      return game
    },
    get ui() {
      return ui
    },
    get events() {
      return events
    },
    input,
    act(dino) {
      if ('hold' in dino) {
        input.act(dino.hold)
        return null
      }
      if (dino.act === 'breach') {
        input.act(dino.input)
        return null
      }
      if (dino.act === 'seed' || dino.act === 'build' || dino.act === 'operations') {
        const inner = dino.input
        if (inner.kind === 'walk') {
          input.act(inner.input)
          return null
        }
        if (inner.kind === 'tick') {
          if (inner.input.command) commands.push(inner.input.command)
          return null
        }
      }
      return run(dino)
    },
    apply: run,
    console: (command) => commands.push(command),
    setUi(next) {
      ui = { ...ui, ...next }
    },
    tick,
    takeEvents() {
      const taken = events
      events = []
      return taken
    },
  }
}

// ---------------------------------------------------------------- the app: screens, loop, sound, window.__dino

export interface App {
  readonly hooks: DinoHooks
}

/** A mounted screen behind one type: it draws the view it was mounted for, or a placeholder panel. */
interface Mounted {
  readonly key: string
  draw(view: ScreenView | null, frameSeconds: number): void
  dispose(): void
}

/** Runs `build`; null when it reached a stub of an unfinished unit, which `what` then names. */
function attempt<T>(build: () => T, missing: string[]): T | null {
  try {
    return build()
  } catch (error) {
    if (!isNotImplemented(error)) throw error
    missing.push(error.what)
    return null
  }
}

/** Remount when this changes: another screen, another act, another pen walk. */
function mountKey(game: GameState, ui: ScreenUi): string {
  const screen = screenOf(game, ui)
  const walk = 'walk' in game && game.walk ? `:${game.walk.purpose}:${game.walk.pen}` : ''
  return `${screen}:${game.act}${walk}`
}

/** A screen for views of `kind`; the key changes with the screen, so a view of another kind never reaches it. */
function typed<V extends ScreenView['view']>(kind: ScreenView['screen'], screen: Screen<V>) {
  return {
    draw(view: ScreenView | null, frameSeconds: number) {
      if (view?.screen === kind) screen.draw(view.view as V, frameSeconds)
    },
    dispose: () => screen.dispose(),
  }
}

function mountScreen(game: GameState, ui: ScreenUi, host: ScreenHost, missing: string[]): Omit<Mounted, 'key'> | null {
  switch (screenOf(game, ui)) {
    case 'builder':
      return attempt(() => typed('builder', mountBuilder(host)), missing)
    case 'console':
      return attempt(() => typed('console', mountConsole(host)), missing)
    case 'card':
      return attempt(() => typed('card', mountCard(host)), missing)
    case 'firstPerson': {
      const scenery = attempt(() => {
        if (game.act === 'breach') return breachScenery(game.level, game.park)
        if ((game.act === 'seed' || game.act === 'build' || game.act === 'operations') && game.walk) return penWalkScenery(game.park, game.walk)
        throw new Error(`no first-person scenery for the ${game.act} act`)
      }, missing)
      return scenery && attempt(() => typed('firstPerson', mountFirstPerson(host, scenery)), missing)
    }
  }
}

const ACT_TITLES: Readonly<Record<GameState['act'], string>> = {
  seed: 'The seed round',
  demoDay: 'Demo day',
  build: 'Series A',
  operations: 'Operations',
  ipo: 'The IPO',
  breach: 'The breach',
  ending: 'The ending',
}

/** Stands in for a screen whose unit has not landed: it names the act, the screen and what is missing. */
const SCREEN_NAMES: Readonly<Record<ScreenView['screen'], string>> = {
  builder: 'builder',
  console: 'console',
  firstPerson: 'first-person view',
  card: 'card',
}

function placeholder(host: ScreenHost, game: () => GameState, screen: ScreenView['screen'], missing: readonly string[]): Omit<Mounted, 'key'> {
  const panel = document.createElement('section')
  panel.className = 'panel placeholder'
  const title = document.createElement('h2')
  const body = document.createElement('p')
  const waiting = document.createElement('p')
  waiting.className = 'muted'
  waiting.textContent = missing.length ? `Not built yet: ${missing.join(', ')}.` : ''
  panel.append(title, body, waiting)
  host.overlay.append(panel)
  return {
    draw() {
      const state = game()
      title.textContent = ACT_TITLES[state.act]
      body.textContent = `The ${SCREEN_NAMES[screen]} goes here.`
    },
    dispose: () => panel.remove(),
  }
}

function listenerOf(view: ScreenView | null): Listener | null {
  if (view?.screen !== 'firstPerson') return null
  const { at, yaw } = view.view.camera
  return { ...at, yaw }
}

function soundsOf(view: ScreenView | null, events: readonly GameEvent[]): readonly SoundCue[] {
  return view && view.screen !== 'card' ? view.view.sounds : soundsFor(events)
}

/**
 * The browser host. `headless` stops the frame loop and the sound: the clock moves only through
 * hooks.step. `start` replaces the new game, for a page opened on a fixture.
 */
export function createApp(stage: Stage, seed: Seed, options: { readonly headless: boolean; readonly start?: GameState }): App {
  const session = createSession(options.start ?? newGame(seed))
  const overlay = document.createElement('div')
  overlay.className = 'overlay'
  document.body.append(overlay)
  const canvas = stage.renderer.domElement
  const sound: SoundPlayer | null = options.headless ? null : createSoundPlayer()
  const firstPerson = () => screenOf(session.game, session.ui) === 'firstPerson'
  bindInput(canvas, session.input, firstPerson)

  const host: ScreenHost = {
    stage,
    overlay,
    act: (input) => session.apply(input),
    hold: (input) => session.input.act(input),
    console: (command) => session.console(command),
    setUi: (ui) => session.setUi(ui),
  }

  let mounted: Mounted | null = null
  let time = 0
  const draw = (frameSeconds: number): void => {
    const { game, ui } = session
    const events = session.takeEvents()
    const missing: string[] = []
    const view = attempt(() => viewOf(game, ui, events), missing)
    const key = mountKey(game, ui) + (view ? '' : ':placeholder')
    if (mounted?.key !== key) {
      mounted?.dispose()
      overlay.replaceChildren()
      session.input.releaseAll()
      if (!firstPerson() && document.pointerLockElement === canvas) document.exitPointerLock()
      const screen = (view && mountScreen(game, ui, host, missing)) ?? placeholder(host, () => session.game, screenOf(game, ui), missing)
      mounted = { key, ...screen }
    }
    mounted.draw(view, frameSeconds)
    sound?.play(soundsOf(view, events), listenerOf(view))
    stage.render()
  }

  const loop = createLoop(
    {
      step: () => session.tick(),
      render(_alpha, frameSeconds) {
        time += frameSeconds
        draw(frameSeconds)
      },
    },
    { headless: options.headless },
  )

  const hooks: DinoHooks = {
    ready: false,
    state: () => ({ time, game: session.game, screen: screenOf(session.game, session.ui) }),
    view: () => viewOf(session.game, session.ui, session.events),
    act: (input) => session.act(input),
    step: (seconds) => loop.advance(seconds),
  }
  return { hooks }
}
