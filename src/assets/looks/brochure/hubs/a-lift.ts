import { random, type Cut, type V } from '../ink.ts'
import { K } from '../keeper.ts'
import { gauge, lamp, lit, sides } from '../halls/a-common.ts'
import { line, oval } from './common.ts'
import type { Corner, Third } from './seam.ts'

const night = '#122431', sea = '#205060', enamel = '#aa4924', tar = '#172025'

function cabin(m: Cut, loose: boolean, color: string) {
  m.box(tar, 0, -.009, 0, .071, .022, .032)
  if (loose) {
    line(m, K.bright, .008, [-.024, 0, .015], [-.088, -.044, .015])
    line(m, K.soot, .006, [.023, 0, .015], [.021, -.034, .015], [.035, -.043, .015])
  } else m.box(K.steel, 0, -.031, 0, .012, .066, .018)
  m.at([loose ? -.045 : 0, -.06, 0], 0, () => {
    m.box(tar, 0, -.058, 0, .143, .114, .093)
    m.box(color, 0, -.101, 0, .142, .044, .096)
    m.box(color, 0, 0, 0, .15, .018, .1)
    m.panel(K.bone, 0, -.086, .049, .14, .008)
    lit(m, () => {
      for (const s of sides) m.panel(K.amber, s * .033, -.044, .048, .056, .052)
      m.at([.072, -.044, 0], 1.571, () => m.panel('#ffb043', 0, 0, 0, .076, .052))
    })
  }, 1, loose ? -.337 : 0)
}

function leak(m: Cut) {
  // A star in the glass, one ray finds the seal below it.
  line(m, K.bright, .006, [-.151, .273, 0], [-.078, .181, 0], [-.09, .123, 0], [0, 0, 0], [.017, -.113, 0], [.138, -.218, 0])
  line(m, K.bright, .004, [-.227, -.109, 0], [-.092, -.035, 0], [0, 0, 0], [.114, .079, 0])
  line(m, K.water, .014, [0, 0, -.003], [-.016, -.197, -.003], [.004, -.354, -.003])
  const rand = random(93)
  for (let i = 0; i < 11; i++) {
    const x = rand() * .093 - .055, y = -.329 * rand()
    oval(m, '#87afa5', x, y, .002, .005, .01, 5)
  }
}

function model(m: Cut, wrong: Third) {
  for (const s of sides) {
    m.box(K.iron, -1 + s * .447, .508, -.407, .081, 1.016, .105)
    m.box(tar, -1 + s * .447, .041, -.407, .138, .082, .508)
    m.box(K.steel, -1 + s * .559, 1.597, -.188, .037, 1.245, .037)
  }
  m.box(K.green, -1, .963, -.414, 1.188, .154, .532)
  m.box(K.iron, -1, 2.22, -.414, 1.188, .085, .532)
  m.box(night, -1, 1.595, -.659, 1.157, 1.18, .049)
  lit(m, () => m.panel('#b0ded6', -1, 2.167, -.238, 1.04, .022))
  // A contour model of the hill. Mist in three folds, sea well below.
  const rand = random(322)
  oval(m, '#8da4a0', -1.326, 1.887, -.623, .111, .111, 14)
  for (let j = 0; j < 3; j++) {
    const z = -.613 + j * .073
    const ridge = Array.from({ length: 13 }, (_, i) => 1.471 + .211 * rand() - .176 * j + i * .031)
    for (let i = 0; i < 12; i++) {
      const x = -1.57 + .095 * i, h = ridge[i]!, k = ridge[i + 1]!
      m.quad(['#346176', '#203c4a', '#193535'][j]!, [x, 1.04, z], [x + .095, 1.04, z], [x + .095, k, z], [x, h, z])
      m.tri(j === 2 ? K.moss : sea, [x, h, z + .001], [x + .095, k, z + .001], [x + .033, 1.04, z + .036])
    }
  }
  for (let i = 0; i < 28; i++) {
    const x = -1.526 + 1.047 * rand(), y = 1.036 + .227 * (x + 1.526) + .085 * rand()
    m.panel(tar, x, (y + 1.04) / 2, -.435, .013, y - 1.035)
    m.tri(tar, [x - .031, y, -.431], [x + .039, y, -.431], [x, y + .064 + rand() * .141, -.436])
  }
  // The two runs pass each other under the crossheads.
  for (const x of [-1.484, -.991, -.526]) {
    const y = 1.447 + (x + 1.565) * .6
    for (const s of sides) m.beam(tar, [x + .08 * s, 1.043, -.403], [x + s * .017, y, -.403], .019)
    m.box(K.steel, x, y - .104, -.409, .018, .223, .027)
    for (let j = 0; j < 2; j++) {
      m.box(tar, x, y - j * .209, -.365, .074, .016, .164)
      oval(m, tar, x, y + .018 - j * .209, -.281, .025, .025, 7)
      oval(m, K.ochre, x, y + .018 - j * .209, -.28, .012, .012, 7)
    }
  }
  for (let j = 0; j < 2; j++) {
    const z = -.291 - j * .081
    const rope = (u: number): V => [-1.565 + u, 1.47 + .6 * u - j * .209 - .035 * Math.abs(Math.sin(u * 6.2)), z]
    for (let i = 0; i < 12; i++) line(m, K.soot, .013, rope(i * .094), rope((i + 1) * .094))
    for (const u of j ? [.214, .85] : [.103, .493, .98]) {
      m.at(rope(u), 0, () => cabin(m, !wrong && u === .85, j ? K.ochre : enamel))
    }
  }
  for (const x of [-1.416, -1.374, -.76]) m.tri('#a7caba', [x, 2.163, -.186], [x + .023, 2.163, -.186], [x - .079, 1.892, -.186])
  m.box(tar, -.975, .956, -.135, .648, .082, .033)
  m.box(K.iron, -.639, 1.158, -.307, .068, .257, .044)
  gauge(m, -.639, 1.283, -.288, .096, wrong === 1 ? -1.89 : .34)
  for (const s of sides) m.box(s < 0 ? enamel : K.mint, -.991 + s * .217, .963, -.103, .057, .052, .042)
}

