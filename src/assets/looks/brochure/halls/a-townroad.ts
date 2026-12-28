import { BENCHES, COUNTER, HALL_WORK } from '../../../../core/data/halls.ts'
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
// grey at one end and cuts out a few times a minute.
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
  m.at([COUNTER.x, 0, COUNTER.z], 0, () => {
    m.box(edging, 0, .495, 0, 2.918, .99, 1.024)
    m.box(dark, 0, .076, 0, 2.977, .152, 1.062)
    for (let i = -7; i <= 7; i++) m.box(i % 4 ? paint : '#447669', .19 * i, .561, 0, .181, .819, 1.036)
    m.box(oak, 0, 1.007, 0, 3, .109, 1.1)
    m.box(worn, 0, 1.055, 0, 2.998, .029, 1.1)
    // A serving hatch through a freestanding counter. You can see
    // under the shutter from either side.
    for (const s of sides) {
      m.box(edging, s * 1.328, 1.838, -.322, .127, 1.583, .159)
      m.box(nickel, s * 1.263, 1.811, -.321, .054, 1.522, .12)
      m.box(K.iron, s * 1.33, 1.13, -.321, .188, .128, .212)
      m.box(K.ochre, s * 1.25, 1.842, -.243, .067, .092, .078)
    }
    m.box(edging, 0, 2.634, -.32, 2.99, .294, .431)
    for (let i = 0; i < 9; i++) m.box(i % 3 ? '#85918b' : '#929e98', 0, 2.449 - i * .078, -.314, 2.494, .074, .055)
    m.box(K.iron, 0, 1.782, -.308, 2.566, .082, .128)
    for (const s of sides) m.box(brass, s * .129, 1.732, -.309, .036, .12, .033)
    pipe(m, brass, -.143, .143, 1.674, -.309, .024)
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
  m.quad('#505956', [-1.23, .009, .291], [1.23, .009, .291], [1.496, .009, -.644], [-1.526, .009, -.674])
  flat(m, '#383f40', 0, .011, -.071, 2.33, .572)
  for (const s of sides) {
    const x = s * 1.034
    for (const t of sides) {
      m.beam(K.iron, [x, .046, t * .346], [x, .477, t * .22], .092)
      m.box(dark, x, .037, t * .346, .198, .074, .153)
      m.quad('#313c3e', [x - .094, .013, t * .346], [x + .094, .013, t * .346],
        [x + s * .164 + .094, .013, t * .346 - .409], [x + s * .164 - .094, .013, t * .346 - .409])
    }
    m.box(edging, x, .448, -.025, .136, .092, .788)
    m.beam(edging, [x, .412, -.29], [x, 1.072, -.409], .081)
    m.beam(seam, [x, .26, -.293], [x, .46, .086], .063)
    m.box(K.steel, x, 1.071, -.403, .091, .039, .089)
  }
  m.box(edging, 0, .299, -.306, 2.17, .087, .084)
  for (let i = 0; i < 5; i++) {
    const z = -.241 + .142 * i
    m.box(i % 3 ? oak : '#ab6232', 0, .525, z, l, .074, .128)
    flat(m, worn, 0, .564, z + .047, l, .033)
  }
  m.box(worn, 0, .537, .392, l, .037, .012)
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
  flat(m, paper, 0, .007, .161, .42, .481)
  m.quad(paper, [-.21, .007, .4015], [.21, .007, .4015], [.207, -.093, .417], [-.226, -.124, .444])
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
  const fold: [number, number, number][] = [[-.074, .054, -.166], [0, .081, .07], [.137, .016, .206], [.194, .018, .411],
    [.193, -.119, .426], [.219, -.259, .431], [.204, -.278, .429], [.202, -.317, .428], [.199, -.341, .427], [.184, -.405, .418]]
  for (let i = 1; i < fold.length; i++) {
    const edge = (j: number, s: number): V => {
      const [x, y, z] = fold[j]!
      return [x + .131 * s, y + .013 * s, z + .018 * s]
    }
    m.quad(i === 6 || i === 8 ? K.bone : yarn, edge(i - 1, -1), edge(i, -1), edge(i, 1), edge(i - 1, 1))
  }
  for (let i = 0; i < 10; i++) m.box(yarn, .07 + i * .026, -.442, .418, .011, .088, .016)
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
        const u = rand() * 2.29 - 1.21, v = Math.floor(rand() * 5) * .142 - .281
        m.tri(j % 3 ? '#b56b38' : '#714627', [u, .565, v], [u + .197, .565, v + .031], [u, .565, v + .038])
      }
      if (i === 0 && s < 0) m.at([.497, .565, .065], 1.219, () => lunch(m))
      if (i === 0 && s > 0) m.at([.014, .565, .093], -.681, () => cap(m))
      if (i === 1 && s < 0) m.at([-.276, .565, 0], 0, () => drawing(m))
      if (i === 2 && s > 0) m.at([.207, .565, 0], 0, () => knitting(m))
      if (i === 3 && s < 0) m.at([-.891, .565, .186], 0, () => {
        m.lathe((_, j) => [K.iron, '#967334', nickel, dark, K.bright][j]!,
          [[0, .106, .106], [.048, .113, .113], [.369, .113, .113], [.418, .074, .074], [.446, .066, .066], [.539, .092, .092]], 10)
        for (const y of [.089, .324]) m.post(oak, 0, y, 0, .116, .026, .116, 10)
      })
    })
  }))
}

