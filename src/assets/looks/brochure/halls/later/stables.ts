import { type Cut, PI, loft, random, type V } from '../../ink.ts'
import { K, pipe } from '../../keeper.ts'
import { flat, lamp, sides } from '../a-common.ts'
import { courses, eye, lens } from './works.ts'
import type { LaterRoom } from './seam.ts'

const blue = '#466272', chalk = '#d4e7dd', brass = '#e4a745', pad = '#86432a', coal = '#151c20'

// Two jaws in the same slides. Each has half the hole, lined with rawhide.
function jaw(m: Cut, up: number) {
  const edge = 1.56 + up * .09, end = edge + up * 1.12
  for (let i = 0; i < 10; i++) {
    const point = (k: number, r: number, z: number): V => [r * Math.cos(k * PI / 10), edge + up * r * Math.sin(k * PI / 10), z]
    const a = point(i, .83, -.15), b = point(i + 1, .83, -.15)
    for (const s of sides) {
      const z = .15 * s
      m.quad(blue, [a[0], a[1], z], [b[0], b[1], z], [b[0], end, z], [a[0], end, z])
      m.quad(i % 3 ? '#386659' : '#58867b', point(i, .66, z * 1.1), point(i + 1, .66, z * 1.1), point(i + 1, .89, z * 1.1), point(i, .89, z * 1.1))
      const [x, y] = point(i + .5, .8, 0)
      m.panel(brass, x, y, .17 * s, .052, .052)
    }
    m.quad('#27352d', point(i, .66, -.166), point(i + 1, .66, -.166), point(i + 1, .66, .166), point(i, .66, .166))
  }
  m.box(K.iron, 0, end, 0, 2.57, .15, .39)
  m.box(K.bright, 0, end - up * .11, 0, 2.34, .046, .32)
  for (const s of sides) {
    m.box(blue, s * 1.05, (end + edge) / 2, 0, .44, 1.12, .294)
    m.box(brass, s * 1.05, edge, 0, .5, .11, .36)
  }
}

// Clipped horn, pale and fibrous across the cut.
function paring(m: Cut, x: number, y: number, z: number, yaw: number, size: number) {
  m.at([x, y, z], yaw, () => {
    loft(m, [[0, .135, .15, .135], [.19, .116, .137, .107], [.39, .066, .08, .06], [.54, .015, .009, .012]],
      (j, k) => k === 0 || k === 5 ? '#d2b67b' : j === 2 ? '#58462d' : '#937048', 6)
    m.at([0, .135, -.003], 0, () => m.disc(K.bone, 0, 0, 0, .103, .102, 6), 1, 0, PI / 2)
  }, size)
}

function cutters(m: Cut) {
  m.box('#644127', 0, 1.28, .13, 2.91, 2.42, .24)
  for (const y of [.22, 2.32]) m.box(K.iron, 0, y, .28, 2.98, .16, .09)
  for (const x of [-1.1, -.74, .9]) {
    m.box(K.steel, x, 1.88, .37, .08, .09, .34)
    if (x < -1) continue
    m.box(K.bright, x, 1.39, .45, .17, 1, .04)
    for (let i = 0; i < 14; i++) m.panel(K.joint, x, .96 + i * .062, .476, .15, .019)
    m.box(pad, x, .72, .45, .105, .38, .08)
    m.box(brass, x, .89, .45, .117, .064, .089)
  }
  // Compound nippers hung by the bite. Their partner's peg is bare.
  m.box(brass, 0, 1.996, .42, .18, .16, .42)
  for (const s of sides) {
    m.beam(K.steel, [s * .284, 2.06, .49], [-s * .26, 1.4, .49], .162, .11)
    m.beam(K.iron, [s * .284, 2, .49], [s * .227, 2.28, .49], .174, .12)
    m.beam(chalk, [s * .23, 2.27, .49], [s * .028, 2.19, .49], .089, .135)
    m.beam(brass, [s * .22, 1.44, .49], [s * .46, .19, .49], .098)
    m.beam(coal, [s * .375, .62, .49], [s * .46, .19, .49], .137)
    m.box(K.soot, s * .218, 1.45, .491, .22, .155, .16)
  }
  m.at([0, 1.72, .5], 0, () => m.post(K.iron, 0, 0, 0, .195, .226, .154), 1, 0, PI / 2)
  m.panel(brass, 0, 1.72, .617, .125, .117)
}

