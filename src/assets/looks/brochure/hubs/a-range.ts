import { Cut, PI, loft, type V } from '../ink.ts'
import { K } from '../keeper.ts'
import { lamp, lit, sides } from '../halls/a-common.ts'
import { line, oval, tag } from './common.ts'
import type { Corner, Third } from './seam.ts'

const string = '#76412b', rag = '#b89574', dark = '#48231f', paint = '#284a47'
const tip: V = [-.548, 1.204, -.258]

function joint(m: Cut) {
  m.at([0, 0, 0], PI / 2, () => {
    loft(m, [[-.433, .098, .069, .063], [-.377, .135, .148, .132], [-.253, .19, .204, .201],
      [-.16, .173, .164, .167], [-.047, .18, .203, .185], [.117, .159, .173, .144],
      [.207, .166, .096, .078], [.27, .141, .102, .092], [.347, .068, .051, .047], [.426, .053, .086, .064]],
    (j, i) => j === 8 ? '#996045' : i > 4 ? [rag, '#dfbb8b', '#e6c797'][i - 5]! : i === 4 ? '#7e503e' : K.bone)
    for (const [z, y, r] of [[-.16, .173, .177], [.207, .166, .106], [.347, .068, .061]] as V[]) {
      loft(m, [[z - .014, y, r, r], [z + .014, y, r, r]], string)
    }
    loft(m, [[.38, .057, .039, .035], [.461, .039, .031, .036], [.505, .051, .054, .049]], K.bone, 7)
  })
  line(m, string, .012, [-.421, .09, .074], [-.254, .153, .213], [-.16, .135, .18], [-.049, .139, .211], [.119, .138, .18], [.209, .154, .109], [.344, .063, .064])
  line(m, string, .008, [.338, .111, .059], [.356, .055, .253], [.338, .043, .287])
  tag(m, .338, .043, .287, .236, 1.09)
}

function scale(m: Cut, wrong: Third) {
  // A counter scale, its big porcelain face visible over the meat.
  m.lathe((_, j) => [K.soot, paint, K.iron, paint, K.steel][j]!, [[.001, .398, .305, -1.116, -.342],
    [.095, .398, .305, -1.116, -.342], [.19, .211, .195, -1.116, -.342], [.914, .147, .149, -1.116, -.342],
    [1.039, .274, .239, -1.116, -.342], [1.116, .274, .239, -1.116, -.342]], 8)
  m.box(paint, -1.148, 1.54, -.606, .196, 1.046, .13)
  m.at([-1.15, 1.99, -.541], 0, () => {
    m.at([0, 0, 0], 0, () => m.post(K.soot, 0, 0, 0, .424, .165, .41, 24), 1, 0, PI / 2)
    oval(m, K.steel, 0, 0, .086, .391, .391, 24)
    lit(m, () => oval(m, '#dfc380', 0, 0, .088, .368, .368, 24))
    for (let i = -24; i <= 24; i++) m.at([0, 0, .091], 0, () => {
      m.panel(i < -20 ? string : K.soot, 0, .319, 0, i % 4 ? .005 : .014, i % 4 ? .034 : .071)
    }, 1, i * .106)
    m.at([0, 0, .094], 0, () => m.tri(dark, [-.073, -.06, 0], [-.04, -.1, 0], [.237, .211, 0]), 1, wrong ? 2.91 : 0)
    oval(m, paint, 0, 0, .097, .05, .05)
    oval(m, K.bright, 0, 0, .1, .024, .024)
    m.panel(paint, 0, -.219, .093, .167, .059)
  })
  m.box(K.iron, -1.093, 1.148, -.313, .264, .15, .233)
  m.box(K.steel, -1.062, 1.221, -.327, 1.013, .054, .508)
  for (const s of sides) m.box(K.bright, -1.062, 1.267, -.327 + s * .239, 1.013, .049, .032)
  if (!wrong) m.at([-1.024, 1.269, -.333], 0, () => joint(m))
  if (!wrong) {
    m.quad(rag, [-.673, 1.293, -.25], [-.595, 1.313, -.239], [-.538, 1.23, -.262], [-.548, 1.201, -.254])
    m.tri(string, [-.591, 1.294, -.239], [-.534, 1.227, -.259], tip)
  }
}

function empty(m: Cut, wrong: Third, plan: Third) {
  if (wrong === 1) {
    m.box(K.iron, -.627, 2.32, plan === 1 ? -.53 : -.456, .084, .073, plan === 1 ? .641 : .476)
    m.box(K.soot, -.627, 1.986, -.25, .017, .684, .019)
    m.at([-.627, 1.624, -.25], .32, () => {
      for (let i = 0; i < 8; i++) {
        const p = (j: number): V => [.042 * Math.sin(j * .7854), .05 * Math.cos(j * .7854), 0]
        m.beam(K.steel, p(i), p(i + 1), .012)
      }
      m.beam(K.bright, [0, -.048, 0], [.017, -.201, 0], .023)
      m.beam(K.bright, [.017, -.201, 0], [-.027, -.278, 0], .021)
      m.tri(K.steel, [-.016, -.276, 0], [-.035, -.282, 0], [-.069, -.307, 0])
    })
  } else {
    const fold = (i: number, j: number): V => [-1.282 + i * .109 + .08 * Math.sin(j * 2.1), .017 + .034 * (i % 2) + .007 * Math.sin(i + j), -.028 + j * .104]
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) m.quad(i % 2 ? rag : K.bone, fold(i, j), fold(i + 1, j), fold(i + 1, j + 1), fold(i, j + 1))
  }
}

