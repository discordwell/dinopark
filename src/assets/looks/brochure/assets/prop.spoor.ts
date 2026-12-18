import {
  Cut,
  define,
  loft,
  instance,
  gold,
  cream,
  paper,
  dark,
  ink,
  sea,
  mint,
  PI,
  sides,
  type V,
} from '../kit.ts'
import { nightCoat } from '../living.ts'
import { tile } from '../ink.ts'

const stain = '#37151f',
  earth = '#130f15',
  raw = '#b69c76'

function footprint(m: Cut, x: number, z: number, size: number, turn: number, toes: number) {
  m.at(
    [x, 0.005, z],
    turn,
    () => {
      m.disc(earth, 0, 0, 0, 0.17, 0.21, 8)
      for (let i = 0; i < toes; i++) {
        const side = i - (toes - 1) * 0.5
        m.at([side * 0.12, 0.002, 0.1], side * 0.52, () => {
          m.disc(earth, 0, 0, 0.21, 0.077, 0.266, 6)
          m.tri(earth, [-0.067, 0, 0.33], [0, 0, 0.61], [0.067, 0, 0.33])
          m.tri(raw, [0.055, 0, 0.31], [0.074, 0, 0.32], [0, 0, 0.61])
        })
      }
    },
    size,
  )
}

// A collapsed flock runner in the same saffron and cream racing stripes.
// Leave a single broad three-toed print. No exposed anatomy.
function kill(m: Cut) {
  m.disc(stain, 0.35, 0.002, 0.13, 1.12, 0.67, 18, 0.27)
  footprint(m, -1.59, 1.11, 1.49, 0.42, 3)
  m.at([0, 0, 0], PI / 2 + 0.14, () => {
    const saffron = '#ffa719',
      bib = '#39233c',
      ochre = '#dc6525'
    loft(
      m,
      [
        [-2.66, 0.075, 0.02, 0.024, 0.73],
        [-2.11, 0.109, 0.08, 0.092, 0.34],
        [-1.69, 0.148, 0.143, 0.143, 0.14],
        [-0.96, 0.21, 0.196, 0.2],
        [-0.54, 0.36, 0.381, 0.348],
        [0.08, 0.4, 0.474, 0.39],
        [0.59, 0.312, 0.315, 0.29],
        [0.79, 0.235, 0.215, 0.196],
        [1.1, 0.178, 0.159, 0.144, -0.19],
        [1.47, 0.115, 0.121, 0.111, -0.21],
        [1.74, 0.158, 0.147, 0.141, -0.04],
        [1.99, 0.21, 0.214, 0.209, 0.12],
        [2.17, 0.18, 0.213, 0.163, 0.16],
        [2.32, 0.124, 0.134, 0.083, 0.19],
        [2.59, 0.066, 0.083, 0.047, 0.3],
      ],
      (j, i) =>
        j === 0 || j === 2 || j >= 13 ? bib : j === 1 || i === 1 || i === 5 ? paper : i === 6 ? bib : saffron,
      8,
    )
    m.beam(bib, [0.24, 0.367, 1.946], [0.31, 0.297, 2.111], 0.028)
    for (const s of sides) {
      const from: V = [-0.24, s * 0.145 + 0.36, -0.13]
      const knee: V = [-0.782, 0.177, 0.346 + s * 0.26]
      const ankle: V = [-1.19 + s * 0.135, 0.115, -0.31 + s * 0.25]
      m.beam(saffron, from, knee, 0.238)
      m.beam(ochre, knee, ankle, 0.142)
      m.beam(bib, ankle, [ankle[0] - 0.32, 0.061, ankle[2] + 0.129], 0.101)
      for (let j = -1; j <= 1; j++)
        m.tri(
          ochre,
          [ankle[0] - 0.261, 0.073, ankle[2] + 0.078],
          [ankle[0] - 0.38 + j * 0.1, 0.032, ankle[2] + 0.451],
          [ankle[0] - 0.342, 0.09, ankle[2] + 0.19],
        )
    }
    m.beam(ochre, [-0.14, 0.394, 0.51], [-0.568, 0.11, 0.69], 0.113)
    m.beam(gold, [-0.568, 0.11, 0.69], [-0.65, 0.094, 1.132], 0.093)
  })
}

