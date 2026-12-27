import { random, type Cut, type V } from '../ink.ts'
import { K } from '../keeper.ts'
import { gauge, lamp, lit, sides } from '../halls/a-common.ts'
import { line, oval } from './common.ts'
import type { Corner, Third } from './seam.ts'

const night = '#122431', sea = '#205060', enamel = '#aa4924', tar = '#172025'

function cabin(m: Cut, loose: boolean, color: string) {
  m.box(tar, 0, -.009, 0, .071, .022, .032)
  if (loose) {
    line(m, K.bright, .008, [-.024, 0, .015], [-.052, -.064, .015])
    line(m, K.soot, .006, [.023, 0, .015], [.021, -.034, .015], [.035, -.043, .015])
  }
  else m.box(K.steel, 0, -.031, 0, .012, .066, .018)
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
  gauge(m, -.994, .969, -.116, .081, wrong === 1 ? -1.97 : .34)
  for (const s of sides) m.box(s < 0 ? enamel : K.mint, -.991 + s * .217, .963, -.103, .057, .052, .042)
}

export const lift: Corner = {
  still: (m, plan, wrong) => model(m, wrong),
  moves: () => null,
  lamps: () => [lamp(-.956, 1.817, -.038, 'tube', .881)],
}
