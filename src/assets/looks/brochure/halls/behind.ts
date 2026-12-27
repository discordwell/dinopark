/**
 * R418: what each hall has of its own while he is at the wires (src/core/data/silences.ts): what of it stands still, for the hall's shell, and what moves, a piece each about its own pivot, hung and turned by
 * the frame (src/core/view/behindView.ts). Metres; a hall's own frame as in ./seam.ts.
 */
import { SCALE } from '../../../../core/data/silences.ts'
import { type Cut, PI, type V } from '../ink.ts'
import { K } from '../keeper.ts'
import { flat, lit, sides } from './a-common.ts'
import { egg } from './a-hatchery.ts'
import { shroud } from './a-safari.ts'
import { HANGS, swinging } from './a-woods.ts'

const RED = '#b5341b', BLACK = '#120f10', TEETH = 40
const angle = (tooth: number) => 2 * PI * SCALE.turns * tooth / TEETH
const radial = (a: number, r: number, z: number): V => [r * Math.sin(a), r * Math.cos(a), z]

/** The same casting on both ends of the wire. Front +Z, radius one. */
function face(m: Cut): void {
  const n = 24
  m.at([0, 0, 0], 0, () => {
    m.lathe((i, j) => {
      if (j === 0) return K.iron
      if (j === 1) return K.green
      if (j === 3) return BLACK
      if (i >= 11 && i < 16) return '#ead297'
      return i < 4 || i > 18 ? K.rust : K.ochre
    }, [[-.36, .93, .93], [-.28, 1.065, 1.065], [.034, 1.12, 1.12],
      [.126, 1.012, 1.012], [.054, .967, .967]], n, false)
    m.at([0, -.36, 0], 0, () => m.disc(K.iron, 0, 0, 0, .93, .93, n), 1, PI)
    lit(m, () => m.disc('#fff4d3', 0, .055, 0, .97, .97, n))
  }, 1, 0, PI / 2)
  // At the edge of the dial a few lugs still show the brass underneath.
  for (const i of [2, 9, 14, 21]) m.at([0, 0, 0], 0, () => {
    m.panel(K.iron, 0, 1.039, .13, .105, .145)
    m.panel(K.bright, 0, 1.052, .135, .058, .06)
    m.panel(K.soot, 0, 1.052, .139, .053, .016)
  }, 1, -i * PI / 12)
  // The numerals have been rubbed out. What remains is the discoloured
  // enamel around them, and here and there a chip to the undercoat.
  lit(m, () => {
    for (const i of [0, 4, 5, 6, 10, 14, 15, 19, 20, 21, 22, 24, 25, 29, 30, 31, 35, 39]) {
      const a = angle(i), b = angle(i + 1), r = .609 + .066 * Math.cos(i * 1.73)
      const col = i % 7 < 2 ? '#d8b785' : '#edd49d'
      m.wash('#f0dfb9', col, radial(a, r, .06), radial(b, .645, .06), radial(b, .722, .06), radial(a, .757, .06))
    }
  })
  for (const i of [6, 14, 25, 26, 34]) {
    const a = angle(i)
    m.tri('#bc935e', radial(a, .672, .064), radial(a + .07, .658, .064), radial(a + .05, .7, .064))
  }
  for (const i of [1, 12, 13, 24, 32, 33]) {
    const a = angle(i)
    m.tri(K.rust, radial(a, .973, .065), radial(a + .045, .918 - .032 * (i % 2), .065), radial(a + .118, .943, .065))
  }
  // Five divisions to a blow of the long punch. A red sector at the limit.
  for (let i = 0; i <= TEETH; i++) {
    const a = angle(i), long = i % 5 === 0, limit = i >= TEETH - 5
    if (limit && i < TEETH) {
      const b = angle(i + 1)
      m.quad(RED, radial(a, .87, .062), radial(b, .87, .062), radial(b, .94, .062), radial(a, .94, .062))
    }
    const h = long ? .215 : .094, ink = long ? (limit ? RED : BLACK) : K.iron
    m.at([0, 0, .068], 0, () => m.panel(ink, 0, .92 - h / 2, 0, long ? .084 : .028, h), 1, -a)
  }
}

// At the other end of the hall the radius is six pixels. Keep a full pixel of
// black all the way to the shoulder of the point, and no second hand behind it.
function hand(m: Cut) {
  m.quad(BLACK, [-.137, 0, .094], [.137, 0, .094], [.099, .63, .094], [-.099, .63, .094])
  m.tri(BLACK, [-.099, .63, .094], [.099, .63, .094], [0, .89, .094])
  m.at([0, 0, .11], 0, () => {
    m.post(BLACK, 0, 0, 0, .193, .044, .17, 10)
    m.disc(RED, 0, .027, 0, .121, .121, 8)
  }, 1, 0, PI / 2)
  m.at([0, 0, .141], 0, () => {
    m.panel(K.bone, 0, .009, 0, .089, .056)
    m.panel(BLACK, 0, -.007, .004, .096, .027)
  }, 1, .61)
}

