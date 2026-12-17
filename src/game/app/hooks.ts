/**
 * Unit `shell`. The app: one GameState, the fixed-step loop (src/game/tech/loop.ts), the act flow
 * that mounts the right screen for `viewOf`, and window.__dino (src/contract/hooks.ts,
 * docs/dev/headless.md).
 */
import type { PlayerState } from '../../contract/breach.ts'
import type { DinoHooks } from '../../contract/hooks.ts'
import type { Advance, GameEvent, GameInput, GameState } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { ScreenUi, ScreenView, SoundCue } from '../../contract/view.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { PEN_WALK } from '../../core/data/risk.ts'
import { newGame } from '../../core/game.ts'
import { SAVE_EVENTS } from '../../core/save.ts'
import { isNotImplemented } from '../../core/todo.ts'
import { breachScenery, penWalkScenery } from '../../core/view/firstPersonView.ts'
import { screenOf, viewOf } from '../../core/view/screen.ts'
import { helpLine } from '../../core/view/help.ts'
import { soundsFor } from '../../core/view/sounds.ts'
import type { Stage } from '../../gfx/stage.ts'
import { mountBuilder } from '../builder/builderScreen.ts'
import { mountConsole } from '../console/consoleScreen.ts'
import { mountFirstPerson } from '../fp/fpScreen.ts'
import { createOpeningSounds } from '../fp/opening/sounds.ts'
import type { Screen, ScreenHost } from '../screens.ts'
import { createSoundPlayer, type Listener, type SoundPlayer } from '../sound/sound.ts'
import { bindInput } from '../tech/input.ts'
import { createLoop } from '../tech/loop.ts'
import { bindTouch } from '../tech/touch.ts'
import { mountCard } from './cards.ts'
import { lookSpeedControl } from './lookSpeed.ts'
import type { Saving } from './saving.ts'
import { createSession } from './session.ts'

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

/** The player the first-person camera follows, in the breach or a pen walk. */
function playerOf(game: GameState): PlayerState | null {
  if (game.act === 'breach') return game.breach.player
  return 'walk' in game && game.walk ? game.walk.player : null
}

/** A move between two ticks longer than this is a jump (a reload at a station), drawn at once. */
const JUMP_METRES = 2
const PITCH_LIMIT = Math.min(PLAYER.pitchLimit, PEN_WALK.maxPitch)

/**
 * A display draws more often than the 30 Hz tick. The eye goes `alpha` of the way from the player
 * before the last tick (`then`) to the player now, and the mouse look not yet ticked is added, so
 * walking and looking move every frame instead of every tick.
 */
export function betweenTicks(view: ScreenView | null, then: PlayerState | null, now: PlayerState | null, look: { yaw: number; pitch: number }, alpha: number): ScreenView | null {
  if (view?.screen !== 'firstPerson') return view
  const { camera } = view.view
  const lag = then && now && Math.hypot(now.at.x - then.at.x, now.at.z - then.at.z) < JUMP_METRES ? 1 - alpha : 0
  const back = (from: number, to: number) => to - (to - from) * lag
  const at = { ...camera.at, x: back(then?.at.x ?? 0, camera.at.x), z: back(then?.at.z ?? 0, camera.at.z) }
  const walked = back(then?.walkedMetres ?? 0, camera.walked)
  const pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, camera.pitch + look.pitch))
  return { ...view, view: { ...view.view, camera: { ...camera, at, walked, yaw: camera.yaw + look.yaw, pitch } } }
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
 * hooks.step. `start` replaces the new game, for a page opened on a fixture or a continued run.
 * `saving` saves the run after each discrete input, at SAVE_EVENTS and when the page is hidden or
 * left; never on a plain tick.
 */
