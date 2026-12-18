import type { EntityView } from '../../../contract/view.ts'
import { distantResident } from './distant.ts'
import { ease } from './motion.ts'

type Centre = { x: number; z: number }

/** World centres. Put the basin first, then a rear plot for the crags.
 * Single cells cover any odd row left by a rectangular survey. */
export function steppePieces(plots: readonly Centre[], pen: number, edges: readonly Centre[] = []): EntityView[] {
  function patch({ x, z }: Centre, variant: number, turns: number): EntityView {
    return {
      key: 'pen:' + pen + ':steppe:' + x + ':' + z, asset: 'ground.steppe',
      at: { x, y: 0.02, z }, variant, facing: turns * Math.PI / 2,
      scale: variant >= 9 ? 1 / 3 : 1, length: null, clip: null, clipTime: 0, tint: 'none',
    }
  }
  return [
    ...plots.map((p, i) => patch(p, i === 0 ? 8 : i === 1 ? 6 : i === 8 ? 7 : (i - 2) % 6,
      i < 2 ? 0 : (i + Math.floor(i / 3)) % 4)),
    ...edges.map((p, i) => patch(p, 9 + (i % 2), (i + Math.floor(i / 3)) % 4)),
  ]
}

/** Plan illustration about the foot pivot. The calf's proportions are
 * in the mesh. 'clearance' is the distance to the nearest fence in metres. */
export function mammothDisplay(halfHeight: number, calf: boolean, clearance = Infinity) {
  const near = 3.05, map = 5.95
  const scale = near + (map - near) * ease((halfHeight - 22) / 58)
  return {
    scale: Math.max(1, Math.min(scale, (clearance - 0.65) / (calf ? 2.3 : 3.7))),
    variant: (halfHeight >= 135 ? distantResident : 0) + Number(calf),
    walkRate: 1 / Math.sqrt(near * map),
  }
}
