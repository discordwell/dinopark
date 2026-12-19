import { Cut, arc, define, flat, instance, invisiblePivot, random, tile, type V } from '../kit.ts'

const snow = '#fffdf2', shadow = '#aed5e3', lichen = '#95c292'
const turf = '#cddd9c', wheat = '#f5db8c'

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
  drift(m, -11, -17, 19, 12, -0.27, 0.011)
  drift(m, 16, 17, 14, 10, 0.04, 0.011)
  m.at([0, 0, 0], -0.31, () => {
    // Join the outlines edge to edge. Five overlapping discs broke
    // through one another at map distance on the long depth range.
    const shore = Array.from({ length: 20 }, (_, i) => {
      const [s, c] = arc(i, 20)
      const a = i * Math.PI / 10
      const r = 1 + 0.095 * Math.sin(3 * a) + 0.065 * Math.cos(5 * a)
      return [s * 28 * r, c * 19 * r] as const
    })
    const rings = [1, 0.94, 0.86, 0.81, 0.68].map((k, i) =>
      shore.map(([x, z]): V => [x * k, 0.021, z * k - 0.3 * i]))
    for (const [j, r] of rings.entries()) {
      const inner = rings[j + 1]
      for (const [i, start] of r.entries()) {
        const next = (i + 1) % r.length
        if (inner) m.quad([shadow, snow, '#438bb7', '#61c7e2'][j]!, start, r[next]!, inner[next]!, inner[i]!)
        else m.tri('#95e6f5', start, r[next]!, [0, 0.021, -1.2])
      }
    }
    // Broad panes beneath the scratches. Their diagonals carry the
    // colour of the high blue rim back across the centre of the ice.
    m.tri('#76d3ea', [-16, 0.029, -5], [16, 0.029, 4], [-9, 0.029, 6])
    m.tri('#b6f1ff', [-13, 0.029, -6], [15, 0.029, 2], [9, 0.029, -6])
    for (const [x, z, w] of [[-8, 4, 10], [-6, 6, 5], [8, -7, 8], [10, -9, 3]] as const) {
      m.quad('#d9fff9', [x - w, 0.037, z], [x - w + 4, 0.037, z + 1.6],
        [x + w, 0.037, z + 1.6], [x + w - 4, 0.037, z])
    }
    for (const [x, z, s] of [[-19, -7, 1], [15, 8, -1]] as const) {
      const v = (a: number, b: number): V => [x + a * s, 0.044, z + b * s]
      m.tri(snow, v(0, 1), v(1, 0), v(10, -1))
      m.tri(snow, v(6, -1), v(7, -0.4), v(11, 3))
      m.tri(snow, v(9, 1), v(9, 1.6), v(16, 0))
    }
    for (const [x, z] of [[-4, -4], [4, 5], [14, -2]] as const)
      for (let i = 0; i < 4; i++) {
        const [s, c] = arc(i, 4)
        m.tri('#ffffff', [x + s * 2, 0.051, z + c * 2], [x - 0.55 * c, 0.051, z + 0.55 * s],
          [x + 0.55 * c, 0.051, z - 0.55 * s])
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
  const ice = variant === 8 || variant === 11, bank = variant === 6 || variant === 7
  const edge = variant === 9 || variant === 10
  m.surface = tile.paddock
  // A shared vertex at every cell corner keeps offset stakes watertight.
  if (edge) flat(m, turf, 0, 0, 0, 72, 72)
  else for (const x of [-24, 0, 24]) for (const z of [-24, 0, 24]) flat(m, turf, x, 0, z, 24, 24)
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
  if (variant === 11) {
    m.at([-15, 0, -16], 0, () => pool(m), [0.54, 1, 0.54])
    drift(m, 20, -11, 10, 18, 0.31, 0.011)
    drift(m, -11, 18, 17, 10, -0.12, 0.021)
    drift(m, 15, 23, 14, 8, 0.26, 0.032)
  } else if (ice) pool(m)
  else {
    // Wind-scoured snow in broad strokes. Keep the ends off the edges
    // so the same tile also works at a notch or a one-cell offset.
    // Each bank has a different lee side. Several lobes on one bank
    // and a long gap on the next leave the herd a sweep of open grass.
    const drifts = [
      [[-7, -19, 22, 11, -0.21], [11, -12, 18, 11, -0.35], [21, 4, 11, 6, 0.28], [-18, 22, 14, 8, 0.16]],
      [[6, 9, 24, 18, 0.24], [-17, -7, 15, 10, 0.46], [17, -17, 13, 6, 0.34]],
      [[-18, -4, 13, 22, 0.14], [-9, 14, 21, 13, -0.32], [19, -20, 12, 8, 0.33]],
      [[0, -16, 27, 10, 0.26], [18, -7, 12, 12, 0.43], [-19, 13, 12, 14, 0.05], [-9, 19, 21, 8, 0.14]],
      [[-13, -14, 18, 12, 0.35], [6, -14, 21, 16, 0.08], [9, 20, 20, 9, -0.2]],
      [[-13, -20, 17, 9, 0.25], [4, 6, 20, 12, -0.14], [20, 16, 12, 9, 0.35]],
      [[-12, -16, 18, 15, -0.07], [1, -12, 22, 12, -0.16], [14, 5, 16, 8, 0.24], [-15, 24, 16, 6, 0.12]],
      [[-11, -14, 21, 16, -0.03], [-12, 6, 18, 16, -0.03], [17, 17, 14, 9, 0.29]],
    ] as const
    for (const [i, d] of (drifts[variant] ?? drifts[0]).entries()) {
      const [x, z, w, depth, slope] = d
      drift(m, x, z, w, depth, slope, 0.011 + 0.009 * i)
    }
    if (bank) crags(m)
  }
  for (let i = 0; i < (bank ? 15 : 24); i++) {
    const x = (r() - 0.5) * 62, z = (r() - 0.5) * 62
    if (variant === 8 && Math.hypot(x / 32, z / 25) < 1) continue
    if (variant === 11 && Math.hypot((x + 15) / 18, (z + 16) / 15) < 1) continue
    const k = 0.66 + r() * 0.62
    m.at([x, 0, z], 0.08 + 0.44 * r(), () => grass(m, i % 4 === 0), [k, 1, k])
  }
  if (bank) m.shadowShape(a => {
    a.disc(shadow, -22, 7, -21, 9, 8, 8)
    for (const [x, z] of [[-7, -24], [-11, -19], [-23, -10]] as const) a.disc(shadow, x, 7, z, 3, 3, 6)
  })
  return instance(m.finish(bank))
})
