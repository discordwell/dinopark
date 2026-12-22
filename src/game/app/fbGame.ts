/**
 * The builder of 04 (front and back) as a game in the page: the run's beats (src/core/view/fbFlow.ts),
 * the screen's UI state (what is in hand, its turn, the open card), and the screen that draws them,
 * from the first click to the cut. The rules are the core lane's (src/core/frontback).
 */
import { FB_VIEW } from '../../core/data/fbLook.ts'
import { ROUNDS } from '../../core/data/frontBack.ts'
import { act, type Action } from '../../core/frontback/actions.ts'
import type { Answer, EscapeAnswer, Response } from '../../core/frontback/day.ts'
import { TURNS, penEnds, type FbPark, type Turn } from '../../core/frontback/park.ts'
import { placing } from '../../core/frontback/view.ts'
import { weaponsHeld, weaponsNeeded } from '../../core/frontback/rules.ts'
import { atTheMove, flowAct, flowAnswer, flowAt, flowRead, flowReplay, flowRunDay, flowStart, flowTick, parkOnScreen, parkOpen, type Beat, type FbRun, type Flow } from '../../core/view/fbFlow.ts'
import { FB_IDLE, cornerAt, fbFrame, heldAction, keptInHand, penClickedThrough, screenAdvice, shownGain, sideOfHeld, towerTurn, viewsSpoiled, type HandGain, type Held } from '../../core/view/fbView.ts'
import type { Stage } from '../../gfx/stage.ts'
import { fbGuests } from '../builder/fbScene.ts'
import { mountFbScreen, type FbPhase, type PenSign, type WatchRoom } from '../builder/fbScreen.ts'
import { ESC_PUTS_DOWN } from '../../core/view/fbWords.ts'
import { createBuilderSound } from '../sound/builderSound.ts'

export type { FbRun } from '../../core/view/fbFlow.ts'

export interface FbGame {
  /** The run as it stands, for a save. */
  run(): FbRun
  readonly seed: number
  readonly park: () => FbPark
  /** The run's flow as it stands: what the night is cut from, and the morning made on. */
  readonly flow: () => Flow
  /** The page's checks: do one thing as the player would. */
  readonly hooks: FbHooks
  dispose(): void
}

export interface FbHooks {
  phase(): Beat['kind']
  /** The run's seed: the site it is built on. */
  seed(): number
  park(): FbPark
  /** Holds a palette part by id, turned `turn`, and clicks `cell` (the pen's middle, as the pointer would). */
  place(partId: string, cell: number, turn: Turn): boolean
  /** Puts away the letter or the verdict on screen. */
  read(): void
  runDay(): void
  answer(rounds: Answer['rounds']): void
  /** Where a site cell's middle is on the page, for a check's real click. */
  screenAt(cell: number): { x: number; y: number } | null
  /** Round twenty-four: each pen's gate board as the last frame drew it (fbScreen's signs). */
  signs(): readonly PenSign[]
  /** The pen whose breakout stops the day for an answer, or null. */
  waiting(): number | null
  /** Moves the clock on, for a headless check. */
  step(seconds: number): void
  /** One click as the rules take it (a scripted player's), recorded like the player's own. */
  act(action: Action): boolean
  /**
   * The pointer's cell and what the hand would do there, as the last frame worked it out; `drawn`: the corner
   * the ghost stands on in the picture on screen (the last frame the GPU finished), where a click builds.
   */
  hand(): { hover: number | null; corner: number | null; drawn: number | null; ok: boolean | null; refusal: string | null; turn: Turn; spoils: number; gain: HandGain | null }
}