function hooks(m: Cut) {
  m.box(oak, 0, 1.953, .102, 3.392, .171, .199)
  m.box(edging, 0, .087, .259, 3.381, .174, .511)
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * .664
    m.beam(nickel, [x, 1.928, .189], [x, 1.961, .391], .044)
    m.box(K.ochre, x, 1.988, .396, .062, .115, .071)
    if (i === 2) continue
    const coat = ['#b98b37', '#42566a', '', '#607e6c', '#74412d'][i]!, h = [.677, 1.016, 0, .802, .924][i]!
    const lean = i % 2 ? -.051 : .039
    m.at([x, 0, .317], 0, () => {
      m.lathe((k, j) => k === 7 && j < 2 ? dark : coat,
        [[h, .257, .147, lean], [h + .31, .196, .137, -.019], [1.719, .236, .137, .01], [1.843, .219, .133], [1.986, .068, .071]], 8)
      for (const s of sides) {
        m.beam(coat, [s * .182, 1.818, .004], [s * .253, 1.478, .106], .124)
        m.beam(coat, [s * .253, 1.489, .106], [lean + s * .121, 1.134 + s * lean, .169], .117)
        m.tri(i === 0 ? worn : seam, [s * .152, 1.929, .108], [s * .051, 1.99, .073], [0, 1.594, .158])
      }
      for (let k = 0; k < 4; k++) m.panel(i === 1 ? brass : dark, .016, 1.566 - k * .108, .151, .03, .035)
      if (i === 0 || i === 3) m.box(i === 0 ? K.bone : nickel, -.017, 1.114, .01, .431, .057, .278)
      if (i === 1) {
        m.panel(blue, -.092, 1.534, .143, .123, .134)
        m.panel(K.bone, -.094, 1.613, .146, .093, .051)
      }
      if (i === 4) m.beam(oak, [.037, 1.827, .105], [.158, 1.149, .192], .093, .032)
    })
  }
  for (let i = 0; i < 5; i++) {
    if (i === 1) continue
    for (const s of sides) m.at([(i - 2) * .664 + s * .132, .177, .221], s * .17 + (i === 2 ? -.23 : .064), () => {
      const h = [.392, 0, .328, .447, .273][i]!
      m.lathe((_, j) => j === 0 ? '#111b20' : j === 4 ? (i % 2 ? K.rust : K.ochre) : i === 2 ? '#495643' : K.iron,
        [[0, .112, .235, 0, .103], [.044, .116, .239, 0, .103], [.117, .107, .218, 0, .094], [.163, .092, .12], [h - .032, .107, .119], [h, .114, .124]], 7)
      m.disc('#0f191a', 0, h + .002, 0, .089, .096, 7)
    })
  }
}

