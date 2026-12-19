/**
 * Round twenty-two (the hitch: a rules tick of 100 to 190 ms where the night first needed its nav grid, its clear widths
 * or the posts a hunter hides behind): what the night's rules build once a level, built as the night is made, where no
 * tick waits on it. Each is kept by the level it was built for, so nothing the rules decide changes.
 */
import type { BreachAct } from '../../contract/game.ts'
import { levelNav } from '../../level/geometry.ts'
import { postsOf } from './posts.ts'
import { clearWidths } from './way.ts'

export function readyNight(act: BreachAct): void {
  levelNav(act.level)
  clearWidths(act.level)
  postsOf(act)
}
