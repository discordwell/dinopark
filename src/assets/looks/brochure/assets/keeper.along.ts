import { Cut, PI, define, instance, tile, type V } from '../kit.ts'
import type { Light } from '../press.ts'
import { K, SECTION, pipe, round, streak } from '../keeper.ts'

// What stands along one keepers' way and no other (2026-12-23; the four fresh players of round fifteen: "the same bucket, puddle, wheel and poster
// again and again"; src/core/view/roomPieces.ts alongOf lays them). Four metres of a tunnel's bay, local +X toward the pen, laid over keeper.tunnel's
// plain bay: everything in the gutters or on the walls, nothing nearer the walk's middle than 1.1 m. The first fourteen are the animals' over it, two
// a kind in the order of the plates (ANIMALS); the rest are the keepers' own.
export const ANIMALS = 14
const S = SECTION
const face = -S.wall + 0.02
const [straw, cut, fern, leaf, meat, raw, cloth] = ['#b99a4c', '#d2b768', '#3f5a30', '#6c8f48', '#6e2a22', '#8f3d2f', '#6f8fa0']

/** The far wall: what is laid in it is laid as on the near one, mirrored round. */
const across = (m: Cut, draw: () => void): void => m.at([0, 0, 0], PI, draw)

function sack(m: Cut, x: number, z: number, high: number, lean: number, col = '#a08a5e') {
  m.at([x, 0.06, z], lean, () => m.lathe((i, j) => (j === 0 ? '#7a6844' : i % 3 ? col : '#8d7850'), [[0, 0.2, 0.15], [high * 0.35, 0.25, 0.18], [high * 0.8, 0.21, 0.15], [high, 0.07, 0.06], [high + 0.08, 0.12, 0.09]], 8), 1, 0.06, -0.12)
}

function bale(m: Cut, x: number, y: number, z: number, col: string, top: string, turn = 0) {
  m.at([x, y, z], turn, () => {
    m.box(col, 0, 0.2, 0, 0.78, 0.4, 0.34)
    m.box(top, 0, 0.41, 0, 0.74, 0.03, 0.3)
    for (const s of [-0.2, 0.2]) m.box(K.rust, s, 0.2, 0, 0.025, 0.42, 0.36)
  })
}

/** A shelf on two brackets. */
function shelf(m: Cut, x: number, y: number, long: number, col: string = K.steel) {
  m.box(col, x, y, face + 0.17, long, 0.04, 0.32)
  for (const s of [-1, 1]) m.beam(K.iron, [x + s * long * 0.4, y - 0.02, face + 0.3], [x + s * long * 0.4, y - 0.26, face + 0.02], 0.03)
}

// The blunt end is a little fuller. Six rings between two single points, so even the egg
// lying right over on its side has a round outline at both ends.
const shell = [[-0.145, 0.05], [-0.103, 0.089], [-0.045, 0.109], [0.02, 0.105], [0.082, 0.085], [0.134, 0.05]] as const
const ivory = '#ffcd82', buff = '#d18b4a', fleck = '#794223'

function egg(m: Cut, lean: number, seed: number, cracked: boolean) {
  // Interpolate on the facet itself so the flecks and the broken edge follow the shell.
  function point(i: number, j: number, u = 0, v = 0, lift = 0): V {
    const [y, r] = shell[j]!, [top, next] = shell[j + 1] ?? shell[j]!
    const radius = r + (next - r) * v + lift
    const a = round(radius, i - 0.5, 8, y), b = round(radius, i + 0.5, 8, y)
    return [a[0] + u * (b[0] - a[0]), y + v * (top - y), a[2] + u * (b[2] - a[2])]
  }
  const height = Math.hypot(0.15 * Math.cos(lean), 0.105 * Math.sin(lean))
  m.at([0, 0.041 + height, 0], cracked ? 0.29 : seed * 0.1, () => {
    for (let i = 0; i < 8; i++) {
      m.tri(buff, [0, -0.16, 0], point(i + 1, 0), point(i, 0))
      m.tri(ivory, point(i, 5), point(i + 1, 5), [0, 0.16, 0])
      for (let j = 0; j < 5; j++) {
        // Paint the fall of the strip on the upward side, whichever way the egg lies.
        const [x, y] = point(i, j, 0.5, 0.5)
        const up = y * Math.cos(lean) + x * Math.sin(lean)
        const col = up < -0.054 || (i * 7 + j * 3 + seed) % 11 < 2 ? buff : ivory
        m.quad(col, point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1))
      }
    }
    const spots = [[-1, 1], [0, 1], [1, 2], [-1, 3], [0, 4], [1, 4], [0, 2], [1, 0]] as const
    for (const [k, [i, j]] of spots.entries()) {
      if (cracked && i === 0 && j >= 2) continue
      const u = 0.31 + ((k * 5 + seed) % 6) * 0.07, v = 0.32 + ((seed + 3 * k) % 5) * 0.09
      const w = 0.15 + ((k + seed) % 3) * 0.07
      const p = (x: number, y: number) => point(i, j, u + x * w, v + y * w, 0.002)
      m.quad(fleck, p(-1, -0.4), p(0.5, -1), p(1, 0.6), p(-0.4, 1))
      if (k % 3 === 0) m.tri(fleck, p(-1.2, 1.4), p(-0.5, 1.7), p(-1, 2.2))
    }
    if (cracked) {
      const dark = '#201613'
      const p = (u: number, v: number) => point(0, 3, u, v, 0.003)
      m.quad(dark, p(0.08, 0.23), p(0.55, 0.04), p(0.96, 0.35), p(0.46, 0.77))
      m.quad(dark, p(0.12, 0.37), p(0.83, 0.24), p(0.9, 0.86), p(0.26, 0.98))
      m.tri(dark, p(0.18, 0.4), p(0, 0.92), p(0.58, 0.62))
      const q = (u: number, v: number) => point(0, 2, u, v, 0.003)
      m.quad(dark, p(0.4, 0.25), p(0.66, 0.19), q(0.26, 0.59), q(0.07, 0.61))
      m.quad(dark, q(0.07, 0.61), q(0.26, 0.59), q(0.66, 0.31), q(0.53, 0.26))
      m.tri(dark, q(0.66, 0.31), q(0.53, 0.26), q(0.14, 0))
    }
  }, 1, lean)
}

