/** What the night's app (hooks.ts) is given to keep a night with, by whoever opened it: the game's one save is gameSave.ts. */
import type { GameState } from '../../contract/game.ts'

export interface Saving {
  /** False when storage is blocked or has refused a write: the night then lives only in this page, and asks before it is left. */
  readonly works: boolean
  /** Hears the night as it stands, and its ending. */
  save(game: GameState): void
}