function clock(m: Cut) {
  m.box(edging, 0, 1.361, .202, .736, 1.366, .396)
  m.box('#4a8578', 0, 1.486, .381, .653, 1.044, .189)
  m.at([0, 1.68, .48], 0, () => {
    m.post(dark, 0, 0, 0, .296, .074, .296, 24)
    m.disc(brass, 0, .039, 0, .275, .275, 24)
    m.disc(paper, 0, .041, 0, .255, .255, 24)
    for (let i = 0; i < 12; i++) m.at([0, .044, 0], PI * i / 6, () => flat(m, dark, 0, 0, .211, i % 3 ? .012 : .031, .054))
    for (const [angle, length] of [[.86, .132], [3.67, .206]] as const) m.at([0, .046, 0], angle, () =>
      m.tri(dark, [-.023, 0, .042], [.023, 0, .042], [0, 0, -length]))
    m.disc(oak, 0, .049, 0, .031, .031, 8)
  }, 1, 0, PI / 2)
  m.box(dark, 0, 1.088, .477, .48, .174, .198)
  m.box(nickel, 0, 1.16, .496, .514, .047, .2)
  flat(m, dark, 0, 1.185, .515, .313, .057)
  m.box(paper, .017, 1.266, .516, .205, .164, .013)
  m.panel(yarn, .017, 1.317, .524, .203, .03)
  m.box(brass, 0, 1.059, .569, .326, .06, .057)
  // Opposite feed arrows. One card has stopped halfway through the punch.
  for (const s of sides) {
    const x = s * .807
    m.box(K.iron, x, 1.429, .139, .729, 1.403, .277)
    m.panel(s < 0 ? paint : '#9f6931', x, 2.014, .282, .65, .189)
    m.panel(K.bone, x, 2.014 + s * .023, .29, .049, .102)
    m.tri(K.bone, [x - .084, 2.014, .29], [x + .084, 2.014, .29], [x, 2.014 - s * .079, .29])
    for (let j = 0; j < 10; j++) {
      const y = .79 + .11 * j
      m.box(seam, x, y, .291, .691, .046, .062)
      for (let i = -1; i <= 1; i++) {
        const u = x + .22 * i, full = s < 0 ? j !== 5 || i !== 1 : j === 1 && i === 0 || j === 7 && i === -1
        m.panel(dark, u, y + .057, .282, .198, .068)
        if (full) {
          m.panel(i ? paper : '#e1c487', u, y + .051, .308, .174, .09)
          m.panel(i ? oak : paint, u - .051, y + .064, .312, .032, .027)
        }
      }
    }
    for (const t of sides) m.box(nickel, x + t * .34, 1.318, .283, .028, 1.153, .093)
  }
}

