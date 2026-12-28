import { LATER, type LaterId } from '../../../../../core/data/laterHalls.ts'
import { K } from '../../keeper.ts'
import { flat, lamp } from '../a-common.ts'
import type { LaterRoom } from './seam.ts'

/** A room's plan as grey blocks: what a room is until it is drawn. */
export function plain(id: LaterId): LaterRoom {
  const { half, solids, pieces } = LATER[id]
  return {
    shell(m) {
      flat(m, '#7b7e73', 0, 0, 0, 2 * half.wide, 2 * half.long)
      m.quad('#5a5f55', [-half.wide, 5, -half.long], [half.wide, 5, -half.long], [half.wide, 5, half.long], [-half.wide, 5, half.long])
      for (const s of solids) m.box(K.steel, s.x, 0.6, s.z, s.w, 1.2, s.d)
    },
    lamps: () => [lamp(0, 3.6, -half.long / 2, 'hall', 4), lamp(0, 3.6, half.long / 3, 'hall', 4)],
    piece: (m) => m.box(K.iron, 0, 0.8, pieces[0]!.deep / 2, pieces[0]!.wide, 1.6, pieces[0]!.deep),
  }
}