export const stocks: LaterRoom = {
  shell(m) {
    courses(m, 'stocks', K.joint, coal, [K.shade, '#64736e', '#676b60', '#646960'], 10, 16)
    for (const z of [-3.53, -1.5, .8]) {
      m.box(K.iron, 0, 4.86, z, 13, .27, .21)
      m.box(blue, 0, 4.72, z, 13, .049, .35)
    }
    flat(m, '#273536', 0, .008, -1.4, 3.36, 5.4)
    m.box(K.iron, 0, .15, -1.4, 3, .3, 5)
    for (let j = 0; j < 20; j++) m.box(K.shade, 0, .305, -3.77 + j * .247, 2.89, .036, .218)
    for (const s of sides) {
      const x = s * 1.31
      for (const z of [-3.54, .8]) {
        m.box(K.iron, x, 1.78, z, .32, 3.55, .42)
        m.box(K.steel, x, 1.86, z, .145, 3.27, .453)
        for (const y of [.33, 2.93]) {
          m.box(blue, x, y, z, .39, .44, .56)
          m.box(brass, x, y, z, .4, .085, .573)
        }
      }
      for (const y of [.61, 1.27, 2.29, 3.42]) {
        m.box(blue, x, y, -1.36, .246, .21, 4.55)
        m.box(K.bright, x, y + .09, -1.36, .255, .044, 4.56)
      }
      m.beam(K.iron, [x, .44, -3.42], [x, 2.4, .79], .161)
      m.box(pad, x, .97, -1.21, .17, .67, 3.71)
      m.post(chalk, s * .87, 3.13, -3.54, .084, .74)
      m.post(blue, s * .87, 3.91, -3.54, .172, 1.15)
      m.post(brass, s * .87, 3.42, -3.54, .19, .136)
      m.box(K.iron, s * .87, 4.61, -3.54, .42, .54, .4)
      // Take up the sling on the drum. Only one end has a crank.
      m.at([s * 1.424, 2.313, -.88], s * PI / 2, () => {
        eye(m, K.ochre, 0, 0, .057, .433, .066, 14)
        for (let k = 0; k < 3; k++) m.at([0, 0, .052], 0, () => m.box(K.steel, 0, 0, 0, .77, .05, .044), 1, k * PI / 3)
        m.at([0, 0, .05], 0, () => m.post(brass, 0, 0, 0, .118, .13, .106), 1, 0, PI / 2)
        if (s > 0) {
          m.beam(chalk, [0, 0, .128], [.47, -.31, .128], .065)
          m.box(pad, .47, -.32, .159, .079, .094, .1)
        }
      })
      for (let i = 0; i < 7; i++) {
        const z = -2.9 + .515 * i
        m.box(K.ochre, s * 1.444, 1.27, z, .027, .098, .098)
      }
      // A web wide enough to take its belly.
      m.beam('#593224', [x, 3.49, -.88], [s * .81, 1.26, -.88], .083, 1.07)
      m.beam(pad, [s * .81, 1.26, -.88], [0, .89, -.88], .104, 1.07)
      m.box(brass, s * 1.12, 2.6, -.88, .154, .134, 1.16)
    }
    m.box(K.iron, 0, 3.57, -3.54, 3, .26, .4)
    m.at([0, 0, -3.54], 0, () => { for (const s of sides) jaw(m, s) })
    for (let i = 0; i < 7; i++) m.box(i % 2 ? '#543329' : '#694033', 0, .55 + i * .348, .8, 2.48, .337, .18)
    m.beam(blue, [-1.2, .44, .95], [1.18, 2.64, .95], .147)
    for (const y of [.67, 2.41]) {
      m.box(K.steel, -.88, y, .962, .91, .17, .086)
      m.post(K.ochre, -1.247, y, .982, .095, .29)
      for (const x of [-1, -.56]) m.panel(coal, x, y, 1.01, .056, .057)
    }
    m.box(K.steel, .82, 1.53, .96, 1.18, .23, .122)
    pipe(m, brass, .27, 1.42, 1.53, 1.04, .067)
    for (const x of [.53, .95, 1.31]) m.box(blue, x, 1.53, 1.027, .11, .25, .191)
    m.box(K.bright, .32, 1.34, 1.044, .067, .36, .069)
    for (let j = 0; j < 4; j++) {
      const x = -.86 + .147 * j
      m.tri('#dba66c', [x, 1.91, .896], [x + .09, 1.91, .896], [x + .22, 1.23 - .05 * j, .896])
      m.tri('#351e14', [x, 1.91, .898], [x + .055, 1.9, .898], [x + .21, 1.31 - .05 * j, .898])
    }
    // The missing rasp has been driven right through a plank from the inside.
    m.at([-.41, 1.62, .8], -.36, () => {
      m.box(K.bright, 0, 0, .02, .158, .035, .87)
      for (let k = 0; k < 12; k++) flat(m, K.joint, 0, .021, -.33 + .062 * k, .14, .021)
      m.box(pad, 0, 0, -.59, .105, .088, .395)
      m.box(brass, 0, 0, -.415, .116, .1, .068)
    }, 1, .54, .73)
    for (const s of sides) {
      m.box(blue, s * 1.31, 4.832, 0, .33, .28, 16)
      m.beam(K.iron, [s * 1.31, 3.41, .8], [s * 1.31, 4.84, -.38], .111)
      m.box(K.iron, s * 1.31, 4.1, .8, .156, 1.22, .14)
    }
    // One inspection tube clipped to the left slide.
    m.box(coal, 1.33, 1.57, -3.84, .24, 2.09, .1)
    lens(m, () => m.box('#b6fff8', 1.33, 1.57, -3.905, .119, 1.96, .069))
    for (const y of [.71, 2.43]) m.box(blue, 1.33, y, -3.89, .215, .06, .12)
    m.disc('#283d3d', .31, .011, -4.09, 1.46, .74, 17, .27)
    flat(m, coal, 0, .013, -4.11, 2.83, .31)
    for (let i = -15; i <= 15; i++) flat(m, K.steel, i * .09, .014, -4.11, .044, .28)
    paring(m, .66, .02, -4.36, 2.41, 1)
    paring(m, -.38, .02, -4.37, -2.21, .67)
    paring(m, -.11, .905, -3.46, 2.69, .91)
    const rand = random(446)
    for (let i = 0; i < 41; i++) {
      const x = rand() * 2.2 - 1.1, z = -4.23 - rand() * .75
      m.tri(i % 4 ? '#a38558' : K.bone, [x, .018, z], [x + .025 + rand() * .052, .018, z], [x + rand() * .1, .018, z - .089])
    }
    // A strip of the tube in the standing water beyond the grate.
    for (let i = 0; i < 7; i++) {
      const x = 1.283 - i * .057, z = -4.32 - i * .042
      flat(m, i % 3 ? '#538685' : '#9ad8ca', x, .023, z, .098 + .054 * Math.sin(i), .025)
    }
    // The file has ridden up the steel, always on this side.
    for (let i = 0; i < 14; i++) {
      const x = -.98 + rand() * .52, y = .65 + rand() * .35
      m.tri(i % 3 ? K.steel : chalk, [x, y, -3.697], [x - .011, y - .026, -3.697], [x + .35, y - .26, -3.697])
    }
    pipe(m, K.steel, -1.5, 1.5, 3.45, -2.68, .079)
    pipe(m, blue, -1.5, 1.5, 2.31, -.88, .109)
  },
  lamps: () => [lamp(1.23, 1.65, -4.2, 'cold', 2.18)],
  piece: cutters,
  stirs: {
    at: [-1.49, 3.45, -2.68],
    draw(m) {
      m.box(pad, 0, -.72, 0, .062, 1.57, .21)
      for (let i = 0; i < 6; i++) m.box(coal, 0, -.77 - .107 * i, 0, .066, .048, .044)
      m.at([0, -1.6, 0], PI / 2, () => eye(m, brass, 0, 0, 0, .184, .043))
    },
    pose(it, t) { it.rotation.x = .107 * Math.sin(t * 1.84) + .028 * Math.cos(t * 3.21) },
  },
}

