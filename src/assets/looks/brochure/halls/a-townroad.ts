import { BENCHES, HALL_WORK } from '../../../../core/data/halls.ts'
import { Cut, PI, arc, random, type V } from '../ink.ts'
import { K, pipe, streak } from '../keeper.ts'
import { clamp, control, flat, lamp, lit, part, sides, type Room } from './a-common.ts'

const plaster = '#dfd6b4', paint = '#397369', edging = '#264944', seam = '#536264'
const dark = '#16262b', nickel = '#91a09d', oak = '#9b542c', worn = '#c88542', brass = '#d99a3c'
const paper = '#fff1cb', blue = '#2a5369', yarn = '#c05a39'

function wall(m: Cut) {
  m.panel(plaster, 0, 3.17, 0, 4, 3.66)
  m.panel(paint, 0, .675, .003, 4, 1.35)
  m.box(edging, 0, 1.344, .033, 4, .064, .066)
  m.panel(paint, 0, 1.444, .007, 4, .026)
  m.box(K.iron, 0, .108, .036, 4, .216, .072)
  m.box(seam, 0, 4.841, .076, 4, .313, .152)
  m.box(K.lagging, 0, 4.668, .082, 4, .058, .158)
  m.box(seam, 0, 3.877, .042, 4, .054, .082)
  for (const x of [-1.37, .63]) {
    m.box(K.steel, x, 3.877, .051, .075, .146, .102)
    streak(m, x, 3.803, .011, .054, x < 0 ? .24 : .11, '#b9ad8a')
  }
  // The scuffs are in the paint, the cracks in the plaster above it.
  const rand = random(73)
  for (let i = 0; i < 21; i++) {
    const x = rand() * 3.76 - 1.94, y = .215 + .91 * rand() ** 3
    m.tri(i % 3 ? '#608578' : '#a19b7a', [x, y, .009], [x + .048, y + .057, .009], [x + .13, y + .019, .009])
  }
  m.tri('#9e9b83', [-.82, 4.64, .005], [-.612, 4.24, .005], [-.651, 4.22, .005])
  m.tri('#b4ac8d', [-.612, 4.24, .005], [-.651, 4.22, .005], [-.855, 4.01, .005])
}

// Green enamel outside, white underneath. The middle globe has gone
// grey at one end, and only occasionally manages to strike.
const shades = [-8.2, -4.4, -.6, 3.2, 7]
function pendant(m: Cut, z: number, weak: boolean) {
  m.at([0, 3.086, z], 0, () => {
    m.box(dark, 0, 1.123, 0, .039, 1.485, .039)
    m.post(edging, 0, 1.742, 0, .082, .138, .179)
    m.post(K.iron, 0, .37, 0, .116, .224)
    m.lathe((_, j) => [plaster, dark, paint, edging][j]!,
      [[.187, .108, .108], [-.021, .523, .523], [.024, .529, .529], [.183, .237, .237], [.314, .146, .146]], 12, false)
    lit(m, () => m.lathe((i, j) => weak ? (j === 0 || i % 4 ? '#667470' : '#a5bcb0') : j ? '#fff9dc' : '#d3e9d4',
      [[-.136, .138, .138], [-.067, .222, .222], [.107, .229, .229]], 10))
  })
}

function counter(m: Cut) {
  m.at([0, 0, -11], 0, () => {
    m.box(edging, 0, .495, 0, 2.918, .99, 1.024)
    m.box(dark, 0, .076, 0, 2.977, .152, 1.062)
    for (let i = -7; i <= 7; i++) m.box(i % 4 ? paint : '#447669', .19 * i, .561, 0, .181, .819, 1.036)
    m.box(oak, 0, 1.007, 0, 3, .109, 1.1)
    m.box(worn, 0, 1.055, 0, 2.998, .029, 1.1)
    // A serving hatch through a freestanding counter. You can see
    // under the shutter from either side.
    for (const s of sides) {
      m.box(edging, s * 1.378, 1.838, -.12, .214, 1.583, .28)
      m.box(nickel, s * 1.263, 1.811, -.118, .054, 1.522, .12)
      m.box(K.iron, s * 1.371, 1.129, -.111, .244, .131, .314)
      m.box(K.ochre, s * 1.25, 1.842, -.043, .067, .092, .078)
    }
    m.box(edging, 0, 2.634, -.12, 2.99, .294, .431)
    for (let i = 0; i < 9; i++) m.box(i % 3 ? '#85918b' : '#929e98', 0, 2.449 - i * .078, -.114, 2.494, .074, .055)
    m.box(K.iron, 0, 1.782, -.108, 2.566, .082, .128)
    for (const s of sides) m.box(brass, s * .129, 1.732, -.109, .036, .12, .033)
    pipe(m, brass, -.143, .143, 1.674, -.109, .024)
    m.box(seam, -.73, 1.082, .232, .67, .025, .423)
    flat(m, dark, -.73, 1.097, .232, .557, .319)
    m.at([.87, 1.081, .213], .232, () => {
      m.box(paper, 0, 0, 0, .346, .021, .418)
      m.box(K.rust, -.142, .014, 0, .056, .022, .419)
      m.beam(K.ochre, [-.063, .022, -.162], [.109, .022, .086], .022)
    })
  })
}

