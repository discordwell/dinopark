import { PI, arc, loft, random, type Cut, type V } from '../../ink.ts'
import { K, pipe } from '../../keeper.ts'
import { flat, lamp, lit, sides } from '../a-common.ts'
import { band, brass, courses, line, link, tar, wheel } from './range.ts'
import type { LaterRoom } from './seam.ts'

const bog = '#302521', oak = '#865037', cut = '#efb973', scale = '#505451'

// Replaceable teeth. A web of rust down the middle, the bevel still clean.
function tine(m: Cut, x: number, y: number, z: number, long: number) {
  m.box(K.iron, x, y + .16, z, .19, .38, .13)
  m.panel(K.bone, x, y + .23, z - .069, .079, .08)
  const tip: V = [x - .054, y - long, z + .06]
  const a: V = [x - .105, y, z], b: V = [x, y, z - .07], c: V = [x + .105, y, z], d: V = [x, y, z + .07]
  m.tri(K.bright, a, b, tip)
  m.tri(K.rust, b, c, tip)
  m.tri(K.steel, c, d, tip)
  m.tri(K.joint, d, a, tip)
}

export const cage: LaterRoom = {
  shell(m) {
    courses(m, 'cage', ['#5e5145', '#57463b', '#534538'], bog, 10, 7)
    for (const x of [-4.5, -1.5, 1.5, 4.5]) m.box(tar, x, 4.91, 0, .23, .18, 14)
    m.at([0, 0, -1.2], 0, () => {
      flat(m, tar, 0, .009, 0, 3.64, 3.51)
      m.box(K.iron, 0, 4.876, 0, 1.15, .248, 1.15)
      m.box(scale, 0, 4.736, 0, 1.22, .09, 1.22)
      // Hot slits between the floor bars throw a fan across the lip.
      for (let i = -6; i <= 6; i++) {
        const x = i * .23
        m.wash('#b37b3a', '#57463b', [x - .068, .011, -1.63], [x + .068, .011, -1.63], [x * 1.7 + .132, .011, -3.16], [x * 1.7 - .132, .011, -3.16])
        lit(m, () => m.panel('#bc672e', x, .16, -1.602, .14, .132))
      }
      const rand = random(642)
      for (let j = 0; j < 3; j++) for (let i = 0; i < 11; i++) {
        const x = 1.15 - j * .18 + rand() * .066, z = -1.69 - rand() * 2.39
        m.tri(i % 2 ? bog : cut, [x, .014, z], [x + .048, .014, z - .07], [x + .18, .014, z - .41])
      }
      m.box(K.iron, 0, .17, 0, 3.19, .34, 3.19)
      m.box(oak, 0, .35, 0, 3.1, .09, 3.12)
      m.box(tar, 0, .4, -.24, 2.41, .05, 2.05)
      lit(m, () => flat(m, '#ffac44', 0, .43, -.24, 2.22, 1.9))
      for (let i = -7; i <= 7; i++) m.box(scale, i * .15, .45, -.24, .104, .067, 1.94)
      for (let i = -5; i <= 5; i++) {
        m.box(i % 2 ? oak : '#653b2c', i * .26, 1.67, 1.46, .252, 2.64, .13)
        m.box(K.iron, i * .26, 3.04, 1.44, .084, .58, .1)
      }
      for (const y of [.56, 2.67, 3.31]) {
        m.box(scale, 0, y, 1.53, 3.16, .16, .14)
        for (const s of sides) m.box(K.iron, s * 1.48, y, 0, .17, .18, 3.1)
      }
      for (let i = -4; i <= 4; i++) m.box(scale, i * .31, 3.28, 0, .088, .1, 2.96)
      for (const s of sides) {
        const x = s * 1.49
        for (const z of [-1.48, 1.48]) {
          m.box(K.iron, x, 1.87, z, .225, 3.74, .225)
          for (const y of [.21, .64, 2.69, 3.36]) {
            m.box(K.rust, x, y, z, .254, .219, .25)
            for (const d of sides) m.box(K.steel, x, y, z + d * .13, .09, .086, .036)
          }
          m.beam(scale, [x, 3.31, z * .54], [x, 2.46, z], .13)
          m.beam(K.steel, [x, 3.68, z], [s * .47, 4.72, z * .32], .047)
        }
        for (let i = -4; i <= 4; i++) {
          const z = i * .29
          if (s > 0 && Math.abs(i) <= 1) line(m, K.steel, .098, [x, .5, z], [x, 1.42, i === 0 ? .433 : z * 1.81], [x, 2.01, i === 0 ? .32 : z * 1.56], [x, 2.68, z])
          else m.box(scale, x, 1.91, z, .098, 2.73, .098)
        }
        m.box(K.bright, s * 1.345, 2.23, -1.46, .06, 3.4, .085)
        for (let i = 0; i < 10; i++) m.panel(brass, x, .99 + i * .14, -1.6, i % 3 ? .072 : .18, .046)
        m.box(K.iron, s * 1.344, 1.54, -1.42, .12, 2.62, .12)
      }
      // Scoring where something tried to climb the boards, high on the inside.
      for (let j = 0; j < 4; j++) {
        const x = -.84 + j * .145
        m.tri(cut, [x, 2.52, 1.39], [x + .072, 2.45, 1.39], [x + .22, 1.6 + j * .093, 1.39])
        m.tri(bog, [x, 2.52, 1.38], [x + .025, 2.44, 1.38], [x + .22, 1.6 + j * .093, 1.38])
      }
      // Bow in the spring and the handle of the safety catch, on the blind side.
      for (const s of sides) {
        m.beam(K.iron, [s * 1.38, 2.62, 1.58], [s * .24, 1.3, 1.58], .145, .08)
        for (const y of [.73, 2.48]) m.box(K.rust, s * 1.24, y, 1.59, .27, .22, .087)
      }
      m.box(K.iron, 0, 1.61, 1.585, .42, 2.09, .064)
      wheel(m, K.steel, 0, 1.45, 1.626, .27, .073)
      wheel(m, K.iron, 0, 1.45, 1.67, .18, .028, 8)
      m.beam(brass, [0, 1.45, 1.69], [-.79, 1.15, 1.69], .096, .055)
      m.box(tar, -.79, 1.15, 1.69, .153, .29, .085)
      for (let i = 0; i < 10; i++) m.box(i % 2 ? K.joint : K.steel, 0, 1.87 + i * .065, 1.632, .18, .055, .052)
      // One pawl caught before the other.
      m.at([0, 2.29, -1.49], 0, () => {
        for (const y of [.16, 1.46]) m.box(K.rust, 0, y, 0, 2.67, .24, .15)
        for (let i = -4; i <= 4; i++) {
          m.box(K.steel, i * .28, .81, 0, .096, 1.18, .096)
          tine(m, i * .28, 0, -.04, i === -2 ? .17 : .45)
        }
      }, 1, .128)
      pipe(m, scale, -1.59, 1.59, 3.81, -1.4, .087)
      for (const s of sides) {
        pipe(m, K.rust, s - .12, s + .12, 3.81, -1.4, .237, 12)
        m.box(tar, s, 3.79 + s * .067, -1.57, .077, .47 - s * .133, .046)
      }
      m.box(K.iron, 0, 3.36, -.53, 3.1, .16, .16)
    })
  },
  lamps: () => [lamp(0, .86, -1.66, 'brood', 1.63)],
  stirs: {
    at: [0, 3.33, -1.73],
    draw(m) {
      m.box(K.iron, 0, -.43, 0, .048, .86, .05)
      for (let i = 0; i < 6; i++) link(m, 0, -.91 - i * .127, 0, .115, i % 2 ? 1.2 : -.27)
      line(m, K.bright, .065, [0, -1.45, 0], [0, -1.72, 0], [.14, -1.86, 0], [.25, -1.79, 0], [.26, -1.63, 0])
      m.lathe((i, j) => j === 2 ? K.bone : i % 3 ? '#904532' : '#bc6a40',
        [[-2.47, .09, .13, -.14], [-2.34, .29, .25, -.08], [-2.04, .245, .19, .04], [-1.94, .13, .14, .11], [-1.83, .07, .07, .15]], 9)
      m.beam(K.bone, [.11, -2, 0], [.21, -1.7, 0], .102)
      for (const s of sides) m.post(K.bone, .21 + s * .058, -1.691, 0, .085, .118, .062, 6)
    },
    pose(it, t) { it.rotation.y = .69 * Math.sin(t * .41); it.rotation.z = .038 * Math.sin(t * 1.6) },
  },
  piece(m) {
    for (const s of sides) {
      m.box(K.iron, s * 1.16, 1.34, .1, .12, 2.68, .17)
      m.box(scale, s * 1.16, .08, .3, .28, .16, .56)
    }
    for (const y of [1.05, 2.21]) {
      m.box(oak, 0, y + .14, .22, 2.77, .27, .14)
      for (let i = -3; i <= 3; i++) {
        if (i === 2 && y < 2) continue
        m.at([i * .368, y, .36], PI, () => tine(m, 0, 0, 0, .72))
        link(m, i * .368, y + .39, .35, .107)
      }
    }
  },
}

