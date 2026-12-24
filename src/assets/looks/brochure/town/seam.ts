// The town past its gate (R355): what is drawn of it, and what every piece agrees on. Metres, +Y up, a house's front along its +Z, the middle of its foot at 0.
// Where each house stands, how large it is and where its windows and its door are is the rules' (src/core/data/townEnd.ts TOWN_HOUSES): a hand draws to that
// and decides no place. It is only ever seen by night and in the rain: from sixty metres as a roof against the wet air with one window lit, then nearer, and
// at last from eight or ten metres as he goes by it down the street. The lit panes themselves, their light and their open shutters are not a hand's
// (src/game/scene/town.ts); a hand draws every window shut.
import type { TownHouse } from '../../../../core/data/townEnd.ts'
import type { Cut, V } from '../ink.ts'

export interface TownHand {
  /** A house, all its shutters closed, its doorway an opening `door` fills. Its foot of stone goes down to `sunk` below 0, for the ground falls. `seed`: two of a make are not alike. */
  house(m: Cut, house: TownHouse, sunk: number, seed: number): void
  /** Its door's leaf, hung on x = 0, its foot at 0, standing along +X in the wall's own plane when shut. */
  door(m: Cut, house: TownHouse): void
  /** What one sees through the open doorway: a lit passage 1.6 m deep behind the wall's plane, the doorway's middle at x = 0, its foot at 0. */
  passage(m: Cut, house: TownHouse): void
  /** A length of dry stone wall from `a` to `b`, each its foot on the ground; `high` and `thick` as it stops him. */
  wall(m: Cut, a: V, b: V, high: number, thick: number, seed: number): void
  /** What else is about: `at` gives a place on the ground, metres past the gate and metres to the right of who comes down the way. Nothing nearer the way's middle than 7 m but what is over 3 m up, for none of it stops him. */
  about(m: Cut, at: (s: number, side: number) => V): void
}
