/** The ground of the area in view as he walks on it (footing.ts), read a little in each picture and read again when something else has come to stand there. */
import type { DrawnWorld } from '../../core/geom/drawnWorld.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { H, W } from '../../core/frontback/park.ts'
import type { AreaStage } from './areaStage.ts'
import { footing } from './footing.ts'

export interface Ground {
  /** What there is of it; `now`: read to the end at once where it is not. */
  world(now?: boolean): DrawnWorld | null
  /** Reads on for so many milliseconds: after the stage has drawn. */
  frame(stage: AreaStage, ms: number): void
  /** He is up again. */
  drop(): void
}
export function createGround(): Ground {
  let world: DrawnWorld | null = null, of = '', reads: ReturnType<typeof footing> | null = null
  const on = (until: () => boolean): void => {
    while (reads) {
      const r = reads.next()
      if (r.done) { world = r.value; reads = null } else if (until()) return
    }
  }
  return {
    world(now) { if (now && !world) on(() => false); return world },
    frame(stage, ms) {
      const laid = stage.laid()
      if (laid !== of) { of = laid; reads = footing(stage.root, { x0: 0, z0: 0, x1: W * M, z1: H * M }) }
      const from = performance.now()
      on(() => performance.now() - from > ms)
    },
    drop() { world = null; of = ''; reads = null },
  }
}
