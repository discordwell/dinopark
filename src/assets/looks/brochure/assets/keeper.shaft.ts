import { Cut, define, instance, PI, tile, type V } from '../kit.ts'
import { K, SECTION, plateOf, rib, round, rungs, shell, stencil, tide } from '../keeper.ts'

// The foot of a hatch: the tunnel comes in from +Z, the blind wall at Z -1.5, the ladder up its round well to the pen's
// grade at Y 6. A lamp in the well's side lights the rungs, so the way up is the bright end of the tunnel.
const N = 16
export default define('keeper.shaft', (press, variant) => {
  const plate = Math.floor(variant / 10) % 10
  const pen = Math.floor(variant / 100)
  const m = new Cut(press)
  const S = SECTION
  // The tunnel's shell turned to run along Z, without its ceiling over the well.
  m.at([0, 0, 0.5], -PI / 2, () => {
    shell(m, 0.7, 2)
    shell(m, -2, 0.7, true)
    rib(m, 1.95, 0.2)
    rib(m, 0.7, 0.16)
    for (const s of [-1, 1]) m.tri(K.shade, [0.7, S.turn, s * S.wall], [0.7, S.ceiling, s * S.wall], [0.7, S.ceiling, s * S.flat])
  })
  // The ceiling round the well: from its ring out to the walls.
  const edge = (i: number): V => {
    const [x, , z] = round(1, i, N, 0)
    const k = Math.min(x === 0 ? Infinity : S.wall / Math.abs(x), z > 0 ? 1.2 / z : z < 0 ? 1.5 / -z : Infinity)
    return [x * k, S.ceiling, z * k]
  }
  for (let i = 0; i < N; i++) m.quad(K.shade, round(1, i, N, S.ceiling), round(1, i + 1, N, S.ceiling), edge(i + 1), edge(i))
  for (const [x, z] of [[1.5, 1.2], [-1.5, 1.2], [1.5, -1.5], [-1.5, -1.5]] as const) {
    // The square's corners, past the last sector that reaches a wall.
    const near = Array.from({ length: N }, (_, i) => edge(i)).filter((p) => p[0] * x > 0 && p[2] * z > 0)
    const side = near.reduce((a, b) => (Math.abs(b[2]) > Math.abs(a[2]) && Math.abs(Math.abs(b[0]) - 1.5) < 1e-6 ? b : a), near[0]!)
    const end = near.reduce((a, b) => (Math.abs(b[0]) > Math.abs(a[0]) && Math.abs(Math.abs(b[2]) - Math.abs(z)) < 1e-6 ? b : a), near[0]!)
    m.tri(K.shade, side, end, [x, S.ceiling, z])
  }
  m.surface = tile.cladding
  m.quad(K.concrete, [-S.wall, 0, -1.5], [S.wall, 0, -1.5], [S.wall, 3, -1.5], [-S.wall, 3, -1.5])
  m.surface = tile.enamel
  m.quad(K.green, [-S.wall, 0, -1.49], [S.wall, 0, -1.49], [S.wall, S.dado, -1.49], [-S.wall, S.dado, -1.49])
  tide(m, -S.wall, S.wall, -1.484, 0.52, K.moss, K.lagging)
  // The ring the well stands on, and the well: cast rings with a dark joint, streaked where the rain gets in.
  const lip = 1.02
  for (let i = 0; i < N; i++) {
    const [a, b] = [round(lip, i, N, 2.94), round(lip, i + 1, N, 2.94)]
    const [c, d] = [round(1.34, i, N, 2.94), round(1.34, i + 1, N, 2.94)]
    m.quad(K.ochre, a, b, d, c)
    m.quad(K.iron, c, d, [d[0], 3.02, d[2]], [c[0], 3.02, c[2]])
    const up = (r: number, y0: number, y1: number, col: string) => m.quad(col, round(r, i, N, y0), round(r, i + 1, N, y0), round(r, i + 1, N, y1), round(r, i, N, y1))
    for (const [y0, y1] of [[2.94, 3.95], [4.0, 4.95], [5.0, 6.05]] as const) up(lip, y0, y1, i % 5 === 2 ? K.shade : K.concrete)
    for (const y of [3.95, 4.95]) up(lip + 0.01, y, y + 0.05, K.soot)
    if (i % 4 === 1) {
      const w: V[] = [round(lip - 0.01, i + 0.3, N, 4.3), round(lip - 0.01, i + 0.5, N, 4.3), round(lip - 0.01, i + 0.8, N, 6), round(lip - 0.01, i + 0.1, N, 6)]
      m.quad(K.moss, w[0]!, w[1]!, w[2]!, w[3]!)
    }
  }
  rungs(m, 0, -0.8, 0, 5.9)
  for (const y of [1.4, 2.8, 4.4]) m.box(K.iron, 0, y, -0.9, 0.7, 0.06, 0.16)
  // The well's lamp, and the wet the hatch lets in.
  m.surface = tile.interlock
  m.box(K.amber, 0.62, 3.6, 0.62, 0.2, 0.34, 0.2)
  m.surface = tile.enamel
  for (const y of [3.4, 3.8]) m.box(K.iron, 0.62, y, 0.62, 0.28, 0.05, 0.28)
  m.surface = tile.pond
  m.disc(K.water, 0.1, 0.07, 0.15, 0.8, 0.6, 11, 0.12)
  m.surface = tile.enamel
  // What is over your head: its plate and its number either side of the ladder.
  plateOf(m, plate, -0.88, 1.78, -1.46, 0.66)
  m.surface = tile.kerb
  stencil(m, String(pen), 0.9, 1.78, -1.47, 0.46 * String(pen).length, 0.6, 0.12)
  m.surface = tile.enamel
  return instance(m.finish(false))
}, () => [[0.3, 3.3, 0.4, 3, undefined, 'tunnel']])
