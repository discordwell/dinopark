import { arc, loft, PI, tile, type Cut, type V } from '../ink.ts'
import { K, pipe } from '../keeper.ts'
import { house, well } from './a-shaft.ts'
import { plain } from './plain.ts'
import { WORKS, type LiftHand } from './seam.ts'

const { brake: B, lamp: L, crank: C } = WORKS.hands
const grease = '#101b20', blue = '#48646b', copper = '#b46b38', paint = '#ef7632', palm = '#ffc06d'

// Hook and oil pot. The butterfly on the wick spindle lies across the pot when shut.
function lantern(m: Cut, lit: boolean) {
  m.at([L.x, L.y, L.z], 0, () => {
    m.box(K.iron, 0, -.247, .152, .041, .992, .04)
    m.beam(blue, [0, .226, .172], [0, .18, -.014], .027)
    m.lathe((_, j) => j ? K.green : copper, [[-.164, .046, .049], [-.123, .06, .062], [-.087, .042, .045]], 5)
    m.lathe((_, j) => j ? blue : K.soot, [[.084, .06, .076], [.124, .031, .035], [.18, .027, .03]], 5)
    if (lit) m.surface = tile.lit
    m.lathe((i, j) => lit ? j ? K.glow : '#ffad43' : i === 2 ? '#53767e' : '#152529',
      [[-.098, .036, .04], [-.032, .056, .062], [.096, .04, .045]], 5, false)
    m.surface = tile.enamel
    for (const s of [-1, 1]) {
      const x = s * .052, cross = -.075 + s * .004
      m.quad(K.iron, [x, -.124, -.027], [x, -.124, .025], [x, .092, .025], [x, .092, -.027])
      m.quad(grease, [x, -.117, -.027], [x, -.1, -.027], [0, -.013, cross], [0, -.031, cross])
      m.quad(grease, [0, -.031, cross], [0, -.013, cross], [-x, .094, -.027], [-x, .077, -.027])
    }
    m.tri(lit ? K.glow : K.steel, [.019, -.017, -.047], [.027, -.012, -.044], [.019, .061, -.04])
    m.at([0, -.125, -.106], 0, () => {
      m.box(K.ochre, 0, 0, .028, .022, .024, .098)
      for (const s of [-1, 1]) {
        const x = s * .055
        m.quad(paint, [0, -.008, -.01], [x, -.021, -.016], [x, .021, -.016], [0, .008, -.01])
        m.quad(K.bone, [0, .008, -.01], [x, .021, -.016], [x, .021, .004], [0, .008, .004])
        m.quad(copper, [x, -.021, -.016], [x, -.021, .004], [x, .021, .004], [x, .021, -.016])
        m.quad(K.rust, [0, -.008, .004], [x, -.021, .004], [x, .021, .004], [0, .008, .004])
      }
      m.panel(K.bone, 0, 0, -.022, .013, .013)
    }, 1, lit ? 1.29 : -.18)
  })
}

// Both cheeks are centred on the lever's trunnion. The dog drops into the near one.
function quadrant(m: Cut) {
  m.at([B.x, B.y - .6, B.z], 0, () => {
    const p = (x: number, a: number, r: number): V => [x, r * Math.cos(a), r * Math.sin(a)]
    for (let i = 0; i < 6; i++) {
      const a = -.62 + i * .18, b = a + .18, tooth = a + .03
      for (const x of [-.142, -.064]) {
        const v = p(x, a, .35)
        m.tri(i === 2 ? '#384744' : K.iron, [x, 0, 0], v, p(x, b, .35))
        m.tri(copper, v, p(x, tooth, .385), p(x, b, .35))
      }
      for (const [lo, hi, r, t, col] of [[a, tooth, .35, .385, grease], [tooth, b, .385, .35, i === 3 ? copper : K.steel]] as const)
        m.quad(col, p(-.142, lo, r), p(-.064, lo, r), p(-.064, hi, t), p(-.142, hi, t))
      m.tri(K.bright, p(-.141, tooth, .387), p(-.076, tooth, .387), p(-.128, tooth + .037, .378))
    }
    for (let i = 0; i < 3; i++) {
      const a = -.64 + .38 * i, b = a + .38
      for (const x of [.044, .082]) m.tri(blue, [x, 0, 0], p(x, a, .357), p(x, b, .357))
      m.quad(K.ochre, p(.044, a, .357), p(.082, a, .357), p(.082, b, .357), p(.044, b, .357))
    }
    for (const [x, u, a, r] of [[-.142, -.064, -.62, .35], [.044, .082, -.64, .357]] as const)
      m.quad(K.soot, [x, 0, 0], [u, 0, 0], p(u, a, r), p(x, a, r))
    m.box(K.green, -.025, -.15, .112, .237, .546, .147)
    pipe(m, K.steel, -.231, .113, 0, 0, .058, 5)
    m.box(copper, -.183, -.212, -.024, .045, .459, .042)
    m.quad(grease, [-.26, -.416, -.09], [.132, -.416, -.09], [.132, -.416, .189], [-.26, -.416, .189])
    m.panel(K.iron, -.183, -.335, -.048, .074, .041)
    // The receiver goes through the boarding. It encloses the whole T at the forward stop.
    // Cant the plate over the batten on its right, clear of the last tooth on the left.
    m.at([0, .488, .128], .137, () => {
      m.box(blue, 0, 0, .128, .269, .182, .256)
      m.panel(grease, 0, 0, -.003, .221, .144)
      for (const x of [-.12, .12]) m.panel(K.bright, x, .054, -.005, .014, .022)
    })
    m.tri(K.rust, [-.144, .032, -.045], [-.144, .274, -.115], [-.144, .285, -.073])
  })
}

