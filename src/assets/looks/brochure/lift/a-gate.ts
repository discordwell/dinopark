import { tile, type Cut, type V } from '../ink.ts'
import { K } from '../keeper.ts'

const black = '#142329', blue = '#456166', zinc = '#8eaaa8'
const sides = [-1, 1]

// The ends of the channels are let into the uprights.
function channel(m: Cut, y: number, h: number) {
  for (const s of sides) {
    const z = s * .041
    m.quad(blue, [.09, y - h, z], [2.21, y - h, z], [2.21, y + h, z], [.09, y + h, z])
    const v = y + s * h
    m.quad(s > 0 ? zinc : black, [.09, v, z], [2.21, v, z], [2.21, v, -z], [.09, v, -z])
  }
}

// Angle irons, the arris towards the stair. Two were driven back with a hammer.
function bar(m: Cut, i: number) {
  const x = .09 + .265 * i, w = i % 2 ? .029 : .035
  const sections: V[] = [[x, .18, 0]]
  if (i === 4) sections.push([x - .034, .59, -.044], [x - .067, .78, -.018])
  if (i === 5) sections.push([x + .043, .64, -.031])
  sections.push([x, 1.43, 0])
  const corner = ([u, y, z]: V, s: number): V => [u + s * w, y, z + (s ? -.013 - s * .023 : .036)]
  for (let j = 1; j < sections.length; j++) {
    const a = sections[j - 1]!, b = sections[j]!
    const scar = i === 4 && j === 2
    for (const [l, r, col] of [[-1, 0, scar ? K.ochre : zinc], [0, 1, black], [1, -1, scar ? K.rust : blue]] as const)
      m.quad(col, corner(a, l), corner(a, r), corner(b, r), corner(b, l))
    if (scar) {
      m.tri(K.bright, [1.13, .661, -.072], [1.061, .754, -.019], [1.103, .73, -.055])
      m.tri(K.steel, [1.05, .78, -.004], [1.085, .78, .024], [1.103, .713, .012])
      // The fold runs round the same battered corner on both faces.
      const lo: V = [1.068, .626, -.029], hi: V = [1.064, .658, -.022]
      m.quad(zinc, lo, [1.151, .647, -.082], [1.147, .675, -.076], hi)
      m.quad(K.bright, hi, [1.106, .675, .014], [1.11, .639, .007], lo)
    }
  }
}

function hinge(m: Cut) {
  m.post(blue, 0, .774, 0, .065, 1.448, .058, 4)
  for (const y of [.184, 1.425]) for (const s of sides) {
    const z = .059 * s
    m.quad(black, [0, y - .067, z], [.57, y - .023, z], [.57, y + .023, z], [0, y + .067, z])
    m.panel(K.bright, .48, y, z + s * .004, .032, .033)
  }
}

function corners(m: Cut) {
  // A knee in each corner with the long edge folded over.
  for (const [x, h, reach] of [[.126, .623, .44], [2.18, .513, -.32]] as const) {
    m.tri(K.green, [x, .22, 0], [x, h, 0], [x + reach, .22, 0])
    m.quad(K.steel, [x, h, -.037], [x, h, .037], [x + reach, .22, .037], [x + reach, .22, -.037])
  }
  for (const s of sides) {
    const z = .044 * s
    for (const x of [1.674, 1.824, 1.974])
      m.quad(x === 1.824 ? K.bone : K.ochre, [x, 1.384, z], [x + .078, 1.384, z], [x + .14, 1.466, z], [x + .059, 1.466, z])
  }
}

function latch(m: Cut) {
  // A sliding bolt in a pair of guides with a painted thumb piece proud of the bars.
  for (const s of sides) {
    const z = .048 * s, y = 1 + .085 * s
    m.panel(black, 2.076, 1, z, .268, .17)
    m.quad(blue, [1.942, y, z], [2.21, y, z], [2.21, y, -z], [1.942, y, -z])
  }
  m.box(K.ochre, 2.111, 1, -.083, .378, .055, .052)
  for (const x of [1.968, 2.243]) {
    m.panel(K.steel, x, 1, -.132, .063, .144)
    for (const s of sides) {
      const y = 1 + .072 * s
      m.quad(blue, [x - .032, y, -.132], [x + .032, y, -.132], [x + .032, y, -.051], [x - .032, y, -.051])
    }
  }
  m.at([2.143, 1.067, -.149], 0, () => {
    m.box('#ff7e2c', 0, 0, 0, .114, .18, .066)
    m.quad(K.bone, [-.054, .092, -.033], [.046, .092, -.033], [.04, .092, -.009], [-.043, .092, .014])
  }, 1, 0, -.61)
  // The other end through the slot. He sees the worn brass from below.
  m.quad(K.amber, [1.978, .979, .053], [2.27, .942, .054], [2.27, 1.015, .102], [2.01, 1.034, .062])
}

export function gate(m: Cut) {
  for (const x of [.09, 2.21]) m.box(K.iron, x, .782, 0, .104, 1.436, .102)
  channel(m, .184, .065)
  channel(m, 1.425, .044)
  for (let i = 1; i <= 7; i++) bar(m, i)
  hinge(m)
  m.surface = tile.lip
  corners(m)
  latch(m)
  m.surface = tile.enamel
}