const brick = '#86452d', cinder = '#251c1c', hot = '#ff6921'

// A shoe curves around the heel, with three broad toes riveted to the bow.
function shoe(m: Cut, fired: boolean) {
  for (let i = -6; i < 6; i++) {
    const a = (i + .5) * .36
    m.at([.62 * Math.sin(a), .62 * Math.cos(a), 0], 0, () => {
      const draw = () => m.box(fired ? Math.abs(i) < 3 ? '#ffb341' : hot : K.steel, 0, 0, 0, .245, .143, .077)
      if (fired && i > -5 && i < 4) lens(m, draw)
      else m.box(fired ? brick : K.steel, 0, 0, 0, .245, .143, .077)
      m.panel(coal, 0, 0, .042, .05, .064)
      if (i === -3 || i === 0 || i === 3) {
        m.box(fired ? '#c0471b' : K.iron, 0, .086, .049, .229, .262, .075)
        m.panel(fired ? K.amber : brass, 0, .048, .09, .055, .055)
      }
    }, 1, -a)
  }
}

function smithy(m: Cut) {
  courses(m, 'forge', '#211a19', cinder, ['#59433b', '#64483b', '#4b3c36', '#553b34', '#6d4a3a'], 15, 23)
  const rand = random(84)
  for (const s of sides) {
    m.box(cinder, 2.47 * s, 4.84, 0, .31, .31, 14)
    for (let k = -2; k <= 2; k++) m.box('#52352a', 3.21 * s, 4.869, k * 2.9, 6.49, .234, .11)
  }
  m.disc('#2c211e', 0, .007, -1.99, 2.47, 2.06, 18, .25)
  m.box('#291b18', 0, .535, -1.9, 2.536, 1.066, 2.135)
  for (let j = 0; j < 6; j++) {
    const y = j * .177 + .091
    for (let k = 0; k < 6; k++) {
      const x = (k - 2.5) * .429
      for (const s of sides) m.panel(rand() < .52 ? brick : '#663a29', x, y, -1.9 + s * 1.08, .415, .16)
    }
    for (const s of sides) for (let k = 0; k < 5; k++) {
      m.at([1.284 * s, y, -2.77 + k * .431], s * PI / 2, () => m.panel(rand() > .4 ? '#623725' : brick, 0, 0, 0, .414, .163))
    }
  }
  m.box(coal, 0, 1.099, -1.9, 2.63, .141, 2.23)
  m.box(cinder, 0, 1.735, -1.02, 2.38, 1.15, .34)
  m.box(coal, 0, .562, -2.998, .94, .63, .09)
  m.box(K.iron, 0, .562, -3.05, .83, .52, .056)
  lens(m, () => {
    for (let k = 0; k < 5; k++) m.panel('#b13914', .108 * k - .316, .442 + .02 * Math.cos(k), -3.084, .036, .042)
  })
  m.box(K.steel, .318, .549, -3.097, .36, .083, .083)
  for (let i = -2; i <= 2; i++) m.panel('#100f12', .108 * i - .1, .558, -3.081, .052, .314)
  for (const s of sides) {
    m.box(cinder, 1.123 * s, 1.72, -1.49, .241, 1.2, 1.16)
    m.box(K.iron, 1.17 * s, 1.72, -2.8, .125, 1.2, .135)
    m.beam('#753d28', [1.17 * s, 1.66, -2.78], [.72 * s, 2.25, -2.78], .135)
  }
  // Sheet iron smoke canopy. Each side is folded back over a copper batten.
  for (let i = 0; i < 4; i++) m.at([0, 0, -1.9], i * PI / 2, () => {
    m.quad(i % 2 ? '#403530' : '#493733', [-1.34, 2.36, 1.34], [1.34, 2.36, 1.34], [.43, 3.65, .43], [-.43, 3.65, .43])
    m.beam('#ac6034', [1.34, 2.36, 1.34], [.43, 3.65, .43], .095)
    m.box(coal, 0, 2.29, 1.29, 2.68, .235, .12)
    m.box('#ba6534', 0, 2.211, 1.33, 2.7, .053, .074)
    for (let j = -4; j <= 4; j++) m.panel(K.steel, .295 * j, 2.315, 1.355, .05, .048)
  })
  m.box(coal, 0, 4.301, -1.9, .864, 1.395, .864)
  for (const y of [3.69, 4.69]) m.box('#85462a', 0, y, -1.9, .959, .132, .959)
  // Still orange through the crust of grey ash.
  lens(m, () => m.disc(hot, -.047, 1.178, -2, .95, .78, 16, .12))
  for (let j = 0; j < 83; j++) {
    const a = j * 2.4, r = Math.sqrt(j / 83), x = .953 * Math.cos(a) * r, z = -2.012 + .758 * Math.sin(a) * r
    const lump = (col: string) => m.post(col, x, 1.19 + .045 * (1 - r), z, .119 + rand() * .071, .102 + rand() * .088, .053, 5)
    if (rand() > r * .91) lens(m, () => lump(j % 4 ? hot : '#ffda54'))
    else lump(j % 3 ? '#342726' : '#6a3933')
  }
  m.at([.112, 1.522, -2.134], PI, () => shoe(m, true), 1.04, -.33, -1.11)
  // Tongs left resting across the lip of the hearth. Iron scale under them.
  for (const s of sides) {
    m.beam(K.steel, [.67 + s * .069, 1.38, -2.16], [.777 - s * .036, 1.32, -2.51], .049)
    m.beam(K.steel, [.777 - s * .036, 1.32, -2.51], [.882 - s * .118, 1.196, -3.046], .049)
  }
  m.post(brass, .777, 1.33, -2.51, .073, .096)
  for (let j = 0; j < 57; j++) {
    const x = 1.18 - rand() * 2.2, z = -3.06 - rand() * rand() * 1.17
    m.tri(j % 7 ? '#201b1a' : '#b95f32', [x, .015, z], [x + .067, .015, z], [x + .012, .022, z - rand() * .092])
  }
  // The pleats of the great bellows, closed towards the tuyere.
  m.at([0, 1.77, -.922], 0, () => {
    m.box('#492d22', 0, 0, .048, 1.87, .805, .096)
    for (let j = 0; j < 4; j++) {
      const y = -.34 + .17 * j
      m.quad('#a34b28', [-.82, y * .51, .103], [.86, y, .103], [.86, y + .094, .173], [-.82, (y + .094) * .51, .12])
      m.quad('#602f23', [-.82, (y + .094) * .51, .12], [.86, y + .094, .173], [.86, y + .169, .103], [-.82, (y + .169) * .51, .103])
    }
    for (const s of sides) m.beam('#ae6d3a', [-.93, s * .186, .135], [.99, s * .385, .135], .098)
    m.box(K.ochre, -.929, 0, .124, .131, .433, .135)
    m.box(K.iron, .681, 0, .184, .112, .788, .061)
    m.box(K.bright, .681, -.236, .219, .114, .074, .028)
    m.box(K.iron, -1.057, 0, .041, .206, .242, .203)
  })
  for (const s of sides) {
    m.at([s * 1.25, 1.54, -1.51], s * PI / 2, () => {
      m.box('#704530', 0, 0, 0, .768, .517, .064)
      for (let i = -2; i <= 2; i++) {
        m.panel(coal, i * .127, 0, .037, .09, .416)
        lens(m, () => m.panel(i % 2 ? '#93311a' : '#d35821', i * .127, -.012, .043, .044, .32))
      }
    })
  }
  // Anvil on a banded stump. The little hammer belongs to the man.
  m.at([1.9, 0, 1], -.24, () => {
    m.post('#553422', 0, .331, 0, .419, .662, .358, 10)
    for (const y of [.13, .575]) m.post(K.iron, 0, y, 0, .436 - y * .075, .095, .436 - y * .075, 10)
    m.box(coal, 0, .712, 0, .615, .108, .56)
    m.lathe(K.iron, [[.75, .34, .306], [.858, .199, .173], [.982, .224, .161], [1.11, .387, .215]], 8)
    m.box(K.steel, .031, 1.146, 0, .716, .162, .366)
    m.at([-.332, 1.145, 0], 0, () => m.post(K.steel, 0, 0, 0, .104, .35, .02), 1, PI / 2)
    m.at([.04, 1.29, .09], 1.15, () => {
      m.box('#cb8d42', 0, 0, 0, .053, .054, .56)
      m.box(K.iron, 0, 0, -.196, .265, .132, .126)
      m.box(chalk, .121, 0, -.196, .043, .146, .133)
    })
  })
  m.disc('#282323', 1.9, .011, 1, .572, .536, 11, .13)
  m.disc('#352b27', -2, .011, 1.1, 1.04, .678, 12, .26)
  m.at([-2, 0, 1.1], 0, () => {
    m.box(K.iron, 0, .366, 0, 1.47, .729, .78)
    for (const s of sides) {
      m.box(K.steel, .702 * s, .754, 0, .085, .12, .788)
      m.box(K.steel, 0, .754, .362 * s, 1.49, .125, .07)
      m.box(K.joint, s * .54, .39, 0, .071, .772, .808)
    }
    flat(m, '#193039', 0, .747, 0, 1.34, .68)
    // A single gauntlet in the water. Four fingers, the last scorched off short.
    m.at([-.2, .771, -.041], 1.14, () => {
      m.box('#a66133', 0, 0, 0, .186, .052, .178)
      m.box('#673d2a', 0, 0, -.113, .205, .066, .132)
      m.box('#c5925d', 0, 0, -.175, .222, .081, .036)
      m.beam('#af7745', [.051, 0, -.036], [.143, 0, .074], .054)
      for (let j = 0; j < 4; j++) {
        const h = [.039, .119, .144, .123][j]!
        m.box(j ? '#be8955' : cinder, -.074 + j * .048, 0, .078 + h / 2, .043, .041, h)
      }
    })
    for (const s of sides) {
      for (let j = 0; j < 6; j++) {
        const x = -.51 + rand() * 1.02
        m.tri(K.shade, [x, .694, s * .393], [x + .044, .694, s * .393], [x - .011, rand() * .41, s * .393])
      }
      m.box(K.iron, 0, .524, .396 * s, .395, .093, .067)
    }
    for (let j = 0; j < 12; j++) flat(m, j % 3 ? '#bc632c' : K.amber, .31 + rand() * .24, .754, -.29 + .045 * j, rand() * .177, .016)
  })
}

