import { TREES, HALL_WORK } from '../../../../core/data/halls.ts'
import { Cut, PI, loft, random, tile } from '../ink.ts'
import { K, pipe, streak } from '../keeper.ts'
import { scale } from './behind.ts'
import { clamp, control, flat, gauge, grip, lamp, lit, part, shade, sides, type Room } from './a-common.ts'

const oak = '#926339', tar = '#37291e', hide = '#8f4827', russet = '#b96936', brass = '#ffcc55'
const rugs = ['#b94021', '#268789', '', '#e4ac45', '#4d8799']

function tree(m: Cut, z: number, i: number) {
  m.at([0, 0, z], 0, () => {
    m.disc('#403429', 0, .01, 0, .59, 1.27, 10)
    for (const t of sides) {
      for (const s of sides) m.beam(oak, [s * .31, .03, t * .81], [-s * .105, 1.08, t * .63], .104)
      m.box(K.iron, 0, .4, t * .74, .44, .09, .14)
      m.box(K.ochre, 0, .88, t * .66, .3, .13, .18)
    }
    m.box(oak, 0, 1.05, 0, .24, .2, 1.99)
    m.box(K.lagging, 0, 1.15, 0, .22, .036, 1.99)
    if (i === 2) {
      // One girth still buckled to the tree. The free end in the dust.
      for (const s of sides) m.beam(tar, [.15 * s, 1.16, .44], [.19 * s, s > 0 ? .54 : .05, .44], .045, .149)
      m.box(hide, 0, 1.19, .44, .34, .045, .15)
      m.box(brass, .2, .56, .44, .06, .095, .168)
      m.box(tar, -.19, .027, .12, .045, .045, .76)
      // Mud where somebody braced a boot, then dragged it backwards.
      for (const s of sides) m.at([.69, .013, .3 * s], -1.71 + s * .25, () => {
        m.disc('#45392e', 0, 0, .068, .139, .173, 7)
        flat(m, '#45392e', 0, 0, -.165, .206, .128)
        for (let k = 0; k < 3; k++) flat(m, '#876849', 0, .002, k * .066, .194, .021)
        if (s < 0) for (let k = 0; k < 4; k++) m.tri('#55432f', [.058 * k - .12, 0, -.21], [.058 * k - .073, 0, -.21], [.071 * k - .25, 0, -1.11])
      })
      m.box(K.iron, 0, .991, -.982, .26, .159, .085)
      m.panel(K.bone, 0, .991, -1.026, .195, .091)
      return
    }
    const rug = rugs[i]!
    // Wool doubled over the bar. Thick binding and a sawtooth woven into the hem.
    for (const s of sides) {
      m.beam(rug, [0, 1.23, 0], [s * .266, 1.054, 0], .09, 1.54)
      m.beam(rug, [s * .266, 1.08, 0], [s * .309, .655, 0], .076, 1.54)
      m.box(K.bone, s * .31, .676, 0, .082, .068, 1.54)
      for (let k = 0; k < 10; k++) {
        const z = -.765 + k * .153
        m.tri(K.bone, [s * .35, .699, z], [s * .35, .699, z + .149], [s * .34, .796, z + .075])
      }
      // Leather fenders by the rider's knees, two straps and an open iron.
      m.at([s * .323, 0, 0], -s * PI / 2, () => {
        m.quad(hide, [-.45, .84, 0], [.39, .76, 0], [.54, 1.2, 0], [-.54, 1.21, 0])
        m.quad(russet, [-.18, .6, -.027], [.1, .6, -.027], [.31, 1.19, -.027], [-.17, 1.19, -.027])
        m.box(tar, -.04, .847, -.041, .087, .767, .042)
        m.box(brass, -.04, .92, -.061, .12, .075, .026)
        for (const t of sides) {
          m.beam(K.bright, [-.04, .48, -.032], [-.04 + t * .133, .397, -.032], .041)
          m.beam(K.bright, [-.04 + t * .133, .397, -.032], [-.04 + t * .16, .243, -.032], .041)
        }
        m.box(brass, -.04, .24, -.028, .37, .058, .09)
      })
    }
    // A scooped seat, upturned cantle, horn and the roll strapped behind.
    loft(m, [[-.59, 1.5, .26, .07], [-.46, 1.37, .33, .16], [-.16, 1.244, .31, .12], [.19, 1.236, .29, .106], [.45, 1.36, .32, .21], [.57, 1.34, .23, .14]],
      (j, k) => k === 1 || k === 6 ? russet : j === 0 || j === 4 ? hide : '#582d21')
    m.post(hide, 0, 1.58, .452, .096, .24, .056)
    m.post(brass, 0, 1.708, .452, .127, .058, .115)
    pipe(m, i % 2 ? '#8a9569' : '#d3aa68', -.365, .365, 1.285, -.743, .157)
    for (const s of sides) pipe(m, tar, s * .21 - .039, s * .21 + .039, 1.285, -.743, .166)
  })
}

