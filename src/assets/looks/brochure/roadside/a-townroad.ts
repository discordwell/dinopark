import { arc, type Cut, PI, tile, type V } from '../ink.ts'
import { black, chalk, crag, edge, hang, held, iron, type Rand, type SetOfCuts, sides, sky, tape, tar, tin, wheel } from './a-common.ts'

const bus = '#b24036', bill = '#ffce68', paint = '#31768b', gum = '#eee1b8'

function stop(m: Cut, r: Rand) {
  for (const x of [-1.884, 0, 1.884]) {
    m.box(iron, x, .235, 0, .217, .47, .704)
    m.box(iron, x, .65, -.284, .103, .664, .113)
  }
  m.box(bus, 0, .493, .034, 4.393, .159, .689)
  for (const y of [.691, .911]) m.box(bus, 0, y, -.271, 4.382, .176, .107)
  m.box(chalk, 0, .969, -.271, 4.416, .052, .128)
  for (const x of [-1.11, 1.11]) {
    m.box(tin, x, .683, -.123, .067, .329, .097)
    m.box(iron, x, .824, .057, .1, .08, .502)
  }
  // A polished patch on the seat and the rail where people have sat to wait.
  m.tri('#db8e5b', [-2.1, .815, -.21], [-1.488, .826, -.21], [-1.641, .893, -.212])
  m.tri('#865439', [-1.987, .562, .384], [-.63, .564, .384], [-1.283, .481, .386])
  m.tri(gum, [-1.922, .579, .325], [-.948, .579, .301], [-1.427, .579, .202])
  // The shelter's striped valance concertinaed across half the seats.
  const start = -.367 + r() * .292
  for (let i = 0; i < 6; i++) {
    const x = start + i * .364, col = i % 2 ? gum : paint
    const a: V = [x, .959 - i * .043, -.197], b: V = [x + .364, .916 - i * .043, -.197]
    const c: V = [x + .421, .772 - i * .029, .386], d: V = [x + .057, .801 - i * .029, .386]
    m.quad(col, d, c, b, a)
    m.quad(col, d, [x + .113, .431, .437], [x + .466, .361 + r() * .134, .437], c)
  }
  m.beam(tin, [start, .919, -.203], [start + 2.227, .684, -.182], .062)
}

function pram(m: Cut, r: Rand) {
  // Two bags of shopping and an abandoned perambulator with the hood up.
  for (const x of [-1.41, -.516]) {
    const h = .864 + r() * .244
    m.at([x, 0, 0], (r() - .5) * .148, () => {
      m.box(x < -1 ? paint : bill, 0, h / 2, 0, .839, h, 1.062)
      m.box(tar, 0, h, 0, .696, .033, .914)
      for (const s of sides) {
        tape(m, gum, [-.262, h - .08, s * .538], [0, h + .204, s * .398], .068)
        tape(m, gum, [0, h + .204, s * .398], [.252, h - .08, s * .538], .068)
        m.panel(bus, 0, .571, s * .539, .834, .136)
      }
    })
  }
  for (const s of sides) {
    for (const x of [.341, 1.511]) wheel(m, x, s * .611, .333, chalk)
    tape(m, tin, [.273, .337, s * .557], [1.465, .793, s * .54], .08)
    tape(m, iron, [1.583, .344, s * .567], [-.166, 1.073, s * .571], .085)
    const side = (i: number): V => {
      const [x, y] = arc(i - 1, 16)
      return [1.221 + .571 * x, .761 + .579 * y, s * .491]
    }
    for (let i = 0; i < 5; i++) {
      m.tri(i % 2 ? bus : '#8f2b2a', [1.219, .771, s * .491], side(i), side(i + 1))
      if (s > 0) {
        const a = side(i), b = side(i + 1)
        m.quad(i === 0 ? chalk : bus, a, b, [b[0], b[1], -.491], [a[0], a[1], -.491])
      }
    }
  }
  m.box(tar, .918, .53, 0, 1.508, .314, 1.033)
  m.box(bus, .917, .724, 0, 1.765, .24, 1.139)
  m.box(chalk, .917, .845, 0, 1.791, .059, 1.169)
  m.box(iron, -.135, 1.073, 0, .073, .095, 1.209)
}

function bills(m: Cut, r: Rand) {
  // Curved strips of pasted paper, with islands of the older edition showing through.
  m.lathe((_, i) => [iron, paint, iron, bus][i]!, [[0, 1.066, 1.066], [.346, .912, .912], [1.426, .912, .912], [1.508, 1.092, 1.092], [1.716, .672, .672]], 12)
  for (let i = 0; i < 12; i++) {
    const a = .376 + r() * .27, b = 1.172 + r() * .236
    const p = (j: number, y: number, d = .922): V => {
      const [s, c] = arc(j, 12)
      return [s * d, y, c * d]
    }
    m.quad(i % 3 === 1 ? bill : gum, p(i, a), p(i + 1, a - .037), p(i + 1, b - .161), p(i, b))
    m.tri(i % 3 ? paint : bus, p(i, a + .151, .934), p(i + 1, a + .083, .934), p(i + .33, b - .145, .937))
    if (i % 3 === 0) {
      m.tri(gum, p(i, b), p(i + 1, b - .161), p(i + .721, b - .48, 1.119))
      m.tri(tar, p(i, b), p(i, b - .41, .942), p(i + 1, b - .161))
    }
  }
  m.disc(bill, 0, 1.723, 0, .664, .664, 12)
}