export const forge: LaterRoom = {
  shell: smithy,
  lamps: t => [lamp(-.26, 1.63, -2.81, 'brood', 2.62), lamp(.39, 1.54, -1.2, 'ember', .81 + .14 * Math.cos(3 * t))],
  piece(m) {
    m.box('#4a3127', 0, 1.35, .128, 2.93, 2.65, .25)
    for (const y of [.41, 1.94]) m.box(K.iron, 0, y, .29, 2.99, .157, .078)
    m.box('#765133', 0, .561, .519, 2.95, .118, .7)
    for (let j = 0; j < 9; j++) m.at([.084 + j * .146, .661, .646], j * .11 - .55, () => {
      m.box(K.steel, 0, 0, 0, .042, .044, .304)
      m.box(K.ochre, 0, 0, .144, .094, .084, .038)
    })
    for (const x of [-.738, .738]) {
      m.box(brass, x, 1.94, .442, .073, .11, .36)
      m.at([x, 1.472, .505], 0, () => shoe(m, false), .87, x < 0 ? -.045 : .157)
    }
  },
  stirs: {
    at: [-.31, 1.52, -2.2],
    draw(m) {
      lens(m, () => {
        for (let i = 0; i < 8; i++) {
          const x = .25 * Math.sin(i * 5), y = .037 * i, z = .142 * Math.cos(i)
          m.tri(i % 3 ? hot : K.amber, [x, y, z], [x + .023, y, z], [x - .02, y + .061, z])
        }
      })
    },
    pose(it, t) {
      const u = (t / 4.7) % 1
      it.position.y = 1.35 + u * .83
      it.scale.setScalar(Math.sin(u * PI))
      it.rotation.y = u * 2
    },
  },
}

