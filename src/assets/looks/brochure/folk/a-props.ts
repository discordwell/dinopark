import { arc, type Cut, gold, ink, loft, PI, type V } from '../ink.ts'
import { black, bone, brass, end, iron, oak, oval, petrol, rail, scarlet, sides, tape, tar, tin } from '../still/a-common.ts'
import { rug } from './a-gazer.ts'
import type { FolkHand, FolkMotion } from './seam.ts'

function stove(m: Cut) {
  m.lathe((_, j) => [end, brass, gold, tar][j]!, [[0, .22, .22], [.044, .235, .235], [.171, .217, .217],
    [.196, .103, .103], [.282, .089, .089]], 6)
  for (const s of sides) rail(m, iron, [.174 * s, .097, 0], [.194 * s, .324, 0], .07, .081)
  m.lathe((_, j) => [tar, petrol, bone, tin][j]!, [[.311, .206, .206], [.338, .265, .265], [.478, .282, .282],
    [.502, .289, .289], [.524, .264, .264]], 7, false)
  m.disc(iron, 0, .498, 0, .281, .281, 7)
  m.beam(end, [-.251, .428, 0], [-.658, .513, 0], .079, .124)
  m.at([.313, .036, .135], .46, () => {
    m.box(scarlet, 0, 0, 0, .135, .063, .201)
    m.quad(bone, [-.051, .034, .077], [.051, .034, .077], [.051, .034, -.077], [-.051, .034, -.077])
  })
  for (let i = 0; i < 4; i++) m.at([.154 - i * .119, .014, .357 + .047 * Math.sin(i)], .7 - i * 1.11, () => {
    m.quad(bone, [-.016, 0, -.093], [.016, 0, -.093], [.016, 0, .045], [-.016, 0, .045])
    m.quad(black, [-.021, 0, .045], [.021, 0, .045], [.021, 0, .096], [-.021, 0, .096])
  })
}

function wisp(m: Cut) {
  m.lathe((i, j) => (i + j) % 3 ? '#e6e3cb' : '#92aba4', [[0, .012, .009], [.168, .026, .028, .047],
    [.371, .034, .036, -.058], [.627, .004, .004, -.027, .126]], 3, false)
}

function stand(m: Cut) {
  for (let i = 0; i < 3; i++) {
    const [x, z] = arc(i, 3)
    m.beam(tar, [.387 * x, .017, .387 * z], [0, .344, 0], .072)
  }
  m.box(tar, 0, .702, 0, .081, .996, .081)
  m.box(brass, 0, .83, 0, .112, .106, .116)
  m.at([0, .974, .115], 0, () => {
    m.box(ink, 0, .308, -.043, .842, .601, .078)
    m.box(oak, 0, 0, .014, .915, .066, .206)
    m.panel(bone, -.194, .298, 0, .371, .49)
    m.box(brass, -.194, .541, .017, .107, .073, .047)
    for (const y of [.131, .317]) {
      for (let i = 0; i < 3; i++) m.panel(ink, -.199, y + .043 * i, .004, .303, .01)
      for (const x of [-.31, -.181, -.128]) oval(m, ink, x, y + .06 * Math.sin(x * 45) + .047, .009, .025, .016, 5)
    }
    m.box(gold, .2, .544, .03, .118, .076, .055)
  }, 1, 0, -.342)
}

function score(m: Cut) {
  m.at([0, 0, 0], 0, () => {
    m.panel(bone, 0, -.192, 0, .367, .418)
    m.quad(bone, [-.183, -.401, 0], [.183, -.401, 0], [.18, -.44, .178], [-.184, -.487, .036])
    m.tri('#efcd86', [.18, -.44, .178], [.106, -.444, .142], [.178, -.402, .014])
    for (const y of [-.323, -.15]) {
      for (let i = 0; i < 3; i++) m.panel(tar, 0, y + .041 * i, .004, .281, .009)
      for (const x of [-.087, .071]) m.panel(tar, x, y + .04 + x * .33, .008, .046, .036)
    }
  }, 1, 0, -.632)
}

