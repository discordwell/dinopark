import { type Cut, PI, tile, type V } from '../ink.ts'
import { black, chalk, crag, edge, hang, held, iron, type Rand, type SetOfCuts, sides, sky, spar, tape, tin } from './a-common.ts'

const copper = '#e2863d', blue = '#76bade', slate = ['#465462', '#758087', '#576773', '#8a9699']

function wall(m: Cut, r: Rand) {
  m.surface = tile.outcrop
  // Through stones with alternating joints and a run of edge-set coping.
  for (let j = 0; j < 3; j++) {
    const count = [5, 4, 8][j]!
    let l = -2.236
    for (let i = 0; i < count; i++) {
      const u = i === count - 1 ? 2.248 : -2.223 + 4.454 * (i + 1) / count + (r() - .5) * .234
      const y = [0, .352, .669][j]!, h = j === 2 ? .854 + .159 * r() : j === 1 ? .695 : .379
      const col = slate[Math.floor(r() * 4)]!, w = .362 + .086 * r(), k = (r() - .5) * .076
      for (const s of sides) {
        const a: V = [l, y, w * s], b: V = [u - .02, y, w * s], c: V = [u - .023 + k, h - .026, (w - .054) * s], d: V = [l + .023 + k, h, (w - .061) * s]
        m.quad(col, a, b, c, d)
        m.tri(j === 2 ? '#a2aca5' : '#626f76', a, [l + .114, h - .014, s * .425], d)
        if (s > 0) {
          m.quad(iron, a, d, [d[0], h, -d[2]], [l, y, -w])
          m.quad(iron, b, [b[0], y, -w], [c[0], c[1], -c[2]], c)
          m.quad(tin, d, c, [c[0], c[1], -c[2]], [d[0], h, -d[2]])
        }
      }
      l = u
    }
  }
  m.surface = tile.enamel
  const x = r() * 2 - 1
  m.quad(blue, [x, .929, .389], [x + .34, .913, .416], [x + .31, .802, -.19], [x + .051, .821, -.202])
  m.quad(blue, [x, .929, .389], [x + .34, .913, .416], [x + .276, .464, .447], [x + .043, .382, .445])
  m.tri(chalk, [x + .043, .382, .445], [x + .276, .464, .447], [x + .141, .571, .449])
}

function baskets(m: Cut, r: Rand) {
  m.surface = tile.outcrop
  m.box('#3e4f54', 0, .607, 0, 3.594, 1.214, 1.196)
  for (const s of sides) {
    for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) {
      const x = (i - 3) * .511, y = .208 + j * .399, k = (r() - .5) * .145, z = s * (.612 + .044 * r())
      m.quad(slate[Math.floor(r() * 4)]!, [x - .257, j ? y - .185 : 0, z], [x + .205, y - .208, z], [x + .26 + k, y + .171, z], [x - .163 + k, y + .217, z])
    }
    m.surface = tile.enamel
    for (let i = 0; i < 10; i++) for (const t of sides) {
      const x = (i - 4.5) * .371
      tape(m, tin, [x - t * .131, .005, s * .668], [x + t * .147, 1.24, s * .671], .029)
    }
    for (const y of [.434, .847, 1.198]) m.panel(tin, 0, y, s * .679, 3.664, .041)
    m.surface = tile.outcrop
  }
  m.surface = tile.enamel
  for (const x of [-1.808, 0, 1.808]) m.box(iron, x, .658, 0, .084, 1.316, 1.386)
  for (const s of sides) {
    m.box(blue, 0, 1.239, s * .641, 3.681, .094, .114)
    m.panel(copper, 0, .934, s * .698, .151, .463)
  }
  // One grid lid levered up.
  m.panel(tin, .902, 1.322, .55, 1.425, .042)
  for (let i = 0; i < 5; i++) {
    const x = .23 + i * .336
    m.quad(tin, [x, 1.211, -.596], [x + .04, 1.211, -.596], [x + .04, 1.348, .55], [x, 1.348, .55])
  }
}

function cairn(m: Cut, r: Rand) {
  m.surface = tile.outcrop
  const radii = [1.119, .992, 1.032, .828, .546, .34]
  let y = 0
  for (const [i, w] of radii.entries()) {
    const h = [.551, .321, .283, .254, .228, .173][i]!
    m.at([i ? (r() - .5) * .21 : 0, y, 0], i * .814 + r() * .322, () => {
      m.lathe((j, k) => k === 1 ? tin : slate[(j + i) % 4]!, [[0, w * .914, w * .83], [h * (i ? .683 : .938), w, w * .992], [h, w * .779, w * .688]], 7)
    })
    y += h - .019
  }
  // Survey cloth wedged between the top stones.
  m.surface = tile.enamel
  m.quad(blue, [-.13, 1.533, .101], [.15, 1.533, .091], [.351, 1.584, .642], [.059, 1.605, .691])
  m.quad(blue, [.059, 1.605, .691], [.351, 1.584, .642], [.511, .781, 1.073], [.326, .837, 1.109])
  m.tri(chalk, [.326, .837, 1.109], [.511, .781, 1.073], [.435, 1.011, 1.011])
}

