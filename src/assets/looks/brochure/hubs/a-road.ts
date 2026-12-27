import { Cut, PI, loft, type V } from '../ink.ts'
import { K } from '../keeper.ts'
import { lamp, lit, sides } from '../halls/a-common.ts'
import { line, oval, tag } from './common.ts'
import type { Corner, Third } from './seam.ts'

const navy = '#202938', oil = '#bf7327', faded = '#366c72', wine = '#85362b'

function hat(m: Cut, colour: string) {
  m.lathe((_, j) => [colour, colour, navy, colour, colour][j]!, [[0, .207, .201], [.017, .204, .199], [.029, .127, .123],
    [.067, .122, .121], [.144, .112, .101], [.155, .096, .087]], 8)
  m.panel(K.bone, 0, .047, .126, .046, .024)
}

function shoe(m: Cut) {
  loft(m, [[-.158, .097, .034, .085], [-.092, .102, .079, .102], [.021, .076, .076, .072],
    [.137, .051, .092, .049], [.182, .052, .074, .046]], (j, i) => i > 2 && i < 6 ? K.bone : j === 3 ? K.lagging : wine)
  m.disc(navy, 0, .199, -.078, .052, .06, 8)
  for (let i = 0; i < 4; i++) {
    const z = -.014 + i * .035, y = .177 - .022 * i
    m.beam(K.bone, [-.049, y, z], [.051, y - .014, z + .021], .011)
  }
  line(m, K.bone, .007, [.049, .152, .019], [.082, .073, .098], [.111, .048, .223], [.126, -.16, .227])
}

function umbrella(m: Cut, colour: string) {
  m.post(K.iron, 0, .518, 0, .013, 1.021, .013, 6)
  m.lathe((i, j) => j === 2 ? K.iron : i % 2 ? colour : navy, [[.109, .016, .016], [.533, .068, .068], [.596, .065, .065],
    [.638, .059, .059], [.845, .084, .084]], 8)
  for (let i = 0; i < 6; i++) {
    const p = (j: number): V => [.069 * (1 - Math.cos(j * PI / 6)), 1.02 + .069 * Math.sin(j * PI / 6), 0]
    m.beam(K.rust, p(i), p(i + 1), .03)
  }
  m.box(K.ochre, .138, 1.002, 0, .03, .048, .03)
  tag(m, .014, .949, .034, -.332, .783)
}

function wet(m: Cut) {
  // Open against the wall. The scallops are pulled tight at the spoke ends.
  m.at([-.939, 2.396, -.184], 0, () => {
    m.post(K.soot, 0, .048, 0, .012, .667, .012, 6)
    for (let j = 0; j < 10; j++) {
      const p = (i: number, r: number, y: number): V => [r * Math.sin(i * .62832), y, r * Math.cos(i * .62832)]
      const a = p(j, .47, 0), b = p(j + 1, .47, 0), c = p(j, .32, .202), d = p(j + 1, .32, .202), e = p(j + .5, .413, .067)
      const ink = j % 2 ? faded : navy
      m.tri(ink, c, d, [0, .325, 0])
      m.tri(ink, c, d, e)
      m.tri(ink, a, c, e)
      m.tri(ink, b, d, e)
      m.beam(K.steel, a, [0, .187, 0], .009)
    }
  })
  m.disc(K.water, -.633, .009, .201, .169, .131, 9)
}

function phone(m: Cut) {
  m.box(navy, -.541, 1.206, -.113, .211, .241, .103)
  oval(m, K.lagging, -.541, 1.208, -.054, .073, .073)
  for (let i = 0; i < 9; i++) oval(m, navy, -.541 + .054 * Math.cos(i * .655), 1.208 + .054 * Math.sin(i * .655), -.05, .012, .012, 5)
  for (let i = 0; i < 27; i++) {
    const p = (j: number): V => [-.543 + .011 * Math.sin(j * 3) - .004 * j, 1.101 - .022 * j, -.053 + .004 * j]
    line(m, navy, .013, p(i), p(i + 1))
  }
  m.at([-.652, .464, .064], 0, () => {
    m.box(navy, 0, 0, 0, .052, .281, .051)
    for (const s of sides) m.box(navy, .019, s * .127, 0, .103, .069, .098)
  }, 1, .269)
}