function brake(m: Cut) {
  m.lathe((i, row) => i === 2 ? K.steel : row ? blue : K.iron,
    [[-.046, .033, .05], [.37, .028, .04, 0, -.026], [.59, .022, .024, 0, .052]], 4, false)
  m.box(paint, -.055, .4, -.029, .169, .046, .059)
  m.panel(grease, -.104, .401, -.06, .028, .02)
  m.tri(K.bone, [-.132, .425, -.057], [-.11, .425, -.057], [-.128, .425, -.006])
  m.beam(K.bright, [-.046, .404, -.05], [-.046, .569, .052], .016)
  // Crank the neck away from the hand so the near edge clears .95 at full pull.
  const offset = .052, radius = .033
  const end = Math.sqrt(.62 ** 2 - (offset + radius / 2) ** 2) - radius * Math.sin(PI / 3)
  m.at([0, end, offset], 0, () => m.lathe((i, j) => j === 1 ? i === 4 ? palm : i === 2 ? copper : paint : K.bone,
    [[-.097, radius, radius], [-.076, .026, .026], [.076, .026, .026], [.097, radius, radius]], 6), 1, -PI / 2)
  m.tri(K.bone, [-.071, .612, .042], [-.037, .612, .052], [.018, .612, .045])
  m.quad(grease, [.045, .612, .065], [.066, .612, .065], [.054, .612, .038], [.039, .612, .038])
}

// A transverse drum below the ratchet, out of the sweep of the hand.
function windlass(m: Cut) {
  m.at([C.x, C.y, C.z], 0, () => {
    m.box(K.green, 0, -.504, -.105, .253, 1.112, .132)
    m.panel(grease, -.111, -.777, .14, .035, .575)
    m.quad(K.steel, [-.099, -.481, .141], [-.092, -.481, .131], [-.092, -1.065, .131], [-.099, -1.065, .141])
    for (const x of [-.164, .164]) pipe(m, blue, x - .019, x + .019, -.486, .035, .14, 6)
    // Lay each turn a little to the left of the last, with a dark furrow in between.
    const coil = (i: number, k: number, r: number): V => {
      const [s, c] = arc(k, 6)
      return [.05 * (i - 3 - Math.sin(i * PI / 6) * k / 6), -.486 + r * c, .035 + r * s]
    }
    for (let k = -1; k < 2; k++) for (let i = 0; i < 6; i++) {
      const p = coil(i + .74, k, .11), q = coil(i + .74, k + 1, .11)
      m.quad(i === 1 ? K.joint : blue, coil(i, k, .096), p, q, coil(i, k + 1, .096))
      m.quad(grease, p, coil(i + 1, k, .096), coil(i + 1, k + 1, .096), q)
    }
    for (let k = 2; k < 5; k++) m.quad(K.soot, coil(0, k, .096), coil(6, k, .096), coil(6, k + 1, .096), coil(0, k + 1, .096))
    const at = (k: number, z: number, r: number): V => {
      const [s, c] = arc(k, 10)
      return [s * r, c * r, z]
    }
    for (let i = 0; i < 10; i++) {
      const a = at(i, -.02, .157), b = at(i + .1, -.02, .205), c = at(i + 1, -.02, .157)
      m.tri(i % 2 ? K.iron : grease, [0, 0, -.018], a, c)
      m.tri(i === 1 ? K.steel : copper, a, b, c)
      const tip = at(i + .1, -.084, .205)
      m.quad(grease, a, at(i, -.084, .157), tip, b)
      m.quad(K.steel, b, tip, at(i + 1, -.084, .157), c)
    }
    m.beam(K.ochre, [.29, -.044, -.05], [.161, .071, -.05], .044, .05)
    m.box(K.iron, .285, -.042, -.103, .066, .067, .167)
    m.panel(K.bright, .285, -.042, -.016, .026, .026)
    m.panel(K.iron, 0, -.308, -.036, .25, .045)
    for (const x of [-.091, .091]) m.panel(K.steel, x, -.308, -.032, .024, .024)
  })
}

function crank(m: Cut) {
  loft(m, [[-.055, 0, .041, .041], [-.035, 0, .059, .059], [.038, 0, .071, .071]],
    j => j ? blue : K.bright, 6)
  m.panel(grease, 0, 0, -.057, .041, .041)
  m.panel(K.steel, 0, 0, -.058, .021, .021)
  m.at([0, 0, 0], 0, () => m.lathe((i, j) => j ? i === 2 ? K.bright : K.ochre : grease,
    [[-.12, .081, .021, 0, -.012], [0, .045, .019, 0, -.013], [.324, .04, .017, 0, -.019]], 5), 1, -PI / 2)
  loft(m, [[-.228, 0, .026, .026, .3], [-.211, 0, .042, .042, .3], [-.094, 0, .036, .036, .3],
    [-.077, 0, .046, .046, .3], [-.061, 0, .022, .022, .3], [.012, 0, .024, .024, .3]],
    (j, i) => [K.bone, i === 1 ? copper : i === 5 ? palm : paint, copper, K.iron, K.steel][j]!, 6)
  m.tri(K.bone, [.285, .036, -.19], [.299, .041, -.18], [.288, .032, -.114])
  m.tri(K.rust, [.125, .026, -.029], [.282, .02, -.035], [.262, .009, -.036])
  m.panel(copper, .3, 0, -.23, .023, .023)
  m.panel(K.bone, .152, 0, -.036, .019, .06)
  m.panel(copper, .173, 0, -.036, .012, .059)
}

export const handA: LiftHand = {
  // Not drawn by this hand yet.
  gate: plain.gate, claws: plain.claws,
  works(m, lit) {
    lantern(m, lit)
    quadrant(m)
    windlass(m)
  },
  brake, crank, house, well,
}