function pail(m: Cut, plan: Third) {
  const x = -.578, z = plan === 1 ? .106 : tip[2]
  m.lathe((_, j) => [K.steel, K.iron, K.steel][j]!, [[.002, .124, .124, x, z], [.287, .157, .157, x, z], [.32, .16, .16, x, z], [.331, .169, .169, x, z]], 10, false)
  m.disc(dark, x, .326, z, .162, .162, 10)
  m.tri(rag, [x - .127, .328, z], [x - .044, .328, z - .018], [x - .055, .328, z + .004])
  m.tri(dark, [x - .017, .331, z + .171], [x + .039, .331, z + .171], [x - .018, .164, z + .158])
  for (const s of sides) line(m, K.iron, .012, [x + s * .152, .296, z], [x + s * .134, .185, z + .141], [x + .054 * s, .124, z + .168])
  m.box(string, x, .124, z + .168, .127, .03, .027)
}

function drawer(m: Cut, wrong: Third) {
  m.box(K.iron, -1.047, .062, -.434, .987, .124, .462)
  m.box(paint, -1.047, .559, -.423, 1.061, .90, .515)
  for (const y of [.316, .742]) {
    m.box(K.steel, -1.047, y, -.137, .994, .399, .058)
    m.box(K.iron, -1.047, y + .079, -.091, .413, .073, .041)
    m.box(K.bright, -1.047, y + .101, -.051, .361, .027, .062)
  }
  m.box(K.soot, -1.047, 1.28, -.618, 1.071, .642, .122)
  m.box(paint, -1.047, 1.663, -.433, 1.085, .117, .503)
  lit(m, () => m.panel('#b4efed', -1.041, 1.611, -.176, .92, .031))
  for (const s of sides) {
    m.box(paint, -1.047 + .501 * s, 1.298, -.511, .064, .618, .337)
    m.box(K.steel, -1.04 + .435 * s, 1.107, -.083, .041, .136, .796)
  }
  m.box(K.steel, -1.04, 1.06, -.121, .864, .036, .829)
  m.box(K.bright, -1.04, 1.121, .264, .922, .172, .073)
  m.panel(K.iron, -1.04, 1.141, .303, .397, .044)
  for (const s of sides) m.at([-1.114, 1.08, -.139 + s * .169], .049, () => joint(m), .776)
  if (!wrong) {
    m.quad(rag, [-.723, 1.146, .094], [-.58, 1.182, .116], [tip[0], tip[1], .061], [-.625, 1.233, .103])
    tag(m, -.602, 1.217, .143, .189)
  }
}

function rack(m: Cut, wrong: Third) {
  // A spare wheel behind the pump stocks. Two of the five brass clips in use.
  m.at([-1.129, 1.931, -.533], 0, () => {
    m.at([0, 0, 0], 0, () => m.lathe((_, j) => j === 2 ? '#14191c' : K.soot, [[-.104, .257, .257], [-.117, .391, .391],
      [-.073, .444, .444], [.078, .444, .444], [.131, .383, .383], [.126, .254, .254], [-.104, .257, .257]], 18, false), 1, 0, PI / 2)
    for (let i = 0; i < 26; i++) m.at([0, 0, 0], 0, () => {
      m.box('#1b1f23', 0, .435, 0, .066, .037, .198)
      line(m, K.iron, .013, [-.027, .412, .114], [.024, .366, .139])
    }, 1, i * PI / 13)
  })
  for (const h of [.308, 1.458]) m.box(paint, -1.019, h, -.487, 1.126, .148, .386)
  for (let i = 0; i < 5; i++) {
    const x = -1.453 + i * .209
    m.box(K.soot, x, .411, -.254, .144, .096, .162)
    for (const s of sides) m.box(K.ochre, x + s * .057, 1.446, -.231, .019, .067, .174)
    if (i !== 1 && i !== 3) continue
    m.at([x, .431, -.22], .188, () => {
      m.lathe((_, j) => j === 1 ? K.rust : K.iron, [[0, .076, .081], [.059, .076, .081], [.339, .043, .052], [.461, .042, .055]], 6)
      m.box(K.iron, 0, .621, 0, .081, .353, .108)
      m.post(K.steel, 0, .999, 0, .027, .594, .027, 6)
      m.post(K.soot, 0, 1.249, 0, .039, .133, .039, 6)
      m.post(K.ochre, 0, .849, .054, .041, .197, .041, 6)
      m.box(K.rust, .057, .596, 0, .089, .04, .032)
    })
  }
  lit(m, () => m.panel('#f4d59d', -.962, 1.489, -.291, .942, .025))
  if (!wrong) {
    m.quad(rag, [-.713, 1.508, -.152], [-.548, 1.521, -.147], tip, [-.63, 1.271, -.171])
    m.tri(string, [-.665, 1.368, -.172], [-.594, 1.421, -.18], tip)
  }
}

export const range: Corner = {
  still(m, plan, wrong) {
    const draw = [scale, drawer, rack][plan]!
    draw(m, wrong)
    if (!wrong) pail(m, plan)
    else if (plan === 1 && wrong === 1) m.at([.102, .112, .161], 0, () => empty(m, wrong, plan))
    else empty(m, wrong, plan)
  },
  moves(press, plan, wrong) {
    if (wrong) return null
    const m = new Cut(press)
    m.post('#763525', 0, 0, 0, .011, .034, .003, 6)
    const root = m.finish(false)
    return { root, pose(t) {
      const u = (t % 3.75) - .469
      root.position.set(tip[0], tip[1] - (u < 0 || u > .423 ? 0 : 4.9 * u * u), plan === 1 ? .061 : tip[2])
    } }
  },
  lamps: plan => [lamp(-.876, plan ? 1.661 : 1.989, .197, plan === 1 ? 'cold' : 'hall', 1.015)],
}
