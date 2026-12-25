import { arc, type Cut, PI, tile, type V } from '../ink.ts'
import { black, chalk, crag, edge, hang, held, iron, type Rand, type SetOfCuts, sides, sky, spar, tape, tar, tin } from './a-common.ts'

const sea = '#15849c', keel = '#18435b', line = '#efd99c', float = '#ef803e'

function skiff(m: Cut, r: Rand) {
  for (const x of [-1.41, 1.204]) m.box(iron, x, .186, 0, .271, .372, .856)
  // The five stations run from a square transom to the stem.
  const xs = [-2.209, -1.241, .692, 1.633, 2.243]
  const p = (i: number, j: number, s: number): V => {
    const w = [.324, .44, .443, .331, .037][i]!, h = [.871, .945, .961, .883, .751][i]!
    return [xs[i]!, [.347, .463, h - .156, h][j]!, s * w * [1, .987, .654, .078][j]!]
  }
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 3; j++) m.quad([keel, chalk, sea][j]!, p(i, j, s), p(i + 1, j, s), p(i + 1, j + 1, s), p(i, j + 1, s))
      if (s > 0) m.beam(keel, p(i, 3, 1), p(i + 1, 3, 1), .092)
    }
    // Long gouges where it has been dragged over the shingle.
    m.tri('#97845f', [-1.073, .472, .442 * s], [.047, .536, .414 * s], [-.651, .542, .408 * s])
    m.tri(keel, [-.996, .469, .44 * s], [-.432, .47, .44 * s], [-.831, .528, .422 * s])
    m.quad(keel, [-1.8, .363, s * .412], [1.54, .363, s * .337], [1.37, .321, s * .34], [-1.8, .321, s * .391])
  }
  for (const i of [0, 4]) for (let j = 0; j < 3; j++) m.quad(sea, p(i, j, -1), p(i, j, 1), p(i, j + 1, 1), p(i, j + 1, -1))
  // The spare paddle, left in the straps.
  m.beam('#965832', [-1.92, .539, .412], [.844, .681, .389], .062)
  m.quad(float, [.68, .648, .41], [1.184, .552, .406], [1.032, .799, .38], [.697, .731, .41])
  m.quad(float, [1.184, .552, .406], [1.676, .586, .348], [1.578, .818, .335], [1.032, .799, .38])
  for (const u of [-1.15, .466]) tape(m, keel, [u, .447, .445], [u, .718, .42], .112)
  for (const u of [-1.15, .466]) tape(m, keel, [u, .718, .42], [u, .887, .137], .112)
  // The painter has slipped around a bearer.
  const x = 1.44 + r() * .213
  tape(m, line, [2.209, .627, .061], [x, .376, .429], .061)
  tape(m, line, [x, .376, .429], [1.13, .377, .436], .061)
}

function creels(m: Cut, r: Rand) {
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const x = (i - 1) * 1.209, y = j * .607
    m.at([x, y, -.044], (r() - .5) * (j ? .15 : .068), () => {
      m.box((i + j) % 2 ? sea : keel, 0, .295, 0, 1.176, .59, 1.024)
      m.box(tin, 0, .577, 0, 1.204, .089, 1.059)
      for (const s of sides) {
        m.panel(tar, 0, .439, s * .523, .421, .11)
        m.panel(iron, 0, .361, s * .52, 1.169, .046)
      }
    })
  }
  // A pair of silver fish slid tail first through the gap.
  for (const t of sides) m.at([1.197 + t * .201, 1.222, .36], 0, () => {
    m.tri(tin, [0, -.031, .104], [.115, -.113, .24], [0, -.364, .26])
    m.tri(chalk, [0, -.031, .104], [-.115, -.113, .24], [0, -.364, .26])
    m.tri(tin, [0, -.329, .246], [-.143, -.459, .28], [.16, -.438, .28])
  })
  // Coils of the hauling line on the near face.
  for (let i = 0; i < 28; i++) {
    const p = (j: number, k: number): V => {
      const [s, c] = arc(j, 11), rad = .243 + j * .008
      return [-.736 + s * (rad + k), .815 + c * (rad + k) * .969, .602 + .002 * j]
    }
    m.quad(i % 4 ? line : float, p(i, 0), p(i + 1, 0), p(i + 1, .08), p(i, .08))
  }
  m.beam(line, [-.738, 1.232, .314], [-.738, 1.19, .666], .096)
}

