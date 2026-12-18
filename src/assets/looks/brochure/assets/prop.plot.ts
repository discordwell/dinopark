import { Cut, PI, blue, mint, define, flat, gold, ink, instance, paper, red, sea, tile } from '../kit.ts'
import { planPrint } from '../sign-spacing.ts'
import { round } from '../signs.ts'

// The next site on the survey. A little painted view of the snow line
// beyond the bay, and the long curve of a tusk against the dark coat.
function poster(m: Cut) {
  m.panel(ink, 0, 4.4, 0.13, 9.56, 5.76)
  m.panel(gold, 0, 4.45, 0.15, 9.31, 5.43)
  m.panel(blue, 0, 4.45, 0.17, 8.96, 5.08)
  round(m, gold, 3, 5.82, 0.18, 0.81)
  for (const x of [-2.63, 1.27]) {
    m.tri(sea, [x - 1.8, 3.4, 0.19], [x, 6.55, 0.19], [x + 2, 3.4, 0.19])
    m.tri(paper, [x - 0.71, 5.32, 0.2], [x, 6.55, 0.2], [x + 0.8, 5.29, 0.2])
  }
  m.quad(paper, [-4.48, 1.93, 0.21], [4.48, 1.93, 0.21], [4.48, 3.67, 0.21], [-4.48, 3.16, 0.21])
  const hide = '#71372c'
  round(m, hide, -0.98, 4.21, 0.22, 2.15, 1.34)
  for (const x of [-2.47, -1.69, 0.03, 0.82]) m.panel(hide, x, 3.18, 0.23, 0.61, 1.62)
  round(m, hide, 1.25, 4.62, 0.25, 1.31, 1.35)
  round(m, '#a85532', 0.41, 4.47, 0.27, 0.83, 1.02)
  m.quad(hide, [1.71, 4.67, 0.27], [2.56, 4.67, 0.27], [2.86, 2.81, 0.27], [2.38, 2.68, 0.27])
  m.quad(hide, [2.37, 2.71, 0.27], [2.8, 3.04, 0.27], [3.41, 2.85, 0.27], [3.12, 2.42, 0.27])
  m.tri(hide, [3.12, 2.42, 0.27], [3.22, 2.87, 0.27], [3.89, 3.34, 0.27])
  for (const x of [-2.74, -1.99, -1.28, -0.55, 0.14])
    m.tri(hide, [x, 3.95, 0.23], [x + 0.69, 3.52, 0.23], [x + 0.18, 2.77, 0.23])
  round(m, ink, 1.71, 4.87, 0.29, 0.19)
  round(m, paper, 1.76, 4.93, 0.31, 0.073)
  m.quad(paper, [1.38, 4.14, 0.32], [1.8, 4.42, 0.32], [2.81, 3.94, 0.32], [2.71, 3.54, 0.32])
  m.tri(paper, [2.65, 3.55, 0.32], [2.73, 3.95, 0.32], [3.61, 3.96, 0.32])
  m.tri(paper, [3.08, 3.77, 0.32], [3.9, 4.89, 0.32], [3.61, 3.96, 0.32])
}