function seat(m: Cut) {
  const l = BENCHES.d
  flat(m, '#414948', 0, .009, -.038, 2.54, .738)
  for (const s of sides) {
    const x = s * 1.034
    for (const t of sides) {
      m.beam(K.iron, [x, .046, t * .346], [x, .477, t * .22], .092)
      m.box(dark, x, .037, t * .346, .198, .074, .153)
    }
    m.box(edging, x, .448, 0, .136, .092, .829)
    m.beam(edging, [x, .412, -.29], [x, 1.072, -.409], .081)
    m.beam(seam, [x, .26, -.293], [x, .46, .086], .063)
    m.box(K.steel, x, 1.071, -.411, .091, .039, .089)
  }
  m.box(edging, 0, .299, -.306, 2.17, .087, .084)
  for (let i = 0; i < 5; i++) {
    const z = -.241 + .152 * i
    m.box(i % 3 ? oak : '#ab6232', 0, .525, z, l, .074, .132)
    flat(m, worn, 0, .564, z + .047, l, .033)
  }
  m.box(worn, 0, .537, .438, l, .037, .012)
  for (let j = 0; j < 2; j++) m.at([0, .809 + .166 * j, -.287 - .03 * j], 0, () => {
    m.box(oak, 0, 0, 0, l, .14, .057)
    m.panel(worn, 0, .056, .03, l, .028)
    for (const s of sides) m.box(nickel, 1.036 * s, 0, .031, .044, .04, .011)
  }, 1, 0, -.178)
}

function lunch(m: Cut) {
  m.box(blue, 0, .083, 0, .512, .166, .305)
  m.box(K.bright, 0, .168, 0, .531, .033, .321)
  flat(m, dark, 0, .186, 0, .465, .264)
  m.box(brass, 0, .129, .16, .132, .047, .033)
  m.at([0, .163, -.148], 0, () => {
    m.box(blue, 0, .155, 0, .524, .329, .061)
    m.panel(nickel, 0, .155, .032, .486, .29)
    m.panel('#608089', 0, .155, .035, .432, .232)
    for (const s of sides) m.box(K.steel, s * .091, .348, 0, .032, .106, .03)
    m.box(dark, 0, .4, 0, .222, .041, .043)
  }, 1, 0, -.263)
  // Bread, the paper enfolding it and a tangerine.
  for (let i = 0; i < 3; i++) m.box(i === 1 ? '#86432a' : K.bone, -.107, .201 + .032 * i, 0, .207, .029, .185)
  m.quad(paper, [-.222, .187, .119], [-.019, .187, .119], [-.087, .301, .042], [-.23, .319, .129])
  m.lathe('#ec862f', [[.186, .063, .063, .134], [.263, .097, .099, .134], [.351, .051, .053, .134]], 8)
  m.post(K.moss, .134, .36, 0, .017, .03)
}

function cap(m: Cut) {
  m.lathe((_, j) => [dark, '#34526a', blue, '#46647a'][j]!,
    [[0, .157, .164], [.058, .169, .174], [.087, .172, .19], [.142, .176, .192, -.019, .01], [.196, .064, .074, -.028]], 9)
  m.post(brass, -.028, .202, 0, .027, .021)
  m.disc(dark, 0, .016, .153, .157, .137, 9)
  m.panel(K.ochre, 0, .119, .197, .062, .064)
  for (const s of sides) m.beam(K.bone, [0, .103, .199], [s * .083, .137, .178], .011)
}

// Crayon rubbed down to the paper, the corner creased over the edge.
function drawing(m: Cut) {
  flat(m, paper, 0, .007, .174, .42, .486)
  m.quad(paper, [-.21, .007, .416], [.21, .007, .416], [.207, -.083, .458], [-.226, -.114, .47])
  m.disc('#eca233', -.133, .011, .024, .043, .039, 9)
  for (let i = 0; i < 8; i++) {
    const [s, c] = arc(i, 8)
    m.tri('#eca233', [-.14 + s * .05, .012, .024 + c * .05], [-.128 + s * .05, .012, .024 + c * .05], [-.134 + s * .083, .012, .024 + c * .083])
  }
  flat(m, '#e39942', .051, .012, .248, .166, .162)
  m.tri('#b23e29', [-.062, .013, .17], [.05, .013, .068], [.168, .013, .177])
  flat(m, blue, .034, .014, .281, .044, .103)
  flat(m, '#639999', .098, .014, .219, .041, .045)
  flat(m, oak, -.112, .014, .269, .021, .144)
  m.disc('#469063', -.112, .016, .196, .066, .083, 7, .23)
  for (let i = 0; i < 21; i++) {
    const x = .018 * i - .189
    m.tri(paint, [x, .017, .36], [x + .021, .017, .38], [x + .013, .017, .302 + .024 * Math.sin(i * 5)])
  }
}