function heath(m: Cut, r: Rand) {
  m.surface = tile.outcrop
  crag(m, r, [[0, 1.06, 1.088], [.682, 1.109, 1.076], [1.138, .991, .933, .095], [1.369, .74, .76, .228]], 9, slate, '#687252')
  m.surface = tile.enamel
  // Cotton grass combed flat in the gale.
  for (let i = 0; i < 19; i++) {
    const x = r() * .981 - .657, z = (r() - .5) * 1.34, h = 1.417 + r() * .29
    m.tri('#9c9f69', [x - .103, .916, z], [x + .135, 1.008, z + .119], [x + .707, h, z])
    m.tri(i % 4 ? '#778447' : blue, [x, .974, z - .103], [x, 1.041, z + .148], [x + .732, h - .075, z + .206])
    if (i % 3 === 0) m.tri(chalk, [x + .559, h - .059, z], [x + .771, h - .041, z + .014], [x + .746, h + .043, z - .02])
  }
}

function weather(m: Cut, r: Rand) {
  // A white Stevenson screen with the door swinging on one hinge.
  m.surface = held
  for (const s of sides) for (const t of sides) m.box(iron, s * .834, .701, t * .652, .216, 1.402, .216)
  m.box(iron, 0, 1.88, 0, 1.816, 1.121, 1.387)
  for (const s of sides) {
    m.box(chalk, 0, 1.928, s * .724, 1.821, 1.11, .097)
    for (let i = 0; i < 6; i++) m.panel('#668282', 0, 1.491 + .158 * i, s * .779, 1.569, .069)
    m.box(blue, 0, 1.896, s * .807, .118, 1.112, .098)
  }
  m.at([-.895, 1.907, .81], -.98 - .551 * r(), () => {
    m.box(blue, .423, 0, 0, .851, 1.061, .112)
    for (let i = 0; i < 6; i++) m.panel(tin, .421, -.414 + .159 * i, .063, .768, .087)
  })
  m.box(chalk, 0, 2.493, 0, 2.166, .171, 1.778)
  for (const s of sides) {
    m.surface = held
    m.box(iron, s * 2.243, .224, -.542, .619, .448, .696)
    spar(m, tin, [s * 2.243, .415, -.542], [0, 5.313, -.542], .143)
  }
  spar(m, copper, [0, 2.412, -.542], [0, 7.823, -.542], .327)
  // Balanced rudder with a disc counterweight. Three cups turned tangential to the shaft.
  m.at([0, 5.471, -.542], -.41 + r() * .752, () => {
    m.box(edge, 0, 0, 0, 4.751, .183, .189)
    m.quad(sky, [1.119, -.423, 0], [2.586, -.604, 0], [2.424, .681, 0], [1.119, .56, 0])
    m.at([-2.243, 0, 0], 0, () => m.post(black, 0, 0, 0, .392, .274, .392, 8), 1, 0, PI / 2)
  })
  m.post(sky, 0, 7.155, -.542, .297, .669, .228)
  const turn = r() * 2
  for (let i = 0; i < 3; i++) m.at([0, 7.162, -.542], turn + 2 * i * PI / 3, () => {
    m.box(edge, .894, 0, 0, 1.836, .201, .232)
    m.at([1.958, 0, 0], 0, () => {
      m.lathe((_, j) => j === 2 ? black : sky, [[-.487, .183, .183], [-.264, .462, .462], [.16, .583, .583], [.197, .487, .487], [-.279, .143, .143]], 9, false)
      m.disc(black, 0, -.264, 0, .181, .181, 9)
    }, 1, 0, PI / 2)
  })
}

export const high: SetOfCuts = {
  long: wall, block: baskets, round: cairn, wild: heath, mark: weather,
  lamp(m, r) {
    hang(m, r, blue, () => {
      m.box(iron, 0, -.182, 0, .044, .392, .073)
      m.at([0, -.552, 0], 0, () => {
        m.disc(chalk, -.196, 0, 0, .164, .174, 8)
        m.disc(chalk, .112, .004, 0, .25, .263, 9)
        m.disc(chalk, -.098, .008, .119, .184, .169, 8)
      }, 1, 0, PI / 2)
      for (let i = -1; i <= 1; i++) tape(m, blue, [i * .207 + .068, -.676, -.011], [i * .207 - .072, -1.131, 0], .083)
    })
  },
}