// The mill. The annual rings close off centre and three checks run in from the bark.
function endGrain(m: Cut, r: number, z: number) {
  m.at([0, 0, z], 0, () => {
    wheel(m, cut, 0, 0, 0, .93, .02, 16)
    for (let i = 1; i <= 7; i++) band(m, i % 3 ? '#b47d48' : '#965c36', .08 - i * .01, -.07, .016, i * .117, i * .117 - .024, 16)
    for (const a of [.84, 2.36, 4.5]) m.at([0, 0, .021], 0, () => m.tri(bog, [-.03, .9, 0], [.044, .92, 0], [.04, a * .12, 0]), 1, a)
  }, r)
}

function trunk(m: Cut) {
  const rand = random(21)
  loft(m, [[-3.4, 0, .65, .65], [-2.77, .025, .61, .625], [-.8, .01, .555, .59], [.36, 0, .56, .58], [2.22, -.027, .512, .56], [3.22, -.026, .54, .55]],
    (j, i) => [bog, oak, '#5d3523', '#743e27', '#392728'][(i * 7 + (j === 1 ? 1 : 0)) % 5]!, 16)
  m.at([0, 0, -3.413], PI, () => endGrain(m, .65, 0))
  endGrain(m, .543, 3.229)
  for (let i = 0; i < 16; i++) {
    const [s, c] = arc(i, 16)
    const a = -.31 - rand() * 2.85
    m.tri(i % 3 ? '#4b3021' : '#ac713c', [.659 * s, .667 * c, -3.4], [.64 * s + .075 * c, .64 * c - .075 * s, -3.4], [.65 * s, .66 * c, a])
  }
  m.panel(tar, 0, 0, -3.433, .053, 1.19)
  m.box(tar, 0, .14, -1.92, .052, .947, 3.06)
  for (const x of sides) m.beam(cut, [x * .048, .622, -3.4], [x * .048, .567, -.5], .031)
}

