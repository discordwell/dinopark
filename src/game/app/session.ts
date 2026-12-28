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
import { breachInput, createInput, crouchKeyOf, type Input } from '../tech/input.ts'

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
  /** One 30 Hz tick: the held input (and its presses) to the breach, or the next command to operations. */
  tick(): void
  takeEvents(): GameEvent[]
  /** The test door (app/testDoor.ts): the run replaced by another state, as a new act starts, the screens' UI at rest. */
  replace(next: GameState): void
  /** The next leg of the night (R339): the same night goes on in it, what is held stays held. */
  goOn(next: GameState): void
}

/** Whether the night that is up has you down, where a press of C keeps you so (breachInput). */
const isDown = (game: GameState): boolean => game.act === 'breach' && game.breach.prowl !== undefined && game.breach.opening === null && game.breach.player.stance === 'crouch'

export function createSession(start: GameState, advance: (state: GameState, input: GameInput) => Advance = advanceGame): Session {
  let game = start
  let ui = IDLE_UI
  let events: GameEvent[] = []
  const commands: ConsoleCommand[] = []
  const input = createInput()
  input.stands(isDown(game))

  const run = (gameInput: GameInput): Advance => {
    const result = advance(game, gameInput)
    if (!result.ok) return result
    game = result.state
    events.push(...result.events)
    for (const event of result.events) {
      // A new act starts with the screens' UI at rest; a new day closes the rebuild (r56).
      if (event.kind === 'actChanged') {
        ui = IDLE_UI
        input.stands(isDown(game))
      }
      if (event.kind === 'dayStarted') ui = { ...ui, rebuilding: false }
    }
    return result
  }

  const tick = (): void => {
    const taken = input.take(game.act === 'breach' ? crouchKeyOf(game.breach) : undefined)
    switch (game.act) {
      case 'operations':
        run({ act: 'operations', input: { kind: 'tick', input: { command: commands.shift() ?? null } } })
        return
      case 'breach': {
        const { jeep } = game.breach.player
        run({ act: 'breach', input: breachInput(game.breach, taken) })
        // 450: whoever gets into a jeep sits up in it, and the next press of C has him duck.
        if (jeep === undefined && game.act === 'breach' && game.breach.player.jeep !== undefined) input.stands(false)
        return
      }
      case 'seed':
      case 'build':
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
      if (dino.act === 'operations') {
        if (dino.input.input.command) commands.push(dino.input.input.command)
        return null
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
    goOn(next) {
      game = next
    },
    replace(next) {
      events.push({ kind: 'actChanged', from: game.act, to: next.act })
      game = next
      ui = IDLE_UI
      commands.length = 0
      input.releaseAll()
      input.stands(isDown(game))
    },
  }
}

