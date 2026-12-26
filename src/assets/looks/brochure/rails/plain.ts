/** R384: the rails and the trolley as the builder cut them, plain. */
import { PI, tile, type Cut, type V } from '../ink.ts'
import { K } from '../keeper.ts'
import { RAILS as R, TROLLEY_BODY as T, type RailsHand } from './seam.ts'

const half = R.gauge / 2 + 0.025

export const plain: RailsHand = {
  rails(m) {
    for (const s of [-1, 1]) m.box(K.steel, 0, R.top / 2, s * half, 4, R.top, 0.05)
    for (let i = 0; i < 3; i++) m.box('#5b4630', -1.33 + i * 1.33, 0.012, 0, 0.2, 0.024, R.sleeper)
  },
  bend(m) {
    // Round the middle of the turn, which is at x -radius, z radius.
    const N = 4, at = (k: number, r: number): V => { const a = (k / N) * (PI / 2); return [-R.radius + r * Math.sin(a), R.top / 2, R.radius - r * Math.cos(a)] }
    for (const s of [-half, half]) for (let k = 0; k < N; k++) m.beam(K.steel, at(k, R.radius + s), at(k + 1, R.radius + s), 0.05, R.top)
    for (let k = 0; k < 2; k++) { const a = (k + 0.5) * (PI / 4); m.at([-R.radius + R.radius * Math.sin(a), 0.012, R.radius - R.radius * Math.cos(a)], -a, () => m.box('#5b4630', 0, 0, 0, 0.2, 0.024, R.sleeper)) }
  },
  stop(m) {
    for (const s of [-1, 1]) { m.box(K.iron, 0.2, 0.32, s * half, 0.12, 0.64, 0.12); m.beam(K.iron, [0.2, 0.58, s * half], [0.5, 0.04, s * half], 0.09) }
    m.box(K.ochre, 0.08, 0.5, 0, 0.14, 0.2, 0.84)
    for (let i = 0; i < 3; i++) m.box(K.soot, 0.005, 0.5, -0.26 + i * 0.26, 0.012, 0.2, 0.1)
  },
  body(m) {
    m.box(K.iron, 0, T.deck - 0.09, 0, T.long, 0.1, T.wide - 0.1)
    for (let i = 0; i < 5; i++) m.box(i % 2 ? '#8a6a3c' : '#7a5c34', 0, T.deck - 0.02, -0.36 + i * 0.18, T.long, 0.04, 0.165)
    for (const e of [-1, 1]) {
      m.box(K.iron, e * T.board.x, T.board.y, 0, 0.34, 0.04, 0.6)
      for (const s of [-1, 1]) m.beam(K.iron, [e * (T.board.x + 0.1), T.board.y, s * 0.26], [e * (-T.long / 2 + 0.05), T.deck - 0.08, s * 0.26], 0.04)
      const [x, z] = [e * T.lantern.x, e * T.lantern.z]
      m.beam(K.iron, [x - e * 0.06, T.deck, z], [x, T.lantern.y - 0.12, z], 0.035)
      m.box(K.iron, x, T.lantern.y - 0.12, z, 0.15, 0.03, 0.15)
      m.box(K.iron, x, T.lantern.y + 0.12, z, 0.15, 0.04, 0.15)
    }
  },
  bar(m) {
    const x = T.bar.x - T.hinge.x, y = T.bar.y - T.hinge.y
    for (const s of [-1, 1]) m.beam(K.green, [0, 0, s * (T.bar.half + 0.04)], [x, y, s * T.bar.half], 0.05)
    m.beam(K.bright, [x, y, -T.bar.half - 0.06], [x, y, T.bar.half + 0.06], 0.045)
  },
  axle(m) {
    for (const s of [-1, 1]) m.at([0, 0, s * half], 0, () => m.lathe((i) => (i % 3 ? K.iron : K.steel), [[-0.03, T.wheel, T.wheel], [0.03, T.wheel, T.wheel]], 10), 1, 0, PI / 2)
    m.at([0, 0, 0], 0, () => m.post(K.iron, 0, 0, 0, 0.03, R.gauge, 0.03, 5), 1, 0, PI / 2)
  },
  flame(m) {
    m.surface = tile.interlock
    m.box('#ffc46c', 0, 0, 0, 0.1, 0.19, 0.1)
    m.surface = tile.enamel
  },
  sacks(m) {
    const sack = (x: number, z: number, y: number, turn: number, long: number, col: string): void => m.at([x, y, z], turn, () => m.lathe((i) => (i % 3 ? col : '#8d7850'), [[-long / 2, 0.07, 0.09], [-long * 0.34, 0.17, 0.21], [long * 0.3, 0.19, 0.23], [long / 2, 0.06, 0.08]], 7), 1, 0, PI / 2)
    sack(0, 0.05, 0.19, 0.12, 0.95, '#a08a5e')
    sack(0.2, -0.3, 0.17, 0.7, 0.62, '#94805a')
    sack(-0.24, 0.42, 0.16, -0.5, 0.56, '#94805a')
    m.disc('#b99a4c', 0.1, 0.012, 0, 0.62, 0.5, 9, 0.3)
  },
}