// A black clearance all round the floating deck. At the two long edges
// the tread is still proud. The middle has been beaten down to bare steel.
function deck(m: Cut) {
  const { w, d } = SCALE.plate
  flat(m, BLACK, 0, .012, 0, w + .36, d + .36)
  for (const s of sides) {
    flat(m, K.iron, s * (w / 2 + .118), .034, 0, .126, d + .36)
    flat(m, K.ochre, s * (w / 2 + .094), .036, 0, .039, d + .33)
    flat(m, K.steel, 0, .028, s * (d / 2 + .113), w + .11, .112)
    for (const t of sides) {
      flat(m, BLACK, s * (w / 2 + .117), .039, t * 1.395, .082, .084)
      flat(m, K.bright, s * (w / 2 + .117), .042, t * 1.39, .056, .061)
    }
    const rows = [-d / 2, -.98, -.32, .47, 1.15, d / 2].map((z, j): V[] => {
      const scuff = .072 * Math.sin(j * 3.67 + s), y = j === 0 || j === 5 ? .037 : .017
      return [[0, y, z], [s * (.32 + scuff), y, z], [s * (.68 - scuff), y + .004, z],
        [s * (.84 + scuff), y + .009, z], [s * 1.05, .05, z], [s * w / 2, .052, z]]
    })
    for (let j = 1; j < rows.length; j++) {
      const a = rows[s > 0 ? j - 1 : j]!, b = rows[s > 0 ? j : j - 1]!, edge = j === 1 || j === 5
      const metal = [edge ? K.bright : K.steel, edge ? '#e6dfbf' : '#b3b4a3', K.steel, '#60716d', K.joint]
      for (let i = 0; i < metal.length; i++) m.quad(metal[i]!, a[i]!, b[i]!, b[i + 1]!, a[i + 1]!)
      const x = .15 + .093 * Math.sin(1.7 * j + s)
      m.tri(edge ? K.steel : K.bright, [s * x, a[0]![1] + .004, a[0]![2]],
        [s * (x + .075), b[0]![1] + .003, b[0]![2]], [s * (x + .04), a[0]![1] + .004, a[0]![2]])
      m.tri(j % 2 ? K.steel : '#e0dcca', [s * .48, a[1]![1] + .006, a[1]![2]],
        [s * (.53 - x * .36), b[1]![1] + .006, b[1]![2]], [s * .567, a[1]![1] + .006, a[1]![2]])
    }
    for (let k = -5; k <= 5; k++) {
      const z = .266 * k
      m.quad(k % 2 ? K.steel : K.iron, [s * 1.064, .054, z], [s * 1.14, .06, z + .066],
        [s * 1.31, .054, z + .09], [s * 1.226, .06, z + .022])
    }
  }
}

function pedestal(m: Cut) {
  const { w, d } = SCALE.post
  m.lathe((_, j) => [K.iron, K.steel, K.iron, K.green, K.moss, K.green, K.ochre, K.iron][j]!,
    [[0, w / 2, d / 2], [.137, w / 2, d / 2], [.181, .417, .283], [.278, .408, .28],
      [.52, .306, .232], [1.79, .239, .208], [1.89, .301, .239], [1.978, .31, .24], [2.23, .399, .237]], 8)
  for (const s of sides) {
    m.beam(K.green, [s * .395, .167, 0], [s * .187, 1.74, 0], .086, .228)
    m.beam(K.steel, [s * .217, .367, .152], [s * .158, 1.81, .151], .039, .054)
  }
  // The maker's plate, polished past reading, held by two pins.
  m.box(K.iron, 0, 1.32, .22, .49, .278, .069)
  m.panel(K.ochre, 0, 1.32, .26, .445, .227)
  m.panel(K.rust, 0, 1.32, .265, .351, .156)
  m.wash('#cc9f57', '#f2cc7a', [-.164, 1.255, .271], [.164, 1.255, .271], [.164, 1.385, .271], [-.164, 1.385, .271])
  m.tri('#f7db91', [-.162, 1.341, .276], [-.042, 1.381, .276], [-.162, 1.381, .276])
  for (const x of [-.14, -.071, .113]) {
    m.tri(K.rust, [x, 1.202, .259], [x + .016, .81 + x, .224], [x + .036, 1.202, .259])
  }
  for (const s of sides) m.panel(K.soot, .196 * s, 1.32, .266, .032, .034)
}

