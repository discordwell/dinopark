/**
 * Unit `shell`. The app: one GameState, the fixed-step loop (src/game/tech/loop.ts), the act flow
 * that mounts the right screen for `viewOf`, and window.__dino (src/contract/hooks.ts,
 * docs/dev/headless.md).
 */
import type { PlayerState } from '../../contract/breach.ts'
import type { DinoHooks } from '../../contract/hooks.ts'
import type { Advance, EndingCard, GameEvent, GameInput, GameState } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { FirstPersonView, SceneryView, ScreenUi, ScreenView, SoundCue, Vec3 } from '../../contract/view.ts'
import { NIGHT_TYPE, writesInDots } from '../horror/dotType.ts'
import { PLAYER, WAKE } from '../../core/data/breach.ts'
import { SEAT_NIGHT } from '../../core/data/seat.ts'
import { looksFrom } from '../../core/view/seatView.ts'
import { SAVE_EVENTS, worthKeeping } from '../../core/save.ts'
import { isNotImplemented } from '../../core/todo.ts'
import { faced } from '../../core/breach/nightFace.ts'
import { postsOf } from '../../core/breach/posts.ts'
import { breachScenery } from '../../core/view/firstPersonView.ts'
import { screenOf, viewOf } from '../../core/view/screen.ts'
import { visitScenery } from '../../core/visit/notHere.ts'
import { helpLine } from '../../core/view/help.ts'
import { soundsFor } from '../../core/view/sounds.ts'
import type { Stage } from '../../gfx/stage.ts'
import { mountFirstPerson, mounting } from '../fp/fpScreen.ts'
import { createOpeningSounds } from '../fp/opening/sounds.ts'
import type { Screen, ScreenHost } from '../screens.ts'
import { createLastHearing } from '../fp/death.ts'
import { mountCorner } from '../sound/corner.ts'
import { keysAre } from '../front/keys.ts'
import { hasNowBeen, onSettings } from '../front/settings.ts'
import { isStopped } from '../front/stopped.ts'
import { sceneOf, type SoundScene } from '../sound/scene.ts'
import { createSoundPlayer, type Listener, type SoundPlayer } from '../sound/sound.ts'
import { bindInput } from '../tech/input.ts'
import { createLoop } from '../tech/loop.ts'
import { bindTouch } from '../tech/touch.ts'
import { mountCard } from './cards.ts'
import { pauseKeys } from '../fp/pauseKeys.ts'
import type { Saving } from './saving.ts'
import { createSession } from './session.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Journey } from '../../contract/journey.ts'
import { legOver, veilOf } from '../../core/journey/clock.ts'
import { closedLeg } from '../../core/journey/gates.ts'
import { isleSheetOf } from '../../core/paper/isle.ts'

// ---------------------------------------------------------------- the app: screens, loop, sound, window.__dino

export interface App {
  readonly hooks: DinoHooks
  /** The first picture of it is up: at once, or with `behind` once it is built a piece a frame. */
  readonly settled: Promise<void>
  /** The test door (app/testDoor.ts): replaces the run with `next`; a first-person state waits for a click, as a page opened on one does. */
  replace(next: GameState): void
  /** Takes the night off the page (the morning after comes on the same stage): its screens, sound and clock stop. */
  dispose(): void
}

/**
 * The night's hand-back to the park (round fourteen; the builder lane's, on both sides of the line).
 * `ended` is told once, when the night's ending card comes, with the night's level and the card: the
 * page saves the morning then, so a reload on the card opens the morning. The card's one button then
 * calls `go` in place of going back to the park (help.ts's NIGHT_OVER).
 */
export interface MorningHook {
  /**
   * Non-null when there is a morning to go to (the card's button then leads there): the morning's line for
   * each of the lost, where they stood, which the card says as the morning's map does (R137).
   */
  ended(level: BreachLevel, card: EndingCard, journey?: Journey): readonly string[] | null
  go(): void
}

/** The night across the island (R339): whoever knows the island lays its legs for the page that plays them (app/journeyLegs.ts). */
export interface LegsHook {
  /** Told a few times a second how the night stands, so that the next leg is laid off the page while he is on his way to it. */
  ahead(act: BreachAct): void
  /** He is through the gate: the next leg, stepped into; null while it is still being laid. */
  next(act: BreachAct): BreachAct | null
}