function pear(m: Cut, r: Rand) {
  // An escaped hedge of prickly pear by the last gardens on the shore.
  crag(m, r, [[0, 1.071, .981], [.633, 1.06, 1.013], [1.039, .791, .765]], 8, ['#315248', '#436838', '#608041'], '#547333')
  for (let i = 0; i < 8; i++) {
    const [s, c] = arc(i, 8), h = 1.261 + r() * .212
    m.at([s * .784, h, c * .79], i * PI / 4, () => {
      const p = (k: number): V => {
        const [u, v] = arc(k, 7)
        return [u * .335, v * .45 - .297, 0]
      }
      for (let j = 0; j < 7; j++) m.tri(j % 3 ? '#649044' : '#446339', p(j), p(j + 1), [0, -.256, .135])
      if (i % 2 === 0) m.tri(bus, [-.137, .107, 0], [.122, .051, .046], [.01, .261, 0])
      for (const t of sides) {
        m.tri('#9cb749', [-.235 * t, -.137, .04], [-.184 * t, -.532, .052], [.019, -.278, .165])
        m.tri('#729338', [-.244 * t, -.297, 0], [-.22 * t, -.518, .023], [.244 * t, -.767, .173])
      }
    }, 1, (r() - .5) * .946)
  }
}

function hoarding(m: Cut, r: Rand) {
  for (const s of sides) {
    const x = s * 2.086
    m.surface = held
    m.box(iron, x, .327, 0, 1.146, .654, 1.18)
    m.box(paint, x, 1.721, 0, .416, 2.558, .409)
    m.box(bus, x, 1.287, 0, .438, .54, .426)
    m.box(iron, x, .223, -2.398, .698, .446, .826)
    m.beam(tin, [x, .368, -2.366], [x, 2.974, -.04], .143)
    m.beam(iron, [x, .632, .126 * s], [-x, 2.874, .126 * s], .155)
    m.surface = tile.wicket
    m.box(sky, x, 5.084, 0, .419, 4.186, .411)
  }
  for (const y of [3.434, 5.11, 7.097]) m.box(black, 0, y, .166, 6.553, .186, .314)
  for (const s of sides) m.beam(edge, [s * 3.085, 3.449, .086], [s * .316, 7.084, .093], .137)
  // The back is open. Deep steel knees carry the board above the maintenance walk.
  for (const s of sides) {
    const x = 2.086 * s
    m.beam(black, [x, 3.358, -1.383], [x, 6.789, -.063], .207)
    m.beam(sky, [x, 3.38, -1.27], [x, 4.856, .08], .131)
    m.box(sky, x, 3.253, -.59, .286, .351, 2.031)
  }
  m.box(edge, 0, 3.424, -.794, 5.424, .151, 1.467)
  // The last strip is off at one end. Part of the old sky is still pasted across it.
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * .798
    const loss = i === 0 ? 1.481 + r() * .893 : i === 1 ? .753 : i === 7 ? .259 : 0
    m.box(i % 2 ? sky : '#1f2a2c', x, 5.316 - loss / 2, .379, .789, 3.828 - loss, .17)
  }
  m.quad('#374040', [-3.17, 3.441, .479], [3.113, 3.441, .479], [3.113, 6.881, .479], [-1.467, 6.381, .479])
  // A sun disc and the park's painted long-neck, head raised above the frame.
  m.at([.805, 5.418, .504], 0, () => m.disc('#494332', 0, 0, 0, 1.372, 1.372, 15), 1, 0, PI / 2)
  const silhouette = (points: [number, number][]) => {
    const p = ([x, y]: [number, number]): V => [x, y, .541]
    for (let j = 2; j < points.length; j++) m.tri(black, p(points[0]!), p(points[j - 1]!), p(points[j]!))
  }
  silhouette([[-.368, 4.351], [-2.967, 5.067], [-1.423, 4.898], [-.941, 5.28], [-.177, 5.439], [.582, 5.24], [1.038, 4.677], [.446, 4.186], [-.886, 4.192]])
  silhouette([[.77, 4.506], [.312, 5.152], [1.188, 6.318], [1.502, 7.337], [1.949, 7.342], [1.674, 6.071], [1.329, 5.257]])
  silhouette([[1.437, 7.187], [1.518, 7.61], [1.945, 7.733], [2.428, 7.572], [2.588, 7.204], [2.287, 7.11], [1.898, 7.181]])
  m.panel('#494332', 1.903, 7.512, .554, .112, .086)
  for (const x of [-.841, -.438, .435, .872]) tape(m, black, [x, 4.494, .537], [x + (x < 0 ? -.146 : .121), 3.516, .538], .244)
  m.tri(edge, [-1.622, 6.287, .498], [-2.374, 4.779, .498], [-2.881, 5.234, 1.104])
  m.tri(sky, [-1.622, 6.287, .498], [-2.881, 5.234, 1.104], [-1.916, 5.092, 1.267])
  m.box(sky, 0, 3.319, .657, 6.641, .142, 1.02)
  for (const x of [-2.934, -.99, .99, 2.934]) m.beam(black, [x, 3.362, .967], [x, 3.996, .322], .111)
}

export const townroad: SetOfCuts = {
  long: stop, block: pram, round: bills, wild: pear, mark: hoarding,
  lamp(m, r) {
    hang(m, r, bus, () => {
      m.box(iron, 0, -.126, 0, .066, .307, .076)
      m.box(bus, 0, -.641, 0, .674, .926, .216)
      for (const s of sides) {
        m.box(chalk, 0, -.491, s * .117, .56, .394, .023)
        m.panel(paint, 0, -.495, s * .136, .49, .32)
        m.box(tar, .214 * s, -1.107, 0, .124, .194, .182)
        m.panel(bill, .205 * s, -.883, .116, .097, .106)
      }
      m.panel(chalk, 0, -.764, .124, .671, .078)
    })
  },
}