// The capacity is visible at a distance. Each column has a bevel that catches
// the service light along its left edge, even after the grain has run down.
function hopper(m: Cut, s: number) {
  m.at([5.4 * s, 0, 14.9], PI, () => {
    for (const t of sides) {
      m.box(K.iron, t * .91, 1.74, 0, .19, 3.48, 1.18)
      m.box(K.ochre, t * .91, .23, 0, .23, .46, 1.26)
    }
    m.lathe((_, j) => [K.soot, K.green, K.ochre, K.green, K.iron, K.lagging][j]!, [[.16, .36, .36], [.6, .39, .39], [1.11, .92, .92], [1.26, 1.01, 1.01], [3.53, 1.01, 1.01], [3.65, 1.05, 1.05], [4.1, .4, .4]], 12)
    m.box(K.iron, 0, 2.34, .968, 1.11, 2.13, .22)
    m.panel('#161910', 0, 2.34, 1.081, .95, 1.98)
    m.panel(K.bright, -.409, 2.34, 1.096, .054, 1.88)
    for (let k = 0; k < 8; k++) m.panel(K.bone, .41, 1.51 + k * .234, 1.097, k % 2 ? .11 : .25, .039)
    for (const t of sides) m.beam(K.ochre, [t * 1.05, .2, .612], [t * .45, 1.4, .659], .16)
    for (let k = 0; k < 5; k++) streak(m, -.82 + .37 * k, 1.27, 1.013, .05, .17 + k * .08)
  })
}

const lights = [[1, -11.5], [-1.3, -4.3], [.7, 2.2], [2, 10], [-2.1, 13.4]] as const

function shell(m: Cut) {
  flat(m, '#645440', 0, 0, 0, 14, 32)
  flat(m, tar, 0, 5, 0, 14, 32)
  const rand = random(414)
  for (let i = 0; i < 32; i++) {
    const z = -15.5 + i
    flat(m, rand() > .4 ? '#927855' : '#a38760', 0, .002, z, 14, .973)
    for (const s of sides) {
      flat(m, K.joint, s * (1.96 + rand() * .2), .004, z, .32, 1)
      for (let j = 0; j < 4; j++) {
        const x = s * (.38 + rand() * 3.65)
        m.tri(rand() > .36 ? K.lagging : K.rust, [x, .009, z], [x + .06, .009, z + .02], [x + .16, .009, z + .205])
      }
    }
  }
  for (const s of sides) {
    hopper(m, s)
    const x = 3.44 * s
    // The mains and their banded couplings. Crooked branches climbing to the pens.
    loft(m, [[-13, 3.6, .37, .37, x], [12.36, 3.6, .37, .37, x], [14.9, 3.6, .37, .37, s * 5.4]], K.lagging, 10)
    for (const z of [-12, -8, -4, 0, 4, 8, 12]) {
      m.at([x, 3.6, z], 0, () => m.post(K.iron, 0, 0, 0, .435, .18, .435, 10), 1, 0, PI / 2)
      m.box(K.iron, x, 4.22, z, .15, 1.5, .11)
      m.beam(K.green, [x, 3.62, z + .47], [4.7 * s, 4.8, z + .47], .47)
      m.box(K.ochre, 4.68 * s, 4.85, z + .47, .72, .28, .73)
    }
    m.box(oak, 1.4 * s, 4.79, 0, .19, .38, 32)
    m.box(K.iron, s * 5.55, 4.65, 0, .18, .48, 32)
  }
  for (let z = -12; z <= 12; z += 4) {
    m.box(oak, 0, 4.25, z, 10.8, .43, .29)
    m.box(oak, 0, 4.792, z, 14, .366, .29)
    for (const s of sides) {
      m.beam('#754729', [s * 6.8, 4.746, z], [s * 4.62, 3.86, z], .278)
      m.box(K.iron, s * 4.8, 4.176, z, .22, .723, .36)
    }
  }
  // The spill runs under the bin, broken by the scoop of a hand.
  for (const s of sides) {
    const x = 5.4 * s, z = 14.02
    m.disc('#ae7737', x, .012, z, .74, .91, 13, .29)
    m.disc('#d7ac5c', x, .014, z, .536, .73, 12, .23)
    m.disc('#694d31', x - s * .28, .016, z - .43, .23, .48, 10, .13)
    for (let i = 0; i < 84; i++) {
      const a = x + rand() * 1.88 - .94, b = z - rand() * 1.67
      m.tri(i % 2 ? brass : K.bone, [a, .018, b], [a + .047, .018, b], [a + .063, .018, b + .061])
    }
  }
  // Raw gouges running across the old wheel ruts and into the missing saddle.
  for (const s of sides) for (let j = 0; j < 4; j++) {
    const z = -4.1 + j * .128, x = s * (.49 + j * .074)
    m.tri('#432f22', [x, .018, z], [x, .018, z + .078], [s * (2.85 + j * .28), .018, z - .84])
    m.tri('#ce9f58', [x, .019, z + .067], [x, .019, z + .101], [s * (2.4 + j * .24), .019, z - .624])
  }
  // The one with none on it is the second, where the gouges are; the far end is the scale's (R418).
  TREES.zs.forEach((z, i) => tree(m, z, i + 1))
  scale(m)
  for (const [x, z] of lights) shade(m, x, z, 3.04)
  for (const s of sides) {
    m.box(K.green, s * 3, 3.22, 15.89, 1.74, .54, .2)
    for (const t of sides) m.box(K.ochre, s * 3 + t * .5, 3.22, 15.78, .09, .54, .035)
  }
}