function lost(m: Cut, wrong: Third) {
  m.box(navy, -1, 1.633, -.656, 1.182, 1.277, .068)
  for (const s of sides) m.box(K.green, -1 + s * .547, 1.613, -.467, .073, 1.315, .395)
  for (const y of [1.037, 1.411, 1.752, 2.178]) {
    m.box(K.green, -1, y, -.423, 1.176, .043, .524)
    m.panel(K.ochre, -1, y, -.158, 1.155, .012)
  }
  m.box(K.iron, -1, 2.257, -.426, 1.196, .104, .542)
  lit(m, () => m.box(K.glow, -1, 2.132, -.225, .97, .027, .041))
  for (let j = 0; j < 2; j++) m.at([-1.265, 1.777 + .086 * j, -.412], j, () => hat(m, [oil, faded, K.lagging][j]!), 1, .036 * j)
  m.at([-.751, 1.777, -.413], .23, () => hat(m, wine))
  m.box(K.green, -1, 1.601, -.434, .031, 1.13, .52)
  m.at([-1.211, 1.435, -.417], .125, () => hat(m, K.lagging))
  m.at([-.734, 1.436, -.357], .88, () => shoe(m))
  m.at([-1.263, 1.063, -.414], .87, () => hat(m, oil))
  for (const x of [-1.317, -.893, -.631]) tag(m, x, 1.751, -.144, Math.sin(7 * x) * .26, .787)
  // A pierced stand for the umbrellas below the pigeonholes.
  m.box(K.soot, -1.164, .069, -.172, .814, .138, .393)
  for (const s of sides) m.box(K.iron, -1.164 + s * .383, .434, -.17, .037, .75, .042)
  m.box(K.iron, -1.164, .622, -.02, .815, .065, .053)
  for (let i = 0; i < (wrong ? 2 : 3); i++) m.at([-1.413 + .213 * i, .072, -.157], i * 2.43, () => umbrella(m, [oil, wine, K.green, faded][i]!), .83, .093 - .11 * i)
}

export const road: Corner = {
  still(m, plan, wrong) {
    lost(m, wrong)
    if (wrong === 1) wet(m)
    if (wrong === 2) phone(m)
  },
  moves(press, plan, wrong) {
    if (wrong === 2) return null
    const m = new Cut(press)
    if (wrong === 1) {
      m.post('#8ac5bb', 0, 0, 0, .009, .044, .001, 5)
      const root = m.finish(false)
      return { root, pose(t) {
        root.position.set(-.663, 2.396 - 4.9 * Math.min(t % 2.08, .695) ** 2, .196)
      } }
    }
    m.lathe((i, j) => j < 2 ? '#6f2826' : i === 1 ? '#ec8950' : '#c24224', [[-.363, .024, .024], [-.239, .167, .167], [-.054, .236, .236], [.126, .232, .232], [.229, .178, .178], [.278, .084, .084]], 10)
    m.post(wine, 0, -.371, 0, .036, .036, .011, 6)
    line(m, K.bone, .009, [0, -.372, 0], [.025, -1.122, .027], [.172, -1.674, -.062], [.197, -2.176, -.092], [.24, -2.503, -.088], [.181, -2.586, -.09])
    for (const s of sides) {
      m.tri(oil, [.235, -2.499, -.096], [.226 + s * .052, -2.546, -.096], [.235 + s * .059, -2.493, -.099])
    }
    const root = m.finish(false)
    return { root, pose(t) {
      root.position.set(-.876 + .079 * Math.sin(t * .876), 4.005 - .052 * Math.abs(Math.sin(1.36 * t)), -.043)
      root.rotation.z = .036 * Math.cos(t * 1.177)
    } }
  },
  lamps: () => [lamp(-.931, 2.022, .156, 'hall', 1.263)],
}