const twine = '#594628', rye = '#d5a64c', oat = '#f2ce78'

function bale(m: Cut, rand: () => number, torn: boolean) {
  const straw = ['#c29543', '#997338', '#b78637', '#d0a34f', '#a99248'][Math.floor(rand() * 5)]!
  // Lopsided rounded shoulders. The binding cuts right round the bale.
  const end = .811 + rand() * .016
  m.at([0, 0, 0], 0, () => m.at([0, 0, 0], PI / 4, () => {
    m.lathe((i, j) => j === 0 ? '#765529' : j === 2 ? rye : i % 2 ? '#b88842' : straw,
      [[.001, 1, 1], [.081, 1.14, 1.14], [.761, 1.14, 1.14], [.84, .99, .99]], 4)
  }), [end / .806, 1, .885])
  for (const s of sides) {
    const x = s * .421
    if (s > 0 && torn) {
      // Something has dragged the centre out of the sheaf, under a single cut tie.
      m.panel('#3c291c', .211, .388, -.722, .702, .294)
      for (let j = 0; j < 104; j++) {
        const x = -.181 + rand() * .766, top = j % 2 ? 1 : -1, y = .38 + top * (.177 + rand() * .073)
        m.tri(j % 3 ? rye : '#856325', [x, y, -.724], [x + .089, y, -.725],
          [x + .216 - .276 * rand(), y - top * (.046 + .179 * rand()), -.757 - rand() * .103])
      }
      continue
    }
    m.box(twine, x, .425, 0, .049, .856, 1.451)
    m.box('#ac9553', x - .021, .427, 0, .012, .859, 1.456)
  }
  for (const s of sides) {
    for (let j = 0; j < 33; j++) {
      const x = (rand() - .5) * 1.466, y = .074 + rand() * .694, z = s * .716
      if (torn && s < 0 && x > -.21 && x < .6) continue
      m.tri(j % 3 ? oat : '#80662d', [x, y, z], [x + .038, y - .021, z], [x - .242 + rand() * .47, y + .097, z + rand() * .054 * s])
    }
    for (let j = 0; j < 11; j++) {
      const x = s * end, y = .081 + rand() * .659, z = (rand() - .5) * 1.36
      m.tri(j % 3 ? rye : oat, [x, y, z], [x, y + .058, z], [x + s * .082, y + rand() * .216 - .158, z * .719])
    }
  }
}

