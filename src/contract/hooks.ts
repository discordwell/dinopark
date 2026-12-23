/**
 * The headless player's handle on the game: `window.__dino` (docs/dev/headless.md). Shared by the
 * app shell, which installs it, and the tools that drive it, so both agree on one type.
 */
import type { Advance, GameInput, GameState } from './game.ts'
import type { FirstPersonInput } from './breach.ts'
import type { ScreenView } from './view.ts'

export interface DinoSnapshot {
  /** Seconds of game clock since the page loaded (headless: the sum of `step` calls). */
  readonly time: number
  /** The whole game state. It is plain JSON, so it crosses page.evaluate unchanged. */
  readonly game: GameState
  readonly screen: ScreenView['screen']
}

/**
 * What `act` takes. A GameInput for a discrete act is applied at once. A first-person or console
 * input is held: the next `step` feeds it to every tick it runs, and its presses (fire, interact,
 * choose, a console command) go to the first of those ticks only.
 */
export type DinoAct = GameInput | { readonly hold: Partial<FirstPersonInput> }

export interface DinoHooks {
  /** True once the game accepts `act` and `step`. */
  ready: boolean
  state(): DinoSnapshot
  /** The current screen's view model, as the renderer draws it. */
  view(): ScreenView
  /** Applies or holds one input. For a discrete act it returns the advance's verdict; otherwise null. */
  act(input: DinoAct): Advance | null
  /** Advances the game clock by `seconds` (whole 30 Hz ticks) and draws one frame; none with `draw` false, for a tool that plays a long night. */
  step(seconds: number, draw?: boolean): void
}

declare global {
  interface Window {
    __dino?: DinoHooks
  }
}
