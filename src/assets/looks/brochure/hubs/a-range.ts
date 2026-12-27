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
    m.tri(dark, [-.073, -.06, .094], [-.04, -.1, .094], [.237, .211, .094])
    oval(m, paint, 0, 0, .097, .05, .05)
    oval(m, K.bright, 0, 0, .1, .024, .024)
    m.panel(paint, 0, -.219, .093, .167, .059)
  })
  m.box(K.iron, -1.093, 1.148, -.313, .264, .15, .233)
  m.box(K.steel, -1.062, 1.221, -.327, 1.013, .054, .508)
  for (const s of sides) m.box(K.bright, -1.062, 1.267, -.327 + s * .239, 1.013, .049, .032)
  m.at([-1.024, 1.269, -.333], 0, () => joint(m))
  if (!wrong) {
    m.quad(rag, [-.673, 1.293, -.25], [-.595, 1.313, -.239], [-.538, 1.23, -.262], [-.548, 1.201, -.254])
    m.tri(string, [-.591, 1.294, -.239], [-.534, 1.227, -.259], tip)
  }
}

function pail(m: Cut) {
  const x = -.578, z = tip[2]
  m.lathe((_, j) => [K.steel, K.iron, K.steel][j]!, [[.002, .124, .124, x, z], [.287, .157, .157, x, z], [.32, .16, .16, x, z], [.331, .169, .169, x, z]], 10, false)
  m.disc(dark, x, .326, z, .162, .162, 10)
  m.tri(rag, [x - .127, .328, z], [x - .044, .328, z - .018], [x - .055, .328, z + .004])
  m.tri(dark, [x - .017, .331, z + .171], [x + .039, .331, z + .171], [x - .018, .164, z + .158])
  for (const s of sides) line(m, K.iron, .012, [x + s * .152, .296, z], [x + s * .134, .185, z + .141], [x + .054 * s, .124, z + .168])
  m.box(string, x, .124, z + .168, .127, .03, .027)
}

export const range: Corner = {
  still(m, plan, wrong) {
    scale(m, wrong)
    if (!wrong) pail(m)
  },
  moves(press, plan, wrong) {
    if (wrong) return null
    const m = new Cut(press)
    m.post('#763525', 0, 0, 0, .011, .034, .003, 6)
    const root = m.finish(false)
    return { root, pose(t) {
      const u = (t % 3.7) - .469
      root.position.set(tip[0], tip[1] - (u < 0 || u > .423 ? 0 : 4.9 * u * u), tip[2])
    } }
  },
  lamps: () => [lamp(-.876, 1.989, .017, 'hall', 1.015)],
}