function chopper(m: Cut) {
  // Chaff cutter. The shearing edge passes the mouth of the chute at each turn.
  for (const x of [-.98, .44]) for (const z of [.19, .66]) {
    m.beam(K.green, [x, 0, z], [x * .78, 1.02, z], .116)
    m.box(K.iron, x, .068, z, .171, .136, .159)
  }
  m.box(K.green, -.22, 1.01, .392, 1.87, .25, .762)
  m.box(K.iron, .42, 1.326, .4, .674, .47, .692)
  for (const s of sides) m.beam('#977143', [-1.09, 1.58, .409 + s * .284], [.16, 1.28, .409 + s * .284], .232, .069)
  m.beam(rye, [-1.082, 1.586, .414], [.144, 1.358, .414], .171, .49)
  const rand = random(49)
  for (let i = 0; i < 52; i++) {
    const z = .16 + rand() * .489
    m.tri(i % 2 ? oat : rye, [-.54, 1.52, z], [-.62, 1.601, z + .036], [-1.19 + rand() * .28, 1.67 + rand() * .264, z + rand() * .12])
  }
  eye(m, K.green, .432, 1.37, .884, .741, .094, 18)
  for (let i = 0; i < 5; i++) m.at([.432, 1.37, .883], 0, () => {
    m.beam(K.iron, [0, 0, 0], [.104, .676, 0], .091)
    m.beam(K.bright, [.034, .164, -.04], [.115, .654, -.04], .041)
  }, 1, i * PI * .4)
  m.at([.432, 1.37, .853], 0, () => m.post(K.ochre, 0, 0, 0, .182, .238, .136), 1, 0, PI / 2)
  m.box(pad, .532, 2.015, .993, .088, .087, .196)
}

