import { Group } from 'three'
import { Cut, PI, loft, type V } from '../ink.ts'
import { K } from '../keeper.ts'
import { lamp, lit, sides } from '../halls/a-common.ts'
import { line, oval, phase, tag } from './common.ts'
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
  m.box(K.iron, -.942, 2.211, -.432, .036, .036, .519)
  m.disc(K.water, -.633, .009, .201, .169, .131, 9)
}

function phone(m: Cut) {
  m.box(K.iron, -.541, 1.206, -.273, .106, .094, .29)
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

function pram(m: Cut, up: boolean) {
  const paint = up ? wine : faded
  for (const s of sides) {
    for (const t of sides) {
      const z = .27 * t, x = s * .216
      m.beam(K.bright, [x, .207, z], [x, .713, -.319 * t], .033)
      m.at([x, .185, z], PI / 2 * s, () => {
        m.at([0, 0, 0], 0, () => m.lathe(navy, [[-.021, .184, .184], [.01, .184, .184]], 12, false), 1, 0, PI / 2)
        oval(m, navy, 0, 0, .01, .185, .185, 12)
        oval(m, K.bright, 0, 0, .014, .142, .142, 12)
        oval(m, K.iron, 0, 0, .016, .122, .122, 12)
        for (let j = 0; j < 5; j++) m.at([0, 0, .02], 0, () => m.panel(K.steel, 0, 0, 0, .011, .257), 1, j * PI / 5)
        oval(m, oil, 0, 0, .022, .043, .043, 7)
      })
    }
    m.beam(K.steel, [.197 * s, .621, -.069], [.22 * s, 1.185, -.454], .036)
    m.box(K.steel, 0, .184, s * .27, .459, .024, .024)
  }
  m.box(navy, 0, 1.192, -.45, .481, .058, .057)
  m.lathe((_, j) => [navy, paint, K.lagging, paint][j]!, [[.531, .169, .291], [.694, .23, .394], [.86, .236, .419], [.894, .244, .426], [.93, .246, .429]], 10, false)
  m.disc(navy, 0, .867, 0, .212, .387, 10)
  tag(m, .064, .914, .416, .193)
  if (up) {
    const p = (s: number, i: number): V => [.216 * s, .926 + .414 * Math.sin(i * .326), -.09 - .347 * Math.cos(i * .326)]
    for (let j = 0; j < 6; j++) {
      m.quad(j % 2 ? wine : '#763027', p(-1, j), p(1, j), p(1, j + 1), p(-1, j + 1))
      for (const s of sides) m.tri(j % 2 ? wine : '#6b3530', [s * .216, .9, -.07], p(s, j), p(s, j + 1))
    }
    m.beam(K.bone, p(-1, 6), p(1, 6), .027)
    m.beam(K.bone, p(-1, 0), p(1, 0), .027)
  }
}

function postcard(m: Cut, i: number) {
  m.panel(K.bone, 0, 0, 0, .261, .151)
  m.panel(i % 2 ? faded : '#7d5c52', 0, 0, .003, .231, .129)
  m.tri(navy, [-.114, -.055, .006], [-.027, .036, .006], [.109, -.055, .006])
  m.panel(oil, .056, .022, .006, .041, .044)
  m.panel(K.steel, 0, -.044, .016, .328, .016)
}

function stand(m: Cut) {
  m.post(navy, -1.039, .056, -.344, .319, .112, .244)
  m.post(K.steel, -1.039, 1.143, -.344, .033, 2.186)
  m.post(oil, -1.039, 2.147, -.344, .251, .114, .183, 9)
  lit(m, () => m.post(K.amber, -1.039, 2.045, -.344, .133, .096, .188))
  // The corner of a crayon drawing pushed under the retaining spring.
  m.at([-.746, 1.518, -.114], .384, () => {
    m.panel(K.bone, 0, 0, 0, .433, .306)
    for (let i = 0; i < 4; i++) {
      const x = -.15 + .1 * i, h = i === 0 || i === 3 ? .053 : .006, col = [faded, wine, oil, navy][i]!
      oval(m, col, x, h + .049, .003, .029, .029, 7)
      line(m, col, .012, [x, h + .027, .003], [x, -.049, .003])
      for (const s of sides) {
        line(m, col, .009, [x, h, .003], [x + .051 * s, .026, .003])
        line(m, col, .009, [x, -.047, .003], [x + .031 * s, -.111, .003])
      }
    }
    m.box(K.iron, 0, .164, -.022, .044, .087, .056)
    m.beam(K.steel, [0, .183, -.033], [-.2, .487, -.249], .013)
  }, 1, -.084)
}

export const road: Corner = {
  still(m, plan, wrong) {
    if (plan === 0) lost(m, wrong)
    if (plan === 1) {
      m.at([-1.303, 0, -.198], -.023, () => pram(m, false), .961)
      m.at([-.736, 0, -.165], .208, () => pram(m, true))
      m.box(K.iron, -1.046, 1.977, -.599, 1.047, .094, .187)
      lit(m, () => m.panel(K.amber, -1.046, 1.977, -.503, .872, .041))
    }
    if (plan === 2) stand(m)
    if (wrong === 1) wet(m)
    if (wrong === 2) {
      if (plan) m.at([0, plan === 1 ? .996 : .692, -.269], 0, () => phone(m))
      else {
        m.box(navy, -.538, 1.216, -.508, .157, .156, .354)
        phone(m)
      }
    }
  },
  moves(press, plan, wrong) {
    const group = new Group()
    const cards = new Cut(press)
    if (plan === 2) for (let j = 0; j < 3; j++) cards.at([0, 0, 0], j * 2 * PI / 3, () => {
      cards.panel(navy, 0, 0, .11, .382, 1.096)
      for (let i = 0; i < 5; i++) cards.at([0, .209 * (i - 2), .115], 0, () => postcard(cards, j + i))
    })
    const rack = plan === 2 ? cards.finish(false) : null
    if (rack) {
      group.add(rack)
      rack.position.set(-1.039, 1.357, -.344)
    }
    function turn(t: number) { if (rack) rack.rotation.y = .17 + phase(t) }
    if (wrong === 2) return rack ? { root: group, pose: turn } : null
    const m = new Cut(press)
    if (wrong === 1) {
      m.post('#8ac5bb', 0, 0, 0, .011, .044, .001, 5)
      const root = m.finish(false)
      group.add(root)
      return { root: group, pose(t) {
        turn(t)
        const u = t % (60 / 29)
        root.position.set(-.663, u > .695 ? 2.396 : 2.396 - 4.9 * u * u, .196)
      } }
    }
    m.lathe((i, j) => j < 2 ? '#6f2826' : i === 1 ? '#ec8950' : '#c24224', [[-.363, .024, .024], [-.239, .167, .167], [-.054, .236, .236], [.126, .232, .232], [.229, .178, .178], [.278, .084, .084]], 8)
    m.post(wine, 0, -.371, 0, .036, .036, .011, 6)
    line(m, K.bone, .009, [0, -.372, 0], [.025, -1.122, .027], [.172, -1.674, -.062], [.197, -2.176, -.092], [.24, -2.503, -.088], [.181, -2.586, -.09])
    for (const s of sides) m.tri(oil, [.226, -2.363, -.091], [.226 + s * .052, -2.391, -.09], [.226 + s * .059, -2.332, -.088])
    const root = m.finish(false)
    group.add(root)
    return { root: group, pose(t) {
      turn(t)
      const a = phase(t)
      root.position.set(-.888 + .073 * Math.sin(8 * a), 4.005 - .052 * Math.abs(Math.sin(13 * a)), -.043)
      root.rotation.z = .031 * Math.cos(11 * a)
    } }
  },
  lamps: () => [lamp(-.931, 2.022, .156, 'hall', 1.263)],
}
