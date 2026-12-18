/**
 * The builder of 04 (front and back) as a game in the page: one front-and-back park, the screen's UI
 * state, and the round's beats (the party's letter, the build, a day with its sirens, the day's line,
 * the verdict), from the first click to the cut. The rules are the core lane's (src/core/frontback);
 * the run is the list of what the player did, so a save is that list and a reload replays it.
 */
import { FB_VIEW } from '../../core/data/fbLook.ts'
import { ROUNDS } from '../../core/data/frontBack.ts'
import { act, type Action } from '../../core/frontback/actions.ts'
import { runDay, sirensOf, type Answer, type DayReport, type Siren } from '../../core/frontback/day.ts'
import { reading } from '../../core/frontback/hand.ts'
import { TURNS, newFbPark, type FbPark, type Turn } from '../../core/frontback/park.ts'
import { placing } from '../../core/frontback/view.ts'
import { fbGuests } from '../builder/fbScene.ts'
import { FB_IDLE, cornerAt, fbFrame, sideOfHeld, sirenTimes, type FbUi, type Held } from '../../core/view/fbView.ts'
import { DAY_END } from '../../core/view/fbWords.ts'
import type { Stage } from '../../gfx/stage.ts'
import { mountFbScreen, type FbPhase } from '../builder/fbScreen.ts'

/** One thing the player did, in the order they did it: the run. */
export type Step =
  | { readonly kind: 'act'; readonly action: Action }
  /** A day run, with the answer given to each siren: [pen, team, rounds]. */
  | { readonly kind: 'day'; readonly answers: readonly (readonly [number, number, Answer['rounds']])[] }
  /** A letter or a verdict put away. */
  | { readonly kind: 'read' }

export interface FbRun {
  readonly seed: number
  readonly steps: readonly Step[]
}

/** How the run stands between beats. */
type Beat =
  | { readonly kind: 'letter' }
  | { readonly kind: 'build' }
  | { readonly kind: 'day'; readonly t: number; readonly queue: readonly { readonly siren: Siren; readonly at: number }[]; readonly answers: readonly Answer[]; readonly waiting: Siren | null }
  | { readonly kind: 'verdict'; readonly round: number; readonly met: boolean; readonly counted: number }
  | { readonly kind: 'end' }

export interface FbGame {
  /** The run as it stands, for a save. */
  run(): FbRun
  readonly park: () => FbPark
  /** The page's checks: do one thing as the player would. */
  readonly hooks: FbHooks
  dispose(): void
}

export interface FbHooks {
  phase(): Beat['kind']
  park(): FbPark
  /** Holds a palette part by id, turned `turn`, and clicks `cell` (the pen's middle, as the pointer would). */
  place(partId: string, cell: number, turn: Turn): boolean
  closeLetter(): void
  runDay(): void
  answer(rounds: Answer['rounds']): void
  /** Moves the day's clock on, for a headless check. */
  step(seconds: number): void
  /** The pointer's cell and what the hand shows there, as the last frame drew it. */
  hand(): { hover: number | null; corner: number | null; ok: boolean | null; refusal: string | null }
}

const roundOf = (park: FbPark) => ROUNDS[Math.min(park.round, ROUNDS.length - 1)]!

/**
 * Starts the game on `stage`: from `run` when given (a reload), else a new park on `seed`. `onCut`
 * is called with the park once Series A's verdict is read: the cut, for this build (the brief's
 * step 3; the later rounds join next round). `onStep` hears every step, for the save.
 */