function nest(m: Cut, x: number, y: number, seed: number, lean?: number) {
  m.at([x, y + 0.022, -1.268 + (seed % 3) * 0.012], 0, () => {
    m.disc('#815325', 0, 0, 0, 0.21, 0.13, 8, 0.08)
    // Broken straws cross one another around the hollow. One bed has been trodden flat.
    m.at([0, 0, 0], 0, () => {
      for (let i = 0; i < 14; i++) {
        const rise = lean === undefined ? 0.011 : 0.058 + ((i * 3 + seed) % 5) * 0.009
        m.at([0, 0, 0], (i + seed * 0.3) * PI / 7, () => {
          m.tri(i % 3 ? '#ca8128' : '#ffc84f', [-0.115, 0, 0.13], [0.066, 0.01, 0.08], [i % 2 ? -0.12 : 0.13, rise, 0.155])
          if (i % 4 === 0) m.tri('#ffcf69', [-0.127, rise, 0.14], [-0.109, rise * 0.7, 0.15], [0.14, rise * 0.35, 0.14])
        })
      }
    }, [1.16, 1, 0.76])
    if (lean !== undefined) egg(m, lean, seed, seed === 1)
    else m.disc('#533822', 0, 0.003, 0, 0.135, 0.081, 8, 0.12)
  })
}

function halfShell(m: Cut, x: number, z: number, tip: number) {
  m.at([x, 0.065, z], 0, () => {
    const side = (k: number) => round(0.088, k, 8, 0.062)
    const edge = (k: number) => round(0.108, k, 8, k % 2 ? 0.173 : 0.09)
    for (let i = 0; i < 8; i++) {
      m.tri(buff, [0, 0, 0], side(i + 1), side(i))
      m.quad(i % 3 ? ivory : buff, side(i), side(i + 1), edge(i + 1), edge(i))
      m.tri('#653d22', side(i), side(i + 1), [0, 0.021, 0])
    }
  }, 1, tip, -0.17)
}

