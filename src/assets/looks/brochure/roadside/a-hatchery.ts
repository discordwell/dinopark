import { arc, type Cut, PI, tile, type V } from '../ink.ts'
import { black, chalk, crag, edge, hang, held, iron, type Rand, type SetOfCuts, sides, sky, tape, tar, tin } from './a-common.ts'

const duck = '#378780', yolk = '#f2ac35', pad = '#9bd1bf', shell = '#fff0c7'

function cradles(m: Cut, r: Rand) {
  for (const x of [-1.71, 1.71]) {
    m.box(iron, x, .198, 0, .311, .396, .736)
    for (const s of sides) m.at([x, .241, .392 * s], 0, () => {
      m.disc(tar, 0, 0, 0, .223, .241, 8)
    }, 1, 0, PI / 2)
  }
  m.box(duck, 0, .478, 0, 4.411, .247, .761)
  for (const t of sides) {
    m.box(yolk, 0, .538, t * .406, 4.498, .079, .076)
    m.box(iron, t * 2.179, .692, 0, .088, .628, .781)
  }
  const empty = Math.floor(r() * 5)
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * .842
    m.lathe(pad, [[.595, .31, .31, x], [.772, .433, .432, x]], 6, false)
    if (i !== empty) {
      const rim = (j: number): V => {
        const [s, c] = arc(j, 6)
        return [x + s * .226, .942, c * .226]
      }
      m.lathe(shell, [[.771, .431, .43, x], [.942, .226, .226, x]], 6, false)
      for (let j = 0; j < 6; j++) m.tri(shell, rim(j), rim(j + 1), [x, 1.018, 0])
    } else {
      m.disc(tar, x, .769, 0, .431, .43, 6)
      m.quad(chalk, [x - .21, .765, .217], [x + .214, .765, .223], [x + .24, .826, .449], [x - .183, .827, .439])
      m.quad(chalk, [x - .183, .827, .439], [x + .24, .826, .449], [x + .357, .431, .418], [x - .126, .385, .421])
    }
  }
}

function cases(m: Cut, r: Rand) {
  const open = Math.floor(3 * r())
  for (let i = 0; i < 3; i++) m.at([(i - 1) * 1.224, 0, 0], (r() - .5) * .093, () => {
    const h = i === open ? .837 : 1.049
    m.box(duck, 0, h / 2, 0, 1.162, h, 1.218)
    for (const t of sides) {
      // Dark inspection glass in a thick cream gasket, with a blind corner of condensation.
      m.panel(chalk, 0, h - .297, t * .617, .902, .409)
      m.panel('#18363b', 0, h - .297, t * .624, .773, .282)
      m.tri('#68898a', [-.381, h - .164, t * .63], [.166, h - .164, t * .63], [-.381, h - .364, t * .63])
      for (const s of sides) m.panel(yolk, .488 * s, h - .052, t * .627, .077, .292)
      m.panel(iron, 0, .37, t * .613, .687, .064)
      for (const u of [-.39, .398]) {
        const z = t * .621
        m.tri('#244d48', [u, h - .154, z], [u + .103, h - .119, z], [u + .02, .36, z])
      }
    }
    if (i !== open) {
      m.box(pad, 0, h + .08, 0, 1.191, .164, 1.252)
      m.box(chalk, 0, h + .187, 0, .719, .107, .5)
    } else {
      m.box(tar, 0, h, 0, 1.117, .076, 1.167)
      m.at([0, h, -.6], 0, () => {
        m.box(pad, 0, .052, .57, 1.18, .112, 1.16)
        m.box(chalk, 0, -.012, .59, .883, .064, .96)
      }, 1, 0, -.339)
      m.lathe(shell, [[.853, .34, .317, 0, .235], [1.003, .224, .201, 0, .235], [1.057, .1, .084, 0, .235]], 8)
      tape(m, yolk, [-.41, .847, .65], [-.197, .431, .665], .11)
    }
  })
}

function plaster(m: Cut, r: Rand) {
  m.post(duck, 0, .261, 0, 1.104, .522, 1.023, 10)
  m.at([0, 0, 0], (r() - .5) * .55, () => {
    // The crack steps around the whole shell. The raised edges are still painted.
    const p = (i: number, j: number): V => {
      const [s, c] = arc(i, 14), seam = i % 2 ? .884 : 1.233
      const y = [.522, .717, seam - .065, seam, 1.452, 1.672, 1.74][j]!
      const radius = [.764, .918, .913, .896, .644, .336, .123][j]!
      return [s * radius, y, c * radius]
    }
    for (let i = 0; i < 14; i++) {
      for (let j = 0; j < 6; j++) {
        const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1)
        m.quad(j === 2 ? tar : shell, a, b, c, d)
        if ((j === 0 || j === 4) && (i + j) % 3 === 0) {
          const spot: V = [(a[0] + c[0]) * .517, (a[1] + c[1]) * .5, (a[2] + c[2]) * .517]
          m.tri(j ? duck : yolk, spot, [d[0] * 1.01, d[1], d[2] * 1.01], [c[0] * 1.01, c[1], c[2] * 1.01])
        }
      }
    }
    m.disc(shell, 0, 1.74, 0, .123, .123, 14)
    // Chunky handholds of a playground model.
    for (const s of sides) for (let i = 0; i < 3; i++) {
      const x = (i % 2 ? -.26 : .26) * s
      m.box(i === 1 ? duck : yolk, x, .61 + i * .301, s * (i === 2 ? .826 : .883), .304, .126, .244)
    }
  })
}