export interface FbOptions {
  /** A reload: the run replayed. */
  readonly run?: FbRun
  /** A park built elsewhere to open in its build (the test door). */
  readonly at?: { readonly seed: number; readonly park: FbPark }
  /** A flow to go on from: the morning after, handed back by the night (round fourteen). */
  readonly flow?: Flow
  /** Hears every step, for the save. */
  readonly onStep?: (run: FbRun) => void
  /** Called with the park once the last round of this build is read: the cut. */
  readonly onCut?: (park: FbPark, run: FbRun) => void
  /**
   * The island day (main.ts's switch, 07 step 10): called, in place of the licence's letter, once Series B's verdict
   * is put away: the zoo goes to the move. Without it the six rounds play on.
   */
  readonly onMove?: (flow: Flow) => void
  readonly headless?: boolean
  /**
   * The park only, its days running over and over with nothing to click and no sound (the move's zoo behind its
   * cards, R156): the page over it takes every click and hides the builder's panels.
   */
  readonly watch?: boolean
  /** While watched: the pixels at the window's left and top the page over it keeps (the move's chat; its bar and captions); the zoo is framed beside and below them. */
  readonly watchRoom?: () => WatchRoom
  /** The response screen, on the test page's `?desk=1` only; the control screen on its `?desk=2` (src/game/control). */
  readonly desk?: DeskOpen
  /** Every day from the round with keepers on sounds a siren (`?desk=2`, until the running day has a clock for them). */
  readonly sirenEveryDay?: boolean
}

/**
 * The response screen (the test page's `?desk=1`; src/game/desk/deskScreen.ts, loaded by main.ts behind that switch):
 * opened at a siren in place of its card and moved on first in each frame. It answers the siren as the move back begins;
 * the builder's own clock is held while it `holds()`, so the builder's picture at the end of the move is the one carried
 * in it, and it is closed when its frame says so. `rendered()` follows each frame's render (the move's stills).
 */
export type DeskOpen = (
  host: { readonly stage: Stage; readonly overlay: HTMLElement; screenAt(cell: number): { x: number; y: number } | null },
  park: FbPark,
  pen: number,
  answer: (response: Response | EscapeAnswer) => void,
) => { frame(seconds: number): 'open' | 'closed'; holds(): boolean; rendered(): void; dispose(): void; /** It has a sound of its own: the park's bed is not heard under it. */ readonly hushes?: boolean }

/** A ghost as a frame draws it: what is in hand turned as it is (handKey), and the corner it stands on. */
interface Ghost {
  readonly hand: string
  readonly corner: number
}
const handKey = (held: Held, turn: Turn): string => `${JSON.stringify(held)}:${turn}`

