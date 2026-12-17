/**
 * Unit `shell`. The session: the GameState, the screens' UI state, held input and queued console
 * commands, with no DOM, so the shell's input semantics run unchanged in Node (tests, and the proof's
 * replay of a browser transcript in tools/proof).
 */
import type { DinoAct } from '../../contract/hooks.ts'
import type { Advance, GameEvent, GameInput, GameState } from '../../contract/game.ts'
import type { ConsoleCommand } from '../../contract/operations.ts'
import type { ScreenUi } from '../../contract/view.ts'
import { advanceGame } from '../../core/game.ts'
import { IDLE_UI } from '../../core/view/screen.ts'
import { createInput, firstPersonOf, type Input } from '../tech/input.ts'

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
        // During the test ride the day runs on walk ticks, and a console command (answering a siren
        // that paused the ride) takes its tick: the day stops for a loose alarm, so it must be answerable.
        if (game.walk && commands.length === 0) run({ act: 'operations', input: { kind: 'walk', input: fp } })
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