export function createApp(stage: Stage, seed: Seed, options: { readonly headless: boolean; readonly start?: GameState; readonly saving?: Saving }): App {
  const session = createSession(options.start ?? newGame(seed))
  const { saving } = options
  /** A discrete input was accepted since the last draw, which saves it. */
  let unsaved = false
  const apply = (input: GameInput): Advance => {
    const result = session.apply(input)
    if (result.ok) unsaved = true
    return result
  }
  if (saving) {
    // Phones close a tab without beforeunload; pagehide and hidden come first.
    const saveNow = () => saving.save(session.game)
    window.addEventListener('pagehide', saveNow)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') saveNow()
    })
  }
  const overlay = document.createElement('div')
  overlay.className = 'overlay'
  document.body.append(overlay)
  // The first-run help line: what to do next, one sentence on every screen.
  const help = document.createElement('div')
  help.className = 'help'
  document.body.append(help)
  const canvas = stage.renderer.domElement
  const sound: SoundPlayer | null = options.headless ? null : createSoundPlayer()
  const openingSounds = createOpeningSounds()
  const firstPerson = () => screenOf(session.game, session.ui) === 'firstPerson'
  bindInput(canvas, session.input, firstPerson)
  const touch = options.headless ? null : bindTouch(canvas, session.input)

  // The mouse looks only while the view holds it. A sign says to click until it does; after Esc (or
  // leaving the window) gives the mouse back, the first-person half also waits for that click, as
  // it does when the page opens on it (a continued breach), so the night never runs unwatched.
  // The sign carries the look speed's slider.
  const sign = document.createElement('div')
  sign.className = 'lock'
  sign.hidden = true
  const signLine = document.createElement('div')
  const lookSpeed = lookSpeedControl(session.input, !options.headless)
  sign.append(signLine, lookSpeed)
  document.body.append(sign)
  let away = false
  if (!options.headless) {
    document.addEventListener('pointerlockchange', () => {
      away = document.pointerLockElement !== canvas && firstPerson()
    })
    // Anywhere, so a click on the strongpoint's Contain or Escape button counts too; a finger too.
    // Not the slider: setting the look speed keeps the pause.
    window.addEventListener('pointerdown', (e) => {
      if (!(e.target instanceof Node && lookSpeed.contains(e.target))) away = false
    })
  }
  /** The player before the last tick, for drawing the eye between ticks. */
  let previous: PlayerState | null = null

  const host: ScreenHost = {
    stage,
    overlay,
    act: apply,
    hold: (input) => session.input.act(input),
    console: (command) => session.console(command),
    setUi: (ui) => session.setUi(ui),
  }

  let mounted: Mounted | null = null
  let time = 0
  const draw = (alpha: number, frameSeconds: number): void => {
    const { game, ui } = session
    const events = session.takeEvents()
    if (saving && (unsaved || events.some((e) => SAVE_EVENTS.has(e.kind)))) saving.save(game)
    unsaved = false
    const missing: string[] = []
    const view = attempt(() => viewOf(game, ui, events), missing)
    const key = mountKey(game, ui) + (view ? '' : ':placeholder')
    if (mounted?.key !== key) {
      const opening = mounted === null
      mounted?.dispose()
      overlay.replaceChildren()
      session.input.releaseAll()
      away = opening && !options.headless && firstPerson()
      if (!firstPerson() && document.pointerLockElement === canvas) document.exitPointerLock()
      const screen = (view && mountScreen(game, ui, host, missing)) ?? placeholder(host, () => session.game, screenOf(game, ui), missing)
      mounted = { key, ...screen }
    }
    // Headless draws each tick exactly as it is.
    mounted.draw(options.headless ? view : betweenTicks(view, previous, playerOf(game), session.input.pendingLook(), alpha), frameSeconds)
    const touchUp = touch?.sync(firstPerson()) ?? false
    sign.hidden = options.headless || !firstPerson() || (touchUp ? !away : document.pointerLockElement === canvas)
    const say = away ? `Paused. ${touchUp ? 'Touch' : 'Click'} the view to go on.` : 'Click the view to look around.'
    if (signLine.textContent !== say) signLine.textContent = say
    const line = helpLine(game, ui, touchUp ? 'touch' : 'keys')
    if (help.textContent !== line) help.textContent = line
    sound?.play([...soundsOf(view, events), ...openingSounds(view)], listenerOf(view))
    stage.render()
  }

  const loop = createLoop(
    {
      step() {
        previous = playerOf(session.game)
        if (!away) session.tick()
      },
      render(alpha, frameSeconds) {
        time += frameSeconds
        draw(alpha, frameSeconds)
      },
    },
    { headless: options.headless },
  )

  const hooks: DinoHooks = {
    ready: false,
    state: () => ({ time, game: session.game, screen: screenOf(session.game, session.ui) }),
    view: () => viewOf(session.game, session.ui, session.events),
    act: (input) => {
      const result = session.act(input)
      if (result?.ok) unsaved = true
      return result
    },
    step: (seconds) => loop.advance(seconds),
  }
  return { hooks }
}