function knitting(m: Cut) {
  const fold: [number, number, number][] = [[-.074, .054, -.166], [0, .081, .07], [.137, .016, .206], [.194, .018, .435], [.193, -.119, .467], [.219, -.259, .491], [.204, -.278, .493], [.202, -.317, .49], [.199, -.341, .493], [.184, -.405, .482]]
  for (let i = 1; i < fold.length; i++) {
    const edge = (j: number, s: number): V => {
      const [x, y, z] = fold[j]!
      return [x + .131 * s, y + .013 * s, z + .018 * s]
    }
    m.quad(i === 6 || i === 8 ? K.bone : yarn, edge(i - 1, -1), edge(i, -1), edge(i, 1), edge(i - 1, 1))
  }
  for (let i = 0; i < 10; i++) m.box(yarn, .07 + i * .026, -.442, .48, .011, .088, .016)
  for (const s of sides) {
    m.beam(K.bright, [-.08 + s * .25, .274, -.198], [-.08 - s * .159, .029, -.129], .015)
    m.post(brass, -.08 + s * .25, .274, -.198, .027, .044)
  }
  m.lathe(yarn, [[.006, .071, .076, -.4, .119], [.115, .131, .131, -.4, .119], [.216, .083, .091, -.4, .119]], 9)
  for (let i = 0; i < 4; i++) m.beam('#e18456', [-.492, .062 + .024 * i, .209], [-.351, .127 + .024 * i, .227], .011)
  m.beam(yarn, [-.334, .015, .149], [-.161, .014, .177], .016)
  m.beam(yarn, [-.163, .014, .177], [-.118, .06, -.127], .016)
}

function shell(m: Cut) {
  flat(m, '#3c4745', 0, 0, 0, 14, 26)
  const rand = random(314)
  for (let i = 0; i < 20; i++) for (let j = 0; j < 38; j++) {
    const x = (i - 9.5) * .7, z = (j - 18.5) * 26 / 38
    const rim = i === 1 || i === 18 || j === 1 || j === 36
    const rubbed = Math.abs(x) < 1.41 && rand() > .38
    const col = rim ? '#375c54' : (i + j) % 2 ? (rubbed ? '#9aa39a' : '#788887') : (rubbed ? '#c4c4ad' : '#aab1a1')
    flat(m, col, x, .003, z, .685, .669)
    if (rand() < .22) {
      m.tri('#5d6b66', [x - .34, .005, z - .334], [x - .34 + rand() * .167, .005, z - .334], [x - .34, .005, z - .244])
    }
    if (rubbed && rand() < .51) for (let k = 0; k < 3; k++) {
      const a = x + k * .061, b = z + .177 * rand()
      m.tri('#69746d', [a - .19, .006, b - .193], [a, .006, b], [a + .039, .006, b + .012])
    }
  }
  flat(m, '#6a7875', 0, 5, 0, 14, 26)
  m.box(K.iron, 0, 4.888, 0, .077, .138, 20)
  for (const z of shades) {
    m.box('#516461', 0, 4.852, z, 7.96, .296, .249)
    pendant(m, z, z === -.6)
  }
  for (const s of sides) m.box(seam, s * 3.879, 4.813, 0, .237, .368, 20)
  counter(m)
  BENCHES.xs.forEach(x => BENCHES.zs.forEach((z, i) => {
    const s = Math.sign(x)
    m.at([x, 0, z], -s * PI / 2, () => {
      seat(m)
      for (let j = 0; j < 12; j++) {
        const u = rand() * 2.29 - 1.21, v = Math.floor(rand() * 5) * .152 - .281
        m.tri(j % 3 ? '#b56b38' : '#714627', [u, .565, v], [u + .197, .565, v + .031], [u, .565, v + .038])
      }
      if (i === 0 && s > 0) m.at([-.724, .565, .107], -.18, () => lunch(m))
      if (i === 0 && s < 0) m.at([.752, .565, .077], .531, () => cap(m))
      if (i === 1 && s < 0) m.at([-.276, .565, .022], 0, () => drawing(m))
      if (i === 2 && s > 0) m.at([.207, .565, 0], 0, () => knitting(m))
      if (i === 3 && s < 0) m.at([-.891, .565, .186], 0, () => {
        m.lathe((_, j) => [K.iron, '#967334', nickel, dark, K.bright][j]!,
          [[0, .106, .106], [.048, .113, .113], [.369, .113, .113], [.418, .074, .074], [.446, .066, .066], [.539, .092, .092]], 10)
        for (const y of [.089, .324]) m.post(oak, 0, y, 0, .116, .026, .116, 10)
      })
    })
  }))
}