function lockers(m: Cut) {
  m.box(K.iron, 0, .103, .228, 2.88, .206, .455)
  m.box(seam, 0, 1.148, .134, 2.993, 1.911, .263)
  m.box(nickel, 0, 2.111, .222, 2.998, .086, .444)
  for (let i = 0; i < 5; i++) m.at([(i - 2) * .591, 0, 0], 0, () => {
    m.box('#768384', 0, 1.157, .297, .589, 1.891, .249)
    if (i === 3) {
      m.panel(dark, 0, 1.168, .424, .524, 1.832)
      for (const y of [.259, 1.713]) m.box(nickel, 0, y, .452, .527, .046, .087)
      m.box(K.bone, .031, 1.815, .452, .354, .131, .078)
      m.beam(worn, [-.198, 1.413, .458], [0, 1.55, .448], .038)
      m.beam(worn, [.198, 1.413, .458], [0, 1.55, .448], .038)
      m.box(worn, 0, 1.413, .458, .417, .038, .033)
      m.box(nickel, 0, 1.626, .451, .019, .166, .024)
      // The silver has worn away at the bottom of the little mirror.
      m.at([-.279, 1.152, .448], -2.54, () => {
        m.box('#818f90', .274, 0, 0, .548, 1.868, .046)
        m.box(K.iron, .262, .397, -.028, .405, .663, .039)
        m.panel('#aed2cf', .262, .397, -.051, .359, .613)
        m.panel('#558983', .262, .213, -.055, .358, .242)
        m.tri('#ecf1dc', [.087, .298, -.058], [.265, .696, -.058], [.37, .696, -.058])
        for (let k = 0; k < 6; k++) streak(m, .125 + k * .051, .137 + .027 * Math.sin(k * 4), -.061, .035, .039, seam)
        m.box(dark, .49, -.023, .033, .044, .209, .046)
      })
      return
    }
    m.box(i % 2 ? '#98a3a1' : '#899799', 0, 1.152, .437, .553, 1.866, .029)
    for (const y of [.423, 1.822]) for (let k = -1; k <= 1; k++) {
      m.panel(dark, 0, y + .063 * k, .454, .309, .037)
      m.box('#aeb6ad', 0, y + .063 * k + .019, .465, .329, .02, .036)
    }
    m.panel(seam, 0, 1.564, .46, .225, .113)
    m.panel(i === 2 ? '#746a4f' : K.bone, 0, 1.564, .464, .179, .076)
    m.box(K.iron, .178, 1.127, .498, .054, .21, .095)
    m.box(nickel, .178, 1.149, .546, .03, .14, .018)
    for (const y of [.767, 1.568]) m.box(seam, -.274, y, .46, .035, .161, .034)
  })
}

function tea(m: Cut) {
  m.box(edging, 0, .811, .452, 2.191, .134, .887)
  m.box('#c4b390', 0, .887, .452, 2.197, .047, .892)
  for (const s of sides) for (const z of [.112, .798]) m.box(K.iron, s * .997, .394, z, .083, .788, .083)
  m.at([-.511, .912, .394], 0, () => {
    m.lathe((i, j) => [K.iron, dark, nickel, i % 3 ? '#798e91' : K.bright, K.iron, K.steel, K.bright][j]!,
      [[0, .288, .288], [.179, .281, .281], [.25, .24, .24], [.29, .312, .312], [.836, .312, .312], [.87, .331, .331], [.917, .303, .303], [.989, .118, .118]], 12)
    m.post(dark, 0, 1.024, 0, .053, .103, .084)
    for (const s of sides) {
      m.box(K.iron, s * .377, .732, 0, .182, .074, .058)
      m.box(dark, s * .46, .681, 0, .061, .148, .097)
    }
    m.box(brass, 0, .354, .369, .075, .076, .176)
    m.post(brass, 0, .367, .433, .038, .195)
    pipe(m, dark, -.092, .092, .472, .433, .024)
    m.box(K.iron, -.154, .582, .279, .08, .415, .066)
    m.panel(K.bone, -.154, .581, .316, .031, .341)
    m.panel(oak, -.154, .495, .318, .033, .169)
  })
  for (const [i, x] of [-.51, .127, .448, .839].entries()) {
    m.at([x, .912, [.791, .319, .66, .46][i]!], i * 1.511, () => {
      const glaze = [K.bone, blue, paint, '#d7d3c6'][i]!
      m.lathe((_, j) => j === 1 ? dark : glaze, [[0, .079, .079], [.161, .098, .098], [.179, .099, .099], [.179, .082, .082], [.037, .07, .07]], 9, false)
      m.disc(i === 2 ? '#6f4124' : seam, 0, i === 2 ? .146 : .038, 0, .079, .079, 9)
      m.at([.103, .096, 0], 0, () => m.lathe(glaze, [[-.015, .061, .063], [.015, .061, .063], [.015, .039, .041], [-.015, .039, .041]], 8, false), 1, 0, PI / 2)
    })
  }
  m.disc('#947451', .64, .912, .254, .121, .114, 9)
  m.disc('#c4b390', .64, .915, .254, .098, .087, 9)
  m.box(paint, 0, 2.304, .239, 2.03, .129, .323)
  lit(m, () => m.box('#fff4c2', 0, 2.229, .309, 1.644, .046, .121))
}