function wall(m: Cut) {
  m.panel(tar, 0, 2.5, 0, 4, 5)
  for (let i = 0; i < 10; i++) {
    const x = -1.8 + .4 * i
    m.panel(i % 3 ? '#96734e' : '#a98357', x, 3.4, .012, .387, 3.2)
    m.panel(i % 3 ? '#796041' : '#765438', x, .91, .012, .387, 1.82)
    streak(m, x, 1.78, .02, .046, .2 + .8 * Math.cos(i) ** 2, tar)
  }
  for (const y of [.3, 1.82, 3.71]) m.box(oak, 0, y, .08, 4, .19, .118)
  m.beam(oak, [-1.91, .32, .1], [1.71, 1.79, .1], .15, .125)
  m.box('#69422c', 1.8, 2.5, .12, .32, 5, .24)
  for (const y of [.3, 1.82, 3.71]) m.box(K.iron, 1.8, y, .16, .39, .25, .17)
}

function piece(m: Cut, own: number) {
  if (own === 0) {
    for (let i = 0; i < 6; i++) {
      const x = (i % 3 - 1) * .68, z = i < 3 ? .38 : .91, h = i < 3 ? 1.37 : .69 + .13 * i % .31
      m.lathe((k, j) => j === 2 ? '#648280' : k % 3 ? '#c5a572' : '#a28555',
        [[0, .26, .21, x, z], [h * .24, .33, .255, x, z], [h * .58, .32, .25, x, z], [h * .66, .32, .25, x, z], [h * .88, .26, .21, x, z], [h, .077, .06, x + .06, z], [h + .13, .14, .12, x + .1, z]], 8)
      m.post(tar, x + .06, h, z, .09, .07)
    }
    m.disc('#e6ad49', .33, .01, 1.14, .65, .127, 11)
    shade(m, 0, .55, 2.65)
  } else if (own === 1) {
    // A sloping hay crib, a dirty trough and teeth marks.
    m.box(oak, 0, .54, .65, 3.18, .45, 1.15)
    m.box('#584021', 0, .78, .72, 3.02, .04, .85)
    for (const s of sides) m.box(tar, s * 1.56, .72, .52, .2, 1.44, .83)
    m.box('#ad8c35', 0, 1.32, .41, 2.93, .96, .49)
    const rand = random(848)
    for (let i = 0; i < 73; i++) {
      const x = rand() * 2.63 - 1.33, y = 1.64 + rand() * .59
      m.tri(i % 3 ? '#dcb753' : '#877033', [x - .15, .81, .55], [x + .15, .81, .58], [x + rand() * .48 - .25, y, .4 + rand() * .56])
    }
    for (let i = -6; i <= 6; i++) m.beam(K.iron, [.24 * i, .76, .57], [.24 * i, 1.81, 1.05], .061)
    m.box(oak, 0, 1.8, 1.05, 3.12, .15, .13)
    for (let i = 0; i < 14; i++) streak(m, rand() * 2.56 - 1.28, .77, 1.231, .052, rand() * .19, tar)
  } else if (own === 2) {
    // Feed cart under a chute.
    m.box(K.green, 0, .74, .78, 1.55, .65, .9)
    m.box(K.bone, 0, 1.055, .78, 1.6, .07, .94)
    m.box(tar, 0, 1.09, .78, 1.47, .03, .85)
    for (const s of sides) {
      pipe(m, K.soot, .84 * s - .06, .84 * s + .06, .37, .85, .37, 12)
      pipe(m, K.lagging, .84 * s - .088, .84 * s + .088, .37, .85, .23)
      pipe(m, K.iron, .84 * s - .1, .84 * s + .1, .37, .85, .098)
    }
    m.beam(K.green, [0, 2.4, .34], [0, 1.39, .81], .69, .53)
    m.box(K.ochre, 0, 2.41, .43, 1.04, .14, .82)
    m.box(K.iron, 0, 3.7, .43, .86, 2.6, .76)
    m.post('#d6a841', 0, 1.21, .8, .42, .22, .07)
    m.box(K.iron, 0, 1.1, 1.29, 1.48, .088, .18)
  } else {
    // Bridles on pegs, with the bits still in them.
    m.box(oak, 0, 2.09, .153, 2.94, .21, .3)
    for (let i = 0; i < 4; i++) {
      const x = -1.1 + i * .73
      m.box(brass, x, 2.09, .386, .093, .118, .25)
      for (const t of sides) {
        m.beam(hide, [x, 2.166, .44], [x + t * .227, 1.6, .404], .043)
        m.beam(hide, [x + t * .227, 1.6, .404], [x + t * .19, .76, .42], .05)
        m.box(brass, x + t * .21, 1.31, .41, .086, .1, .092)
        m.at([x + t * .19, .76, .42], 0, () => m.lathe(brass, [[-.028, .11, .11], [.028, .11, .11], [.029, .065, .065], [-.027, .065, .065]], 8, false), 1, 0, PI / 2)
      }
      pipe(m, K.bright, x - .2, x + .2, .75, .42, .029)
      m.box(oak, x, 1.45, .42, .43, .08, .067)
    }
  }
}

