import { HALL_WORK } from '../../../../../core/data/halls.ts'
import { control } from './control.ts'
import { breaker, ease } from './part2-common.ts'
import { PI, arc, loft, random, type Cut, type V } from '../../ink.ts'
import { K, pipe } from '../../keeper.ts'
import { clamp, flat, lamp, lit, part, sides } from '../a-common.ts'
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
        m.wash('#795d3c', '#57463b', [x - .068, .011, -1.63], [x + .068, .011, -1.63], [x * 1.7 + .132, .011, -3.16], [x * 1.7 - .132, .011, -3.16])
        lit(m, () => m.panel('#924827', x, .16, -1.602, .14, .132))
      }
      const rand = random(642)
      for (let j = 0; j < 3; j++) for (let i = 0; i < 11; i++) {
        const x = 1.15 - j * .18 + rand() * .066, z = -1.69 - rand() * 2.39
        m.tri(i % 2 ? bog : cut, [x, .014, z], [x + .048, .014, z - .07], [x + .18, .014, z - .41])
      }
      m.box(K.iron, 0, .17, 0, 3.19, .34, 3.19)
      m.box(oak, 0, .35, 0, 3.1, .09, 3.12)
      m.box(tar, 0, .4, -.24, 2.41, .05, 2.05)
      lit(m, () => flat(m, '#d58843', 0, .43, -.24, 2.22, 1.9))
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
      pipe(m, scale, -1.59, 1.59, 3.81, -1.4, .087)
      for (const s of sides) {
        pipe(m, K.rust, s - .12, s + .12, 3.81, -1.4, .237, 12)
      }
      m.box(K.iron, 0, 3.36, -.53, 3.1, .16, .16)
    })
  },
  lamps: () => [lamp(-.197, .762, -1.372, 'brood', .842)],
  thing(p) {
    const root = control('cage')
    part(root, p, [0, 0, 0], m => {
      m.box(K.iron, 0, 1.44, .226, .373, .656, .148)
      m.box(K.rust, 0, 1.44, .295, .278, .533, .083)
      wheel(m, tar, -.086, 1.484, .336, .121, .083)
      wheel(m, K.steel, -.086, 1.484, .39, .057, .045)
      m.box(K.steel, .416, 1.577, .257, .035, 2.286, .039)
      // Two stop blocks on the counterweight guide.
      for (const y of [.386, 2.253]) m.box(K.rust, .416, y, .245, .279, .064, .173)
      // Rod leads from the catch along the side of the trap.
      line(m, K.steel, .041, [.061, 1.65, .27], [.061, 2.733, .265], [2.64, 2.733, .265], [2.64, 3.72, .265])
      for (const x of [.061, 2.64]) wheel(m, brass, x, 2.733, .258, .096, .078)
    })
    const catchArm = part(root, p, [-.086, 1.484, .398], m => {
      m.beam(brass, [0, 0, 0], [.081, -.239, 0], .085, .054)
      pipe(m, K.ochre, -.055, .208, -.239, .032, .061)
      lit(m, () => pipe(m, '#ab8650', .006, .135, -.239, .032, .064))
      m.beam(K.steel, [0, 0, 0], [.138, .154, -.061], .041)
    })
    // Local +X runs towards the gate. One pawl caught before the other.
    const gate = part(root, p, [2.69, 2.29, -1.3], m => {
      for (const y of [.16, 1.46]) m.box(K.rust, 0, y, 0, 2.67, .24, .15)
      for (let i = -4; i <= 4; i++) {
        m.box(K.steel, i * .28, .81, 0, .096, 1.18, .096)
        tine(m, i * .28, 0, -.04, i === -2 ? .17 : .45)
      }
    })
    gate.rotation.order = 'YXZ'
    gate.rotation.y = -PI / 2
    const belts = part(root, p, [2.77, 3.91, -1.3], m => {
      for (const s of sides) m.box(tar, 0, -.5, s, .045, 1, .091)
    })
    const weight = part(root, p, [.416, .648, .257], m => {
      m.box(K.iron, 0, 0, 0, .232, .46, .153)
      m.box(K.rust, 0, .183, 0, .251, .078, .17)
      m.box(K.lagging, 0, -.147, 0, .24, .06, .161)
    })
    const bait = part(root, p, [1.73, 3.33, -1.3], m => {
      m.box(K.iron, 0, -.43, 0, .048, .86, .05)
      for (let i = 0; i < 6; i++) link(m, 0, -.91 - i * .127, 0, .115, i % 2 ? 1.2 : -.27)
      line(m, K.bright, .065, [0, -1.45, 0], [0, -1.72, 0], [.14, -1.86, 0], [.25, -1.79, 0], [.26, -1.63, 0])
      m.lathe((i, j) => j === 2 ? K.bone : i % 3 ? '#904532' : '#bc6a40',
        [[-2.47, .09, .13, -.14], [-2.34, .29, .25, -.08], [-2.04, .245, .19, .04], [-1.94, .13, .14, .11], [-1.83, .07, .07, .15]], 9)
      m.beam(K.bone, [.11, -2, 0], [.21, -1.7, 0], .102)
      for (const s of sides) m.post(K.bone, .21 + s * .058, -1.691, 0, .085, .118, .062, 6)
    })
    function pose(share: number, since: number | null) {
      const t = since ?? 0
      catchArm.rotation.z = 1.414 * (since === null ? share : 1 - ease((t - .37) / .49))
      const fall = clamp(t / .224) ** 2 * (1 - ease((t - .349) / .547))
      gate.position.y = 2.29 - 1.34 * fall
      gate.rotation.z = .128 * (1 - fall)
      belts.scale.y = .295 + 1.34 * fall
      weight.position.y = .648 + 1.34 * fall
      const shock = Math.max(0, t - .222)
      bait.rotation.z = .194 * Math.sin(shock * 4.83) * Math.exp(-shock * .81)
      bait.rotation.y = -PI / 2 + .39 * Math.sin(shock * 3.02) * Math.exp(-shock * .63)
    }
    pose(0, null)
    return { root, pose }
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
      lit(m, () => m.box('#609ba7', .673, 3.49, -.61, .125, .059, .34))
      m.box(K.iron, 0, 4.49, .18, .26, 1.02, .28)
      m.box(K.iron, .15, 3.74, -4.16, 2.66, .11, .12)
      for (const x of [-.9, 1.2]) m.box(tar, x, 4.38, -4.16, .044, 1.24, .044)
      m.box(K.iron, 1.43, 2.91, -4.16, .16, 1.78, .19)
      lit(m, () => m.box('#a3cdcd', 1.354, 2.86, -4.16, .137, 1.41, .134))
    })
  },
  lamps: () => [lamp(1.51, 2.53, -5.49, 'cold', .857), lamp(1.02, 3.27, -1.89, 'cold', .436)],
  thing(p) {
    const root = control('saw'), throwSwitch = breaker(root, p, 1.15, .5)
    const blade = part(root, p, [2.71, 2.557, -.3], m => {
      wheel(m, K.steel, 0, 0, 0, 1.304, .065, 40)
      for (const s of sides) {
        band(m, K.bright, 0, 0, .036 * s, 1.302, 1.211, 40)
        band(m, scale, 0, 0, .037 * s, .46, .36, 20)
      }
      for (let i = 0; i < 40; i++) {
        const [a, b] = arc(i, 40), [c, d] = arc(i + 1, 40)
        m.tri(K.bright, [a * 1.28, b * 1.28, 0], [c * 1.29, d * 1.29, 0], [c * 1.468, d * 1.468, 0])
      }
      // The dark sector and the witness line on its boss give the speed away.
      for (const s of sides) {
        band(m, K.joint, 0, 0, .039 * s, 1.112, .46, 40, 0, 2)
        band(m, brass, 0, 0, .041 * s, .464, .191, 40, 0, 2)
        for (let j = 0; j < 6; j++) {
          const [x, y] = arc(j, 6)
          wheel(m, tar, x * .321, y * .321, s * .047, .05, .022, 6)
        }
      }
    })
    part(root, p, [0, 0, 0], m => {
      // The clear cover got knocked off the contactor. Only its hinge remains.
      for (let i = -2; i <= 2; i++) pipe(m, i % 2 ? K.rust : K.steel, .076 * i - .034, .076 * i + .034, 1.318, .369, .027)
      m.box(K.moss, 0, .879, .249, .57, .72, .232)
      line(m, tar, .049, [.18, .731, .383], [.298, .512, .398], [.61, .456, .398], [.78, .662, .382])
      m.box(K.iron, .919, .544, .323, .632, .634, .179)
      wheel(m, tar, .919, .544, .42, .298, .076, 16)
      for (let i = -3; i <= 3; i++) m.box(K.steel, .919, .544 + i * .078, .499, .611, .024, .03)
    })
    const fan = part(root, p, [.919, .544, .463], m => {
      wheel(m, brass, 0, 0, 0, .063, .051)
      for (let i = 0; i < 5; i++) m.at([0, 0, 0], 0, () =>
        m.quad(K.steel, [0, .041, 0], [-.087, .244, .012], [.041, .264, -.008], [.042, .043, -.01]), 1, i * PI * .4)
    })
    return { root, pose(share, since) {
      throwSwitch(share, since)
      // Half a second to wind up, two to coast. A whole number of turns before the next start.
      const end = HALL_WORK.runs.drum, t = Math.min(since ?? 0, end)
      const spin = t < .5 ? t * t : t - .25 - Math.max(0, t - end + 2) ** 2 / 4
      blade.rotation.z = -PI * 2 * 173 * spin / (end - 1.25)
      fan.rotation.z = -2 * blade.rotation.z
    } }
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

// The feed house. Each fold rolls away from the wet slit, its underside in the shade.
const stem = '#cec59f', bruise = '#716244', meal = '#ada17d'
function ears(m: Cut, x: number, y: number, z: number, yaw: number, count: number) {
  m.at([x, y, z], yaw, () => {
    for (let j = 0; j < count; j++) {
      const k = (j % 2 ? 1 : -1) * (.043 + j * .018), h = j * .086
      const root: V = [0, h - .127, -.056], fold: V = [k, h + .017, .149]
      const edge = (i: number): V => {
        const [s, c] = arc(i - 2, 9)
        return [k + s * .227, h + c * .079 - .025 * s, .066 + c * (.21 - j * .019)]
      }
      for (let i = 0; i < 4; i++) {
        const a = edge(i), b = edge(i + 1)
        m.tri(i % 2 ? meal : stem, fold, a, b)
        m.tri(i % 2 ? bruise : '#998565', root, b, a)
      }
      for (const i of [0, 4]) m.tri(meal, root, edge(i), fold)
    }
  })
}

function sack(m: Cut, z: number, y: number, turn: number) {
  m.at([0, y, z], turn, () => {
    m.lathe((i, j) => j === 3 ? K.rust : i % 3 ? '#615238' : '#453e2a',
      [[0, .159, .161], [.12, .284, .256], [.794, .257, .267, .064], [1.009, .071, .073], [1.12, .123, .128]], 7)
    m.box(tar, 0, (4.73 - y + 1) / 2, 0, .031, 4.73 - y - 1, .031)
    m.tri(tar, [-.142, .732, .252], [.181, .741, .249], [-.013, .128, .268])
    ears(m, -.043, .427, .238, -.263, 4)
    ears(m, .095, .69, .235, .34, 3)
    // A wet, folded lip, and a ribbon of cloth pulled down into the split.
    m.tri('#95865b', [-.149, .752, .252], [-.043, .525, .296], [-.221, .139, .37])
    for (let i = 0; i < 6; i++) {
      const x = i * .047 - .116
      m.tri(K.bright, [x, .542, .391], [x + .026, .559, .388], [x + .037, .261, .363])
    }
    for (const s of sides) {
      m.lathe(meal, [[-.121 + s * .095, .054, .039, s * .143, .389], [.149, .077, .059, s * .094, .312], [.416, .072, .066, s * .066, .193]], 5)
    }
  })
}

export const caps: LaterRoom = {
  shell(m) {
    courses(m, 'caps', ['#252b26', '#31352c', '#34362f'], tar, 12, 6)
    const rand = random(734)
    for (const x of [-2.6, 0, 2.6]) m.at([x, 0, 0], 0, () => {
      flat(m, tar, 0, .009, -1.4, 1.44, 5.2)
      m.box('#353c2f', 0, .264, -1.4, 1.192, .528, 5)
      m.box('#211e16', 0, .538, -1.4, 1.16, .062, 4.94)
      for (const s of sides) {
        m.box(K.joint, s * .568, .52, -1.4, .077, .164, 5)
        m.box(K.steel, 0, .533, -1.4 + s * 2.46, 1.202, .121, .08)
        for (let i = 0; i < 4; i++) m.box(K.iron, s * .59, .283, -3.751 + i * 1.558, .061, .566, .091)
      }
      m.box(K.iron, 0, 4.809, 0, .112, .215, 14)
      // The feed was taken from the near end. Some of the stumps have wept black.
      const rows = x === 0 ? 4 : 10
      for (let j = 0; j < rows; j++) for (let i = -1; i <= 1; i++) {
        const dx = .321 * i + (rand() - .5) * .087, z = -3.589 + j * .465 + rand() * .109
        const short = x < 0 ? j < 5 : x > 0 ? j < 1 : j < 2
        const h = short ? .089 + .094 * rand() : .479 + rand() * .484
        const bend = (rand() - .5) * .214
        m.lathe((u, k) => u === 0 ? '#dbd2b1' : !k ? bruise : u % 3 ? meal : stem,
          [[.537, .115, .112, dx, z], [.565 + h * .51, .081, .084, dx + bend * .39, z + .041],
            [.566 + h, short ? .096 : .052, .083, dx + bend, z]], 5)
        if (!short) {
          m.tri('#e2d9c7', [dx - .046, .63, z - .079], [dx - .023, .648, z - .094], [dx + bend - .019, h + .536, z - .075])
          m.tri('#7a7355', [dx + .033, .714, z + .113], [dx + .073, .664, z + .081], [dx + bend, .557 + h, z + .076])
        }
        if (short) m.disc(rand() < .18 ? '#322a22' : stem, dx + bend, .572 + h, z, .066, .062, 5)
        else ears(m, dx + bend, .564 + h, z, PI + (rand() - .5) * 2.13, 2)
      }
      if (x) {
        sack(m, -2.771, 1.658, x > 0 ? -2.39 : 2.49)
        sack(m, -.415, 1.823, x > 0 ? -1.59 : 2.19)
      }
    })
    // Behind the centre bed, a slot under the screw conveyor to the upper pen.
    m.box(K.iron, 0, 1.92, -1.423, 1.144, 2.749, .63)
    // Sheets screwed over the auger. One lower corner has been peeled back.
    for (let i = 0; i < 3; i++) {
      const y = 1.023 + i * .87
      m.panel(i % 2 ? K.moss : '#464837', 0, y, -1.744, 1.063, .819)
      for (const x of [-.463, .463]) for (const dy of [-.337, .337]) m.panel(K.steel, x, y + dy, -1.752, .047, .048)
    }
    for (let j = 0; j < 5; j++) m.panel(tar, 0, 2.54 + j * .099, -1.754, .649, .05)
    m.tri(tar, [-.523, .632, -1.754], [-.523, 1.132, -1.754], [-.127, .632, -1.754])
    m.tri(K.joint, [-.523, 1.132, -1.754], [-.127, .632, -1.754], [-.178, .967, -1.917])
    m.box(tar, 0, 3.845, -1.648, 1.119, 1.292, .207)
    m.box(K.joint, 0, 3.251, -1.301, 1.051, .083, .491)
    for (let i = -3; i <= 3; i++) m.box(K.iron, i * .128, 3.832, -1.519, .036, 1.091, .038)
    m.box(K.moss, 0, 4.652, -1.42, 1.124, .693, .646)
    for (const s of sides) {
      m.box(K.steel, s * .52, 2.439, -1.329, .106, 3.814, .534)
      m.box(K.iron, s * .556, 2.413, -.821, .089, 3.707, .109)
      m.box(K.joint, s * .536, 4.226, -.934, .166, .216, .752)
      m.box(K.iron, s * .544, .823, .91, .113, .624, .251)
    }
    m.box(K.iron, 0, 1.038, .988, 1.184, .181, .183)
    m.box(tar, 1.294, 3.625, -2.145, .039, 2.75, .039)
    m.post(K.iron, 1.294, 2.336, -2.145, .201, .232, .096, 8)
    lit(m, () => m.post('#abc5b6', 1.294, 2.202, -2.145, .136, .087, .143))
  },
  lamps: () => [lamp(1.296, 2.074, -2.179, 'cold', .58)],
  thing(p) {
    const root = control('caps')
    part(root, p, [0, 1.012, .257], m => {
      pipe(m, K.steel, -.255, .255, 0, 0, .059)
      for (const x of [-.225, .225]) m.box(K.rust, x, 0, 0, .063, .139, .094)
    })
    const lever = part(root, p, [0, 1.007, .263], m => {
      for (const s of sides) m.beam(K.ochre, [s * .141, 0, 0], [s * .141, .143, .169], .044)
      pipe(m, brass, -.218, .218, .143, .169, .054)
      lit(m, () => pipe(m, '#947647', -.119, .119, .143, .169, .057))
    })
    // The whole trough rises, then pivots just above the lower lip of the chute.
    const box = part(root, p, [0, 1.028, -1.632], m => {
      m.box(K.moss, 0, -.04, .81, .946, .08, 1.62)
      for (const s of sides) {
        m.box(K.green, s * .455, .146, .81, .07, .363, 1.619)
        m.box(K.steel, s * .455, .339, .81, .082, .042, 1.621)
        pipe(m, brass, s * .521 - .069, s * .521 + .069, 0, 0, .089)
      }
      m.box('#59482a', 0, .166, 1.59, .86, .345, .071)
      for (const x of [-.33, .33]) m.box(K.iron, x, .141, 1.637, .069, .371, .039)
    })
    const load = part(root, p, [0, 1.028, -1.632], m => {
      const rand = random(503)
      for (let j = 0; j < 4; j++) for (let i = -1; i <= 1; i++) {
        m.at([i * .252, .11 + j * .16, .219 + rand() * .371], 0, () => {
          loft(m, [[0, 0, .091, .094], [.41, .03, .077, .068], [.836, 0, .116, .096]], j % 2 ? meal : stem, 6)
          ears(m, 0, .031, .836, 0, 2)
        }, 1, .088 * i)
      }
    })
    const chains = part(root, p, [0, 4.19, -1.631], m => {
      for (const s of sides) m.box(K.steel, s * .566, -.5, 0, .031, 1, .033)
    })
    function pose(share: number, since: number | null) {
      const t = (since ?? 0) / HALL_WORK.runs.feed
      lever.rotation.x = share * 1.56
      const rise = ease(t / .574), tilt = ease((t - .558) / .286), slide = ease((t - .687) / .281)
      const y = 1.028 + 2.272 * rise
      box.position.y = y
      chains.scale.y = 4.19 - y
      box.rotation.x = -1.118 * tilt
      load.rotation.x = box.rotation.x
      // As the stems pass the lip, their ends vanish into the slot and the
      // rest follow. The opening is an opaque recess under the screw.
      load.position.set(0, y + .038 * slide, -1.632 - slide * .812)
      load.scale.z = 1 - slide * .934
      load.visible = slide < 1
    }
    pose(0, null)
    return { root, pose }
  },
  piece(m) {
    // A guillotine for cutting the wet stalks to length.
    m.box(K.moss, 0, .436, .389, 2.367, .872, .756)
    m.box(K.steel, 0, .901, .387, 2.395, .071, .757)
    m.box(tar, .16, .944, .421, 1.937, .023, .481)
    for (const s of sides) {
      m.box(K.iron, s * .873, 1.445, .361, .112, 1.086, .145)
      m.box(bruise, s * .873, 1.661, .388, .166, .198, .214)
    }
    m.box(K.iron, 0, 1.917, .381, 1.939, .158, .166)
    m.box(K.steel, 0, 1.576, .334, 1.674, .373, .051)
    m.box(K.bright, 0, 1.404, .342, 1.653, .064, .043)
    for (let i = -2; i <= 2; i++) m.at([i * .254, 1.021, .169], 0, () => {
      loft(m, [[0, 0, .09, .076], [.316, .03, .074, .078], [.56, 0, .106, .083]], meal, 6)
      ears(m, 0, .083, .179, PI / 2, 2)
    })
  },
}