/** Starts the game on `stage`: from `options.run` when given, else a new park on `seed`. */
export function startFbGame(stage: Stage, seed: number, options: FbOptions = {}): FbGame {
  let flow: Flow = options.flow ?? (options.run ? flowReplay(options.run) : options.at ? flowAt(options.at.seed, options.at.park) : flowStart(seed))
  let held: Held | null = null
  let turn: Turn = FB_IDLE.turn
  let inspecting: number | null = null
  /** The cell the pointer was on when a building went down: no ghost there until it moves off. */
  let builtUnder: number | null = null
  /** The pen whose sign's name was just clicked (R111), until its card closes. */
  let naming: number | null = null
  const runOf = (): FbRun => ({ seed: flow.seed, steps: flow.steps })

  /** Takes the next flow: saves a new step, says what the move earned, and calls the cut when it comes. */
  const take = (next: Flow): void => {
    const before = flow
    flow = next
    if (next.said && before.beat.kind === 'day') screen.dayEnd(next.said.text, next.said.seconds)
    else if (next.said) screen.react(next.said.text, next.said.seconds)
    if (next.steps !== before.steps) options.onStep?.(runOf())
    if (next.beat.kind === 'end' && before.beat.kind !== 'end') options.onCut?.(next.park, runOf())
    if (options.onMove && atTheMove(next) && !atTheMove(before)) options.onMove(next)
  }
  const doAct = (action: Action): boolean => {
    const next = flowAct(flow, action)
    if (!next) {
      sound?.refused()
      return false
    }
    take(next)
    return true
  }
  /**
   * Anything lifted into the hand is the core's pickUp (04 8.4: on the IPO's last day with the project
   * open, it is the cut). Sent only where the core says it does something, so a save holds no idle steps.
   */
  const lift = (): boolean => {
    const out = act(flow.park, { type: 'pickUp' })
    if (!out.ok || out.park === flow.park) return false
    doAct({ type: 'pickUp' })
    return flow.beat.kind === 'end'
  }

  /** R150: an exhibit animal's card opened is the core's 'look', its attention counted (nothing is drawn of it). */
  const look = (id: number | null): void => {
    if (id === null || !flow.park.pens.some((p) => p.id === id)) return
    if (act(flow.park, { type: 'look', id }).ok) doAct({ type: 'look', id })
  }

  const overlay = document.createElement('div')
  overlay.className = options.watch ? 'overlay fb-watch' : 'overlay'
  document.body.append(overlay)
  // Round five (sound lane): the builder heard, every frame, through the page's one engine.
  const sound = options.watch ? null : createBuilderSound(options.headless ?? false)
  const screen = mountFbScreen({ stage, overlay, room: options.watch ? options.watchRoom : undefined }, {
    pick(cell) {
      if (flow.beat.kind !== 'build' || options.watch) return
      if (!held) {
        // A click on a pen opens its card: its name (click to rename), stars, lack, and the move.
        const owner = flow.park.owner[cell] ?? -1
        // A click on a pen or on one of the player's buildings opens its card; so does a click on a pen's viewing
        // platform, outside its front (R148: the platform is what is upgraded to a tower).
        const platformOf = flow.park.pens.find((p) => penEnds(p).front === cell)?.id
        inspecting = flow.park.pens.some((p) => p.id === owner) || flow.park.buildings.some((b) => b.id === owner && b.kind !== 'visitorCenter' && b.kind !== 'lab') ? owner : platformOf ?? null
        naming = null
        look(inspecting)
        return
      }
      // What is built is what the picture on screen shows (stranger N, 139, 175 to 177: "the station was built
      // where my pointer was, not where the ghost had been drawn"). On a slow GPU the picture is a frame or two
      // behind the pointer: the click builds on the ghost's corner, or is refused when no ghost of what is in
      // hand, turned as it is, was on screen.
      const drawn = shown
      const ghost = drawn !== null && drawn.hand === handKey(held, turn) ? drawn : null
      const action = ghost ? heldAction(held, ghost.corner, turn) : null
      // A refused click on a pen opens the pen, as the advisor's "Click a pen to move it." says (stranger Y).
      const through = penClickedThrough(flow.park, held, action, cell)
      if (through !== null) {
        held = null
        inspecting = through
        naming = null
        look(through)
        return
      }
      if (action === null) {
        sound?.refused()
        return
      }
      if (!doAct(action)) return
      if (!keptInHand(flow.park, held, action)) held = null
      // A yard or a station stays in hand for the next, with no ghost over the one just built until the pointer
      // leaves its cell (round seventeen: "BUILDING HERE" stood over the station just placed). The first time,
      // once its own line has had its time, the advisor says Esc puts it down (stranger R: Esc was never taught).
      else {
        builtUnder = cell
        if (escAt === null) escAt = clock + FB_VIEW.reactSeconds
      }
    },
    hold(tile) {
      inspecting = null
      const same = held?.kind === 'part' && JSON.stringify(held.part) === JSON.stringify(tile.part)
      if (!same && lift()) return
      held = same ? null : { kind: 'part', part: tile.part }
      // A pen that opens a tower only turned comes turned, its spots marked (round twenty-one, step 4).
      if (held && flow.beat.kind === 'build') turn = towerTurn(flow.park, held, turn)
    },
    stake() {
      inspecting = null
      if (held?.kind === 'stake') held = null
      else if (!lift()) held = { kind: 'stake' }
    },
    turn() {
      turn = TURNS[(TURNS.indexOf(turn) + 1) % 4]!
    },
    putDown() {
      held = null
      inspecting = null
    },
    runDay() {
      held = null
      inspecting = null
      take(flowRunDay(flow, options.sirenEveryDay))
    },
    answer: (a) => take(flowAnswer(flow, a)),
    closeLetter: () => take(flowRead(flow)),
    closeVerdict: () => take(flowRead(flow)),
    rename: (pen, name) => void doAct({ type: 'rename', id: pen, name }),
    nameSign(pen) {
      if (flow.beat.kind !== 'build' || held) return
      inspecting = pen
      naming = pen
      look(pen)
    },
    move(id) {
      inspecting = null
      if (lift()) return
      held = { kind: 'moving', id }
      const placed = flow.park.pens.find((p) => p.id === id) ?? flow.park.buildings.find((b) => b.id === id)
      if (placed) turn = placed.turn
      // Round twenty-three: the pen the advisor says to move for a tower comes turned as he says.
      const named = flow.beat.kind === 'build' ? screenAdvice(flow.park).click : null
      if (named?.type === 'move' && named.id === id) turn = named.turn
    },
    sell(id) {
      inspecting = null
      void doAct({ type: 'sell', id })
    },
    certify(id) {
      // s.11: the weapons the Act still wants go in with the certificate (R120 (4): with the tyrannosaur's round).
      void doAct({ type: 'certify', id, weapons: Math.max(0, weaponsNeeded(flow.park) - weaponsHeld(flow.park)) })
    },
    closeCard() {
      inspecting = null
      naming = null
    },
    mend: (id) => void doAct({ type: 'mend', id }),
    tower: (id) => void doAct({ type: 'tower', id }),
    paint: (id, coat) => void doAct({ type: 'paint', id, coat }),
    buy: () => void doAct({ type: 'land' }),
  })

  const phaseOf = (beat: Beat): FbPhase => {
    switch (beat.kind) {
      case 'build':
        // After the bell with the night behind: the park open, no party asking (round fourteen, step 3).
        return parkOpen(flow.park) ? { kind: 'build', open: true } : { kind: 'build' }
      case 'letter':
      case 'end':
      case 'last':
      case 'landed':
        return { kind: beat.kind }
      case 'day':
        return beat.waiting ? { kind: 'siren', siren: beat.waiting, t: beat.t } : { kind: 'day', t: beat.t }
      case 'closing':
        return { kind: 'day', t: 1 }
      case 'verdict': {
        return { kind: 'verdict', party: ROUNDS[beat.round]!.partyId, stamp: beat.stamp, late: beat.late, nearMiss: beat.nearMiss, counted: beat.counted, demand: beat.demand, byDay: beat.byDay }
      }
    }
  }

  // The builder draws its scene only once the GPU has drawn the one before (round sixteen); the panels keep
  // up every frame. Unchecked, a page drawn in software queued frames 10 to 35 s ahead of the GPU, and the
  // first thing at the cut that waited for the GPU (a picture, a shader) stood the page still that long
  // (tools/cut-freeze.ts).
  const gl = options.headless ? null : stage.renderer.getContext()
  let drawing: WebGLSync | null = null
  const gpuBehind = (): boolean => {
    if (!(gl instanceof WebGL2RenderingContext) || drawing === null) return false
    if (gl.clientWaitSync(drawing, 0, 0) === gl.TIMEOUT_EXPIRED) return true
    gl.deleteSync(drawing)
    drawing = null
    return false
  }
  /** The ghost of the last frame sent to the GPU, and of the last one it finished: the picture on screen. */
  let sent: Ghost | null = null
  let shown: Ghost | null = null
  /** Seconds watched, for the days the move's zoo runs (options.watch). */
  let watched = 0
  /** The response screen while a siren is answered on it (options.desk). */
  let desk: ReturnType<DeskOpen> | null = null
  /** The page's clock, and when the advisor says Esc (after the first building left in hand); -1 once said. */
  let clock = 0
  let escAt: number | null = null
  let lastHand: ReturnType<FbHooks['hand']> = { hover: null, corner: null, drawn: null, ok: null, refusal: null, turn, spoils: 0, gain: null }
  const draw = (seconds: number): void => {
    // First, so a response answered on this frame is drawn in the builder already: not its siren's card for a frame.
    if (desk && desk.frame(seconds) === 'closed') {
      desk.dispose()
      desk = null
    }
    // The builder's own seconds: none while the response screen holds it.
    const own = desk?.holds() ? 0 : seconds
    const building = flow.beat.kind === 'build'
    const pointer = screen.hover()
    if (pointer !== builtUnder) builtUnder = null
    const hover = builtUnder === null ? pointer : null
    const park = parkOnScreen(flow)
    const frame = fbFrame(park, { held: building ? held : null, turn, hover })
    const ghost: Ghost | null = building && held && frame.hand ? { hand: handKey(held, turn), corner: frame.hand.corner } : null
    const hand = (): ReturnType<FbHooks['hand']> => ({ hover, corner: frame.hand?.corner ?? null, drawn: shown?.corner ?? null, ok: frame.hand ? frame.hand.preview.ok : null, refusal: frame.hand && !frame.hand.preview.ok ? JSON.stringify(frame.hand.preview.refusal) : null, turn, spoils: frame.hand?.preview.ok ? frame.hand.preview.spoiledBy.length + viewsSpoiled(park, frame.hand.preview, held?.kind === 'moving' ? held.id : null).length : 0, gain: frame.hand?.preview.ok ? shownGain(park, frame.hand.preview) : null })
    lastHand = hand()
    watched += own
    const t = options.watch ? (watched / FB_VIEW.daySeconds) % 1 : flow.beat.kind === 'day' ? flow.beat.t : flow.beat.kind === 'closing' ? 1 : 0
    const guests = options.watch || flow.beat.kind === 'day' || flow.beat.kind === 'closing' ? fbGuests(park, t * FB_VIEW.daySeconds) : []
    // Under the control screen the builder stays where the player left it: that is the picture the chair turns back to.
    const phase: FbPhase = options.watch || (desk?.hushes && flow.beat.kind === 'day') ? { kind: 'day', t } : phaseOf(flow.beat)
    screen.draw({ park, frame, phase, inspecting, guests, held: building ? held : null, turn, naming: inspecting === null ? null : naming, morning: flow.steps.at(-1)?.kind === 'night' }, own)
    if (!desk?.hushes) sound?.frame({ flow, held: building ? held : null, turn, hover, ok: lastHand.ok, inspecting, line: frame.line, screenAt: screen.screenAt, lost: screen.lostOpen() })
    if (gpuBehind()) return
    // The frame sent last is finished: it is the picture on screen now.
    shown = sent
    stage.render()
    desk?.rendered()
    sent = ghost
    if (gl instanceof WebGL2RenderingContext) {
      drawing = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      gl.flush()
    } else shown = sent
    lastHand = hand()
  }

  let raf = 0
  let last = performance.now()
  /** The clock moves `seconds` on: the flow, then the screen, by the same step (the page's frames and the hooks' step alike). */
  const advance = (seconds: number): void => {
    clock += seconds
    take(flowTick(flow, desk?.holds() ? 0 : seconds))
    // A siren on the test page's `?desk=1`: the response screen takes it in place of its card.
    if (options.desk && !desk && flow.beat.kind === 'day' && flow.beat.waiting) {
      desk = options.desk({ stage, overlay, screenAt: (c) => screen.screenAt(c) }, flow.park, flow.beat.waiting.pen, (response) => take(flowAnswer(flow, response)))
    }
    draw(seconds)
    // Said after the frame, so a long step (a check's) does not spend the line's seconds before it is seen.
    if (escAt !== null && escAt >= 0 && clock >= escAt) {
      escAt = -1
      if (held && flow.beat.kind === 'build') screen.react(ESC_PUTS_DOWN, FB_VIEW.reactSeconds)
    }
  }
  const loop = (now: number): void => {
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    advance(dt)
    raf = requestAnimationFrame(loop)
  }
  if (!options.headless) raf = requestAnimationFrame(loop)
  else draw(0)

  const hooks: FbHooks = {
    phase: () => flow.beat.kind,
    seed: () => flow.seed,
    park: () => flow.park,
    place(id, cell, t) {
      const tile = fbFrame(flow.park, FB_IDLE).palette.find((p) => p.id === id)
      if (!tile) return false
      const part: Held = { kind: 'part', part: tile.part }
      return doAct(placing(tile.part, cornerAt(cell, sideOfHeld(flow.park, part)), t))
    },
    read: () => take(flowRead(flow)),
    runDay: () => take(flowRunDay(flow, options.sirenEveryDay)),
    answer(rounds) {
      const b = flow.beat
      if (b.kind !== 'day' || !b.waiting) return
      const team = b.waiting.answers[0]!.team
      const a = b.waiting.answers.find((x) => x.team === team && x.rounds === rounds) ?? b.waiting.answers.find((x) => x.rounds === rounds)
      if (a) take(flowAnswer(flow, a))
    },
    screenAt: (cell) => screen.screenAt(cell),
    signs: () => screen.signs(),
    waiting: () => (flow.beat.kind === 'day' && flow.beat.waiting ? flow.beat.waiting.pen : null),
    step: advance,
    hand: () => lastHand,
    act: doAct,
  }

  return {
    run: runOf,
    seed: flow.seed,
    park: () => flow.park,
    flow: () => flow,
    hooks,
    dispose() {
      cancelAnimationFrame(raf)
      desk?.dispose()
      if (drawing && gl instanceof WebGL2RenderingContext) gl.deleteSync(drawing)
      sound?.dispose()
      screen.dispose()
      overlay.remove()
    },
  }
}