/** A visit by night is over: he left it, or one of his own had him. */
export type VisitOver = 'left' | 'caught'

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

/** Remount when this changes: another screen or another act. */
function mountKey(game: GameState, ui: ScreenUi): string {
  // Each leg of the journey is a level of its own.
  const leg = game.act === 'breach' && game.journey !== undefined ? `:${game.journey.seen.length}${game.journey.leg.kind}` : ''
  return `${screenOf(game, ui)}:${game.act}${leg}`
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

function mountScreen(game: GameState, ui: ScreenUi, host: ScreenHost, missing: string[], morning: (() => void) | null): Omit<Mounted, 'key'> | null {
  switch (screenOf(game, ui)) {
    case 'builder':
    case 'console':
      // The zoo is built on its own screen (running/runGame.ts) and this app plays the night;
      // a state of the first builder's acts (a dev page's ?state=) has no screen.
      missing.push('the first builder (gone since round twelve)')
      return null
    case 'card':
      return attempt(() => typed('card', mountCard(host, morning)), missing)
    case 'firstPerson': {
      const scenery = attempt(() => sceneryOf(game), missing)
      return scenery && attempt(() => typed('firstPerson', mountFirstPerson(host, scenery)), missing)
    }
  }
}
/** All that stands still in a night's frame, and what its screen is told once. */
function sceneryOf(game: GameState): SceneryView {
  if (game.act !== 'breach') throw new Error(`no first-person scenery for the ${game.act} act`)
  // The posts the hunters keep off are read from the scenery once a night: here, not in the tick that first asks (posts.ts).
  postsOf(game)
  const stands = breachScenery(game.level, game.park, game.risk)
  return { ...(game.visit === undefined ? stands : visitScenery(game.visit, stands)),...(faced(game.breach) ? { horror: true as const } : {}), ...(game.journey === undefined ? {} : { isle: { ...isleSheetOf(game.journey), ...(game.level.isleAsLeft === undefined ? {} : { asLeft: game.level.isleAsLeft }) } }) }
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

/**
 * The one box over the first-person view (look round twenty-five, stranger T): how to look around until the view has
 * first held the mouse (`looked`), then, while the mouse is away, that the night waits.
 */
export function signSays(away: boolean, looked: boolean, touch: boolean): string {
  const press = touch ? 'Touch' : 'Click'
  return away && looked ? `Paused. ${press} to continue.` : `${press} to look around.`
}

/** The player the first-person camera follows: only the breach has one (R31). */
function playerOf(game: GameState): PlayerState | null {
  return game.act === 'breach' ? game.breach.player : null
}

/** Seconds between two saves of a night in which nothing else called for one: a crash loses no more than this. */
const SAVES_EVERY = 10

/** The sign over the view and what stands on it. It comes with the night, so that the page names nothing of one. */
const SIGN_CSS = `
/* The sign over the view (src/game/app/hooks.ts), in the night's own lettering (horror/dotType.ts): whole dots, so its sizes are tens. Clicks pass through to the view. */
.lock { position: fixed; left: 50%; top: 58%; translate: -50% 0; scale: var(--words, 1); z-index: 5; pointer-events: none;
  background: rgb(4 8 10 / 0.9); color: #d5dfda; font: 400 20px/30px ${NIGHT_TYPE}; text-transform: uppercase; text-align: center; padding: 14px 22px; border: 2px solid #2f4047; }
.lock[hidden] { display: none; }
/* With its keys it is tall: whole in the middle, by its own height and no number of ours, which the list had outgrown (fault 670: its Settings ran out of a window 540 high). */
.lock:has(.keys:not([hidden])) { top: 8px; bottom: 8px; height: fit-content; max-height: calc((100vh - 16px) / var(--words, 1)); margin-block: auto; box-sizing: border-box; overflow-y: auto; }
.lock button { display: block; margin: 12px auto 2px; pointer-events: auto; cursor: pointer; background: #131d22; color: #d5dfda; border: 2px solid #53666c; padding: 6px 18px; font: inherit; text-transform: inherit; }
.lock button:hover, .lock button:focus-visible { background: #d5dfda; color: #0a1013; outline: none; }
.lock .keys { display: grid; grid-template-columns: auto auto; justify-content: center; gap: 2px 26px; margin: 14px 0; font: inherit; text-align: left; }
.lock .keys[hidden] { display: none; }
.lock .keys dt { text-align: right; color: #8fa3a4; }
.lock .keys dd { margin: 0; }
@media (max-height: 600px) { .lock:has(.keys:not([hidden])) { line-height: 24px; padding-block: 8px; } .lock .keys { margin: 6px 0; } }
`

/** A move between two ticks longer than this is a jump (a reload at a station), drawn at once. */
const JUMP_METRES = 2
const PITCH_LIMIT = PLAYER.pitchLimit

/**
 * R438: the same in the front seat of his coaster, which goes at 20 metres a second, turns, climbs and leans: the seat, the train and his hands on the bar go back by their share of the tick's move and turn, and his own head is turned in it by the
 * mouse as it is now.
 */
function seatBetween(view: FirstPersonView, rides: NonNullable<FirstPersonView['rides']>, now: PlayerState, look: { yaw: number; pitch: number }, lag: number, moved: Vec3): FirstPersonView {
  const { pose, turned } = rides.seat!, { camera } = view
  const seat = { yaw: pose.yaw - turned.yaw * lag, pitch: pose.pitch - turned.pitch * lag, roll: pose.roll - turned.roll * lag }
  const looks = looksFrom(seat, now.yaw + look.yaw - pose.yaw, Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, now.pitch + look.pitch)))
  const back = (p: Vec3): Vec3 => ({ x: p.x - moved.x, y: p.y - moved.y, z: p.z - moved.z })
  // What is within an arm of his eye turns about that with the seat, or it would tremble in every curve.
  const about = (p: Vec3): Vec3 => {
    const c = Math.cos(-turned.yaw * lag), s = Math.sin(-turned.yaw * lag), x = p.x - camera.at.x, z = p.z - camera.at.z
    return back({ x: camera.at.x + c * x + s * z, y: p.y, z: camera.at.z + c * z - s * x })
  }
  const train = new Set(rides.entities), { hands } = view
  return {
    ...view,
    camera: { ...camera, at: back(camera.at), ...looks },
    ...(lag === 0 ? {} : {
      entities: view.entities.map((e) => (train.has(e.key) ? { ...e, at: Math.hypot(e.at.x - camera.at.x, e.at.z - camera.at.z) < 2.2 ? about(e.at) : back(e.at), facing: e.facing - turned.yaw * lag, tilt: (e.tilt ?? 0) - turned.pitch * lag, roll: (e.roll ?? 0) + (turned.roll / SEAT_NIGHT.eye.rolls) * lag } : e)),
      lamps: view.lamps.map((l) => (l.key.startsWith(rides.lamps) ? { ...l, at: back(l.at), ...(l.lightY === undefined ? {} : { lightY: l.lightY - moved.y }) } : l)),
      ...(hands?.wheel === undefined ? {} : { hands: { ...hands, wheel: { ...hands.wheel, left: about(hands.wheel.left), right: about(hands.wheel.right) } } }),
    }),
  }
}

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
  // Back by the player's own move since the tick, so an eye the view puts away from the player (the opening's door) stays put.
  const moved = (axis: 'x' | 'z') => (then && now ? now.at[axis] - then.at[axis] : 0) * lag
  const at = { ...camera.at, x: camera.at.x - moved('x'), z: camera.at.z - moved('z') }
  const walked = back(then?.walkedMetres ?? 0, camera.walked)
  // R222: out through the town's gate the rules turn your look (GateLeave), not the mouse: it goes between ticks as the walk does.
  if (view.view.way?.leaving !== undefined && view.view.way.leaving.free !== true) {
    const turn = then && now ? Math.atan2(Math.sin(now.yaw - then.yaw), Math.cos(now.yaw - then.yaw)) * lag : 0
    return { ...view, view: { ...view.view, camera: { ...camera, at, walked, yaw: camera.yaw - turn, pitch: back(then?.pitch ?? 0, camera.pitch) } } }
  }
  if (view.view.rides?.seat !== undefined && now) return { ...view, view: seatBetween(view.view, view.view.rides, now, look, lag, { x: moved('x'), y: view.view.rides.seat.rose * lag, z: moved('z') }) }
  const pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, camera.pitch + look.pitch))
  // What drives him goes with his eye (playtest far-2: the dashboard gone in one frame of so many, his eye still in the seat's back).
  const { rides, entities, lamps } = view.view, along = <T extends { readonly at: Vec3 }>(e: T): T => ({ ...e, at: { ...e.at, x: e.at.x - moved('x'), z: e.at.z - moved('z') } })
  const carried = rides === undefined || lag === 0 ? {} : { entities: entities.map((e) => (rides.entities.includes(e.key) ? along(e) : e)), lamps: lamps.map((l) => (l.key.startsWith(rides.lamps) ? along(l) : l)) }
  return { ...view, view: { ...view.view, ...carried, camera: { ...camera, at, walked, yaw: camera.yaw + look.yaw, pitch } } }
}

