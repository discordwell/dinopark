/** R402: the high land's lift in plain boxes, true to the seam's measures and to nothing else: what the rules were ridden in before it was drawn. */
import { CABLE } from '../../../../core/data/ownNight.ts'
import { ink as coal, PI, tile } from '../ink.ts'
import { HOUSE, WORKS, type LiftHand } from './seam.ts'

const STEEL = '#5f7880', STONE = '#4d5a5c', DARK = '#040606'
const { brake: B, lamp: L, crank: C } = WORKS.hands

export const plain: LiftHand = {
  works(m, lit) {
    m.box(coal, B.x, 0.5, 1.3, 0.16, 1, 0.12)
    m.box(STEEL, B.x, 0.62, 1.2, 0.05, 0.34, 0.3)
    m.box(coal, L.x, 1.3, 1.36, 0.06, 1.1, 0.06)
    m.box(coal, L.x, 1.84, 1.28, 0.05, 0.05, 0.22)
    m.lathe(coal, [[1.72, 0.12, 0.12, L.x, L.z], [1.8, 0.05, 0.05, L.x, L.z]], 8)
    if (lit) m.surface = tile.lit
    m.lathe(lit ? '#ffe2a0' : '#2b3436', [[1.52, 0.06, 0.06, L.x, L.z], [1.6, 0.1, 0.1, L.x, L.z], [1.72, 0.07, 0.07, L.x, L.z]], 8)
    m.surface = tile.enamel
    m.box(coal, C.x, 0.55, -1.33, 0.46, 1.1, 0.14)
    m.box(STEEL, C.x, C.y, -1.27, 0.3, 0.3, 0.1)
  },
  brake(m) { m.box(STEEL, 0, 0.3, 0, 0.05, 0.6, 0.05); m.box('#ed4034', 0, 0.6, 0, 0.16, 0.06, 0.06) },
  crank(m) { m.box(STEEL, 0.15, 0, 0, 0.36, 0.05, 0.04); m.box('#ed4034', 0.3, 0, 0.09, 0.05, 0.05, 0.16) },
  house(m, { wheel: [x, z], floor, cable, inks }) {
    const H = HOUSE.half, high = HOUSE.walls
    for (const [a, b] of [[-H, -H], [H, -H], [H, H], [-H, H]] as const) m.box(coal, a, high / 2, b, 0.18, high, 0.18)
    for (const s of [-1, 1]) {
      for (const y of [0.12, high / 2, high - 0.06]) { m.box(STEEL, 0, y, s * H, H * 2, 0.1, 0.08); m.box(STEEL, s * H, y, 0, 0.08, 0.1, H * 2) }
      for (let k = -8; k <= 8; k++) { m.box(STEEL, k * 0.3, high / 2, s * H, 0.035, high, 0.035); m.box(STEEL, s * H, high / 2, k * 0.3, 0.035, high, 0.035) }
      m.box(STONE, 0, 0.2, s * 2.05, 4.7, 0.4, 0.6)
      m.box(STONE, s * 2.05, 0.2, 0, 0.6, 0.4, 3.5)
    }
    m.box(DARK, 0, -0.32, 0, 3.6, 0.04, 3.6)
    m.post(inks.towers, x, cable / 2, z, 0.34, cable, 0.26, 8)
    m.at([x, 0, z], 0, () => m.lathe((_, j) => (j % 2 ? inks.towers : coal), [[cable - 0.16, CABLE.gaugeM - 0.32, CABLE.gaugeM - 0.32], [cable - 0.05, CABLE.gaugeM, CABLE.gaugeM], [cable + 0.05, CABLE.gaugeM, CABLE.gaugeM], [cable + 0.16, CABLE.gaugeM - 0.32, CABLE.gaugeM - 0.32]], 20))
    const { x: lx, y: ly, z: lz } = HOUSE.lamp
    m.beam(coal, [H, high, H], [lx, ly + 0.2, lz], 0.06)
    m.surface = tile.lit
    m.lathe('#ffe2a0', [[ly - 0.12, 0.06, 0.06, lx, lz], [ly, 0.13, 0.13, lx, lz], [ly + 0.12, 0.08, 0.08, lx, lz]], 8)
    m.surface = tile.enamel
    void floor
  },
  gate(m) {
    for (const x of [0.05, 2.25]) m.box(coal, x, 0.75, 0, 0.09, 1.5, 0.09)
    for (const y of [0.15, 0.8, 1.45]) m.box(STEEL, 1.15, y, 0, 2.2, 0.06, 0.05)
    for (let k = 1; k < 8; k++) m.box(STEEL, 0.05 + k * 0.275, 0.8, 0, 0.035, 1.3, 0.035)
    m.box('#ed4034', 2.15, 1, 0.05, 0.16, 0.06, 0.06)
  },
  claws(m, kind) {
    m.box('#2a332c', 0, -0.4, -0.12, kind === 2 ? 0.4 : 0.2, 0.95, 0.18)
    for (const x of [-0.11, 0, 0.11]) { m.box('#2a332c', x, 0.05, 0, 0.07, 0.09, 0.24); m.box('#d8cfae', x, 0, 0.14, 0.04, 0.14, 0.05) }
  },
  well(m, long) {
    for (let k = 0; k < 4; k++) m.at([0, 0, 0], (k * PI) / 2, () => m.quad(k % 2 ? STONE : '#434f52', [-1.75, -long, -1.75], [1.75, -long, -1.75], [1.75, 0, -1.75], [-1.75, 0, -1.75]))
  },
}