export const saw: LaterRoom = {
  shell(m) {
    courses(m, 'saw', ['#605448', '#6c5943', '#836547'], '#413934', 36, 4)
    for (let z = -7; z <= 7; z += 2) m.box(bog, 0, 4.87, z, 11.6, .24, .2)
    m.at([.3, 0, -1.2], 0, () => {
      flat(m, tar, 0, .008, 0, 1.65, 7.32)
      for (const s of sides) {
        m.box(K.iron, s * .573, .43, 0, .24, .86, 6.99)
        m.box(K.green, s * .6, .63, 0, .212, .41, 7)
        m.box(brass, s * .65, .779, 0, .14, .082, 7)
      }
      for (let i = -6; i <= 6; i++) {
        const z = i * .52
        pipe(m, K.steel, -.59, .59, .838, z, .136)
        pipe(m, K.iron, -.735, .735, .835, z, .064, 6)
      }
      // Toothed dogs keep the log from rolling off the live rollers.
      for (const s of sides) for (const z of [-3.29, 1.84, 3.05]) {
        const x = s * .634
        m.box(K.green, x, .96, z, .18, .51, .27)
        m.beam(K.iron, [x, 1.15, z], [s * .466, 1.34, z], .13, .14)
        m.beam(brass, [x, 1.18, z], [s * .69, 1.57, z], .092, .127)
        m.beam(K.steel, [s * .69, 1.55, z], [s * .48, 1.61, z], .072, .081)
        m.box(K.steel, x, .99, z - .134, .089, .089, .05)
      }
      m.box(K.iron, 0, .438, -3.38, 1.31, .66, .228)
      m.box(K.green, 0, .47, -3.505, .98, .49, .05)
      for (let i = -3; i <= 3; i++) m.panel(tar, .102 * i, .466, -3.533, .061, .3)
      m.at([0, 1.6, 0], 0, () => trunk(m))
      // The fan of chips has been walked through. A clear shoe-length at the bend.
      const rand = random(311)
      for (const s of sides) {
        for (let i = 0; i < 178; i++) {
          const x = .68 + 1.49 * rand() ** 2, z = .43 - rand() * (x + 2.79)
          if (s > 0 && Math.abs(x - 1.13 + z * .16) < .11 && Math.sin(z * 7) > .14) continue
          const h = .013 + rand() * .025
          m.tri(i % 3 ? '#b48551' : '#ffd688', [s * x, .01, z], [s * (x + .022), h, z + .08], [s * (x + .113), .01, z - .016])
        }
      }
      m.at([.483, 1.853, -2.33], PI / 2, () => {
        wheel(m, oak, 0, 0, 0, .194, .191, 9)
        wheel(m, cut, 0, 0, .098, .154, .02, 9)
        band(m, bog, 0, 0, .113, .126, .058, 9)
      }, 1, 0, -.442)
      // Saw head on a single narrow standard.
      m.box(K.iron, -.603, 2.49, .27, .216, 3.37, .45)
      m.box(K.green, -.635, 2.82, .27, .172, 2.69, .28)
      pipe(m, K.iron, -.71, .28, 2.557, .19, .152)
      pipe(m, brass, .1, .31, 2.557, .19, .1)
      m.at([0, 2.557, .19], PI / 2, () => {
        for (const s of sides) band(m, brass, 0, 0, s * .18, 1.585, 1.11, 40, -8, 8)
        for (let i = -8; i < 8; i++) {
          const [u, v] = arc(i, 40), [a, b] = arc(i + 1, 40)
          m.quad(K.rust, [u * 1.585, v * 1.585, -.18], [u * 1.585, v * 1.585, .18], [a * 1.585, b * 1.585, .18], [a * 1.585, b * 1.585, -.18])
        }
      })
      // Riveted cheek on the hood. Short inspection light on its open side.
      for (const s of sides) m.at([s * .19, 2.557, .19], s * PI / 2, () => {
        band(m, tar, 0, 0, 0, 1.516, 1.449, 40, -8, 8)
        for (let i = -7; i <= 7; i += 2) {
          const [x, y] = arc(i, 40)
          wheel(m, K.bright, x * 1.248, y * 1.248, .014, .037, .036, 6)
        }
      })
      m.box(K.iron, .46, 3.58, -.61, .6, .13, .42)
      lit(m, () => m.box('#81c5cf', .673, 3.49, -.61, .125, .059, .34))
      m.box(K.iron, 0, 4.49, .18, .26, 1.02, .28)
      m.box(K.iron, .15, 3.74, -4.16, 2.66, .11, .12)
      for (const x of [-.9, 1.2]) m.box(tar, x, 4.38, -4.16, .044, 1.24, .044)
      m.box(K.iron, 1.43, 2.91, -4.16, .16, 1.78, .19)
      lit(m, () => m.box('#ddfffc', 1.354, 2.86, -4.16, .137, 1.41, .134))
    })
  },
  lamps: () => [lamp(1.51, 2.53, -5.49, 'cold', 1.89), lamp(1.02, 3.27, -1.89, 'cold', .49)],
  stirs: {
    at: [.3, 2.557, -1.01],
    draw(m) {
      wheel(m, K.steel, 0, 0, 0, 1.304, .065, 40)
      for (const s of sides) {
        band(m, K.bright, 0, 0, .036 * s, 1.302, 1.211, 40)
        band(m, scale, 0, 0, .037 * s, .46, .36, 20)
      }
      for (let i = 0; i < 40; i++) {
        const [a, b] = arc(i, 40), [c, d] = arc(i + 1, 40)
        m.tri(K.bright, [a * 1.28, b * 1.28, 0], [c * 1.29, d * 1.29, 0], [c * 1.468, d * 1.468, 0])
      }
    },
    pose(it, t) { it.rotation.order = 'YXZ'; it.rotation.y = PI / 2; it.rotation.z = -.056 * t - .025 * Math.sin(1.7 * t) },
  },
  piece(m) {
    m.box(bog, 0, .134, .445, 2.59, .26, .88)
    for (const s of sides) m.box(K.iron, s * 1.188, .79, .43, .094, 1.57, .66)
    for (let i = 0; i < 3; i++) {
      const r = .78 - i * .094
      m.at([(i - 1) * .47, .261 + r, .155 + i * .265], 0, () => {
        wheel(m, oak, 0, 0, 0, r, .244, 16)
        endGrain(m, r, .124)
        if (!i) line(m, K.iron, .038, [-.3, .26, .139], [-.33, .26, .219], [-.23, .456, .211], [-.19, .45, .134])
      })
    }
  },
}