const PIECES: readonly ((m: Cut) => void)[] = [
  // ---- gallimimus: seed, and eggs under a lamp
  (m) => {
    sack(m, -1.2, -1.28, 0.78, 0.2)
    sack(m, -0.62, -1.3, 0.7, -0.3)
    sack(m, 0.02, -1.26, 0.74, 0.5)
    m.at([-0.32, 0.72, -1.28], 0.3, () => m.box('#a08a5e', 0, 0, 0, 0.62, 0.2, 0.32), 1, 0.12)
    // One slit, its seed run out over the walk, and scratched about in.
    m.disc('#c79b46', 0.55, 0.075, -0.86, 0.85, 0.42, 11, 0.3)
    m.disc('#dcb768', 0.42, 0.09, -1.02, 0.46, 0.22, 9, 0.2)
    for (const [x, z, a] of [[0.3, -0.6, 0.4], [0.75, -0.7, 0.1], [1.2, -0.5, 0.5], [1.7, -0.62, 0.2]] as const) m.at([x, 0.1, z], a, () => {
      for (const t of [-0.5, 0, 0.5]) m.beam(K.soot, [0, 0, 0], [0.13 * Math.cos(t), 0, 0.13 * Math.sin(t)], 0.022, 0.01)
    })
    across(m, () => {
      shelf(m, 0.2, 1.36, 1.3)
      for (const [x, h] of [[-0.25, 0.24], [0.1, 0.3], [0.45, 0.2]] as const) m.lathe((_, j) => (j ? K.steel : K.bone), [[1.38, 0.1, 0.1, x, face + 0.17], [1.38 + h, 0.1, 0.1, x, face + 0.17]], 8)
      m.box(K.ochre, 0.7, 1.45, face + 0.17, 0.2, 0.05, 0.12)
    })
  },
  (m) => {
    m.surface = tile.enamelRed
    for (const y of [0.69, 1.17]) {
      const top = y > 1 ? 1.75 : 1.15
      m.wash('#402614', y > 1 ? '#da7931' : '#764320',
        [-0.8, y, -1.397], [0.8, y, -1.397], [0.8, top, -1.397], [-0.8, top, -1.397])
      m.box('#674630', 0, y, -1.29, 1.6, 0.04, 0.36)
      m.box('#87502a', 0, y + 0.03, -1.113, 1.62, 0.06, 0.022)
      for (const x of [-0.8, 0.8]) {
        m.quad(K.rust, [x, y, -1.46], [x, y, -1.12], [x, y + 0.073, -1.12], [x, y + 0.073, -1.46])
        m.tri(K.iron, [x, y, -1.17], [x, y, face], [x, y - 0.23, face])
      }
    }
    nest(m, -0.55, 1.17, 0, 0.82)
    nest(m, -0.025, 1.17, 1, -0.51)
    nest(m, 0.53, 1.17, 2, -1.24)
    nest(m, -0.49, 0.69, 3, -1.18)
    nest(m, 0.02, 0.69, 4, 0.68)
    nest(m, 0.51, 0.69, 5)
    halfShell(m, 0.31, -0.64, 0.39)
    halfShell(m, 0.62, -0.68, -0.28)
    m.surface = tile.enamel
    m.box(K.iron, 0, 1.78, face + 0.2, 1.73, 0.06, 0.34)
    m.surface = tile.interlock
    m.box('#ff9a4a', 0, 1.735, face + 0.2, 1.54, 0.03, 0.16)
    m.surface = tile.enamel
  },
  // ---- stegosaurus: fern by the bale, and a plate it shed
  (m) => {
    bale(m, -1.1, 0.06, -1.24, fern, leaf, 0.05)
    bale(m, -0.24, 0.06, -1.26, fern, leaf, -0.08)
    bale(m, -0.7, 0.48, -1.26, fern, leaf, 0.1)
    for (let i = 0; i < 9; i++) {
      const x = 0.3 + i * 0.17, z = -1.15 + ((i * 7) % 5) * 0.12
      m.beam(i % 2 ? leaf : fern, [x, 0.08, z], [x + 0.22, 0.12, z + (i % 3 - 1) * 0.1], 0.09, 0.012)
    }
    across(m, () => {
      for (const [x, y] of [[-0.9, 1.75], [-0.2, 1.7], [0.5, 1.78]] as const) for (let i = 0; i < 4; i++) m.beam(i % 2 ? leaf : fern, [x, y, face + 0.06], [x + (i - 1.5) * 0.12, y - 0.62 - (i % 2) * 0.12, face + 0.08], 0.1, 0.02)
      m.box(K.iron, -0.2, 1.8, face + 0.05, 1.9, 0.05, 0.06)
    })
  },
  (m) => {
    // As tall as a door, stood against the wall with a tag on it.
    const at = (y: number, w: number): [V, V] => [[-w, y, -1.2 - y * 0.1], [w, y, -1.2 - y * 0.1]]
    const rows: readonly (readonly [number, number])[] = [[0.08, 0.2], [0.4, 0.52], [0.95, 0.72], [1.45, 0.5], [1.95, 0.06]]
    for (let i = 1; i < rows.length; i++) {
      const [a, b] = at(...rows[i - 1]!), [d, c] = at(...rows[i]!)
      m.quad(i % 2 ? '#7c5a3e' : '#8d6a48', a, b, c, d)
      m.quad('#4b3829', [a[0] * 1.06, a[1], a[2] - 0.05], [b[0] * 1.06, b[1], b[2] - 0.05], [c[0] * 1.06, c[1], c[2] - 0.05], [d[0] * 1.06, d[1], d[2] - 0.05])
    }
    for (const [x, y, u, v] of [[0, 0.3, 0.02, 1.7], [-0.3, 0.5, -0.12, 1.3], [0.32, 0.5, 0.14, 1.35]] as const) m.beam('#5d4330', [x, y, -1.17 - y * 0.1], [u, v, -1.17 - v * 0.1], 0.035, 0.03)
    m.box(K.bone, 0.3, 1.0, -1.26, 0.2, 0.28, 0.02)
    m.box(K.soot, 0.3, 1.05, -1.245, 0.14, 0.02, 0.005)
    m.box(K.soot, 0.3, 0.99, -1.245, 0.11, 0.02, 0.005)
    // The brush and the pail it was being cleaned with.
    m.lathe((i) => (i % 2 ? K.steel : K.shade), [[0.02, 0.13, 0.13, 1.15, -1.25], [0.32, 0.17, 0.17, 1.15, -1.25]], 8, false)
    m.beam('#8c6a41', [1.1, 0.25, -1.25], [1.42, 1.25, -1.42], 0.04)
  },
  // ---- triceratops: hay, and a horn longer than a man
  (m) => {
    bale(m, -1.2, 0.06, -1.25, straw, cut)
    bale(m, -0.36, 0.06, -1.24, straw, cut, 0.06)
    bale(m, 0.5, 0.06, -1.26, straw, cut, -0.05)
    bale(m, -0.8, 0.48, -1.26, straw, cut, 0.04)
    bale(m, 0.04, 0.48, -1.25, straw, cut, -0.1)
    m.beam('#8c6a41', [1.25, 0.1, -1.12], [1.4, 1.75, -1.42], 0.045)
    for (const d of [-0.1, 0, 0.1]) m.beam(K.steel, [1.25 + d, 0.42, -1.18], [1.24 + d * 1.2, 0.08, -1.1], 0.025)
    for (let i = 0; i < 8; i++) m.beam(i % 2 ? cut : straw, [-1.4 + i * 0.36, 0.085, -0.95 + (i % 3) * 0.12], [-1.2 + i * 0.36, 0.09, -0.84 + ((i * 2) % 3) * 0.1], 0.05, 0.01)
  },
  (m) => {
    for (const x of [-0.75, 0.55]) m.box(K.iron, x, 1.42, face + 0.1, 0.06, 0.12, 0.24)
    // Sawn off at the root: the horn, on two brackets.
    const N = 7
    const p = (i: number): V => [-1.25 + (i / N) * 2.7, 1.5 + 0.26 * Math.sin((i / N) * 1.5), face + 0.17]
    for (let i = 0; i < N; i++) m.beam(i < 2 ? '#6b5a44' : i % 2 ? '#cbb98f' : '#bda87a', p(i), p(i + 1), 0.24 * (1 - i / (N + 0.6)))
    m.at([-1.27, 1.5, face + 0.17], 0, () => m.disc('#e2d2a8', 0, 0, 0, 0.12, 0.12, 9), 1, PI / 2)
    m.box('#7d6a48', 0.1, 0.62, -1.28, 1.7, 0.07, 0.36)
    for (const x of [-0.6, 0.8]) m.box('#6b5a3e', x, 0.32, -1.28, 0.09, 0.56, 0.3)
    m.box(K.steel, -0.1, 0.68, -1.28, 0.8, 0.03, 0.12)
    m.box('#8c6a41', 0.42, 0.7, -1.28, 0.24, 0.06, 0.14)
    for (const [x, z] of [[-0.5, -0.98], [-0.2, -1.02], [0.1, -0.94]] as const) m.disc('#cbb98f', x, 0.08, z, 0.16, 0.08, 7, 0.3)
  },
  // ---- diplodocus: a chute full of branches, and a roof that has had to be propped
  (m) => {
    m.box(K.steel, -0.2, 2.0, -1.22, 0.95, 1.9, 0.5)
    m.box(K.iron, -0.2, 1.04, -1.2, 1.05, 0.08, 0.56)
    m.box(K.ochre, -0.2, 1.62, -0.96, 0.95, 0.07, 0.02)
    m.box(K.soot, -0.2, 0.96, -1.2, 0.8, 0.1, 0.4)
    for (let i = 0; i < 12; i++) {
      const x = -0.75 + i * 0.12, d = (i * 5) % 7
      m.beam(i % 3 ? '#5a4630' : leaf, [-0.2 + (x + 0.2) * 0.4, 1.0, -1.2], [x - 0.1, 0.12 + d * 0.05, -1.0 - (d % 3) * 0.12], i % 3 ? 0.045 : 0.13, i % 3 ? 0.045 : 0.02)
    }
    for (let i = 0; i < 9; i++) m.beam(i % 2 ? leaf : fern, [-1.2 + i * 0.3, 0.085, -1.1 + (i % 4) * 0.12], [-1.02 + i * 0.3, 0.13, -0.98 + ((i * 3) % 4) * 0.1], 0.13, 0.015)
  },
  (m) => {
    // Shores under a beam, wedged tight, each with the date it was looked at; a crack, and the dust that comes down with every step.
    for (const x of [-0.95, 0.75]) {
      m.box('#7a5c38', x, 2.62, 0, 0.26, 0.24, 2.5)
      for (const s of [-1, 1]) {
        m.box('#8f7048', x, 1.28, s * 1.3, 0.2, 2.44, 0.2)
        m.box('#a58452', x, 0.1, s * 1.3, 0.34, 0.08, 0.3)
        m.beam('#8f7048', [x, 1.9, s * 1.26], [x, 2.5, s * 0.86], 0.11)
        m.box(K.bone, x + 0.105, 1.55, s * 1.3, 0.01, 0.2, 0.14)
      }
    }
    for (const [a, b] of [[[-1.6, -0.5], [-0.5, 0.1]], [[-0.5, 0.1], [0.2, -0.2]], [[0.2, -0.2], [1.7, 0.6]], [[-0.5, 0.1], [-0.2, 0.8]]] as const) m.beam(K.soot, [a[0], S.ceiling - 0.012, a[1]], [b[0], S.ceiling - 0.012, b[1]], 0.07, 0.02)
    m.disc('#8a8c80', -0.1, 0.075, 0.1, 0.62, 0.4, 9, 0.35)
    m.disc('#9a9c8e', 0.3, 0.08, 1.2, 0.5, 0.2, 8, 0.3)
    for (const [x, z] of [[-0.3, 1.24], [0.5, 1.2], [0.2, -1.22]] as const) m.box('#8a8c80', x, 0.1, z, 0.2, 0.13, 0.16)
  },
  // ---- dilophosaurus: what is worn against its spit, and fish
  (m) => {
    m.box('#7d6a48', -0.5, 1.72, face + 0.03, 1.9, 0.12, 0.05)
    for (let i = 0; i < 4; i++) {
      const x = -1.2 + i * 0.47
      m.box(K.iron, x, 1.7, face + 0.09, 0.03, 0.05, 0.1)
      if (i === 2) continue
      m.at([x, 1.42, face + 0.12], 0, () => {
        m.quad('#9fc0b8', [-0.14, -0.2, 0.06], [0.14, -0.2, 0.06], [0.15, 0.14, 0.02], [-0.15, 0.14, 0.02])
        m.box(K.ochre, 0, 0.17, 0, 0.32, 0.07, 0.06)
        // What it was hit with, run down and set.
        m.quad('#10160f', [-0.05 + i * 0.02, -0.18, 0.066], [0.06, -0.16, 0.066], [0.1, 0.08, 0.036], [-0.09, 0.05, 0.036])
      })
    }
    for (const [x, y, w, l] of [[0.75, 2.0, 0.3, 1.3], [1.05, 1.86, 0.16, 0.9], [1.35, 2.1, 0.22, 1.6], [0.5, 1.7, 0.1, 0.5]] as const) streak(m, x, y, face + 0.004, w, l, '#141a10')
    m.at([1.05, 1.95, face + 0.006], 0, () => m.disc('#141a10', 0, 0, 0, 0.42, 0.3, 11, 0.35), 1, 0, PI / 2)
    // The basin for the eyes.
    across(m, () => {
      m.lathe((_, j) => (j === 1 ? '#cfe8dc' : '#3f9a6a'), [[0.95, 0.07, 0.07, 0, face + 0.24], [1.08, 0.22, 0.2, 0, face + 0.24], [1.05, 0.19, 0.17, 0, face + 0.24]], 9)
      m.post('#3f9a6a', 0, 0.5, face + 0.24, 0.05, 0.92, 0.05, 6)
      m.box('#3f9a6a', 0, 1.62, face + 0.02, 0.6, 0.34, 0.02)
      m.quad(K.bone, [-0.22, 1.62, face + 0.035], [0, 1.53, face + 0.035], [0.22, 1.62, face + 0.035], [0, 1.71, face + 0.035])
      m.box('#174a30', 0, 1.62, face + 0.04, 0.09, 0.09, 0.004)
    })
  },
  (m) => {
    for (const [x, y, c] of [[-0.95, 0.06, '#3d6a7c'], [0.1, 0.06, '#466f7e'], [-0.45, 0.48, '#3d6a7c']] as const) {
      m.box(c, x, y + 0.19, -1.26, 0.92, 0.38, 0.4)
      m.box('#2c4c58', x, y + 0.385, -1.26, 0.84, 0.01, 0.32)
      for (let i = 0; i < 5; i++) m.at([x - 0.3 + i * 0.15, y + 0.42, -1.26 + ((i * 2) % 3 - 1) * 0.07], 0.5 + i * 0.9, () => {
        m.quad(i % 2 ? '#a9b8b4' : '#84979a', [-0.17, 0, 0], [0, 0, 0.05], [0.13, 0, 0], [0, 0, -0.05])
        m.tri('#84979a', [0.12, 0, 0], [0.22, 0, 0.06], [0.22, 0, -0.06])
      })
    }
    // One on the walk, trodden on.
    m.at([1.25, 0.085, -0.82], 0.7, () => {
      m.quad('#a9b8b4', [-0.24, 0, 0], [0, 0, 0.07], [0.18, 0, 0], [0, 0, -0.07])
      m.tri('#84979a', [0.17, 0, 0], [0.3, 0, 0.09], [0.3, 0, -0.09])
      m.disc(meat, -0.2, -0.004, 0.02, 0.2, 0.12, 8, 0.3)
    })
    m.surface = tile.pond
    m.disc(K.water, 0.55, 0.07, -0.95, 0.8, 0.26, 9, 0.2)
    m.surface = tile.enamel
  },
  // ---- velociraptor: the rail its meat comes down, and what it did to the wall
  (m) => {
    pipe(m, K.iron, -2, 2, 2.3, -1.02, 0.035, 6)
    for (const x of [-1.8, 0, 1.8]) m.box(K.iron, x, 2.62, -1.02, 0.05, 0.68, 0.05)
    for (const [i, x] of [-1.15, -0.35, 0.95].entries()) {
      m.box(K.steel, x, 2.24, -1.02, 0.12, 0.08, 0.1)
      m.beam(K.bright, [x, 2.2, -1.02], [x, 2.02, -1.04], 0.03)
      if (i === 1) {
        // The hook that is empty still swings its rag.
        m.beam(raw, [x, 2.02, -1.04], [x + 0.03, 1.82, -1.06], 0.07, 0.03)
        continue
      }
      m.lathe((k, j) => (j === 3 ? K.bone : k % 3 === 0 ? raw : k % 3 === 1 ? '#a4574a' : meat), [[1.98, 0.04, 0.04, x, -1.2], [1.68, 0.17, 0.13, x, -1.22], [1.2, 0.2, 0.14, x + 0.02, -1.24], [0.92, 0.07, 0.06, x + 0.04, -1.24]], 7)
      m.beam(K.bone, [x + 0.04, 0.95, -1.24], [x + 0.06, 0.66, -1.24], 0.05)
    }
    for (const [x, r] of [[-1.13, 0.34], [0.97, 0.28]] as const) m.disc(meat, x, 0.075, -1.02, r, r * 0.55, 9, 0.35)
    streak(m, 0.2, 1.15, face + 0.01, 0.2, 0.7, meat)
  },
  (m) => {
    // Three claws, through the paint and into the concrete, and the locker it was after.
    for (const [x, y, w] of [[-1.35, 2.1, 0.75], [-0.75, 1.95, 0.6], [0.75, 1.7, 0.7]] as const) for (let i = 0; i < 3; i++) {
      m.beam(K.soot, [x + i * 0.16, y, face + 0.006], [x + i * 0.16 + w * 0.55, y - 1.05 - i * 0.07, face + 0.006], 0.055, 0.012)
      m.beam('#c5c4b4', [x + i * 0.16 + 0.035, y - 0.05, face + 0.008], [x + i * 0.16 + w * 0.55, y - 0.95 - i * 0.07, face + 0.008], 0.016, 0.012)
    }
    across(m, () => {
      m.box(K.steel, 0.2, 1.0, face + 0.15, 0.7, 1.86, 0.28)
      m.box(K.soot, 0.2, 1.0, face + 0.3, 0.58, 1.72, 0.012)
      // Its door, folded down off one hinge.
      m.at([0.5, 0.52, face + 0.36], 0.5, () => {
        m.box('#8c9a94', 0, 0, 0, 0.56, 0.95, 0.03)
        for (const d of [-0.12, 0, 0.12]) m.beam(K.soot, [d - 0.14, 0.36, 0.02], [d + 0.12, -0.3, 0.02], 0.035, 0.01)
      }, 1, 0.5)
      m.box(cloth, 0.12, 1.2, face + 0.31, 0.26, 0.7, 0.03)
      m.at([-0.55, 0.13, face + 0.25], 0.6, () => {
        m.box('#2a2320', 0, 0, 0, 0.28, 0.1, 0.11)
        m.box('#2a2320', -0.09, 0.14, 0, 0.11, 0.2, 0.11)
      })
    })
  },
  // ---- tyrannosaurus: half of what it is given, and a wall that gave
  (m) => {
    m.box(K.steel, -0.1, 0.42, -1.2, 2.3, 0.07, 0.5)
    for (const x of [-1.0, 0.8]) for (const z of [-1.38, -1.04]) m.at([x, 0.17, z], 0, () => m.post(K.soot, 0, 0, 0, 0.12, 0.05, 0.12, 8), 1, 0, PI / 2)
    m.lathe((k, j) => (j === 0 ? '#a4574a' : k % 3 ? raw : meat), [[0.46, 0.1, 0.08, -0.95, -1.2], [0.6, 0.36, 0.2, -0.62, -1.22], [0.86, 0.3, 0.16, -0.5, -1.24], [0.98, 0.06, 0.05, -0.5, -1.25]], 8)
    m.box(meat, 0.15, 0.54, -1.2, 1.4, 0.16, 0.36)
    m.beam(K.bone, [-0.5, 0.72, -1.24], [1.0, 0.62, -1.24], 0.09)
    for (let i = 0; i < 6; i++) {
      const x = -0.25 + i * 0.22
      m.beam(K.bone, [x, 0.7, -1.26], [x + 0.03, 1.12 - i * 0.05, -1.36], 0.045)
      m.beam(K.bone, [x + 0.03, 1.12 - i * 0.05, -1.36], [x + 0.09, 1.3 - i * 0.07, -1.24], 0.035)
    }
    for (const [x, z, r] of [[0.3, -0.92, 0.44], [-0.7, -0.86, 0.25], [1.35, -0.74, 0.16], [1.7, -0.6, 0.1]] as const) m.disc(meat, x, 0.075, z, r, r * 0.5, 9, 0.35)
  },
  (m) => {
    // Something leaned on it from the far side: the panel in, plates bolted over, a pump for what comes through.
    m.quad(K.soot, [-1.35, 0.5, face + 0.008], [1.15, 0.4, face + 0.008], [1.3, 2.2, face + 0.008], [-1.1, 2.3, face + 0.008])
    for (const [a, b, c] of [[[-1.35, 0.5], [1.15, 0.4], [0.05, 1.3]], [[1.15, 0.4], [1.3, 2.2], [0.05, 1.3]], [[1.3, 2.2], [-1.1, 2.3], [0.05, 1.3]], [[-1.1, 2.3], [-1.35, 0.5], [0.05, 1.3]]] as const) m.tri(a[1] > 2 ? '#7f8175' : a[0] > 1 ? '#8d8f82' : a[0] < -1.2 ? K.concrete : '#6f7267', [a[0], a[1], face + 0.012], [b[0], b[1], face + 0.012], [c[0], c[1], face + 0.3])
    for (const [x, y, t] of [[-0.62, 1.55, 0.3], [0.7, 1.05, -0.24]] as const) m.at([x, y, face + 0.24], 0, () => {
      m.box(K.steel, 0, 0, 0, 1.15, 0.36, 0.05)
      for (const s of [-1, 1]) for (const u of [-1, 1]) m.box(K.bright, s * 0.48, u * 0.11, 0.035, 0.07, 0.07, 0.03)
    }, 1, t)
    m.box(K.ochre, 1.55, 0.3, -1.25, 0.42, 0.34, 0.34)
    m.post(K.iron, 1.55, 0.54, -1.25, 0.09, 0.16, 0.09, 7)
    pipe(m, K.soot, 1.75, 2, 0.24, -1.2, 0.05, 6)
    m.beam(K.soot, [1.36, 0.24, -1.2], [0.6, 0.1, -1.1], 0.08)
    streak(m, 0.1, 1.2, face + 0.3, 0.2, 0.8, '#3c4640')
  },
  // ================ the keepers' own
  // ---- a bicycle, for the long ones
  (m) => {
    const wheel = (x: number) => m.at([x, 0.4, -1.27], 0, () => {
      m.lathe(K.soot, [[-0.02, 0.34, 0.34], [0.02, 0.34, 0.34], [0.02, 0.29, 0.29], [-0.02, 0.29, 0.29], [-0.02, 0.34, 0.34]], 12, false)
      for (const r of [0, PI / 3, (2 * PI) / 3]) m.at([0, 0, 0], r, () => m.box(K.steel, 0, 0, 0, 0.6, 0.012, 0.012))
    }, 1, 0, PI / 2 - 0.12)
    wheel(-0.55)
    wheel(0.55)
    const red = '#9a3b2c'
    for (const [a, b] of [[[-0.55, 0.4], [-0.12, 0.38]], [[-0.12, 0.38], [-0.26, 0.86]], [[-0.55, 0.4], [-0.26, 0.86]], [[-0.24, 0.8], [0.36, 0.84]], [[-0.12, 0.38], [0.36, 0.8]], [[0.55, 0.4], [0.34, 0.98]]] as const) m.beam(red, [a[0], a[1], -1.27 - a[1] * 0.1], [b[0], b[1], -1.27 - b[1] * 0.1], 0.045)
    m.box(K.soot, -0.28, 0.93, -1.36, 0.26, 0.06, 0.13)
    m.beam(K.steel, [0.34, 1.0, -1.5], [0.36, 1.02, -1.12], 0.03)
    m.box('#7d6a48', 0.62, 0.88, -1.36, 0.3, 0.22, 0.24)
    m.box(cloth, 0.62, 1.0, -1.36, 0.24, 0.06, 0.18)
  },
  // ---- where somebody sat: a chair, a crate, a wireless, the days crossed off
  (m) => {
    m.box('#7a5c34', -0.55, 0.26, -1.25, 0.6, 0.4, 0.4)
    m.box('#3b4a44', -0.62, 0.58, -1.28, 0.34, 0.22, 0.16)
    m.box(K.ochre, -0.55, 0.6, -1.195, 0.1, 0.1, 0.01)
    m.beam(K.steel, [-0.72, 0.69, -1.3], [-0.95, 1.2, -1.34], 0.012)
    m.lathe(K.bone, [[0.46, 0.05, 0.05, -0.36, -1.16], [0.56, 0.055, 0.055, -0.36, -1.16]], 7, false)
    m.at([0.3, 0, -1.24], 0.35, () => {
      m.box('#8c6a41', 0, 0.45, 0, 0.42, 0.05, 0.4)
      for (const x of [-0.18, 0.18]) for (const z of [-0.17, 0.17]) m.box('#6b5033', x, 0.22, z, 0.04, 0.44, 0.04)
      for (const x of [-0.18, 0.18]) m.box('#6b5033', x, 0.72, -0.17, 0.04, 0.5, 0.04)
      m.box('#8c6a41', 0, 0.86, -0.17, 0.4, 0.16, 0.03)
      m.box(cloth, 0.02, 0.66, -0.13, 0.4, 0.42, 0.05)
    })
    m.box(K.bone, -0.2, 1.62, face + 0.01, 0.62, 0.78, 0.012)
    m.box('#a5402f', -0.2, 1.92, face + 0.02, 0.62, 0.18, 0.01)
    for (let i = 0; i < 20; i++) {
      const x = -0.44 + (i % 5) * 0.12, y = 1.74 - Math.floor(i / 5) * 0.12
      if (i < 13) m.beam('#a5402f', [x - 0.035, y - 0.035, face + 0.024], [x + 0.035, y + 0.035, face + 0.024], 0.016, 0.004)
      else m.box(K.lagging, x, y, face + 0.02, 0.05, 0.05, 0.004)
    }
    m.box(K.iron, 0.85, 1.6, face + 0.05, 0.08, 0.1, 0.1)
    m.surface = tile.interlock
    m.box('#ffd99a', 0.85, 1.5, face + 0.1, 0.12, 0.09, 0.12)
    m.surface = tile.enamel
  },
  // ---- a wall their children painted: a walk of beasts under a sun, hands under it
  (m) => {
    m.panel('#d9d3bb', 0, 1.62, face + 0.004, 3.5, 1.24)
    m.at([1.3, 1.98, face + 0.008], 0, () => m.disc('#e0a53a', 0, 0, 0, 0.2, 0.2, 10), 1, 0, PI / 2)
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; m.beam('#e0a53a', [1.3 + 0.24 * Math.cos(a), 1.98 + 0.24 * Math.sin(a), face + 0.01], [1.3 + 0.36 * Math.cos(a), 1.98 + 0.36 * Math.sin(a), face + 0.01], 0.03, 0.004) }
    m.panel('#7ea05a', 0, 1.08, face + 0.008, 3.5, 0.14)
    for (const [x, k, col] of [[-1.35, 0.8, '#b5533e'], [-0.55, 1.1, '#4f7fa8'], [0.35, 0.65, '#8f5fa0'], [0.95, 0.5, '#c98a2f']] as const) m.at([x, 1.15, face + 0.012], 0, () => {
      m.quad(col, [-0.26, 0.16, 0], [0.24, 0.16, 0], [0.2, 0.42, 0], [-0.2, 0.44, 0])
      for (const d of [-0.18, -0.06, 0.08, 0.18]) m.panel(col, d, 0.08, 0, 0.06, 0.18)
      m.quad(col, [0.16, 0.34, 0], [0.24, 0.24, 0], [0.42, 0.6, 0], [0.34, 0.64, 0])
      m.quad(col, [0.32, 0.56, 0], [0.54, 0.54, 0], [0.54, 0.64, 0], [0.33, 0.68, 0])
      m.tri(col, [-0.2, 0.42, 0], [-0.26, 0.18, 0], [-0.55, 0.34, 0])
      m.panel('#22241f', 0.42, 0.62, 0.004, 0.035, 0.035)
    }, k)
    for (const [x, col] of [[-1.5, '#b5533e'], [-1.2, '#4f7fa8'], [-0.95, '#c98a2f'], [0.2, '#8f5fa0'], [0.5, '#b5533e']] as const) {
      m.panel(col, x, 0.86, face + 0.012, 0.1, 0.11)
      for (let i = 0; i < 4; i++) m.beam(col, [x - 0.04 + i * 0.027, 0.9, face + 0.014], [x - 0.07 + i * 0.045, 1.0, face + 0.014], 0.02, 0.004)
    }
  },
  // ---- a hand lamp somebody put down lit, and did not come back for
  (m) => {
    m.at([-0.2, 0.17, -1.12], 0.35, () => {
      m.lathe((_, j) => (j === 0 ? K.iron : K.ochre), [[-0.2, 0.06, 0.06], [0.05, 0.06, 0.06], [0.16, 0.11, 0.11]], 9)
      m.surface = tile.lit
      m.at([0, 0.165, 0], 0, () => m.disc('#fff3cf', 0, 0, 0, 0.1, 0.1, 9))
      m.surface = tile.enamel
    }, 1, -PI / 2)
    m.box(cloth, -0.95, 0.09, -1.18, 0.5, 0.05, 0.4)
    m.box('#4d6470', -0.8, 0.12, -1.1, 0.3, 0.05, 0.3)
    m.at([-0.62, 0.12, -1.0], 0.4, () => m.lathe((_, j) => (j ? '#d1a23c' : '#a47d2b'), [[0, 0.17, 0.15], [0.1, 0.14, 0.12], [0.16, 0.05, 0.05]], 9), 1, 0.35)
    m.beam(meat, [-0.4, 0.075, -1.0], [1.5, 0.075, -0.86], 0.12, 0.004)
    m.beam(meat, [1.5, 0.075, -0.86], [2.0, 0.075, -0.7], 0.07, 0.004)
  },
  // ---- coats, one a man, and one hook with none
  (m) => {
    m.box('#7d6a48', 0, 1.95, face + 0.03, 3.1, 0.14, 0.05)
    for (let i = 0; i < 6; i++) {
      const x = -1.3 + i * 0.52
      m.box(K.iron, x, 1.9, face + 0.1, 0.03, 0.05, 0.12)
      m.panel(K.bone, x, 2.12, face + 0.012, 0.3, 0.09)
      if (i === 4) continue
      const col = i % 3 === 0 ? '#c0962f' : i % 3 === 1 ? '#50685f' : '#5e6f7c'
      m.quad(col, [x - 0.21, 0.92 + (i % 2) * 0.08, face + 0.12], [x + 0.2, 0.95, face + 0.13], [x + 0.13, 1.86, face + 0.11], [x - 0.13, 1.86, face + 0.11])
      for (const s of [-1, 1]) m.beam(col, [x + s * 0.13, 1.8, face + 0.1], [x + s * 0.22, 1.2, face + 0.08], 0.09, 0.06)
      m.box(K.soot, x, 1.4, face + 0.135, 0.015, 0.8, 0.004)
      m.lathe(i % 2 ? '#d1a23c' : K.bone, [[2.22, 0.15, 0.13, x, face + 0.17], [2.3, 0.12, 0.1, x, face + 0.17], [2.36, 0.03, 0.03, x, face + 0.17]], 8, false)
      if (i % 2) for (const s of [-1, 1]) m.box('#2a2320', x + s * 0.09, 0.16, face + 0.2, 0.09, 0.28, 0.2)
    }
  },
  // ---- the head of the suit that walks about by day
  (m) => {
    m.box('#7a5c34', 0, 0.32, -1.24, 0.95, 0.52, 0.42)
    m.at([0, 0.96, -1.2], 0.35, () => {
      const g = '#5f9a68'
      m.lathe((i, j) => (j === 3 ? '#4a7d54' : i % 2 ? g : '#6aa673'), [[-0.38, 0.2, 0.2], [-0.22, 0.38, 0.3], [0.12, 0.4, 0.3], [0.34, 0.24, 0.2], [0.42, 0.05, 0.05]], 10)
      m.box(g, 0, -0.12, 0.3, 0.56, 0.3, 0.24)
      // The smile, and two eyes on either side that look at different things.
      m.box('#1b1614', 0, -0.17, 0.425, 0.5, 0.1, 0.01)
      for (let i = 0; i < 7; i++) m.box(K.bone, -0.21 + i * 0.07, -0.14, 0.432, 0.05, 0.05, 0.01)
      for (const s of [-1, 1]) {
        m.box('#f2ecd8', s * 0.17, 0.17, 0.3, 0.17, 0.2, 0.06)
        m.box('#1b1614', s * 0.17 + 0.03, 0.13 + s * 0.04, 0.335, 0.07, 0.09, 0.01)
      }
      for (const y of [0.42, 0.34, 0.2]) m.tri('#d87a35', [-0.05, y - 0.1, -0.1 - (0.42 - y)], [0.05, y - 0.1, -0.1 - (0.42 - y)], [0, y + 0.1, -0.14 - (0.42 - y)])
    })
    m.quad('#5f9a68', [-1.1, 0.1, -1.05], [-0.55, 0.1, -1.0], [-0.5, 0.62, -1.42], [-1.05, 0.55, -1.42])
    m.at([-0.85, 0.12, -0.98], 0.3, () => m.box('#6aa673', 0, 0, 0, 0.34, 0.12, 0.24))
  },
  // ---- a bed let down from the wall, slept in
  (m) => {
    m.box(K.iron, 0, 0.52, face + 0.24, 1.95, 0.05, 0.44)
    m.box('#b8b19a', 0, 0.6, face + 0.24, 1.88, 0.11, 0.42)
    m.box('#d8d2bd', -0.78, 0.69, face + 0.24, 0.3, 0.09, 0.34)
    m.box('#6b4a3e', 0.32, 0.68, face + 0.26, 1.1, 0.06, 0.44)
    m.quad('#7c5748', [-0.2, 0.7, face + 0.47], [0.86, 0.7, face + 0.49], [0.8, 0.22, face + 0.44], [0.15, 0.3, face + 0.45])
    for (const x of [-0.92, 0.92]) m.beam(K.steel, [x, 0.54, face + 0.44], [x, 1.25, face + 0.01], 0.02)
    for (const [x, y, w, col] of [[-0.75, 1.42, 0.24, K.bone], [-0.42, 1.5, 0.18, '#8fa7b0'], [-0.12, 1.4, 0.22, '#c9b27c']] as const) m.panel(col, x, y, face + 0.008, w, w * 1.25)
    for (const s of [0, 0.16]) m.box('#2a2320', -0.5 + s, 0.16, face + 0.3, 0.11, 0.18, 0.26)
  },
  // ---- the gauge nobody has looked at, over a hose laid to the pump
  (m) => {
    m.box(K.iron, 0, 1.5, face + 0.06, 1.7, 0.9, 0.1)
    for (const [i, x] of [-0.52, 0, 0.52].entries()) m.at([x, 1.62, face + 0.115], 0, () => {
      m.at([0, 0, 0], 0, () => m.disc(K.bone, 0, 0, 0, 0.2, 0.2, 12), 1, 0, PI / 2)
      const a = [2.3, 0.4, -0.7][i]!
      m.beam('#a5402f', [0, 0, 0.01], [0.16 * Math.cos(a), 0.16 * Math.sin(a), 0.01], 0.022, 0.004)
      for (let k = 0; k < 5; k++) { const t = -0.8 + k * 1.2; m.panel(K.soot, 0.165 * Math.cos(t), 0.165 * Math.sin(t), 0.006, 0.022, 0.022) }
    })
    for (const x of [-0.52, 0, 0.52]) m.box(x === 0 ? '#a5402f' : K.mint, x, 1.2, face + 0.14, 0.22, 0.06, 0.07)
    // A canvas hose, flat, off its reel and away down the gutter.
    m.at([-1.35, 0.55, -1.25], 0, () => {
      m.lathe((_, j) => (j === 1 ? '#a89a72' : '#8d7f5a'), [[-0.12, 0.36, 0.36], [0.12, 0.36, 0.36]], 12)
      m.lathe('#a5402f', [[-0.15, 0.1, 0.1], [0.15, 0.1, 0.1]], 8)
    }, 1, 0, PI / 2)
    m.beam('#a89a72', [-1.1, 0.24, -1.2], [-0.4, 0.09, -1.05], 0.12, 0.03)
    m.beam('#a89a72', [-0.4, 0.09, -1.05], [2.0, 0.09, -1.18], 0.12, 0.03)
  },
  // ---- somebody's birthday, laid and not eaten
  (m) => {
    m.box('#7a5c34', -0.1, 0.36, -1.24, 1.3, 0.6, 0.44)
    m.box('#d8d2bd', -0.1, 0.675, -1.24, 1.4, 0.025, 0.5)
    m.quad('#c9c2ab', [-0.8, 0.44, -0.985], [0.6, 0.44, -0.985], [0.6, 0.68, -0.985], [-0.8, 0.68, -0.985])
    m.lathe((_, j) => (j === 0 ? '#e8d3c0' : '#c96f62'), [[0.69, 0.19, 0.17, -0.2, -1.24], [0.83, 0.19, 0.17, -0.2, -1.24], [0.86, 0.17, 0.15, -0.2, -1.24]], 11)
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; m.beam(i % 2 ? '#e2d5b0' : cloth, [-0.2 + 0.11 * Math.cos(a), 0.86, -1.24 + 0.1 * Math.sin(a)], [-0.2 + 0.11 * Math.cos(a), 0.96, -1.24 + 0.1 * Math.sin(a)], 0.018) }
    // Paper hats, one of them for a head much larger than a man's.
    for (const [x, y, z, r, h, col] of [[0.25, 0.69, -1.3, 0.08, 0.2, '#c98a2f'], [0.42, 0.69, -1.16, 0.08, 0.2, '#4f7fa8'], [1.0, 0.07, -1.24, 0.3, 0.8, '#b5533e']] as const) {
      m.lathe((i) => (i % 2 ? col : '#e2d5b0'), [[y, r, r, x, z], [y + h, 0.012, 0.012, x, z]], 8, false)
    }
    // Bunting, one end down.
    let last: V = [-1.8, 2.1, face + 0.05]
    for (let i = 1; i <= 9; i++) {
      const next: V = [-1.8 + i * 0.38, 2.1 - 0.16 * Math.sin((i / 6) * PI) - Math.max(0, i - 6) * 0.42, face + 0.05]
      m.beam(K.soot, last, next, 0.015)
      m.tri(['#b5533e', '#c98a2f', '#4f7fa8', K.bone][i % 4]!, [last[0], last[1], last[2]], [(last[0] + next[0]) / 2, (last[1] + next[1]) / 2 - 0.24, last[2]], [next[0], next[1], next[2]])
      last = next
    }
  },
]
/** How many there are: the animals' and then the keepers'. */
export const ALONG = PIECES.length

export default define('keeper.along', (press, variant) => {
  const m = new Cut(press)
  PIECES[Math.max(0, variant % 100) % PIECES.length]!(m)
  return instance(m.finish(false))
}, (_clip, _t, variant): Light[] => {
  switch (variant % 100) {
    case 1: return [[0, 1.5, -1.0, 1, undefined, 'ember']]
    case ANIMALS + 1: return [[0.85, 1.4, -1.1, 1.5, undefined, 'ember']]
    case ANIMALS + 3: return [[0.5, 0.35, -0.9, 2.2]]
    default: return []
  }
})