function support(m: Cut) {
  // The long reach of the bracket is stayed from below, on a cast foot.
  m.box(K.iron, 0, .089, 0, .694, .178, .686)
  m.box(edging, 0, .231, -.048, .592, .136, .587)
  m.box(seam, 0, .309, -.048, .531, .039, .518)
  m.box(K.iron, 0, 1.113, -.224, .323, 1.57, .238)
  m.box(edging, 0, 1.121, -.092, .234, 1.469, .033)
  for (const s of sides) {
    m.beam(seam, [.223 * s, .344, .135], [.131 * s, .938, -.168], .074)
    m.box(nickel, .129 * s, 1.297, -.093, .019, .942, .041)
    m.box(K.iron, s * .317, 2.408, -.649, .117, 1.249, .302)
    m.beam(seam, [.128 * s, 1.76, -.236], [s * .317, 2.411, -.538], .093)
    for (const y of [1.887, 2.921]) m.box(nickel, s * .317, y, -.49, .056, .059, .029)
  }
  m.box(K.iron, 0, 2.619, -.461, .782, .161, .186)
  m.box(K.iron, .251, 2.558, -.26, .159, .203, .487)
  m.at([.251, 2.565, .027], 0, () => m.post(seam, 0, 0, 0, .052, .869), 1, 0, PI / 2)
  m.box(K.iron, .251, 2.565, .379, .168, .171, .128)
  m.box(K.ochre, 0, .608, -.057, .143, .036, .039)
  // The sounding pipe ends in a flared mouth, open just over the yoke.
  m.lathe((i, j) => [dark, brass, paint, edging, i % 3 ? seam : nickel, K.iron][j]!,
    [[3.19, .289, .289, .193], [2.979, .476, .476, .193], [3.061, .483, .483, .193],
      [3.344, .248, .248, .193], [3.397, .261, .261, .193], [4.833, .249, .249, .193], [5, .381, .381, .193]], 14, false)
  m.disc(dark, .193, 3.18, 0, .287, .287)
  for (const y of [3.443, 4.74]) {
    m.post(edging, .193, y, 0, .282, .088, .282, 14)
    m.box(K.iron, .193, y, -.43, .134, .116, .74)
  }
  // Small inspection light on the inside of the lip.
  lit(m, () => m.lathe(K.glow, [[3.007, .431, .431, .193], [3.044, .385, .385, .193]], 14, false))
}

const axle: V = [.251, 2.565, .047]

function bell(m: Cut) {
  m.box(edging, 0, -.063, 0, .093, .216, .123)
  m.box(brass, 0, -.146, 0, .171, .068, .15)
  // Rolled lip and a hollow throat. Narrow facets catch the lamp
  // as the bell turns away from the player.
  m.lathe((i, j) => j === 0 ? '#704223' : j === 1 || j === 4 || j === 8 ? '#ffce61' :
    j === 3 || j === 7 ? '#8a461c' : i % 7 === 1 ? '#ffdf78' : '#c17f2a',
    [[-.18, .109, .109], [-.562, .218, .218], [-.558, .249, .249], [-.517, .25, .25],
      [-.503, .225, .225], [-.48, .212, .212], [-.404, .181, .181], [-.254, .151, .151],
      [-.231, .156, .156], [-.21, .153, .153], [-.169, .094, .094]], 16, false)
  m.disc('#94501d', 0, -.179, 0, .113, .113)
  m.at([0, 0, .424], 0, () => {
    m.box(K.iron, -.116, 0, 0, .368, .067, .07)
    for (const x of [-.251, 0]) {
      m.post(dark, x, 0, 0, .067, .092, .067, 10)
      m.disc(brass, x, .048, 0, .035, .035, 8)
    }
  }, 1, 0, PI / 2)
}