// The forcing beds. The underside of a cap is luminous, the crown waxy and thin.
function cap(m: Cut, x: number, z: number, h: number, lean: number, broad: number, old = false) {
  const n = old ? 10 : 6, top = h - .21 * broad
  m.at([x, .58, z], 0, () => {
    const r = old ? .129 : .061
    m.lathe((i, j) => j === 0 ? '#778863' : i % 3 ? '#c3dcc0' : '#789987',
      [[0, r * 1.53, r * 1.4], [h * .26, r, r, lean * .17], [h * .67, r * .84, r * .77, lean], [top, r * 1.15, r, lean]], 5, false)
    m.at([lean, top, 0], 0, () => {
      m.lathe((i, j) => j === 0 ? '#b4d9ac' : i % 3 ? '#d4e6c6' : '#90baa0',
        [[-.09, .51, .48], [-.012, .462, .453], [.304, .239, .205], [.336, .001, .001]], n, false)
      if (old) {
        // Torn veil and its collar on old stems. The strands get longer in the dark.
        m.lathe('#8cb098', [[-.392, .20, .19], [-.207, .063, .06]], 8, false)
        for (let i = 0; i < n; i++) {
          const [s, c] = arc(i, n), [u, v] = arc(i + .76, n)
          const length = .15 + .241 * Math.cos(i * 7.82 + z) ** 2
          m.tri(i % 2 ? '#88b596' : '#cfdb9c', [s * .475, -.08, c * .449], [u * .49, -.079, v * .45], [s * .377, -length, c * .36])
        }
      }
      lit(m, () => {
        for (let i = 0; i < n; i++) {
          const [a, b] = arc(i, n), [c, d] = arc(i + 1, n)
          m.quad('#87d5a6', [a * .511, -.096, b * .481], [c * .511, -.096, d * .481], [c * .465, -.011, d * .456], [a * .465, -.011, b * .456])
          m.tri(i % 2 ? '#7eeaba' : '#bafad5', [a * .51, -.095, b * .48], [c * .51, -.095, d * .48], [0, -.177, 0])
        }
      })
    }, broad, .13 - lean * .73)
  })
}