export const stables: Room = {
  shell, wall, piece,
  lamps: () => [...lights.map(([x, z]) => lamp(x, 2.87, z, 'hall', z > 9 ? .3 : 2.8)), lamp(4.4, 2.9, 12.2, 'brood', .4)],
  local: own => own === 0 ? [lamp(0, 2.4, .84, 'ember')] : [],
  work(p) {
    const root = control('stables')
    part(root, p, [0, 0, 0], m => {
      m.box(K.iron, 0, 1.46, -.068, .694, 2.92, .56)
      m.box('#2c5048', 0, 1.51, .229, .644, 2.7, .076)
      m.box('#1e2b26', 0, 1.054, .27, .247, 1.04, .04)
      for (const s of sides) {
        m.box(K.ochre, s * .302, 1.02, .289, .04, 1.26, .05)
        for (let i = 0; i < 4; i++) m.beam(K.bone, [s * .25, .72 + i * .22, .293], [s * .116, .61 + i * .22, .293], .048, .02)
      }
      gauge(m, 0, 2.29, .284, .313, -.64)
      pipe(m, K.steel, -.282, .282, 1.026, .261, .107)
      // Ears of barley embossed on the loading plate.
      for (const s of sides) m.at([s * .185, 1.72, .29], 0, () => {
        m.box(brass, 0, .05, 0, .023, .31, .02)
        for (const t of sides) for (let i = 0; i < 3; i++) m.beam(brass, [0, i * .077, 0], [t * .084, i * .077 + .094, 0], .043, .018)
      }, .87, -s * .24)
      m.box(K.iron, 0, 2.44, -.24, 4.72, .15, .18)
    })
    const lever = part(root, p, [0, 1.026, .261], m => {
      for (const s of sides) m.beam(K.ochre, [s * .185, 0, 0], [s * .185, .324, .289], .081)
      grip(m, .324, .289, .306)
    })
    const grain = part(root, p, [0, 1.37, 0], m => {
      for (const s of sides) {
        const x = -2.9 + 5.4 * s
        m.box('#e6a334', x, .89, 1.39, .86, 1.78, .008)
        m.tri('#ffcf54', [x - .43, 1.776, 1.396], [x + .43, 1.776, 1.396], [x + .16, 1.9, 1.396])
        const rand = random(576)
        for (let i = 0; i < 88; i++) {
          const u = rand() * .77 + x - .39, y = rand() * 1.69
          m.tri(i % 3 ? brass : K.rust, [u - .031, y, 1.396], [u + .023, y, 1.396], [u, y + .07, 1.396])
        }
      }
    })
    return { root, pose(share, since) {
      lever.rotation.x = 1.57 * share
      grain.scale.y = 1 - .945 * clamp((since ?? 0) / HALL_WORK.runs.feed)
    } }
  },
  light: () => [lamp(-4.96, 2.22, 12.83, 'ember', 1.9)],
}