function listenerOf(view: ScreenView | null): Listener | null {
  if (view?.screen !== 'firstPerson') return null
  const { at, yaw } = view.view.camera
  return { ...at, yaw }
}

function soundsOf(view: ScreenView | null, events: readonly GameEvent[]): readonly SoundCue[] {
  return view && view.screen !== 'card' ? view.view.sounds : soundsFor(events)
}

/** So long, milliseconds, the dark between two legs waits for the printed map, most. */
const SHEET_WAITS = 2500

/**
 * The browser host. `headless` stops the frame loop and the sound: the clock moves only through
 * hooks.step. `start` replaces the new game, for a page opened on a fixture or a continued run.
 * `saving` saves the run after each discrete input, at SAVE_EVENTS, every SAVES_EVERY seconds and when the page is hidden or
 * left. A night that cannot be saved asks before it is left.
 */
export function createApp(stage: Stage, options: { readonly headless: boolean; readonly start: GameState; readonly saving?: Saving; readonly ui?: Partial<ScreenUi>; readonly cutByClick?: boolean; /** Something else is drawn over the page, and goes on while the night's screen is built behind it, and until this. */ readonly behind?: boolean | Promise<void>; readonly morning?: MorningHook; readonly legs?: LegsHook; /** He is only visiting (R444, core/visit): told once, how it ended. */ readonly visit?: (how: VisitOver) => void }): App {
  /** The page cut to the night from the player's own click (the zoo's last stake), which holds the mouse: the night does not wait for another. */
  let cutByClick = options.cutByClick ?? false
  // The zoo is built on its own screen (running/runGame.ts); this app plays the night it is handed.
  const session = createSession(options.start)
  if (options.ui) session.setUi(options.ui)
  const { saving, morning } = options
  /** The night's level, kept from the last breach state for the hand-back (the ending's state carries none). */
  let level: BreachLevel | null = options.start.act === 'breach' ? options.start.level : null
  let journey: Journey | undefined
  /** The night as it stood last, from which its last road is closed: no gate does (gates.ts closedLeg). */
  let lastSeen: BreachAct | undefined
  /** The ending has been told to `morning`, and it has a morning to go to. */
  let told = false
  let toMorning = false
  /** The night has been taken off the page: nothing ticks, draws or saves. */
  let stopped = false
  /** What it listens to goes with it: a night that is over is held by nothing, and he may visit many (R444). */
  const gone = new AbortController(), { signal } = gone
  /** A discrete input was accepted since the last draw, which saves it. */
  let unsaved = false
  /** A click the game refused since the last draw: heard as a soft refusal. */
  let refused = false
  const apply = (input: GameInput): Advance => {
    const result = session.apply(input)
    if (result.ok) unsaved = true
    else refused = true
    return result
  }
  if (saving) {
    // Phones close a tab without beforeunload; pagehide and hidden come first.
    const saveNow = () => void (stopped || saving.save(session.game))
    window.addEventListener('pagehide', saveNow, { signal })
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') saveNow()
    }, { signal })
  }
  const onLeave = (e: BeforeUnloadEvent): void => {
    saving?.save(session.game)
    if (!saving?.works && worthKeeping(session.game)) e.preventDefault()
  }
  if (!options.headless && !options.visit) window.addEventListener('beforeunload', onLeave, { signal })
  /** Seconds of the clock at which he was caught; and his visit has been told to be over. */
  let caughtAt: number | null = null, visitOver = false
  const visitEnds = (how: VisitOver): void => { if (options.visit && !visitOver && !stopped) { visitOver = true; options.visit(how) } }
  if (options.visit) window.addEventListener('keydown', (e) => { if (e.code === 'Escape') visitEnds('left') }, { signal })
  const overlay = document.createElement('div')
  overlay.className = 'overlay'
  document.body.append(overlay)
  // The first-run help line: what to do next, one sentence on every screen.
  const help = document.createElement('div')
  help.className = 'help'
  document.body.append(help)
  const canvas = stage.renderer.domElement
  const sound: SoundPlayer | null = options.headless ? null : createSoundPlayer()
  const corner = sound ? mountCorner(sound, true) : null
  const openingSounds = createOpeningSounds()
  const firstPerson = () => !stopped && screenOf(session.game, session.ui) === 'firstPerson'
  bindInput(canvas, session.input, firstPerson, signal)
  const touch = options.headless ? null : bindTouch(canvas, session.input, signal)

  // The mouse looks only while the view holds it. A sign says to click until it does; after Esc (or
  // leaving the window) gives the mouse back, the first-person half also waits for that click, as
  // it does when the page opens on it (a continued breach), so the night never runs unwatched.
  const signStyle = document.createElement('style')
  writesInDots()
  signStyle.textContent = SIGN_CSS
  document.head.append(signStyle)
  const sign = document.createElement('div')
  sign.className = 'lock'
  sign.hidden = true
  const signLine = document.createElement('div')
  // How he looks round, what he has every key for and all else a person needs are one page's (R338), which this opens.
  const settings = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Settings' })
  settings.addEventListener('click', () => corner?.open())
  const keys = pauseKeys()
  keys.hidden = true
  sign.append(signLine, keys, settings)
  const unset = onSettings((s) => {
    session.input.setLook(s.look, s.upTurned, s.sideTurned)
    keys.replaceChildren(...pauseKeys().childNodes)
  })
  keysAre('night')
  if (!options.headless && !options.visit) hasNowBeen('night')
  document.body.append(sign)
  // R339: the dark between two legs of the night.
  const veil = document.createElement('div')
  Object.assign(veil.style, { position: 'fixed', inset: '0', background: '#020304', opacity: '0', pointerEvents: 'none', zIndex: '3' })
  document.body.append(veil)
  let away = false
  // Look round twenty-five (stranger T: "Click the view to look around." was never seen at the door, the pause's box
  // stood in its place): one box, one thing. Until the view has first held the mouse it says how to look around; only
  // a night you have looked round in can be paused.
  let looked = false
  if (!options.headless) {
    document.addEventListener('pointerlockchange', () => {
      // Escape is the browser's while the view holds the mouse: of a visit it is the way back to building, and no pause.
      if (options.visit && looked && document.pointerLockElement !== canvas && document.hasFocus()) return visitEnds('left')
      away = document.pointerLockElement !== canvas && firstPerson()
      if (document.pointerLockElement === canvas) looked = true
    }, { signal })
    if (options.visit && document.pointerLockElement === canvas) looked = true
    // Anywhere, so a click on the strongpoint's Contain or Escape button counts too; a finger too.
    // Not the settings: whoever is at them keeps the pause.
    window.addEventListener('pointerdown', (e) => {
      if (!isStopped() && !(e.target instanceof Node && settings.contains(e.target))) {
        away = false
        looked ||= firstPerson()
      }
    }, { signal })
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
  /** The run was replaced since the last draw: its screen mounts as the page's first does. */
  let replaced = false
  let time = 0
  let savedAt = 0
  /** The night waits, still and undrawn, until its screen is made (`settle`). */
  let held = options.behind !== undefined && options.behind !== false && !options.headless && screenOf(session.game, session.ui) === 'firstPerson'
  let ready: Mounted | null = null
  /** The leg before is gone and the next one's screen is being built. */
  let legComes = false
  /** The first screen built a piece a frame behind what stands before it: its scenery, then what moves in it a few kinds at a time, then the card's programs, none of which the page waits for. */
  const settle = async (): Promise<void> => {
    const frame = (): Promise<unknown> => new Promise((done) => requestAnimationFrame(done))
    const { game, ui } = session
    try {
      overlay.replaceChildren()
      const scenery = sceneryOf(game), steps = mounting(host, scenery)
      // His map is printed beside the page from here on (paper/sheets.ts), with the whole of the card for as long as nobody plays.
      // Who only visits has no map.
      const printing = options.visit ? Promise.resolve(null) : import('../paper/sheets.ts').then(({ pressAlone, sheetsOf }) => { pressAlone(true); return Promise.all(sheetsOf(stage.renderer, scenery.paper, scenery.isle).map((s) => s.done)) }).catch(() => null)
      let step = steps.next()
      for (; step.done !== true; step = steps.next()) await frame()
      const screen = typed('firstPerson', step.value), view = viewOf(game, ui, [])
      if (view.screen === 'firstPerson') {
        const { entities } = view.view, seen = new Set<string>()
        for (let n = 0, fresh = 0; n < entities.length; n++) {
          const kind = `${entities[n]!.asset}:${entities[n]!.variant ?? 0}`
          if (!seen.has(kind)) { seen.add(kind); fresh++ }
          if (fresh < 3 && n < entities.length - 1) continue
          fresh = 0
          await frame()
          if (stopped) return
          screen.draw({ ...view, view: { ...view.view, entities: entities.slice(0, n + 1), sounds: [], moments: [] } }, 0)
        }
      }
      await stage.readied()
      await Promise.race([printing, new Promise((done) => setTimeout(done, SHEET_WAITS))])
      await options.behind
      if (stopped) return
      void import('../paper/sheets.ts').then(({ pressAlone }) => pressAlone(false))
      ready = { key: mountKey(game, ui), ...screen }
    } finally {
      held = false
    }
    await frame()
    await frame()
  }

  const lastHearing = createLastHearing<SoundScene, Listener | null>((scene) => (scene.kind === 'night' ? { ...scene, animals: [], feeding: [] } : scene))
  const draw = (alpha: number, frameSeconds: number): void => {
    if (stopped) return
    const game = session.game
    if (game.act === 'breach') { ({ level, journey } = game); lastSeen = game }
    if (game.act === 'ending' && morning && level && !told) {
      told = true
      const lost = morning.ended(level, game.card, lastSeen?.journey ? closedLeg(lastSeen) : journey)
      toMorning = lost !== null
      // The card's view then tells only how the night ended (cardView's nightCard), and its dead as the morning names them.
      if (lost) session.setUi({ morning: true, lost })
    }
    const ui = session.ui
    const events = session.takeEvents()
    // Caught, he sees what had him, and it goes dark: and that is all.
    if (options.visit && caughtAt === null && events.some((e) => e.kind === 'reloaded')) caughtAt = time
    if (caughtAt !== null && time - caughtAt > WAKE.holdSeconds + WAKE.darkSeconds * 0.8) visitEnds('caught')
    if (saving && (unsaved || time - savedAt >= SAVES_EVERY || events.some((e) => SAVE_EVENTS.has(e.kind)))) {
      saving.save(game)
      savedAt = time
    }
    unsaved = false
    const missing: string[] = []
    const view = attempt(() => viewOf(game, ui, events), missing)
    const key = mountKey(game, ui) + (view ? '' : ':placeholder')
    if (mounted?.key !== key || replaced) {
      // From leg to leg the same night goes on: his hand stays on the keys and the view keeps the mouse.
      const goesOn = legComes || (mounted !== null && !replaced && game.act === 'breach' && mounted.key.startsWith('firstPerson:breach:'))
      const opening = !goesOn && (mounted === null || replaced)
      const made = ready?.key === key ? ready : null
      ready = null
      // It is dark between two legs (veilOf), and in the dark the next one's screen is built as the first was.
      if (goesOn && made === null && !legComes && !options.headless) {
        mounted?.dispose()
        mounted = null
        legComes = held = true
        void settle()
        return
      }
      legComes = false
      mounted?.dispose()
      if (made === null) overlay.replaceChildren()
      if (!goesOn) {
        session.input.releaseAll()
        // Whose click came while something still stood before the night has the view already.
        away = opening && !options.headless && firstPerson() && !cutByClick && document.pointerLockElement !== canvas
      }
      cutByClick = false
      if (!firstPerson() && document.pointerLockElement === canvas) document.exitPointerLock()
      const screen = made ?? (view && mountScreen(game, ui, host, missing, toMorning && morning ? () => morning.go() : null)) ?? placeholder(host, () => session.game, screenOf(game, ui), missing)
      mounted = { key, ...screen }
    }
    replaced = false
    const dark = game.act === 'breach' ? veilOf(game) : 0
    if (veil.style.opacity !== String(dark)) veil.style.opacity = String(dark)
    // Headless draws each tick exactly as it is.
    mounted.draw(options.headless ? view : betweenTicks(view, previous, playerOf(game), session.input.pendingLook(), alpha), frameSeconds)
    const touchUp = touch?.sync(firstPerson()) ?? false
    sign.hidden = options.headless || !firstPerson() || (touchUp ? !away : document.pointerLockElement === canvas)
    // lane/no-screen (R237): while the night is played nothing stands over it, the sound's two buttons neither: they are the pause box's.
    const bare = view?.screen === 'firstPerson' && view.view.hands !== undefined
    if (keys.hidden === bare) keys.hidden = !bare
    const shows = bare && sign.hidden ? 'none' : 'flex'
    if (corner && corner.el.style.display !== shows) corner.el.style.display = shows
    const say = signSays(away, looked, touchUp)
    if (signLine.textContent !== say) signLine.textContent = say
    const line = helpLine(game, ui, touchUp ? 'touch' : 'keys')
    if (help.textContent !== line) help.textContent = line
    const refusal: SoundCue[] = refused ? [{ sound: 'ui.refuse', at: null, volume: 1 }] : []
    refused = false
    const heard = lastHearing(view?.screen === 'firstPerson' ? view.view : null, { cues: [...soundsOf(view, events), ...openingSounds(view, mounted.key)], listener: listenerOf(view), scene: sceneOf(game, view) }, frameSeconds)
    sound?.play([...heard.cues, ...refusal], heard.listener, heard.scene)
    stage.render()
  }

  /** Lays ahead, and steps on into the next leg once he is through and it lies ready. */
  const onward = (legs: LegsHook): void => {
    const { game } = session
    if (game.act !== 'breach' || game.journey === undefined) return
    if (!legOver(game)) {
      if (game.breach.tick % 10 !== 0) return
      legs.ahead(game)
      return
    }
    const next = legs.next(game)
    if (next === null) return
    session.goOn(next)
    previous = null
    unsaved = true
  }

  const loop = createLoop(
    {
      step() {
        // Before its first screen has come on nobody has said yet whether the night waits for a click (`away`): no tick of it goes by.
        if (stopped || held || (mounted === null && !options.headless)) return
        previous = playerOf(session.game)
        if (!away && !isStopped()) session.tick()
        if (options.legs) onward(options.legs)
      },
      render(alpha, frameSeconds) {
        if (held) return
        time += frameSeconds
        draw(alpha, frameSeconds)
      },
    },
    { headless: options.headless, over: () => stopped },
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
    step: (seconds, drawn) => loop.advance(seconds, drawn),
  }
  const replace = (next: GameState): void => {
    session.replace(next)
    previous = null
    replaced = true
  }
  const dispose = (): void => {
    if (stopped) return
    stopped = true
    mounted?.dispose()
    mounted = null
    overlay.remove()
    help.remove()
    sign.remove()
    signStyle.remove()
    veil.remove()
    corner?.remove()
    unset()
    keysAre('day')
    touch?.sync(false)
    sound?.dispose()
    void import('../paper/sheets.ts').then(({ pressGone }) => pressGone())
    session.input.releaseAll()
    gone.abort()
    if (document.pointerLockElement === canvas) document.exitPointerLock()
  }
  return { hooks, settled: held ? settle() : Promise.resolve(), replace, dispose }
}
