/** The film crew that has an animal's pen to itself this month (day-3, D76: he had let them have Wren, looked for them there, and saw nobody): while it is on the page their flash goes. */
import { penEnds, penById, xOf, yOf } from '../../core/frontback/park.ts'
import type { Run } from '../../core/running/state.ts'
import type { Says } from '../../core/view/runView.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'

const FLASHES = 2.6
/** What somebody says, and where in the zoo. */
export interface Said { readonly says: Says; readonly at: { readonly x: number; readonly z: number; readonly y: number } }

/** `seen`: whether a place in the zoo is on the page. */
export function createFilmFlash(seen: (x: number, z: number) => boolean, flash: (x: number, z: number) => void): (run: Run, life: number) => void {
  let light = 0
  return (run, life) => {
    for (const [id, { from }] of run.fame) {
      const pen = run.tick < from ? penById(run.park, id) : undefined, o = pen && run.offered.findLast((x) => x.pen === id && (x.kind === 'film' || x.kind === 'class'))
      if (!pen || o?.kind !== 'film') continue
      const front = penEnds(pen).front, x = (xOf(front) + 0.5) * M, z = (yOf(front) + 0.5) * M
      if (front >= 0 && seen(x, z) && (light -= life) <= 0) { light = FLASHES; flash(x, z) }
    }
  }
}