// A single prospect at the entrance. Use the same freshly stripped
// ground right up to the survey cord, even where two plots meet.
function survey(m: Cut, part: number) {
  flat(m, '#eab572', 0, 0.065, 0, 71.96, 71.96)
  m.at([0, 0, 0], [0, PI / 2, PI, -PI / 2, PI, 0, -PI / 2][part - 1]!, () => {
    const pool = part % 2 === 0
    if (pool) {
      // Two lime lines around a proposed basin. The pegs follow the outer lip.
      m.at([-2, 0, -6], (part - 4) * 0.22, () => {
        for (const [i, r] of [1, 0.93, 0.77, 0.71].entries())
          m.disc(i % 2 ? '#da965d' : paper, 0, 0.09 + i * 0.014, 0, 25 * r, 16 * r, 24, 0.14)
        for (const [x, z] of [
          [-25, 0],
          [0, -16],
          [25, 0],
          [0, 16],
        ] as const) {
          m.box(ink, x, 1, z, 0.67, 2, 0.67)
          m.box(gold, x, 2, z, 0.76, 0.46, 0.76)
        }
      })
    } else {
      // Set out the corners of a hall, with an opening in the near wall.
      const width = 26 + part * 3,
        depth = part === 7 ? 24 : 34
      const end = width / 2
      flat(m, '#da965d', 0, 0.09, -7, width, depth)
      for (const side of [-1, 1]) {
        flat(m, paper, side * end, 0.12, -7, 1, depth)
        flat(m, paper, (side * (end + 5)) / 2, 0.12, -7 + depth / 2, end - 5, 1)
        for (const z of [-7 - depth / 2, -7 + depth / 2]) {
          m.box(ink, side * end, 1, z, 0.64, 2, 0.64)
          m.box(gold, side * end, 2, z, 0.76, 0.46, 0.76)
        }
      }
      flat(m, paper, 0, 0.12, -7 - depth / 2, width, 1)
      flat(m, paper, -end + 9, 0.12, -7, 1, depth)
    }
    // Snow-blue material samples. A strapped bundle and a pile of
    // unshaped stone in different stages of delivery.
    for (let i = 0; i < 1 + (part % 3); i++) {
      const x = -21 + 7 * i,
        z = 23 - 2 * (i % 2)
      m.disc('#b97445', x, 0.15, z, 5, 5, 7, 0.13)
      const h = 4 + ((part + i) % 4)
      m.lathe(
        (_, j) => (j ? paper : '#79c0c4'),
        [
          [0.16, 4.2, 4, x, z],
          [h * 0.69, 3, 3.4, x - 0.6, z],
          [h, 1.6, 1.6, x - 0.5, z - 1],
        ],
        6,
      )
    }
    for (let i = 0; i < (part > 3 ? 2 : 1); i++) {
      const x = 14 + i * 2,
        z = 19 + i * 8
      flat(m, '#b97445', x, 0.16, z, 19, 7.5)
      for (const dz of [-2, 0, 2]) m.box(dz ? blue : mint, x, 1.85, z + dz, 18, 3.45, 1.92)
      for (const dx of [-5, 5]) m.box(ink, x + dx, 1.9, z, 0.72, 3.62, 6.06)
    }
  })
}

export default define('prop.plot', (press, variant) => {
  const cells = variant === 4 || variant === 5 ? variant : 3
  const edge = 12 * cells - 0.61
  const m = new Cut(press)
  const k = press.night ? 1 : 1.65
  const wood = '#a3643c'
  // Peg to peg. Bow the line slightly and keep the corners off the
  // neighbouring tile. The front has a break the width of the walk.
  for (let i = 0; i < 4; i++)
    m.at([0, 0, 0], (i * PI) / 2, () => {
      const peg = (x: number) => {
        m.box(wood, x, 0.87 * k, edge, 0.58 * k, 1.74 * k, 0.58 * k)
        m.box(paper, x, 1.49 * k, edge, 0.59 * k, 0.28 * k, 0.59 * k)
        m.box(red, x, 1.71 * k, edge, 0.61 * k, 0.22 * k, 0.61 * k)
        flat(m, '#c18c52', x, 0.088, edge, 1.2, 1.2)
      }
      const tie = (a: number, b: number) => {
        const mid = (a + b) / 2
        for (const x of [a, b]) {
          m.beam(ink, [x, 1.17 * k, edge], [mid, 0.84 * k, edge], 0.33 * k)
          m.beam(gold, [x, 1.29 * k, edge], [mid, 0.96 * k, edge], 0.28 * k)
        }
        if (b - a > 10)
          m.tri(
            red,
            [mid - 0.96 * k, 0.92 * k, edge],
            [mid + 0.96 * k, 0.92 * k, edge],
            [mid, 0.12, edge + 0.13],
          )
      }
      for (let j = 0; j < cells; j++) {
        const a = edge * ((2 * j) / cells - 1),
          b = edge * ((2 * (j + 1)) / cells - 1)
        if (i === 0 && Math.abs(a) < 4) continue
        peg(a)
        if (i !== 0 || a >= 4 || b <= -4) tie(a, b)
        else {
          peg(-4.5)
          peg(4.5)
          tie(a, -4.5)
          tie(4.5, cells === 4 ? -a : b)
        }
      }
    })
  const part =
    !press.night && variant % 10 === 3 && variant >= 13 && variant <= 73 ? Math.floor(variant / 10) : 0
  if (part) survey(m, part)
  const root = m.finish(false)
  if (part > 1) return instance(root)
  const board = new Cut(press)
  board.surface = press.night ? tile.leaflet : tile.lit
  for (const x of [-3.7, 3.7]) board.box(ink, x, 2.5, 0, 0.43, 5, 0.23)
  const supports = board.vertexCount
  poster(board)
  if (press.night) board.at([0, 0, 0], PI, () => poster(board))
  const face = board.finish(false)
  face.position.set(-11, 0, edge - 0.94)
  if (!press.night) planPrint(face, 4.8, supports)
  root.add(face)
  return instance(root)
})