function weather(m: Cut, wrong: Third) {
  m.box(tar, -1.088, 1.312, -.582, .427, 2.229, .19)
  m.box(K.rust, -1.088, 1.312, -.481, .351, 2.193, .021)
  for (const s of sides) m.box(K.ochre, -1.088 + .145 * s, 1.32, -.461, .021, 2.133, .02)
  m.panel(K.soot, -1.09, 1.17, -.456, .175, 1.664)
  m.panel(K.steel, -1.127, 1.164, -.453, .045, 1.613)
  lit(m, () => m.panel('#9ad6cb', -1.126, 1.084, -.448, .02, 1.4))
  m.post(K.ochre, -1.128, .396, -.434, .081, .166)
  for (let i = 0; i < 66; i++) m.panel(K.bone, -1.044, .46 + .023 * i, -.447, i % 5 ? .033 : .068, .006)
  m.box(tar, -.76, 1.567, -.447, .396, .078, .078)
  gauge(m, -.704, 1.582, -.39, .248, wrong === 1 ? -1.93 : .571)
  gauge(m, -1.086, 2.214, -.428, .373, .051)
  for (let i = 0; i < 16; i++) m.at([-1.086, 2.214, -.374], 0, () => {
    m.tri(i % 2 ? K.ochre : K.green, [-.026, .16, 0], [.026, .16, 0], [0, i % 2 ? .21 : .269, 0])
  }, 1, i * Math.PI / 8)
  lit(m, () => m.panel(K.amber, -1.089, 1.834, -.386, .228, .024))
}

function bench(m: Cut, wrong: Third) {
  for (const s of sides) {
    m.box(tar, -1 + s * .449, .293, -.293, .067, .586, .387)
    m.box(K.steel, -1 + s * .551, 1.589, -.622, .041, 2.151, .044)
    m.box(enamel, -1 + s * .522, .884, -.27, .092, .066, .679)
    m.box(tar, -1 + s * .522, .655, .036, .037, .434, .037)
  }
  m.box(tar, -1, .574, -.263, 1.119, .215, .679)
  m.box(sea, -1, 1.028, -.552, 1.087, .798, .142)
  m.box(night, -1, 1.951, -.665, 1.084, 1.076, .051)
  m.box(enamel, -1, 2.627, -.398, 1.18, .132, .577)
  lit(m, () => m.panel('#c1eee2', -1, 2.606, -.106, .736, .053))
  for (const s of sides) {
    const x = -1 + s * .247
    m.box(K.steel, x, 1.768, -.508, .049, .063, .284)
    m.at([x, 1.75, -.373], 0, () => {
      const col = s < 0 ? enamel : '#375853'
      m.lathe((i, j) => j === 1 ? K.ochre : i % 3 ? col : K.joint, [[-.856, .199, .159], [-.801, .208, .128], [-.777, .211, .128],
        [-.247, .208, .103], [-.113, .182, .119], [.026, .049, .046]], 8)
      for (const t of sides) m.beam(col, [t * .114, -.156, .038], [t * .156, -.651, .217], .117)
      m.panel(K.bright, 0, -.52, .139, .017, .612)
      m.panel(tar, 0, -.122, .131, .337, .047)
      if (s > 0) m.at([.013, -.281, .163], 0, () => {
        m.panel(tar, 0, 0, 0, .286, .109)
        m.panel(K.water, 0, 0, .004, .251, .081)
        line(m, K.steel, .015, [-.107, .033, .006], [-.047, -.027, .006])
        line(m, tar, .021, [-.129, 0, 0], [-.155, .089, -.03], [-.146, .173, -.051])
      }, 1, -.25)
    })
  }
  m.box(tar, -.554, 1.806, -.498, .141, .044, .293)
  gauge(m, -.554, 1.806, -.346, .091, wrong === 1 ? -1.89 : .687)
}

export const lift: Corner = {
  still(m, plan, wrong) {
    if (!plan) model(m, wrong)
    else {
      if (plan === 1) weather(m, wrong)
      else bench(m, wrong)
      // A cabin on the zip pull, or the end of the adjusting chain.
      const y = plan === 1 ? 1.342 : 1.221
      line(m, K.ochre, .01, [-.744, y + .104, plan === 1 ? -.368 : -.218], [-.683, y, -.118])
      m.at([-.683, y, -.118], .191, () => cabin(m, !wrong, enamel), .737)
    }
    if (wrong === 2) m.at([-.655, [1.457, 1.597, 1.937][plan]!, [-.188, -.327, -.576][plan]!], 0, () => leak(m), plan ? .704 : 1)
  },
  moves: () => null,
  lamps: plan => [lamp(-.956, plan === 2 ? 2.371 : 1.817, .056, 'tube', 1.04)],
}
