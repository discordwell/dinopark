/**
 * The one place a small escape leaves the running zoo and comes back (R247; docs/design/10 section 6). The clock stands
 * from the moment an animal is out until a Result is handed back, whoever played it:
 *
 * - `TakesEscape` is what a screen gives to take one. runGame.ts calls it once with the escape as it stands and `done`;
 *   moves it on first in each frame until it says it is closed; and holds the zoo still while `holds()`. It calls `done`
 *   once, any time before it closes. The Result is all the log keeps, so a save never replays another screen's rules.
 * - With no taker the present card stands there: stun or lethal by the nearest team, each with its bill (fbScreen.ts).
 *
 * The response screen of `?desk=1` comes through `byDesk`; home/control-screen's takes the same place (main.ts chooses).
 */
import { breakoutSeed, outcomeOf, playBreakout } from '../../core/desk/breakout.ts'
import type { FbPark } from '../../core/frontback/park.ts'
import type { Result } from '../../core/running/state.ts'
import type { Stage } from '../../gfx/stage.ts'
import type { DeskOpen } from '../app/fbGame.ts'

/** The escape as it goes in. */
export interface EscapeGiven {
  readonly stage: Stage
  readonly overlay: HTMLElement
  /** Where a site cell's middle is on the page, in the builder's own view. */
  readonly screenAt: (cell: number) => { x: number; y: number } | null
  /** The park at this moment, its cash the clock's. */
  readonly park: FbPark
  readonly pen: number
  readonly seed: number
  /** The hour on the zoo's clock, and the guests inside. */
  readonly hour: number
  readonly guests: number
}

export interface EscapeScreen {
  frame(seconds: number): 'open' | 'closed'
  /** The zoo behind it stands still. */
  holds(): boolean
  /** Called after each frame is drawn. */
  rendered(): void
  dispose(): void
}

export type TakesEscape = (given: EscapeGiven, done: (result: Result) => void) => EscapeScreen

/** The response screen's prototype (src/game/desk) as a taker: its orders are played once more for their outcome. */
export const byDesk = (open: DeskOpen): TakesEscape => (given, done) =>
  open(given, given.park, given.pen, (response) => {
    const o = outcomeOf(playBreakout(given.park, given.pen, breakoutSeed(given.park, given.pen), response.orders))
    done({ pen: given.pen, billM: o.billM, rounds: o.rounds, team: o.team, hurt: o.guestsHurt })
  })
