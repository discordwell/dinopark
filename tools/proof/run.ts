/**
 * Unit `proof`. Plays a run through an engine that speaks window.__dino (act, step, state) and
 * records the transcript: every `act` and `step` call in order. The same transcript replayed in
 * Node through the shell's own session and loop (`replayTranscript`) must reach the same state.
 */
import type { Advance, ActName, GameInput, GameState } from '../../src/contract/game.ts'
import type { DinoAct } from '../../src/contract/hooks.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { newGame } from '../../src/core/game.ts'
import { createSession } from '../../src/game/app/session.ts'
import { createLoop } from '../../src/game/tech/loop.ts'
import { describe, type Player } from './player.ts'

export type TranscriptEntry = { readonly act: DinoAct } | { readonly step: number }

/** The calls a run makes, in order. */
export interface Transcript {
  readonly seed: number
  readonly entries: TranscriptEntry[]
}

/** What `window.__dino` offers, possibly across a page boundary. */
export interface Engine {
  state(): Promise<GameState>
  act(input: DinoAct): Promise<Advance | null>
  step(seconds: number): Promise<void>
}

export interface Budget {
  /** Most moves before the run counts as stuck. */
  readonly moves: number
  /** Most seconds of game clock. */
  readonly clockSeconds: number
}

export interface RunOutcome {
  readonly final: GameState
  readonly ended: boolean
  readonly moves: number
  readonly clockSeconds: number
  readonly transcript: Transcript
  /** The clock at each act change, and each act's name. */
  readonly acts: readonly { readonly act: ActName; readonly clockSeconds: number; readonly move: number }[]
}

export interface RunHooks {
  /** After each move, with the state before and after it. */
  afterMove?(before: GameState, after: GameState, move: number): Promise<void> | void
}

/** Whether the budget is spent. Pure, for the tests. */
export const overBudget = (budget: Budget, moves: number, clockSeconds: number): boolean =>
  moves >= budget.moves || clockSeconds >= budget.clockSeconds

/**
 * Plays until the ending or the budget. A refused discrete input is handed to the player, whose
 * proof player throws: a legal plan is never refused.
 */
export async function playRun(seed: Seed, engine: Engine, player: Player, budget: Budget, hooks: RunHooks = {}): Promise<RunOutcome> {
  const entries: TranscriptEntry[] = []
  let state = await engine.state()
  const acts: { act: ActName; clockSeconds: number; move: number }[] = [{ act: state.act, clockSeconds: 0, move: 0 }]
  let moves = 0
  let clock = 0
  while (state.act !== 'ending' && !overBudget(budget, moves, clock)) {
    const move = player.next(state)
    if (move.act) {
      entries.push({ act: move.act })
      const result = await engine.act(move.act)
      if (result && !result.ok) player.refused(state, move.act as GameInput, describe(result.refusal))
    }
    if (move.step !== undefined) {
      entries.push({ step: move.step })
      await engine.step(move.step)
      clock += move.step
    }
    moves++
    const before = state
    state = await engine.state()
    if (state.act !== before.act) acts.push({ act: state.act, clockSeconds: clock, move: moves })
    await hooks.afterMove?.(before, state, moves)
  }
  return { final: state, ended: state.act === 'ending', moves, clockSeconds: clock, transcript: { seed, entries }, acts }
}

/** The shell's session and loop in Node, with no page: an engine for the same calls. */
export function nodeEngine(seed: Seed): Engine & { readonly game: () => GameState } {
  const session = createSession(newGame(seed))
  const loop = createLoop({ step: () => session.tick(), render: () => session.takeEvents() }, { headless: true })
  return {
    game: () => session.game,
    state: async () => session.game,
    act: async (input) => session.act(input),
    step: async (seconds) => loop.advance(seconds),
  }
}

/** Replays a transcript in Node; the state it ends in. */
export async function replayTranscript(transcript: Transcript, seed: Seed): Promise<GameState> {
  const engine = nodeEngine(seed)
  for (const entry of transcript.entries) {
    if ('act' in entry) await engine.act(entry.act)
    else await engine.step(entry.step)
  }
  return engine.game()
}

/**
 * The first place two JSON values differ, as a path and the two values; null when equal. Pure,
 * for the determinism check (the browser's final state against Node's).
 */
export function jsonDiff(a: unknown, b: unknown, path = '$'): string | null {
  if (Object.is(a, b)) return null
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') {
    return `${path}: ${short(a)} != ${short(b)}`
  }
  if (Array.isArray(a) !== Array.isArray(b)) return `${path}: array != object`
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return `${path}.length: ${a.length} != ${b.length}`
    for (let i = 0; i < a.length; i++) {
      const d = jsonDiff(a[i], b[i], `${path}[${i}]`)
      if (d) return d
    }
    return null
  }
  const ao = a as Record<string, unknown>
  const bo = b as Record<string, unknown>
  const keys = [...new Set([...Object.keys(ao), ...Object.keys(bo)])].sort()
  for (const k of keys) {
    if (!(k in ao)) return `${path}.${k}: missing != ${short(bo[k])}`
    if (!(k in bo)) return `${path}.${k}: ${short(ao[k])} != missing`
    const d = jsonDiff(ao[k], bo[k], `${path}.${k}`)
    if (d) return d
  }
  return null
}

const short = (v: unknown): string => {
  const s = JSON.stringify(v)
  return s === undefined ? String(v) : s.length > 80 ? `${s.slice(0, 77)}...` : s
}
