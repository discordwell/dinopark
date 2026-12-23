import { Cut, define, instance, PI, tile } from '../kit.ts'
import { K, SECTION, plateOf, rib, streak, tide } from '../keeper.ts'

// The square where a tunnel turns: come into along +X, left toward +Z (kind 0) or -Z (1). Its two outer walls, its
// corner post, the walk's plates laid round, the pen's plate facing you as you come from the room.
export default define('keeper.corner', (press, variant) => {
  const to = variant % 10 === 1 ? -1 : 1
  const plate = Math.floor(variant / 10) % 10
  const m = new Cut(press)
  const S = SECTION
  const half = 1.6
  m.quad(K.shade, [-half, S.ceiling, -half], [half, S.ceiling, -half], [half, S.ceiling, half], [-half, S.ceiling, half])
  m.quad(K.soot, [-half, 0.012, -half], [half, 0.012, -half], [half, 0.012, half], [-half, 0.012, half])
  // A dead wall ahead (+X) and one on the side away from the turn.
  const wall = (yaw: number) => m.at([0, 0, 0], yaw, () => {
    m.surface = tile.cladding
    m.quad(K.concrete, [-half, 0, -S.wall], [half, 0, -S.wall], [half, S.ceiling, -S.wall], [-half, S.ceiling, -S.wall])
    m.surface = tile.enamel
    m.quad(K.green, [-half, 0, -S.wall + 0.008], [half, 0, -S.wall + 0.008], [half, S.dado, -S.wall + 0.008], [-half, S.dado, -S.wall + 0.008])
    m.panel(K.soot, 0, S.dado, -S.wall + 0.014, half * 2, 0.05)
    tide(m, -half, half, -S.wall + 0.012, 0.52, K.moss, K.lagging)
    m.box(K.lagging, 0, 2.42, -1.24, half * 2, 0.32, 0.32)
    m.surface = tile.pond
    m.quad(K.water, [-half, 0.02, -S.wall], [half, 0.02, -S.wall], [half, 0.02, -0.8], [-half, 0.02, -0.8])
    m.surface = tile.enamel
  })
  wall(-PI / 2)
  wall(to === 1 ? 0 : PI)
  // The bays' ribs close it off either way.
  rib(m, -half + 0.08, 0.16)
  m.at([0, 0, 0], -PI / 2, () => rib(m, to * (half - 0.08), 0.16))
  // Plates over the wet, the way you go worn bright.
  for (const [x, z, w, d] of [[-0.95, 0, 1.2, 1.46], [0, 0, 0.62, 1.46], [0, to * 1.0, 1.46, 1.1]] as const) m.box(K.steel, x, 0.045, z, w, 0.035, d)
  m.box(K.bright, -0.1, 0.066, 0.05 * to, 0.5, 0.006, 0.7)
  m.at([0, 0, 0], -PI / 2, () => {
    plateOf(m, plate, 0, 1.64, -S.wall + 0.03, 0.56)
    // The way it goes on, painted under the plate: seen facing +X, +Z lies to the right.
    m.surface = tile.kerb
    const p = (u: number): number => u * to
    m.panel(K.bone, p(-0.12), 1.12 + 0.14, -S.wall + 0.03, 0.6, 0.09)
    m.tri(K.bone, [p(0.48), 1.26, -S.wall + 0.03], [p(0.18), 1.42, -S.wall + 0.03], [p(0.18), 1.1, -S.wall + 0.03])
    m.surface = tile.enamel
    streak(m, 0.7, 2.25, -S.wall + 0.02, 0.24, 1.2)
  })
  return instance(m.finish(false))
})