/** The stables' great scale: the plate in the floor, the post and the face behind it, the wire along the ceiling, and the small face beside the terminal. */
export function scale(m: Cut): void {
  const { plate: p, post, face: f, small: s } = SCALE
  m.at([p.x, 0, p.z], 0, () => deck(m))
  m.at([post.x, 0, post.z], 0, () => pedestal(m))
  m.at([0, f.high, f.z], 0, () => face(m), f.radius)
  // The wire: up from its head, along under the ceiling, and down to the small one.
  m.box(K.iron, 0, 4.35, post.z, 0.07, 1, 0.07)
  m.beam(K.lagging, [0, 4.86, post.z], [s.x, 4.86, post.z + 1.6], 0.05)
  m.box(K.lagging, s.x, 4.86, (post.z + 1.6 + s.z) / 2, 0.05, 0.05, s.z - post.z - 1.6)
  const crown = s.high + s.radius
  m.box(K.lagging, s.x, (4.86 + crown) / 2, s.z, .05, 4.86 - crown, .05)
  m.box(K.iron, s.x, s.high, (s.z + .14 + 16) / 2, .12, .12, 16 - s.z - .14)
  // Cable glands seated on the rims.
  m.box(K.iron, s.x, crown + .032, s.z, .09, .074, .091)
  m.box(K.ochre, 0, 3.928, post.z, .153, .106, .168)
  m.at([s.x, s.high, s.z], s.turn, () => face(m), s.radius)
}

// Amber pilot glass. Only the lens comes and goes with the stroke.
function pilot(m: Cut) {
  lit(m, () => m.lathe((i, j) => {
    if (j === 0) return '#d85b10'
    if (j === 1) return i % 4 === 0 ? '#fffee0' : '#ffb626'
    return i % 4 === 3 ? '#ffffef' : '#ffeb8a'
  }, [[-.04, .048, .048], [-.028, .055, .055], [.013, .052, .052], [.04, .033, .033]], 8))
}

// A time card with its top corner clipped to feed one way only. A
// register down the edge. Both punch columns are still empty.
function card(m: Cut): void {
  const paper = '#fbe9b9', rule = '#5f827e', band = '#b1331d'
  function blank(col: string, y: number, tip: V) {
    const a: V = [-.095, y, -.165], b: V = [.095, y, -.108]
    const c: V = [.05, y, .165], d: V = [.095, y, .133]
    m.quad(col, a, [-.095, y, .165], c, d)
    m.quad(col, a, d, b, [.038, y, -.165])
    m.tri(col, c, tip, d)
  }
  m.at([.008, 0, .011], 0, () => blank(K.soot, .003, [.095, .003, .165]))
  blank(paper, .008, [.092, .028, .161])
  m.quad(band, [-.095, .01, -.151], [-.095, .01, -.116], [.087, .01, -.116], [.052, .01, -.151])
  flat(m, '#74372b', -.025, .013, -.133, .068, .016)
  flat(m, rule, -.021, .01, -.09, .121, .007)
  for (const x of [-.05, .077]) flat(m, rule, x, .011, .042, .011, .214)
  flat(m, band, .014, .011, .042, .012, .214)
  for (let j = 0; j < 6; j++) {
    const z = -.06 + j * .041
    flat(m, rule, .013, .013, z, .14, .009)
    if (j < 5) flat(m, '#325454', -.082, .012, z + .02, .026, .014)
  }
}

/**
 * The pieces that move, by their variant in `keeper.behind`: 0 the scale's hand, a metre long, its pivot the origin, pointing up at rest; 1 an egg, lying; 2 the old woods' lantern on its hook, burning;
 * 3 the time clock's small lamp, burning; 4 a card on the floor; 5 his own, by its middle (585); from 10 the larder's bundles, over the floor's place under them (a pivot up at their rail would be over the ground, and nothing over that is drawn below: fpScreen.ts `roof`).
 */
export const moves = (m: Cut, variant: number): void => {
  if (variant >= 10) return shroud(m, variant - 10)
  switch (variant) {
    case 0: return hand(m)
    case 1: return egg(m, 0, 0, 0, 1.17, 0)
    case 2: return m.at([0, -HANGS, 0], 0, () => swinging(m))
    case 3: return pilot(m)
    // 585: a card that stands in a rack, or in a hand, by its middle, front +Z: as those are, and nobody's name on its line; the hole the clock bit out of it.
    case 5: {
      m.box('#f1e9cd', 0, 0, 0, .174, .09, .008)
      m.panel('#9f6931', 0, .034, .0045, .174, .014)
      m.panel('#8d8973', -.02, .008, .0045, .108, .004)
      m.panel('#8d8973', -.02, -.016, .0045, .108, .004)
      return m.panel(K.soot, .066, -.026, .0045, .016, .016)
    }
    // 4, and whatever is none of these.
    default: return card(m)
  }
}