export const caps: LaterRoom = {
  shell(m) {
    courses(m, 'caps', ['#393f35', '#434c42', '#3b443f'], tar, 14, 14)
    const rand = random(864)
    for (const x of [-2.6, 0, 2.6]) {
      m.box(K.moss, x, .27, -1.4, 1.19, .54, 5)
      m.box('#261f20', x, .556, -1.4, 1.16, .058, 4.98)
      flat(m, tar, x, .009, -1.4, 1.38, 5.23)
      for (const s of sides) {
        m.box(K.steel, x + s * .562, .542, -1.4, .073, .132, 5)
        m.box(K.steel, x, .542, -1.4 + s * 2.46, 1.2, .132, .08)
        for (let i = 0; i < 5; i++) m.box(K.iron, x + s * .59, .274, -3.76 + i * 1.18, .052, .55, .073)
      }
      for (let i = 0; i < 7; i++) {
        const big = i % 3 === 1, side = i % 2 ? -1 : 1, z = -3.55 + i * .7
        const h = big ? 1.07 + rand() * .94 + (x === 0 ? .62 : 0) : .37 + rand() * .47
        if (x === 0 && i === 4) cap(m, x - .116, z, 1.46, .081, 1.24, true)
        else if (x === 0 && i === 3) cap(m, x + .24, z, 1.325, -.094, 1.04, true)
        else if (x === 0 && i === 5) cap(m, x - .27, z, 1.79, .066, .863, true)
        else cap(m, x + side * .19, z, h, -side * .29, big ? 1.03 : .631, big)
        if (!big && i !== 6) cap(m, x - side * .24, z - .177, .23 + rand() * .34, side * .131, .426)
      }
      const soil = random(48 + Math.round(10 * x))
      for (let i = 0; i < 65; i++) {
        const a = x + soil() * .934 - .467, b = -3.77 + soil() * 4.65
        m.tri(i % 4 ? '#76593b' : K.mint, [a, .59, b], [a + .076, .595, b + .046], [a - .039, .614, b + .156])
      }
      m.box(K.iron, x, 4.728, 0, .144, .144, 14)
      for (const z of [-3.3, -1.2, .86]) {
        m.box(tar, x, 4.84, z, .216, .316, .217)
        m.post(K.rust, x, 4.565, z, .145, .213, .066, 6)
      }
    }
  },
  lamps: () => [lamp(0, 2.12, -3, 'glass', 1.12), lamp(-2.6, 1.45, -.77, 'glass', .8), lamp(2.41, 1.08, -3.15, 'glass', .66)],
  stirs: {
    at: [-2.6, 4.47, -1.2],
    draw(m) { m.lathe(K.mint, [[-.039, .022, .022], [0, .04, .04], [.107, .004, .004]], 5) },
    pose(it, t) {
      const fall = Math.max(0, (t * .147 % 1) * 8 - 7)
      it.position.y = 4.426 - fall * fall * 3.84
      it.scale.y = .59 + 1.21 * fall
    },
  },
  piece(m) {
    m.box(K.moss, 0, .47, .39, 2.39, .94, .774)
    m.box(K.steel, 0, .937, .39, 2.4, .062, .78)
    for (const s of sides) {
      m.panel(K.green, s * .58, .48, .788, 1.095, .754)
      m.box(K.bone, s * .21, .71, .77, .21, .045, .056)
    }
    m.disc(K.soot, .452, .97, .41, .196, .201, 12, .09)
    m.at([.45, .391, .42], 0, () => {
      cap(m, -.061, 0, .465, .047, .362)
      cap(m, .079, .084, .248, -.023, .204)
    })
    for (let i = -2; i <= 2; i++) {
      if (i === 1) continue
      m.at([i * .452, .974, .41], 0, () => {
        m.lathe((j, k) => k === 0 ? K.moss : j === 2 ? K.bright : K.water,
          [[0, .184, .184], [.29, .197, .197], [.543, .19, .19], [.614, .125, .125]], 10)
        m.post(K.iron, 0, .64, 0, .155, .073)
        m.panel(K.bone, 0, .217, .196, .168, .118)
        m.panel(K.mint, .081, .427, .171, .031, .182)
      })
    }
  },
}
