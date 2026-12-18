import { Cut, arc, define, flat, instance, invisiblePivot, random, tile, type V } from '../kit.ts'

const snow = '#fffdf2', shadow = '#b8dee4', lichen = '#aec982'
const turf = '#dddc8c', wheat = '#ffe191'

// Flatten the banks to the drawing plane. The 54 mm from ground
// to shadow is shared with the tracks and flower stems.
function drift(m: Cut, x: number, z: number, w: number, d: number, slope: number, y: number) {
  m.at([x, y, z], slope, () => {
    for (const k of [0, 1]) {
      m.disc(k ? snow : shadow, 0, k * 0.004, -k * d * 0.07, w, d * (1 - 0.12 * k), 17, 0.2)
    }
    m.tri('#ddf6f2', [-w * 0.45, 0.007, -0.31 * d], [0, 0.007, -0.43 * d], [0.72 * w, 0.007, -0.16 * d])
  })
}

// Two shelves of blue ice with a white lip. No live water shader here.
// A trapped air line breaks at the edge of a long reflection.
function pool(m: Cut) {
  m.at([0, 0, 0], -0.31, () => {
    for (const [i, c] of [shadow, snow, '#4296bb', '#65d7ea', '#93e8f1'].entries()) {
      const k = [1, 0.94, 0.86, 0.81, 0.68][i]!
      m.disc(c, 0, 0.021 + 0.004 * i, -0.3 * i, 28 * k, 19 * k, 26, 0.17)
    }
    for (const [x, z, w] of [[-8, 4, 10], [-6, 6, 5], [8, -7, 8], [10, -9, 3]] as const) {
      m.quad('#d9fff9', [x - w, 0.041, z], [x - w + 4, 0.041, z + 1.6],
        [x + w, 0.041, z + 1.6], [x + w - 4, 0.041, z])
    }
    for (const [x, z, s] of [[-19, -7, 1], [15, 8, -1]] as const) {
      const v = (a: number, b: number): V => [x + a * s, 0.046, z + b * s]
      m.tri(snow, v(0, 1), v(1, 0), v(10, -1))
      m.tri(snow, v(6, -1), v(7, -0.4), v(11, 3))
      m.tri(snow, v(9, 1), v(9, 1.6), v(16, 0))
    }
    for (const [x, z] of [[-10, -6], [8, 2], [13, -4]] as const)
      for (let i = 0; i < 4; i++) {
        const [s, c] = arc(i, 4)
        m.tri('#ffffff', [x + s * 2, 0.049, z + c * 2], [x - 0.55 * c, 0.049, z + 0.55 * s],
          [x + 0.55 * c, 0.049, z - 0.55 * s])
      }
  })
}

function crags(m: Cut) {
  for (const [x, z, k] of [[-24, -23, 1], [-17, -21, 0.63], [-27, -16, 0.48]] as const)
    m.at([x, 0, z], k, () => {
      m.lathe((i, j) => j === 2 ? snow : j === 1 ? shadow : i % 3 ? '#587883' : '#855c54', [
        [0, 6.8, 6.5], [6, 5.1, 4.9, 0.9, -0.4], [7.1, 5.2, 5, 1, -0.4], [10.8, 2.2, 1.9, 2, -1],
      ], 6)
    }, k)
  // Short, wind-pruned spruces only among the stones on the back bank.
  for (const [x, z, k] of [[-7, -24, 1], [-11, -19, 0.69], [-23, -10, 0.79]] as const)
    m.at([x, 0, z], k, () => {
      m.post('#683c2f', 0, 1.4, 0, 0.51, 2.8, 0.38, 5)
      for (let i = 0; i < 3; i++) {
        const y = 1.5 + 2.52 * i, w = 3.89 - i * 0.57
        m.lathe((_, j) => j ? snow : i ? '#28977d' : '#11616b',
          [[y, w, w], [y + 1.59, w * 0.82, w * 0.82], [y + 5.3, 0.1, 0.1]], 6, false)
      }
    }, k)
}

function grass(m: Cut, flower: boolean) {
  for (let i = -2; i <= 2; i++) {
    const z = i * 0.53, x = i % 2 ? 0.36 : -0.48
    const tip: V = [x + 1.91, 0.21, z + i * 0.55]
    const base: V = [x - 1, 0.051, z * 0.5]
    const bend: V = [x, 0.14, z + 0.63]
    m.tri(i % 2 ? '#829c59' : '#749966', base, tip, bend)
    m.tri(i % 2 ? '#d6b853' : wheat, base, tip, [x - 0.3, 0.14, z - 0.32])
  }
  if (flower) for (const [x, z] of [[-1, -0.25], [0, 0.84], [0.66, -0.7]] as const) {
    m.disc(x === 0 ? '#ffb928' : '#f45637', x, 0.24, z, 0.57, 0.53, 5)
  }
}

export default define('ground.steppe', (press, variant) => {
  if (press.night) return invisiblePivot(press)
  const m = new Cut(press), r = random((variant + 29) * 33467)
  const ice = variant === 8, bank = variant === 6 || variant === 7
  const edge = variant === 9 || variant === 10
  m.surface = tile.paddock
  flat(m, turf, 0, 0, 0, 72, 72)
  for (let i = 0; i < (edge ? 1 : 6); i++) {
    const x = (r() - 0.5) * 40, z = (r() - 0.5) * 41
    m.at([x, 0.004 + 0.001 * i, z], -0.12 + r() * 0.37, () => {
      m.disc(i % 2 ? lichen : wheat, 0, 0, 0, 12, 7 + r() * 4, 11, 0.14)
    })
  }
  m.surface = tile.enamel
  if (edge) {
    drift(m, 0, 0, variant === 9 ? 21 : 12, 10, 0.2, 0.03)
    return instance(m.finish(false))
  }
  if (ice) pool(m)
  else {
    // Wind-scoured snow in broad strokes. Keep the ends off the edges
    // so the same tile also works at a notch or a one-cell offset.
    const s = variant % 2 ? -1 : 1
    drift(m, -7, -16, 22, 12, s * 0.22, 0.011)
    drift(m, 16, -8 + r() * 15, 14, 10, s * 0.39, 0.02)
    drift(m, r() * 12 - 4, 19, 20, 9, -s * 0.23, 0.029)
    drift(m, -22, r() * 17, 10, 5, s * 0.38, 0.038)
    if (bank) crags(m)
  }
  for (let i = 0; i < (bank ? 19 : 36); i++) {
    const x = (r() - 0.5) * 62, z = (r() - 0.5) * 62
    if (ice && Math.hypot(x / 31, z / 24) < 1) continue
    const k = 0.66 + r() * 0.62
    m.at([x, 0, z], 0.08 + 0.44 * r(), () => grass(m, i % 4 === 0), [k, 1, k])
  }
  if (bank) m.shadowShape(a => {
    a.disc(shadow, -22, 7, -21, 9, 8, 8)
    for (const [x, z] of [[-7, -24], [-11, -19], [-23, -10]] as const) a.disc(shadow, x, 7, z, 3, 3, 6)
  })
  return instance(m.finish(bank))
})