export function startFbGame(stage: Stage, seed: number, options: { readonly run?: FbRun; readonly onStep?: (run: FbRun) => void; readonly onCut?: (park: FbPark, run: FbRun) => void; readonly headless?: boolean } = {}): FbGame {
  let park = newFbPark(seed)
  let ui: FbUi = FB_IDLE
  let held: Held | null = null
  let turn: Turn = FB_IDLE.turn
  let beat: Beat = { kind: 'letter' }
  let inspecting: number | null = null
  const steps: Step[] = []
  /** The round's verdict waits for the day's line to be read: the line shows first, then the letter. */
  let pendingVerdict: { at: number; verdict: Beat } | null = null
  let clock = 0

  const record = (step: Step): void => {
    steps.push(step)
    options.onStep?.({ seed, steps: [...steps] })
  }

  const overlay = document.createElement('div')
  overlay.className = 'overlay'
  document.body.append(overlay)
  const screen = mountFbScreen({ stage, overlay }, {
    pick(cell) {
      if (beat.kind !== 'build') return
      if (!held) {
        // A click on a pen opens its card: its name (click to rename), stars, lack, and the move.
        const owner = park.owner[cell] ?? -1
        inspecting = park.pens.some((p) => p.id === owner) ? owner : null
        return
      }
      const side = sideOfHeld(park, held)
      const corner = cornerAt(cell, side)
      const action: Action = held.kind === 'part' ? placing(held.part, corner, turn) : { type: 'move', id: held.id, corner, turn }
      doAct(action)
    },
    hold(tile) {
      inspecting = null
      held = held?.kind === 'part' && JSON.stringify(held.part) === JSON.stringify(tile.part) ? null : { kind: 'part', part: tile.part }
    },
    turn() {
      turn = TURNS[(TURNS.indexOf(turn) + 1) % 4]!
    },
    putDown() {
      held = null
      inspecting = null
    },
    runDay: () => startDay(),
    answer(a) {
      if (beat.kind !== 'day' || !beat.waiting) return
      beat = { ...beat, answers: [...beat.answers, a], waiting: null }
    },
    closeLetter() {
      if (beat.kind !== 'letter') return
      record({ kind: 'read' })
      beat = { kind: 'build' }
    },
    closeVerdict() {
      if (beat.kind !== 'verdict') return
      record({ kind: 'read' })
      // For this build the cut comes after Series A's verdict (brief, step 3).
      if (beat.round >= 1) {
        beat = { kind: 'end' }
        options.onCut?.(park, { seed, steps: [...steps] })
        return
      }
      beat = { kind: 'letter' }
    },
    rename(pen, name) {
      doAct({ type: 'rename', id: pen, name })
    },
    move(id) {
      inspecting = null
      held = { kind: 'moving', id }
      const pen = park.pens.find((p) => p.id === id)
      if (pen) turn = pen.turn
    },
    closeCard() {
      inspecting = null
    },
  })

  /** Applies a click; a refused one changes nothing (the hand already showed why). */
  function doAct(action: Action, replaying = false): boolean {
    const out = act(park, action)
    if (!out.ok) return false
    const before = new Map(reading(park).pens.map((r) => [r.pen.id, r.stars]))
    park = out.park
    if (!replaying) {
      record({ kind: 'act', action })
      if (action.type === 'pen' || action.type === 'move') held = action.type === 'move' ? null : held
      // A star earned is said in a word or two, once.
      const earned = reading(park).pens.find((r) => r.stars > (before.get(r.pen.id) ?? 0) && before.has(r.pen.id))
      if (earned) screen.react(`${earned.pen.name}: ${'★'.repeat(earned.stars)}`, FB_VIEW.reactSeconds)
      if (action.type === 'pen') held = null
    }
    return true
  }

  function startDay(): void {
    if (beat.kind !== 'build') return
    held = null
    inspecting = null
    beat = { kind: 'day', t: 0, queue: sirenTimes(sirensOf(park)), answers: [], waiting: null }
  }

  /** The day's end: the core settles it with the answers given, the day's one line, and the verdict when the round is decided. */
  function endDay(answers: readonly Answer[], replaying = false): DayReport {
    const sirens = sirensOf(park)
    const chosen = new Map(sirens.map((s, i) => [s.pen, answers[i] ?? s.answers[0]!]))
    const demand = roundOf(park).guests
    const roundBefore = park.round
    const ran = runDay(park, (_p, s) => s.answers.find((a) => a === chosen.get(s.pen)) ?? s.answers.find((a) => a.team === chosen.get(s.pen)?.team && a.rounds === chosen.get(s.pen)?.rounds) ?? s.answers[0]!)
    park = ran.park
    if (!replaying) {
      record({ kind: 'day', answers: sirens.map((s) => [s.pen, chosen.get(s.pen)!.team, chosen.get(s.pen)!.rounds] as const) })
      screen.react(DAY_END[ran.report.verdict](ran.report, demand), FB_VIEW.dayEndSeconds)
    }
    const decided = ran.report.verdict === 'met' || ran.report.verdict === 'missed'
    const verdict: Beat = decided ? { kind: 'verdict', round: roundBefore, met: ran.report.verdict === 'met', counted: ran.report.counted } : { kind: 'build' }
    if (replaying) beat = verdict
    else {
      beat = { kind: 'build' }
      if (decided) pendingVerdict = { at: clock + FB_VIEW.dayEndSeconds * 0.6, verdict }
    }
    return ran.report
  }

  // A reload: the run replayed, step by step, as the player played it.
  for (const step of options.run?.steps ?? []) {
    if (step.kind === 'act') doAct(step.action, true)
    else if (step.kind === 'day') {
      const sirens = sirensOf(park)
      const answers = sirens.map((s) => {
        const given = step.answers.find(([pen]) => pen === s.pen)
        return s.answers.find((a) => given && a.team === given[1] && a.rounds === given[2]) ?? s.answers[0]!
      })
      endDay(answers, true)
    } else if (step.kind === 'read') beat = afterReading(beat)
    steps.push(step)
  }

  function afterReading(b: Beat): Beat {
    if (b.kind === 'letter') return { kind: 'build' }
    if (b.kind === 'verdict') return b.round >= 1 ? { kind: 'end' } : { kind: 'letter' }
    return b
  }

  const phaseOf = (): FbPhase => {
    switch (beat.kind) {
      case 'letter':
        return { kind: 'letter' }
      case 'build':
        return { kind: 'build' }
      case 'day':
        return beat.waiting ? { kind: 'siren', siren: beat.waiting } : { kind: 'day', t: beat.t }
      case 'verdict': {
        const r = ROUNDS[beat.round]!
        return { kind: 'verdict', party: r.partyId, stamp: beat.met ? 'met' : 'missed', counted: beat.counted, demand: r.guests }
      }
      case 'end':
        return { kind: 'end' }
    }
  }

  const tick = (seconds: number): void => {
    clock += seconds
    if (pendingVerdict && clock >= pendingVerdict.at && beat.kind === 'build') {
      beat = pendingVerdict.verdict
      pendingVerdict = null
    }
    const b = beat
    if (b.kind === 'day' && !b.waiting) {
      const t = b.t + seconds / FB_VIEW.daySeconds
      // The next siren not yet answered stops the day where it sounds (R118 (2)).
      const next = b.queue[b.answers.length]
      if (next && next.at <= t) beat = { ...b, t: next.at, waiting: next.siren }
      else if (t >= 1) endDay(b.answers)
      else beat = { ...b, t }
    }
  }

  let lastHand: ReturnType<FbHooks['hand']> = { hover: null, corner: null, ok: null, refusal: null }
  const draw = (seconds: number): void => {
    const hover = screen.hover()
    ui = { held: beat.kind === 'build' ? held : null, turn, hover }
    const frame = fbFrame(park, ui)
    lastHand = { hover, corner: frame.hand?.corner ?? null, ok: frame.hand ? frame.hand.preview.ok : null, refusal: frame.hand && !frame.hand.preview.ok ? JSON.stringify(frame.hand.preview.refusal) : null }
    const t = beat.kind === 'day' ? beat.t : 0
    screen.draw({ park, frame, phase: phaseOf(), inspecting, guests: beat.kind === 'day' ? fbGuests(park, t * FB_VIEW.daySeconds) : [], held: beat.kind === 'build' ? held : null, turn }, seconds)
    stage.render()
  }

  let last = performance.now()
  let raf = 0
  const loop = (now: number): void => {
    const seconds = Math.min(0.1, (now - last) / 1000)
    last = now
    tick(seconds)
    draw(seconds)
    raf = requestAnimationFrame(loop)
  }
  if (!options.headless) raf = requestAnimationFrame(loop)
  else draw(0)

  const hooks: FbHooks = {
    phase: () => beat.kind,
    park: () => park,
    place(id, cell, t) {
      const tile = fbFrame(park, FB_IDLE).palette.find((p) => p.id === id)
      if (!tile || beat.kind !== 'build') return false
      held = { kind: 'part', part: tile.part }
      turn = t
      const side = sideOfHeld(park, held)
      const ok = doAct(placing(tile.part, cornerAt(cell, side), turn))
      held = null
      return ok
    },
    closeLetter: () => {
      if (beat.kind === 'letter') { record({ kind: 'read' }); beat = { kind: 'build' } }
    },
    runDay: () => startDay(),
    answer(rounds) {
      if (beat.kind !== 'day' || !beat.waiting) return
      const a = beat.waiting.answers.find((x) => x.rounds === rounds)!
      beat = { ...beat, answers: [...beat.answers, a], waiting: null }
    },
    step(seconds) {
      tick(seconds)
      draw(0)
    },
    hand: () => lastHand,
  }

  return {
    run: () => ({ seed, steps: [...steps] }),
    park: () => park,
    hooks,
    dispose() {
      cancelAnimationFrame(raf)
      screen.dispose()
      overlay.remove()
    },
  }
}