export const hay: LaterRoom = {
  shell(m) {
    courses(m, 'hay', '#251e1a', '#342722', ['#795637', '#815e37', '#6a5437', '#745335'], 24, 5)
    const rand = random(17)
    for (let i = -3; i <= 3; i++) m.box('#50311d', 0, 4.829, 2.477 * i, 13, .333, .222)
    for (const s of sides) {
      m.box('#543824', s * 3.91, 4.708, 0, .29, .191, 17)
      const x = 1.7 * s, z = s < 0 ? -2.9 : .7
      flat(m, '#3b2c1c', x, .007, z, 5.18, 1.68)
      m.box('#49361c', x, 1.248, z, 4.64, 2.323, .889)
      for (let j = 0; j < 4; j++) for (let k = -1; k <= 1; k++) {
        if (j === 3 && (k === s || (s > 0 && !k))) continue
        const torn = j === 2 && k === 1 && s < 0
        m.at([x + k * 1.654 + (j === 3 ? s * .667 : 0) + rand() * .083 - .041, j * .833, z + rand() * .054 - .027],
          (rand() - .5) * (j === 3 ? .32 : .085), () => bale(m, rand, torn), 1, j === 3 ? .027 : 0)
      }
      for (let j = 0; j < 234; j++) {
        const u = x - 2.62 + rand() * 5.24, v = z + (j % 2 ? 1 : -1) * (.724 + rand() ** 2 * 1.36)
        m.tri(j % 3 ? rye : oat, [u, .017, v], [u + .053, .017, v], [u + rand() * .62 - .31, .019, v + .24 * Math.sin(j)])
      }
    }
    // Cold from the slatted loading trap. A fan of narrow bars across the boards.
    m.at([1.63, 0, -3.144], -.38, () => {
      m.box(coal, 0, 4.682, 0, 2.23, .129, 3.51)
      for (let j = -3; j <= 3; j++) {
        lens(m, () => flat(m, '#7798a8', 0, 4.613, j * .448, 1.96, .176))
        flat(m, '#8f9d94', -.031, .011, j * .471, 1.873, .165)
      }
    })
    // The spill reaches the next row. A dragged binding winds into it and stops.
    for (let j = 0; j < 122; j++) {
      const z = -2.17 + rand() * 2.2, x = .21 + .28 * Math.sin(3 * z) + (rand() - .5) * .58
      m.tri(j % 2 ? oat : '#af782e', [x, .024, z], [x + .041, .024, z], [x + .177 * Math.sin(j), .023, z + rand() * .361])
    }
    for (let i = 0; i < 16; i++) {
      const z = -2.2 + i * .15, x = .21 + .28 * Math.sin(3 * z), u = .21 + .28 * Math.sin(3 * (z + .15))
      m.quad(twine, [x, .027, z], [x + .042, .027, z], [u + .042, .027, z + .15], [u, .027, z + .15])
    }
    // Fork left in the side.
    m.at([1.61, 1.16, -.061], -.072, () => {
      m.beam('#c79854', [0, 0, 0], [.93, 2.63, -.093], .093)
      for (let j = -2; j <= 2; j++) {
        m.beam(K.steel, [0, 0, 0], [j * .156, -.188, -.046], .052)
        m.beam(K.bright, [j * .156, -.188, -.046], [j * .182, -.316, .35], .049)
      }
      m.box(K.iron, 0, .043, 0, .148, .192, .131)
    })
  },
  lamps: () => [lamp(1.57, 4.23, -2.76, 'sky', 1.48), lamp(1.15, 4.14, -4.58, 'cold', 1.39)],
  piece: chopper,
  stirs: {
    at: [.375, 2.466, -3.646],
    draw(m) {
      m.beam(rye, [0, 0, .073], [-.047, -.64, -.054], .042)
      m.beam(twine, [-.047, -.64, -.054], [-.025, -1.121, -.091], .046)
      for (let i = -2; i <= 2; i++) m.tri(oat, [-.053, -1.1, -.093], [-.007, -1.1, -.093], [.054 * i, -1.36 + .046 * Math.cos(i), -.121])
    },
    pose(it, t) { it.rotation.z = .123 * Math.sin(1.8 * t) + .076 * Math.sin(.86 * t) },
  },
}