function typewriter(m: Cut) {
  m.box(end, 0, .071, 0, .812, .14, .653)
  m.at([0, .128, -.297], 0, () => {
    m.box(leather, 0, .252, 0, .811, .527, .103)
    m.panel('#532d29', 0, .251, .054, .728, .423)
    for (const s of sides) m.panel(brass, .269 * s, .481, .059, .104, .067)
  }, 1, 0, -.281)
  m.box(petrol, 0, .196, -.011, .651, .141, .536)
  m.box(black, 0, .316, -.113, .69, .101, .128)
  for (const s of sides) m.box(brass, .361 * s, .312, -.113, .072, .122, .14)
  m.at([0, .316, -.116], 0, () => {
    m.panel(bone, 0, .238, 0, .464, .471)
    for (let i = 0; i < 6; i++) {
      const w = i === 5 ? .174 : .344 - .021 * (i % 3)
      m.panel(ink, w / 2 - .169, .401 - i * .047, .004, w, .011)
    }
    m.quad(bone, [-.232, .474, 0], [.232, .474, 0], [.232, .546, -.048], [-.232, .549, -.104])
  }, 1, 0, -.253)
  m.box(tin, 0, .293, -.052, .604, .034, .042)
  m.at([0, .265, .258], 0, () => {
    m.box(tar, 0, 0, -.127, .534, .049, .262)
    for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++)
      m.quad(bone, ...key((j - 3) * .066 + (i % 2) * .022, -.089 - i * .057))
    m.box(tin, 0, .03, -.025, .309, .019, .033)
  }, 1, 0, .253)
  m.box(leather, 0, .091, .344, .277, .064, .083)
  for (const s of sides) m.panel(brass, s * .262, .106, .329, .087, .069)
}
const leather = '#a7542d'
const key = (x: number, z: number): [V, V, V, V] => [
  [x - .026, .028, z], [x, .028, z - .024], [x + .026, .028, z], [x, .028, z + .024],
]

function patch(m: Cut) {
  m.disc('#613627', 0, .017, 0, .889, .433, 13, .083)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * .381
    m.lathe((j) => (i + j) % 3 ? oak : '#71412b', [[.02, .236, .326, x], [.115, .151, .164, x]], 5)
    const h = .425 + .089 * Math.cos(i * 2)
    m.beam('#727f31', [x, .076, 0], [x + .075, h, 0], .043)
    for (let j = 0; j < 3; j++) m.at([x + .075, h, 0], j * 2.1 + i, () => {
      const a: V = [-.089, .046, .127], b: V = [.087, .014, .12]
      m.tri('#9abd42', [0, 0, 0], a, b)
      m.tri('#52752c', a, b, [.046, -.212, .2])
    })
    tape(m, '#9abd42', [x + .072, h, 0], [x + .148, h, 0], .026)
    m.lathe(i % 2 ? '#ec623a' : gold, [[h - .121, .094, .087, x + .194], [h, .038, .032, x + .146]], 4, false)
  }
}

function pack(m: Cut) {
  m.lathe((_, j) => [end, '#465737', '#77812e', '#909736'][j]!, [[0, .344, .217], [.11, .362, .229], [.638, .337, .222, 0, -.024],
    [.689, .394, .283, 0, -.024], [.784, .318, .198, 0, -.071]], 6)
  m.box('#717e35', 0, .343, .216, .433, .339, .191)
  m.box(russet, 0, .479, .311, .443, .108, .065)
  m.at([0, .887, -.017], PI / 2, () => loft(m, [[-.473, 0, .158, .149], [.473, 0, .158, .149]], scarlet, 7))
  for (const s of sides) {
    const x = .209 * s
    tape(m, end, [x, .51, .277], [x, .924, .141], .064)
    tape(m, end, [x, .924, .141], [x, 1.041, -.017], .064)
    m.panel(brass, x, .608, .254, .087, .07)
  }
  m.at([.549, 0, .064], .132, () => {
    m.box(black, 0, .032, .057, .196, .064, .401)
    m.box(leather, 0, .116, .043, .19, .147, .364)
    m.box(end, 0, .23, -.044, .183, .185, .189)
    m.quad(black, [-.06, .325, .025], [.06, .325, .025], [.06, .325, -.11], [-.06, .325, -.11])
    for (const s of sides) tape(m, bone, [s * .064, .169, .101], [-s * .064, .271, .057], .032)
  })
  m.at([-.399, .022, .47], .796, () => {
    m.box(bone, 0, 0, 0, .149, .036, .461)
    m.box(bone, .09, .001, .151, .258, .042, .16)
    m.box(scarlet, 0, 0, -.173, .151, .046, .056)
    m.quad(end, [.151, .024, .07], [.211, .024, .07], [.211, .024, .231], [.151, .024, .231])
  })
}
const russet = '#be703f'

const drawings = { stove, stand, case: typewriter, patch, pack, chart: rug }
const still: FolkMotion = { pivot: [0, 0, 0], how: 'swings', axis: 'x', by: 0 }
export const props: Pick<FolkHand, 'prop' | 'propMoves' | 'propMotion'> = {
  prop(m, prop) { drawings[prop](m) },
  propMoves(m, prop) {
    if (prop === 'stove') wisp(m)
    if (prop === 'stand') score(m)
  },
  propMotion: {
    stove: { pivot: [.265, .26, .102], how: 'turns', axis: 'y', by: 1.9 },
    stand: { pivot: [.2, 1.489, -.038], how: 'swings', axis: 'x', by: .153, beat: 1.7 },
    case: still, patch: still, pack: still, chart: still,
  },
}
