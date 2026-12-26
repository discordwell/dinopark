import { PI, tile, type Cut, type V } from '../ink.ts'
import { K } from '../keeper.ts'
import { RAILS as R, TROLLEY_BODY as T } from './seam.ts'

const gauge = R.gauge / 2, tread = 0.062, centre = gauge + tread / 2
const burnish = '#e0eee8', scale = '#493a2e'

// Z is measured across the track, positive towards the inside of the bend.
type Station = (z: number, y: number) => V
function span(m: Cut, a: Station, b: Station) {
  for (const z of [-centre, centre]) {
    const l = z - tread / 2, r = z + tread / 2
    // Reflect the keeper's light only off the running face.
    const previous = m.surface
    m.surface = tile.kerb
    m.quad(burnish, a(l, R.top), a(r, R.top), b(r, R.top), b(l, R.top))
    m.surface = previous
    for (const edge of [l, r]) m.quad(K.iron, a(edge, 0), a(edge, R.top), b(edge, R.top), b(edge, 0))
  }
}

function sleeper(m: Cut, wear: number) {
  const w = R.sleeper / 2, d = 0.105, h = 0.034
  m.quad('#674d36', [-d, h, -w], [-d, h, w], [d, h, w], [d, h, -w])
  for (const s of [-1, 1]) {
    const x = s * d, z = s * w
    m.quad(scale, [x, 0, -w], [x, h, -w], [x, h, w], [x, 0, w])
    m.quad(K.rust, [-d, 0, z], [-d, h, z], [d, h, z], [d, 0, z])
  }
  // A pale split near one edge, reversing where the grain runs the other way.
  const p = wear * 0.09
  m.quad('#937047', [p, h + 0.001, -0.25], [p, h + 0.001, 0.2], [p * 0.59, h + 0.001, 0.1], [p * 0.46, h + 0.001, -0.28])
}

export function rails(m: Cut) {
  span(m, (z, y) => [-2, y, z], (z, y) => [2, y, z])
  for (const x of [-1.5, -0.5, 0.5, 1.5]) m.at([x, 0, 0], 0, () => sleeper(m, x < 0 ? -1 : 0.79))
}

export function bend(m: Cut) {
  const station = (angle: number): Station => (z, y) =>
    [-R.radius + (R.radius - z) * Math.sin(angle), y, R.radius - (R.radius - z) * Math.cos(angle)]
  const step = PI / 16
  for (let i = 0; i < 8; i++) span(m, station(i * step), station((i + 1) * step))
  for (const angle of [PI / 8, 3 * PI / 8]) m.at(station(angle)(0, 0), -angle, () => sleeper(m, Math.cos(angle * 2)))
}

export function stop(m: Cut) {
  // Raking shores, two great rubber cheeks and a steel beam in warning paint.
  m.box(K.soot, 0.136, 0.47, 0, 0.15, 0.32, 1.06)
  for (const s of [-1, 1]) {
    const z = s * centre
    m.box(K.iron, 0.26, 0.38, z, 0.12, 0.76, 0.14)
    m.box(K.rust, 0.31, 0.06, z, 0.38, 0.12, 0.2)
    m.beam(K.green, [0.25, 0.56, z], [0.44, 0.08, z], 0.115, 0.106)
    m.box('#181f20', 0.042, 0.46, s * 0.43, 0.084, 0.38, 0.16)
    m.box(K.ochre, 0.26, 0.74, z, 0.15, 0.075, 0.17)
    m.quad(K.steel, [0.005, 0.652, s * 0.48], [0.018, 0.652, s * 0.383], [0.042, 0.652, s * 0.39], [0.035, 0.652, s * 0.45])
  }
  const previous = m.surface
  m.surface = tile.kerb
  for (const z of [-0.4, -0.16, 0.08]) {
    m.quad('#edb644', [0.059, 0.31, z + 0.14], [0.059, 0.31, z + 0.27], [0.059, 0.63, z + 0.13], [0.059, 0.63, z])
    m.quad(K.ochre, [0.06, 0.631, z], [0.06, 0.631, z + 0.13], [0.21, 0.631, z + 0.06], [0.21, 0.631, z - 0.07])
  }
  m.surface = previous
  // Gouges down to the steel at the height of the deck.
  m.quad(K.steel, [0.056, 0.423, -0.332], [0.056, 0.471, -0.24], [0.056, 0.443, -0.103], [0.056, 0.408, -0.183])
  m.tri(K.rust, [0.055, 0.415, -0.183], [0.055, 0.461, -0.211], [0.055, 0.426, -0.082])
  m.tri(K.iron, [0.056, 0.629, 0.065], [0.056, 0.557, 0.114], [0.056, 0.629, 0.199])
  for (const s of [-1, 1]) {
    m.quad(K.iron, [0.183, 0.704, s * 0.412], [0.183, 0.748, s * 0.412], [0.183, 0.732, s * 0.383], [0.183, 0.704, s * 0.317])
  }
}

export function axle(m: Cut) {
  m.at([0, 0, 0], 0, () => m.lathe(K.iron, [[-centre, 0.03, 0.03], [centre, 0.03, 0.03]], 4, false), 1, 0, PI / 2)
  const r = T.wheel
  for (const s of [-1, 1]) m.at([0, 0, s * centre], 0, () => {
    // A polished tyre, black dished web and proud, painted boss.
    m.lathe((i, j) => {
      if (j === 0) return K.steel
      if (j === 1) return i === 2 ? K.iron : K.soot
      return i < 3 ? '#e4aa38' : K.rust
    }, [
      [-0.039, r, r], [0.039, r, r], [0.031, 0.062, 0.062], [0.082, 0.048, 0.048],
    ], 10)
  }, 1, 0, s * PI / 2)
}