// Two weight-bearing toes alongside a dragged tail. A loose quill and a
// little maroon hatchling in the slip belong to different animals.
function drag(m: Cut) {
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      const z = i * 1.24 - 3.07
      const x = s * 0.206 + 0.147 * Math.sin(i * 1.37)
      const end = s * 0.206 + 0.147 * Math.sin((i + 1) * 1.37)
      m.quad(
        stain,
        [x - 0.105, 0.002, z],
        [x + 0.075, 0.002, z],
        [end + 0.12, 0.002, z + 1.24],
        [end - 0.089, 0.002, z + 1.24],
      )
      m.tri(raw, [x + s * 0.133, 0.002, z], [x + s * 0.165, 0.002, z], [end + s * 0.117, 0.002, z + 0.98])
    }
    for (let j = 0; j < 2; j++) footprint(m, s * (0.763 + j * 0.07), j * 2.58 + s * 0.56 - 0.86, 0.81, s * 0.22, 2)
  }
  m.disc(stain, 0, 0.006, 2.29, 0.47, 0.54, 16, 0.29)
  m.at(
    [0, 0.019, 2.21],
    1.215,
    () => {
      loft(
        m,
        [
          [-0.81, 0.046, 0.016, 0.018],
          [-0.42, 0.057, 0.058, 0.052],
          [-0.15, 0.097, 0.111, 0.085],
          [0.22, 0.1, 0.086, 0.081],
          [0.32, 0.077, 0.048, 0.042],
          [0.41, 0.094, 0.099, 0.093],
          [0.565, 0.07, 0.04, 0.041],
        ],
        (j, i) => (j === 0 ? paper : i === 1 || i === 5 ? gold : i === 0 ? paper : i > 3 ? ink : '#b22855'),
        6,
      )
      for (const s of sides) m.beam(dark, [-0.04, 0.115, 0.027], [-0.351, 0.036, s * 0.14], 0.047)
    },
    1.19,
  )
  for (const s of sides) {
    m.tri('#42f4e0', [0.442, 0.029, 0.74], [0.508, 0.046, 0.79], [0.71 + s * 0.144, 0.032, 1.21])
    m.tri('#1783ad', [0.54, 0.031, 0.81], [0.508, 0.046, 0.79], [0.71 + s * 0.144, 0.032, 1.21])
  }
}

// The outer hinge survives. The two horns have carried the middle
// stanchions ahead of it. Polished cuts run along the bend, facing out.
function grille(m: Cut) {
  for (const s of sides) {
    const x = s * 2.86
    m.box(ink, x, 1.65, 0, 0.283, 3.3, 0.34)
    m.box(cream, x, 2.96, 0, 0.314, 0.38, 0.36)
    for (const h of [0.36, 2.84]) {
      m.beam(sea, [x, h, 0], [s * 2.23, h, 0.12], 0.171)
      m.beam(gold, [s * 2.23, h, 0.12], [s * 1.69, h, 0.71], 0.164)
      m.beam(raw, [s * 1.69, h, 0.71], [s * 1.45, h + (h > 2 ? 0.39 : -0.21), 1.47], 0.122)
    }
    for (const i of [0, 1, 2, 3]) {
      const a: V = [s * (2.6 - i * 0.34), 0.36, i * i * 0.071]
      const b: V = [s * (2.58 - i * 0.231), 1.75, i * i * 0.202]
      const c: V = [s * (2.6 - i * 0.34), 2.84, i * i * 0.071]
      m.beam(i === 3 ? raw : cream, a, b, 0.124)
      m.beam(i === 3 ? raw : cream, b, c, 0.124)
      if (i === 3) {
        m.beam(mint, [b[0], 1.97, b[2] - 0.14], [b[0], 1.715, b[2] + 0.06], 0.104)
        m.tri(cream, [b[0] - 0.13, 1.721, b[2]], [b[0] + 0.121, 1.792, b[2]], [b[0] + s * 0.097, 1.527, 2.37])
      }
    }
    m.disc(earth, s * 0.79, 0.004, 1.81 + s * 0.46, 0.38, 0.46, 12, 0.125)
    for (const i of [-1, 0, 1]) m.disc(raw, s * 0.79 + i * 0.19, 0.006, 2.26 + s * 0.46, 0.079, 0.091, 5)
  }
}

function sweep(m: Cut) {
  // Four parallel arcs, the spacing of the tail spikes, and a plate chip.
  for (let i = 0; i < 4; i++) {
    const r = 2.34 + i * 0.37
    const p = (j: number, d: number): V => [
      (r + d) * Math.sin((j - 6) * 0.161),
      0.004,
      (r + d) * Math.cos((j - 6) * 0.161) - 1.833,
    ]
    for (let j = i % 2; j < 12 - i; j++) {
      const w = (k: number) => 0.023 + 0.121 * Math.sin(k * 0.25 + i * 0.1) ** 2
      m.quad(earth, p(j, 0), p(j, w(j)), p(j + 1, w(j + 1)), p(j + 1, 0))
      m.tri(raw, p(j, -w(j) * 0.46), p(j, 0), p(j + 1, 0))
      if (j % 3 === 1) m.tri(cream, p(j + 0.47, 0.08), p(j + 0.5, 0.034), p(j + 0.244, 0.136))
    }
  }
  m.tri('#69234f', [0.71, 0.043, 0.162], [-0.35, 0.079, 0.281], [0.07, 0.28, 0.652])
  m.tri('#cb4934', [0.71, 0.043, 0.162], [0.07, 0.28, 0.652], [0.471, 0.025, 0.819])
  m.tri(cream, [0.71, 0.043, 0.162], [0.471, 0.025, 0.819], [0.872, 0.02, 0.115])
}
export default define('prop.spoor', (press, variant) => {
  const m = new Cut(press)
  const cut = [kill, drag, grille, sweep][((variant % 4) + 4) % 4]!
  cut(m)
  const still = m.finish(false)
  if (press.night) nightCoat(still, tile.spoor)
  return instance(still)
})