function croziers(m: Cut, r: Rand) {
  crag(m, r, [[0, 1.056, 1.085], [.696, 1.017, 1.019], [1.198, .854, .841]], 9, ['#385633', '#598245', '#386956'], '#477045')
  for (let i = 0; i < 16; i++) {
    const [x, z] = arc(i, 16), h = 1.1 + r() * .37
    for (const s of sides) m.tri(s < 0 ? duck : '#90ad59', [x * .307, .78, z * .307], [.863 * x + s * z * .296, h, z * .863 - s * x * .296], [1.134 * x, .562, 1.134 * z])
  }
  for (let i = 0; i < 3; i++) m.at([.46 * (i - 1), 0, i % 2 ? .48 : -.277], i * 1.72, () => {
    const h = 1.37 + .112 * r()
    tape(m, duck, [-.223, .842, 0], [-.223, h, 0], .122)
    const p = (k: number): V => {
      const [s, c] = arc(k - 2, 8)
      return [(.22 - .013 * k) * s, h + (.22 - .013 * k) * c, 0]
    }
    for (let k = 0; k < 9; k++) tape(m, k < 5 ? pad : yolk, p(k), p(k + 1), .125 - k * .005)
  })
}

function flue(m: Cut, r: Rand) {
  // Boiler plinth and a ribbed return duct. The service door stands ajar.
  m.surface = held
  m.box(iron, 0, .287, 0, 3.557, .574, 2.689)
  m.box(duck, 0, 1.334, 0, 3.179, 1.562, 2.207)
  m.box(chalk, 0, 2.11, 0, 3.348, .211, 2.331)
  for (const s of sides) {
    m.panel(tar, -.55, 1.364, 1.115 * s, 1.244, 1.107)
    for (let j = 0; j < 6; j++) m.box(tin, .918, .903 + .17 * j, 1.139 * s, .889, .081, .104)
  }
  m.at([-1.19, 1.339, 1.121], -1.11 + .521 * r(), () => {
    m.box(pad, .613, 0, 0, 1.246, 1.185, .098)
    m.box(yolk, 1.06, 0, .083, .104, .396, .096)
  })
  m.post(iron, -.46, 2.6, 0, 1.034, .824, .814, 10)
  m.post(yolk, -.46, 2.476, 0, 1.055, .204, 1.012, 10)
  m.post(tin, 1.146, 2.57, 0, .351, .876, .351)
  m.surface = tile.wicket
  m.post(sky, 1.146, 3.943, 0, .352, 1.891, .352)
  m.beam(edge, [1.22, 4.668, 0], [-.476, 4.668, 0], .534)
  m.at([-.46, 0, 0], -.35 + r() * .77, () => {
    m.post(sky, 0, 4.331, 0, .813, 2.69, .771, 12)
    for (const y of [3.29, 4.148, 5.329]) m.post(black, 0, y, 0, .891, .123, .891, 12)
    // The cowl turns through a quarter circle, with a flared, open mouth.
    const p = (i: number, j: number): V => {
      const [s, c] = arc(j, 12), a = i * PI / 8, radius = .771 + .064 * i
      return [1.08 + Math.cos(a) * (radius * s - 1.08), 5.65 + Math.sin(a) * (1.08 - radius * s), radius * c]
    }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 12; j++) m.quad(i % 2 ? edge : sky, p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j))
    m.at([1.091, 6.73, 0], 0, () => {
      m.lathe((_, j) => j === 2 ? black : edge, [[-.156, 1.03, 1.03], [.226, 1.174, 1.174], [.239, .916, .916], [-.313, .8, .8]], 12, false)
      m.disc(black, 0, -.151, 0, .862, .862, 12)
    }, 1, -PI / 2)
  })
}

export const hatchery: SetOfCuts = {
  long: cradles, block: cases, round: plaster, wild: croziers, mark: flue,
  lamp(m, r) {
    hang(m, r, duck, () => {
      m.lathe((_, j) => j === 1 ? yolk : shell, [[-1.265, .139, .12], [-1.101, .304, .22], [-.933, .36, .28], [-.737, .365, .28], [-.352, .249, .215], [-.16, .088, .08]], 7)
      m.box(duck, 0, -.107, 0, .128, .226, .132)
      m.tri(duck, [-.127, -.61, .264], [.116, -.609, .268], [.062, -.407, .243])
    })
  },
}