function pull(m: Cut) {
  // Turned beech under the cord, rubbed pale in the palm.
  m.at([0, 0, 0], 0, () => {
    m.lathe((_, j) => [oak, brass, worn, '#e39b4c', worn, brass, oak][j]!,
      [[-.233, .041, .041], [-.212, .071, .071], [-.179, .072, .072], [-.142, .054, .054],
        [.142, .054, .054], [.179, .072, .072], [.212, .071, .071], [.233, .041, .041]], 10)
  }, 1, -PI / 2)
  for (const s of sides) {
    m.beam(K.bone, [s * .143, .022, 0], [0, .221, 0], .035)
    pipe(m, dark, s * .152 - .019, s * .152 + .019, 0, 0, .06)
  }
  m.post('#c89755', 0, .654, 0, .024, .922)
  for (let i = 0; i < 4; i++) m.post(K.bone, 0, .21 + i * .024, 0, .044, .022)
  for (let i = 0; i < 23; i++) m.beam(K.bone, [-.019, .316 + i * .034, .016], [.018, .343 + i * .034, .016], .012)
}

const pieces = [hooks, clock, lockers, tea]

export const townroad: Room = {
  shell, wall,
  piece: (m, own) => pieces[own]!(m),
  lamps(seconds) {
    const t = seconds % 9.7
    const out = (t > 2.72 && t < 2.86) || (t > 2.94 && t < 3.61) || (t > 7.31 && t < 7.47)
    return shades.map((z, i) => lamp(0, 2.801, z, i % 2 ? 'tube' : 'cold', i === 2 && out ? 0 : z > 6 ? .35 : 2.12))
  },
  local: own => own === 3 ? [lamp(0, 2.149, .616, 'hall', 1.61)] : [],
  work(p) {
    const root = control('townroad')
    part(root, p, [0, 0, 0], support)
    const bronze = part(root, p, axle, bell)
    const tongue = part(bronze, p, [0, -.183, 0], m => {
      m.post(dark, 0, -.209, 0, .022, .424)
      m.lathe((_, j) => j === 0 ? brass : K.iron,
        [[-.484, .031, .031], [-.436, .061, .061], [-.383, .068, .068], [-.331, .026, .026]], 8)
    })
    const rope = part(root, p, [0, axle[1], .5], m => m.at([0, 1.45 - axle[1], 0], 0, () => pull(m)))
    return { root, pose(share, since) {
      const t = since ?? 0
      const run = clamp(1 - t / HALL_WORK.runs.bell)
      // Four short half swings, the last one longer. The clapper
      // trails the shell, reaching the rim on each of the five strikes.
      const phase = PI * (t / .34 - (.04 / .34) * clamp((t - 1.02) / .38))
      const angle = .81 * (since === null ? share : Math.cos(phase + .73 * clamp(t / .34)) * run ** 1.65)
      bronze.rotation.z = angle
      tongue.rotation.z = -.394 * (since === null ? share : Math.cos(phase) * clamp(run * 1.44))
      rope.position.x = axle[0] * (1 - Math.cos(angle))
      rope.position.y = axle[1] - axle[0] * Math.sin(angle)
      rope.rotation.z = since === null ? 0 : .095 * run * Math.sin(phase)
    } }
  },
  light: () => [lamp(-3.73, 2.779, 11.48, 'hall', 1.617)],
}
