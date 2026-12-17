/**
 * The graphics lane's contract: how the shell hosts a screen. A screen draws one view model and
 * turns the player's input into game inputs through its host. It never reads GameState.
 */
import type { FirstPersonInput } from '../contract/breach.ts'
import type { Advance, GameInput } from '../contract/game.ts'
import type { ConsoleCommand } from '../contract/operations.ts'
import type { BuilderView, CardView, ConsoleView, FirstPersonView, SceneryView, ScreenUi } from '../contract/view.ts'
import type { Stage } from '../gfx/stage.ts'

export interface ScreenHost {
  readonly stage: Stage
  /** A DOM layer over the canvas for panels, the HUD and cards. The screen empties what it adds on dispose. */
  readonly overlay: HTMLElement
  /** A discrete input (a builder command, a card's continue), applied at once. */
  act(input: GameInput): Advance
  /** First-person input held for the next ticks; presses go to the first tick only. */
  hold(input: Partial<FirstPersonInput>): void
  /** A console command for the next tick. */
  console(command: ConsoleCommand): void
  /** The screen's own UI state: the builder cursor, the rebuild toggle. */
  setUi(ui: Partial<ScreenUi>): void
}

export interface Screen<V> {
  /** Draws `view`. `frameSeconds` is the time since the last draw, for UI tweens only. */
  draw(view: V, frameSeconds: number): void
  dispose(): void
}

export type MountBuilder = (host: ScreenHost) => Screen<BuilderView>
export type MountConsole = (host: ScreenHost) => Screen<ConsoleView>
/** `scenery` is the still level or pen, added once; the frame view carries what moves. */
export type MountFirstPerson = (host: ScreenHost, scenery: SceneryView) => Screen<FirstPersonView>
export type MountCard = (host: ScreenHost) => Screen<CardView>