function nest(m: Cut, r: Rand) {
  m.surface = tile.outcrop
  m.lathe((j, i) => i === 3 ? '#302619' : j % 3 ? '#674c32' : '#977049',
    [[0, .682, .722], [.6, .919, .963], [1.26, .938, .928], [1.463, .884, .874], [1.176, .622, .619]], 9)
  const stick = ['#947049', '#61472f', '#c5a677', '#75604b']
  for (let i = 0; i < 28; i++) {
    const y = .499 + i * .034, tilt = (r() - .5) * .39
    m.at([0, y, 0], i * 2.41, () => {
      const z = .854 + .052 * y
      const a: V = [-.61, -tilt, z - .111], b: V = [.59, tilt, z - .021]
      const c: V = [.58, tilt + .111, z + .021], d: V = [-.61, .12 - tilt, z - .064]
      m.quad(stick[i % 4]!, a, b, c, d)
      m.quad(i % 2 ? chalk : '#95795a', d, c, [.59, tilt + .122, z - .126], [-.596, .104 - tilt, z - .171])
      m.tri(stick[i % 4]!, b, [.655, tilt + .025, z - .125], c)
      m.tri(stick[i % 4]!, a, d, [-.664, .084 - tilt, z - .181])
    })
  }
  m.surface = tile.enamel
  // A length of marker line woven into the sticks.
  for (const s of sides) {
    tape(m, sea, [-.56, 1.33, s * .905], [.33, 1.007, s * 1.036], .12)
    m.tri(sea, [.33, 1.071, s * 1.046], [.255, 1.029, s * 1.064], [.218, .661, s * 1.073])
  }
}

function spurs(m: Cut, r: Rand) {
  m.surface = tile.outcrop
  for (let i = 0; i < 5; i++) {
    const [s, c] = arc(i, 5), x = s * .563, z = c * .552, h = i === 2 ? 1.733 : 1.062 + r() * .589
    crag(m, r, [[0, .575, .574, x, z], [h - .171, .476, .444, x + .089, z], [h, .372, .34, x + .147, z]], 5, [keel, '#465564', '#717a7a'], i % 2 ? tin : '#7ab0b4')
  }
}

function net(m: Cut, r: Rand) {
  // An angled davit over the gorge. The uphaul has jammed with a bite out of the net.
  const x = -1.67
  m.surface = held
  m.box(iron, x, .307, 0, 1.75, .614, 1.95)
  m.box(sea, x, 1.095, 0, 1.276, .967, 1.281)
  m.box(chalk, x, 1.387, 0, 1.309, .131, 1.312)
  for (const s of sides) {
    m.surface = held
    m.box(iron, x, .224, 2.26 * s, .77, .448, .781)
    spar(m, tin, [x, .41, 2.26 * s], [x, 6.733, 0], .074)
  }
  spar(m, sea, [x, 1.49, 0], [x, 7.88, 0], .355)
  m.beam(black, [-2.881, 6.137, 0], [3.139, 7.125, 0], .319)
  m.beam(edge, [x, 7.69, 0], [2.892, 7.061, 0], .088)
  m.beam(sky, [x, 7.63, 0], [-2.86, 6.127, 0], .106)
  m.beam(sky, [x, 4.712, 0], [.102, 6.588, 0], .173)
  const hole = 5 + 2 * Math.floor(r() * 3)
  const knot = (i: number, j: number): V => {
    const u = i / 14, v = j / 8, sag = Math.sin(PI * u)
    return [-1.354 + 4.37 * u - v * v * .512, 6.397 + .72 * u - v * (2.12 + 1.301 * sag + .421 * u), v * (.587 + sag * .79) + .103 * Math.sin(i * 1.5)]
  }
  for (let i = 0; i <= 14; i++) {
    if (i % 2 === 0 && i < 14) {
      m.beam(edge, knot(i, 0), knot(i + 2, 0), .114)
      if (Math.abs(i + 1 - hole) > 2) m.beam(black, knot(i, 8), knot(i + 2, 8), .193)
    }
    for (let j = 0; j < 8; j++) for (const s of sides) {
      if ((i + j) % 2 || i + s < 0 || i + s > 14 || (j > 3 && Math.abs(i + .5 * s - hole) < 1.85)) continue
      tape(m, s > 0 ? sky : edge, knot(i, j), knot(i + s, j + 1), .114)
    }
  }
  for (const i of [0, 14]) for (let j = 0; j < 8; j += 2) m.beam(black, knot(i, j), knot(i, j + 2), .103)
  for (const i of [2, 12]) {
    const [u, y, z] = knot(i, 8)
    m.post(sky, u, y - .094, z, .149, .317, .13, 6)
  }
  const [u, y, z] = knot(hole - 1, 4)
  tape(m, edge, [u, y, z], [u - .333, y - 1.17, z + .481], .087)
}

export const aviary: SetOfCuts = {
  long: skiff, block: creels, round: nest, wild: spurs, mark: net,
  lamp(m, r) {
    hang(m, r, sea, () => {
      // A diving pterosaur kite, wings swept back.
      for (const s of sides) {
        m.tri(sea, [0, -.58, 0], [s * .344, -.384, 0], [s * .365, .014, 0])
        m.tri(chalk, [0, -.834, 0], [0, -.568, 0], [s * .344, -.384, 0])
      }
      m.tri(line, [-.093, -.651, .015], [.081, -.641, .015], [0, -1.23, .046])
      m.tri(keel, [-.103, -.722, .028], [.103, -.716, .028], [0, .061, 0])
    })
  },
}
