import { HALL_WORK, TRUNK } from '../../../../core/data/halls.ts'
import { LANTERN } from '../../../../core/data/silences.ts'
import { Cut, PI, arc, loft, random, type V } from '../ink.ts'
import { K, pipe } from '../keeper.ts'
import { clamp, control, flat, grip, lamp, lit, part, sides, type Room } from './a-common.ts'

const pitch = '#291d1a', bark = '#593227', cedar = '#8d5031', grain = '#b27442', sap = '#edb869'
const iron = '#273034', black = '#161b20', brass = '#d28a39', wool = '#387876'

// Only the face of a root comes through the earth. Two seams of bark
// follow its bend, right down into the floor.
function wall(m: Cut) {
  m.panel('#483834', 0, 2.5, 0, 4, 5)
  const rand = random(1954)
  for (let i = 0; i < 15; i++) {
    const y = i / 3, h = y + .313
    if (i % 5 < 3) {
      m.panel(i % 2 ? '#78523a' : '#856244', 0, y + .156, .021, 4, .312)
      m.tri('#50352a', [-2, h, .027], [-2, h - .06, .027], [rand() * 2, h - .04, .027])
    } else {
      const x = rand() * 2 - 1
      m.tri('#614735', [-2, y, .014], [2, y, .014], [x, h, .012])
      m.tri('#3a3029', [-2, h, .014], [x, h, .014], [-1.5, y, .02])
    }
  }
  m.box('#644333', 1.73, 2.5, .087, .24, 5, .17)
  for (const y of [.45, 2.24, 3.81]) m.panel(K.iron, 1.73, y, .175, .24, .139)
  const colours = [pitch, '#9b5931', bark, '#713c27', '#341d18']
  function root(path: [number, number, number][], depth: number) {
    const strips = path.map(([x, y, w]) => [-1, -.56, -.3, .27, .73, 1].map((t): V =>
      [x + w * t, y, .035 + depth * (1 - t * t)]))
    for (let j = 1; j < strips.length; j++) {
      const a = strips[j - 1]!, b = strips[j]!
      colours.forEach((col, i) => m.quad(col, a[i]!, a[i + 1]!, b[i + 1]!, b[i]!))
      m.tri('#41221c', a[2]!, [a[2]![0] + .069, a[2]![1], a[2]![2] + .013], b[2]!)
    }
  }
  root([[-1.71, 0, .22], [-1.41, 1.09, .31], [-.52, 1.44, .34], [.04, 2.32, .43]], .119)
  root([[1.12, 0, .49], [.57, .53, .31], [.51, 1.62, .27], [1.09, 2.54, .38], [.96, 3.34, .47], [.17, 3.88, .42]], .144)
  root([[-1.76, 2.57, .22], [-1.01, 3.03, .33], [-.72, 3.61, .37], [-1.06, 4.62, .44], [-.81, 5, .38]], .128)
  root([[-.48, 0, .54], [-.64, .64, .47], [-.1, 1.41, .42], [-.17, 2.33, .49], [-.44, 3.21, .49], [.24, 4.22, .76], [.19, 5, .95]], .21)
}

/** The bracket on the trunk a lantern hangs from. */
function bracket(m: Cut) {
  m.beam(iron, [0, 2.59, 1.05], [0, 2.67, 1.98], .054)
  m.box(K.steel, 0, 2.67, 1.979, .114, .11, .04)
}

function lantern(m: Cut) {
  m.at([0, 0, 0], -2.32, () => {
    bracket(m)
    m.at([0, 0, 1.82], 0, () => swinging(m))
  })
}

/** How high over the floor its hook is; the lantern under it, on the middle of its frame. */
export const HANGS = 2.69
export function swinging(m: Cut) {
  m.at([0, 0, 0], 0, () => {
    m.at([0, 2.04, 0], 0, () => {
      for (const s of sides) {
        m.beam(iron, [0, .648, 0], [s * .222, .433, 0], .031)
        m.beam(iron, [s * .222, .433, 0], [s * .19, .155, 0], .031)
      }
      m.lathe((_, j) => [iron, brass, pitch, iron, brass, iron][j]!,
        [[-.39, .226, .226], [-.34, .23, .23], [-.25, .2, .2], [-.21, .164, .164], [.206, .137, .137], [.22, .266, .266], [.339, .097, .097]], 10)
      m.post(iron, 0, .37, 0, .089, .11)
      lit(m, () => m.lathe((_, j) => ['#ffa62a', '#fff4a6', '#ffd758'][j]!,
        [[-.22, .172, .172], [-.12, .204, .204], [.114, .17, .17], [.21, .161, .161]], 10, false))
      for (let i = 0; i < 5; i++) m.at([0, 0, 0], i * PI * .4 + .31, () => {
        m.beam(iron, [0, -.268, .187], [0, -.1, .21], .024)
        m.beam(iron, [0, -.1, .21], [0, .217, .18], .024)
      })
    })
  })
}

function tree(m: Cut) {
  const rand = random(801)
  // The ridges wander together. At the foot, alternate ribs fan out
  // right into the corners of the square cut through the boards.
  const n = 48
  const rings = [0, .34, .98, 1.82, 2.67, 3.36, 4.16, 5].map((y, j) =>
    Array.from({ length: n }, (_, i): V => {
      const a = i * 2 * PI / n + .093 * Math.sin(y * 1.34 + i * .41) + .047 * y
      const x = Math.sin(a), z = Math.cos(a), edge = (TRUNK.half - .019) / Math.max(Math.abs(x), Math.abs(z))
      const rib = [.16, .09, -.11, -.05, .025, .01][i % 6]!
      const r = 1.16 + rib + .08 * Math.sin(3 * a + y) + .073 * rand() + .29 * clamp(y - 4)
      const flare = clamp(1 - y / (i % 12 < 8 ? 2.4 : 1.29)) * [1.7, 1.35, .24, .09, .41, .95][i % 6]!
      const radius = Math.min(edge, r + flare * (edge - r))
      return [x * radius, j && j < 7 ? y + .24 * (rand() - .5) : y, z * radius]
    }))
  for (let j = 1; j < rings.length; j++) for (let i = 0; i < n; i++) {
    const k = (i + 1) % n, a = rings[j - 1]![i]!, b = rings[j - 1]![k]!, c = rings[j]![k]!, d = rings[j]![i]!
    const col = [cedar, bark, '#3c231e', '#73402a', '#593323', '#855135'][i % 6]!
    m.tri(col, a, b, c)
    m.tri(rand() < .81 ? col : j < 3 ? '#454733' : '#643522', a, c, d)
    if (rand() < .69) {
      const nick = (u: V, v: V, t: number): V => [1.011 * (u[0] + t * (v[0] - u[0])), u[1] + t * (v[1] - u[1]), 1.011 * (u[2] + t * (v[2] - u[2]))]
      m.tri(i % 5 ? '#3a211d' : '#ab6636', nick(a, b, .19), nick(a, b, .48), nick(a, c, .47 + rand() * .52))
    }
  }
  // Brackets of fungus, with the pale new growth at their rims.
  for (const [angle, h] of [[-1.21, .84], [.51, 1.96], [2.72, 2.9], [-2.95, 1.14]] as const) {
    for (let i = 0; i < 4; i++) m.at([0, h + .165 * i, 0], angle + .37 * Math.sin(i * 2.4), () => {
      const w = .18 + rand() * .21
      m.lathe((_, j) => ['#bd8a53', '#e1bd77', '#9a5128'][j]!,
        [[-.091, .11, .21, 0, 1.085], [0, w, .3, 0, 1.295], [.031, w, .3, 0, 1.295], [.068, w * .54, .18, 0, 1.2]], 8)
    })
  }
  lantern(m)
  // And one to the terminal's side, that swings when the tree is leaned on (R418): keeper.behind, at data/silences.ts LANTERN.
  m.at([0, 0, 0], LANTERN.turn, () => bracket(m))
  // Roots pulled down with the roof timbers, forking back into the clay.
  for (let i = 0; i < 8; i++) m.at([0, 0, 0], i * PI / 4 + rand() * .24, () => {
    const u = rand() * 1.3 - .65, h = 3.95 + .64 * rand(), l = 4.18 + rand() * 1.06
    loft(m, [[.65, 4.34, .81, .82], [1.63, 4.48, .53, .66, .12], [2.48, h, .31, .42, u], [3.51, h + .09, .26, .32, u - .41], [l, 5.15, .14, .147, u]],
      (_, k) => [bark, '#502c22', '#874a2f', '#643a2d'][k % 4]!)
    loft(m, [[2.34, h, .22, .24, u], [3, h + .19, .162, .166, u + .51], [3.46, h + .07, .118, .144, u + 1.16], [l - .13, 5.12, .067, .091, u + 1.62]], bark, 6)
    for (let j = 0; j < 4; j++) {
      const x = u + rand() * .33 - .19, z = 2.26 + rand() * .34
      m.tri('#442c21', [x, h, z], [x + .056, h, z], [x + .14, h - .47 - .55 * rand(), z + .05])
    }
  })
}

function stack(m: Cut) {
  const rand = random(175)
  m.disc(pitch, 0, .01, 0, 1.56, 1.12, 10, .16)
  for (const s of sides) {
    m.box(bark, 0, .102, s * .68, 2.6, .2, .18)
    for (const t of sides) {
      m.box(cedar, s * 1.21, .818, t * .68, .153, 1.636, .169)
      m.box(iron, s * 1.21, 1.5, t * .68, .167, .098, .186)
    }
  }
  for (let j = 0; j < 7; j++) for (let i = 0; i < 8 - j % 2; i++) {
    if (j > 4 && i + rand() < (j - 4) * 2.5) continue
    const x = .276 * (i - 3.5 + (j % 2) / 2), y = .348 + .24 * j, z = .892 - .13 * rand(), r = .125 + .021 * rand()
    m.at([x, y, z], 0, () => {
      const wood = rand() < .44 ? sap : '#cf8f51'
      loft(m, [[-z - .86, r * .06, r, .141], [0, 0, .14, r]], (_, k) => k % 3 ? bark : cedar, 7)
      m.at([0, 0, .003], 0, () => {
        m.disc(wood, 0, 0, 0, r * .91, r * .92, 7)
        m.disc('#b37543', 0, -.002, .008, r * .44, r * .42, 7)
        m.tri(pitch, [0, -.004, 0], [r * .84, -.004, .023], [r * .84, -.004, .053])
      }, 1, 0, -PI / 2)
    }, 1, rand() * PI)
  }
  for (let i = 0; i < 42; i++) {
    const x = rand() * 2.4 - 1.2, z = .82 + rand() * .72
    m.tri(i % 3 ? grain : sap, [x, .015, z], [x + .062, .021, z + .04], [x - .14, .016, z + .16])
  }
}

function shell(m: Cut) {
  flat(m, pitch, 0, 0, 0, 18, 20)
  flat(m, '#382a25', 0, 5, 0, 18, 20)
  const rand = random(1823)
  for (let i = 0; i < 44; i++) {
    const x = (i - 21.5) * 18 / 44
    flat(m, i % 3 ? '#55402b' : '#624732', x, 4.993, 0, .394, 20)
    for (let z = -10; z < 10;) {
      const end = Math.min(10, z + 2.34 + rand() * 2.59)
      flat(m, ['#845b40', '#80573e', '#936746', '#775039'][Math.floor(rand() * 4)]!, x, .003, (z + end) / 2, .398, end - z - .018)
      const a = x + .28 * rand() - .14
      m.tri(i % 3 ? '#583c2e' : '#b18351', [a, .007, z], [a + .045, .007, z], [a + .016, .007, Math.min(end, z + rand() * .84)])
      z = end
    }
  }
  for (let z = -6.5; z < 9; z += 3) m.box(bark, 0, 4.77, z, 12, .39, .31)
  for (const s of sides) m.box(cedar, 5.84 * s, 4.67, 1, .31, .53, 16)
  m.at([TRUNK.x, 0, TRUNK.z], 0, () => {
    m.disc('#503829', 0, .009, 0, 2.31, 2.37, 17, .24)
    m.disc(pitch, 0, .012, 0, 1.99, 2.17, 19, .23)
    for (let i = 0; i < 174; i++) {
      const [s, c] = arc(i * 29, 174 + 1), r = 1.63 + 1.83 * rand() ** 2, x = s * r, z = c * r
      m.tri(i % 4 ? '#683720' : '#bb7835', [x, .016, z], [x + .075, .016, z - .029], [x + .17 * c, .025, z + .21 * s])
    }
    tree(m)
  })
  m.at([5.2, 0, 8.6], PI, () => stack(m))
  // Heat shield nailed over the roots behind the stove. Its upper
  // courses have taken the soot from the leaky joint.
  m.at([-3.6, 0, 9.74], PI, () => {
    for (let j = 0; j < 6; j++) {
      const w = 1.88 - Math.max(0, j - 2) * .352
      m.box(j > 3 ? '#344144' : '#465254', 0, .225 + .427 * j, 0, w, .42, .044)
      for (const s of sides) m.box(K.steel, s * (w / 2 - .07), .365 + .427 * j, .025, .044, .044, .018)
    }
    for (let i = -6; i <= 6; i++) {
      const x = i * .053
      m.tri('#283132', [x, 2.55, .024], [x + .047, 2.55, .024], [x, 2.34 - .52 * rand(), .024])
    }
  })
}

function bunks(m: Cut) {
  for (const s of sides) for (const z of [.18, 1.018]) {
    m.box(bark, s * 1.198, 1.126, z, .159, 2.252, .152)
    m.box(grain, s * 1.198, 2.248, z, .154, .029, .15)
    for (const y of [.396, 1.566]) m.box(K.iron, s * 1.198, y, z, .176, .163, .16)
  }
  for (const upper of [false, true]) m.at([0, upper ? 1.17 : 0, 0], 0, () => {
    for (const z of [.198, 1]) m.box(cedar, 0, .387, z, 2.379, .182, .132)
    for (const s of sides) m.box(cedar, s * 1.2, .627, .61, .09, .263, .808)
    m.box('#b19b6f', 0, .542, .6, 2.238, .179, .871)
    m.box(K.bone, 0, .527, 1.039, 2.24, .027, .021)
    m.lathe((i, j) => j === 1 && i % 3 ? '#c2b68c' : K.bone,
      [[.621, .229, .303, -.829, .598], [.691, .308, .377, -.833, .603], [.778, .209, .272, -.879, .623], [.797, .137, .162, -.848, .637]], 8)
    // The top blanket is still tucked in. Below, the striped end has
    // come over the rail and one corner is on the floor.
    const cloth = upper ? '#89623e' : wool, shadow = upper ? '#74482b' : '#245655'
    const rows: [number, number, number, number][] = upper
      ? [[.237, .66, -.622, .69], [.62, .677, -.59, .711], [.98, .66, -.64, .681], [1.064, .616, -.617, .653], [1.065, .448, -.62, .438]]
      : [[.233, .659, -.52, .68], [.519, .671, -.242, .774], [.814, .666, .17, .872], [1.044, .626, -.012, .781], [1.09, .421, -.28, .312], [1.085, .28, -.425, .041]]
    const pleats = rows.map(([z, y, x, h], j): V[] =>
      [[x, h, z], [x + .073, h + .015, z], [x + .131, h, z], [x + .21, h, z],
        [x + .244, h - .02, z], [x + .359, y + (j % 2) * .039, z], [.715, y, z], [1.11, y, z]])
    for (let j = 1; j < pleats.length; j++) {
      const a = pleats[j - 1]!, b = pleats[j]!
      for (let i = 0; i < 7; i++) m.quad([cloth, K.bone, cloth, sap, shadow, cloth, cloth][i]!, a[i]!, b[i]!, b[i + 1]!, a[i + 1]!)
    }
    if (!upper) {
      m.tri('#488786', [-.52, .682, .233], [-.015, .788, 1.044], [-.416, .679, .739])
      m.tri(shadow, [-.42, .678, .739], [-.015, .788, 1.044], [-.482, .627, 1.019])
    }
    for (let i = -5; i <= 5; i++) m.box('#68472c', i * .199, .392, .59, .164, .091, .85)
  })
}

// The gullet between two teeth is deep enough to take the file.
function saw(m: Cut, width: number) {
  const w = width / 2, teeth = Math.round(width / .068)
  m.quad('#97acaa', [-w, 0, 0], [w, 0, 0], [w, .117, 0], [-w, .214, 0])
  m.tri(K.bright, [-w, .214, .001], [-w, .173, .001], [w, .117, .001])
  for (let i = 0; i < teeth; i++) {
    const x = (i / teeth - .5) * width
    m.tri(K.bright, [x, 0, 0], [x + width / teeth, 0, 0], [x + .014, -.049, 0])
  }
  m.box('#a44b25', -w, .1, 0, .097, .277, .06)
  for (const y of [-.011, .209]) m.box(grain, -w - .114, y, 0, .228, .055, .069)
  m.beam(cedar, [-w - .239, -.044, 0], [-w - .208, .234, 0], .077, .062)
  for (const y of [.034, .146]) m.box(brass, -w, y, .032, .029, .031, .007)
}

function tools(m: Cut) {
  for (const y of [.47, 1.89]) m.box(cedar, 0, y, .191, 3.16, .286, .338)
  for (const s of sides) m.box(bark, s * 1.503, 1.067, .202, .172, 2.134, .247)
  m.box(bark, 0, .14, .528, 3.18, .28, .714)
  m.box(grain, 0, .276, .824, 3.18, .095, .128)
  for (const x of [-1.31, -.677, -.01, .51, 1.246]) {
    m.box(iron, x, 1.931, .37, .116, .174, .07)
    m.beam(K.steel, [x, 1.881, .397], [x, 1.874, .674], .048)
    m.box(brass, x, 1.919, .68, .05, .139, .052)
  }
  for (const s of sides) {
    m.at([s < 0 ? -1.411 : -.777, 1.178, .53], 0, () => saw(m, 1.22), 1, -PI / 2)
    m.at([s < 0 ? .458 : 1.194, 1.774, .548], 0, () => {
      m.beam(grain, [0, .16, 0], [.055, -.63, 0], .098, .077)
      m.beam(grain, [.054, -.61, 0], [-.027, -1.142, 0], .107, .083)
      m.box('#924126', -.017, -1.086, 0, .129, .174, .088)
      m.box(iron, -.038, 0, 0, .251, .164, .138)
      for (const t of sides) {
        m.quad('#526064', [.068, .085, t * .068], [.243, .154, t * .026], [.258, -.184, t * .026], [.068, -.073, t * .068])
        m.quad(K.bright, [.24, .154, t * .026], [.286, .174, 0], [.313, -.192, 0], [.256, -.185, t * .026])
        m.tri(K.bright, [.286, .174, 0], [.313, -.192, 0], [.343, .011, 0])
      }
    }, s < 0 ? 1 : .86, s * .104)
  }
  for (let i = 0; i < 4; i++) m.at([-.36 + .181 * i, .28, .663], 0, () => {
    m.box(K.steel, 0, .043, 0, .154, .086, .148)
    m.beam(iron, [0, .058, -.066], [0, .17, .067], .15, .069)
  })
}

function vice(m: Cut) {
  for (const s of sides) {
    for (const z of [.249, 1.012]) m.box(bark, s * 1.021, .423, z, .209, .846, .207)
    m.box(cedar, s * 1.021, .32, .613, .14, .14, .89)
    m.box(cedar, 0, .752, .624 + s * .371, 2.3, .19, .134)
  }
  m.box(bark, 0, .29, .608, 2.096, .154, .103)
  for (let i = 0; i < 4; i++) m.box(i % 2 ? grain : '#996036', 0, .874, .226 + i * .242, 2.39, .132, .234)
  m.box(iron, -.22, .836, 1.004, .627, .209, .278)
  for (const s of sides) {
    m.box('#406867', -.22, 1.004, 1.009 + s * .085, .566, .299, .147)
    m.box(K.steel, -.22, 1.147, 1.009 + s * .06, .594, .071, .112)
  }
  m.at([-.126, 1.254, 1.009], 0, () => saw(m, 1.449), 1, .018, PI)
  m.box(brass, -.22, .897, 1.149, .115, .118, .099)
  m.beam(K.bright, [-.14, 1.02, 1.183], [-.376, .651, 1.183], .031)
  m.beam(iron, [.37, .963, .33], [.919, .963, .686], .037)
  m.beam('#ad4626', [.824, .978, .619], [1.096, .978, .801], .077)
  // Spirals pared off the edge of the bench.
  const rand = random(47)
  for (let i = 0; i < 42; i++) {
    const x = rand() * 2.14 - 1.07, z = .394 + rand() * .65
    m.at([x, i % 3 ? .947 : .012, z], rand() * PI, () => {
      for (let k = 0; k < 6; k++) {
        const point = (t: number, side: number): V => [Math.sin(t) * .052, .041 * (1 - Math.cos(t)), side * .021 + t * .009]
        m.quad(k % 3 ? sap : '#ffdc8f', point(k, -1), point(k, 1), point(k + 1, 1), point(k + 1, -1))
      }
    })
  }
}

function rig(m: Cut) {
  m.box(cedar, 0, 2.066, .154, 2.99, .226, .291)
  for (const x of [-1.039, -.045, 1.02]) m.box(K.ochre, x, 2.065, .373, .099, .104, .232)
  // Coils seized below the peg, one loose tail.
  for (let j = 0; j < 4; j++) m.at([-1.019, 1.408, .302 + j * .047], 0, () => {
    m.lathe(j % 2 ? '#c8914b' : sap, [[-.025, .36, .766], [.025, .36, .766], [.025, .294, .71], [-.024, .294, .71]], 12, false)
  }, 1, (j - 2) * .066, PI / 2)
  for (let i = 0; i < 3; i++) m.box(iron, -1.019, 1.75 + i * .05, .374, .576, .044, .249)
  m.beam(sap, [-1.209, 1.761, .463], [-1.307, .269, .417], .044)
  // A waist belt, crossed braces and two open leg loops.
  for (const s of sides) {
    m.beam('#984121', [-.045, 2.139, .358], [s * .294, 1.734, .337], .068, .035)
    m.beam('#b56733', [s * .294, 1.754, .337], [-s * .248, 1.092, .374], .089, .041)
    m.at([s * .187, .846, .361], 0, () => m.lathe(cedar, [[-.049, .18, .316], [.05, .18, .316], [.05, .133, .263], [-.049, .133, .263]], 10, false), 1, s * .17, PI / 2)
    m.box(brass, s * .18, 1.595, .373, .097, .11, .062)
    m.box(K.ochre, s * .211, 1.077, .383, .105, .086, .129)
  }
  m.box(bark, 0, 1.174, .373, .742, .164, .144)
  m.box(brass, 0, 1.174, .45, .211, .14, .044)
  m.panel(pitch, .016, 1.174, .475, .114, .073)
  // Loose treads hung by their bolt holes, fanned out on one pin.
  for (let i = 0; i < 4; i++) m.at([1.02, 2.061, .269 + i * .055], 0, () => {
    m.box(i % 2 ? grain : '#99582e', 0, -.61, 0, .224, 1.531, .054)
    for (const y of [0, -1.251]) {
      m.panel(iron, 0, y, .029, .139, .137)
      m.panel(pitch, 0, y, .032, .072, .081)
    }
    for (let k = 0; k < 5; k++) m.panel(cedar, -.026, -.34 - k * .134, .028, .167, .027)
  }, 1, -.236 + .166 * i)
}

const pieces = [bunks, tools, vice, rig]

// An old oil drum with a cast front and an ash drawer.
function stove(m: Cut) {
  m.disc(pitch, 0, .012, .111, .67, .61, 13, .24)
  m.box(iron, 0, .031, 0, .698, .062, .694)
  for (const s of sides) for (const t of sides) {
    m.beam(iron, [s * .278, .051, t * .258], [s * .185, .344, t * .166], .096)
    m.box(K.rust, s * .278, .087, t * .258, .122, .052, .129)
  }
  m.lathe((_, j) => [black, K.steel, iron, '#40454a', black, K.rust, iron][j]!,
    [[.224, .281, .281], [.285, .348, .348], [.321, .348, .348], [.361, .32, .32],
      [.909, .32, .32], [.943, .349, .349], [.987, .349, .349], [1.056, .181, .181]], 16)
  for (const y of [.409, .87]) {
    m.post(black, 0, y, 0, .337, .052, .337, 16)
    for (let i = 1; i < 12; i++) m.at([0, y, 0], PI * i / 6, () => m.box(K.steel, 0, 0, .333, .032, .032, .03))
  }
  m.box(iron, 0, .373, .271, .374, .141, .149)
  m.box(K.steel, 0, .392, .344, .187, .034, .012)
  for (let i = -2; i <= 2; i++) lit(m, () => m.panel('#e65a1e', .059 * i, .342, .349, .034, .014))
  m.box(black, 0, .657, .249, .507, .391, .138)
  m.box(K.rust, 0, .656, .309, .433, .323, .033)
  lit(m, () => m.panel('#a53112', 0, .656, .328, .39, .293))
  for (let i = -2; i <= 2; i++) m.box(black, .079 * i, .657, .342, .023, .312, .016)
  for (const s of sides) {
    m.post(K.steel, -.248, .65 + s * .115, .294, .038, .104)
    m.box(iron, 0, .657 + s * .154, .334, .474, .031, .031)
  }
  m.box(brass, .257, .663, .319, .138, .041, .053)
  m.box(pitch, .308, .619, .319, .051, .141, .061)
}

function flue(m: Cut) {
  m.post('#384147', 0, 1.609, 0, .176, 1.218, .176, 12)
  for (const y of [1.076, 1.441, 2.153]) {
    m.post(black, 0, y, 0, .209, .119, .209, 12)
    m.post(brass, 0, y + .029, 0, .212, .028, .212, 12)
  }
  pipe(m, K.rust, -.293, .293, 1.18, 0, .085)
  for (const s of sides) {
    m.box(K.iron, .236 * s, 1.18, .117, .076, .166, .297)
    m.box(K.steel, .236 * s, 1.186, .246, .085, .129, .094)
    m.beam(K.ochre, [.086 * s, 1.779, .184], [0, 1.701, .184], .041, .018)
  }
  // A cast wye and a pair of mains. One turns left of the tree,
  // the other crosses the ceiling before running the length of the room.
  for (const s of sides) {
    const x = s > 0 ? 1.56 : -7.52
    m.lathe((i, j) => j === 1 ? black : i % 4 ? '#41555d' : '#647778',
      [[2.16, .174, .164], [2.29, .205, .16, s * .078], [2.443, .221, .16, s * .26],
        [3.28, .242, .161, s * 1.296, .39], [3.58, .16, .16, s * 1.56, .5]], 12, false)
    for (const f of [0, .77]) m.at([s * (.323 + f), 2.497 + f * .81, .037 + .37 * f], 0, () => {
      m.post(black, 0, 0, 0, .203, .122, .203, 12)
      m.post(brass, 0, .01, 0, .207, .041, .207, 12)
    }, 1, -s * .89, .439)
    if (s < 0) {
      pipe(m, '#41555d', x, -1.51, 3.557, .5, .16, 12)
      for (let i = 0; i < 3; i++) pipe(m, iron, -2.1 - i * 2, -1.94 - i * 2, 3.557, .5, .195)
    }
    m.post(iron, x, 3.564, .51, .226, .363, .199)
    loft(m, [[.48, 3.568, .158, .158, x], [1.73, 3.98, .158, .158, x], [14.69, 3.98, .158, .158, x]], '#41555d', 10)
    for (const z of [2.17, 6.56, 10.42, 14.63]) {
      m.at([x, 3.98, z], 0, () => m.post(black, 0, 0, 0, .193, .231, .193, 10), 1, 0, PI / 2)
      m.post(K.iron, x, 4.48, z, .122, 1.04)
      m.post(brass, x, 4.278, z, .148, .088)
      m.post(black, x, 4.92, z, .29, .16)
    }
  }
}

function smoke(m: Cut) {
  // Little overlapping curls with a thin neck at the leaking seam.
  for (let j = 0; j < 3; j++) m.at([0, 0, 0], j * 2.16, () => {
    const h = .39 + j * .14
    const edge = (i: number, s: number): V => {
      const t = i / 7, width = .019 + .117 * Math.sin(PI * t) ** 2
      return [.32 * t + .11 * Math.sin(t * 5) + s * width, h * t, .103 * Math.sin(t * 6) + s * width * .52]
    }
    for (let i = 0; i < 7; i++) m.quad(j === 1 ? '#777f86' : '#979fa3', edge(i, -1), edge(i, 1), edge(i + 1, 1), edge(i + 1, -1))
  })
}

function draught(share: number, since: number | null) {
  if (since === null) return .24 * share
  const flare = .66 + .047 * Math.sin(17 * since) + .052 * Math.sin(8 * since)
  return clamp((HALL_WORK.runs.smoke - since) * 1.65) * (.24 + clamp(5 * since) * flare)
}

export const woods: Room = {
  shell, wall,
  piece: (m, own) => pieces[own]!(m),
  lamps: () => [lamp(-1.68, 2.012, -3.18, 'hall', 2.83), lamp(4.9, 2.31, 6.64, 'ember', 1.52)],
  local: () => [],
  work(p) {
    const root = control('woods')
    part(root, p, [0, 0, 0], m => {
      stove(m)
      flue(m)
    })
    const lever = part(root, p, [0, 1.18, .246], m => {
      for (const s of sides) {
        m.beam(K.ochre, [s * .236, 0, 0], [s * .236, .22, .374], .066)
        m.box(K.bone, s * .236, .149, .248, .072, .057, .046)
      }
      grip(m, .22, .374, .28)
    })
    const fire = part(root, p, [0, .514, .331], m => lit(m, () => {
      m.panel('#ff6918', 0, .072, 0, .383, .144)
      for (let i = -4; i <= 4; i++) {
        const x = i * .041
        m.tri('#ffad24', [x - .025, .053, .001], [x + .024, .05, .001], [x + .021, .231 + .049 * Math.sin(i * 6.91), .001])
        m.tri('#fff7ac', [x - .021, 0, .002], [x + .021, 0, .002], [x - .021, .182 + .063 * Math.cos(i * 4), .002])
      }
    }))
    const joints: V[] = [[0, 2.182, .175], [-.32, 2.48, .16], [.33, 2.48, .16], [-7.52, 4.22, 6.56], [1.56, 4.22, 10.42]]
    const wisps = joints.map(at => part(root, p, at, smoke))
    return { root, pose(share, since) {
      lever.rotation.x = 2 * Math.atan2(.22, .374) * (since === null ? share : 1)
      fire.scale.y = .31 + .69 * draught(share, since)
      wisps.forEach((w, i) => {
        const t = since ?? 0, a = clamp((t - i * .122) * 2.83) * clamp((HALL_WORK.runs.smoke - t) * 1.41)
        w.visible = a > 0
        const swell = .85 + .15 * Math.sin(t * 5.41 + i)
        w.scale.set(a * swell, a * (.78 + .22 * Math.sin(t * 4.73 - i)), a * swell)
        w.rotation.y = .5 * Math.sin(t * 2.26 + i) + i
      })
    } }
  },
  light: (share, since) => {
    const heat = draught(share, since)
    return [lamp(-3.6, .72, 8.14, heat < .48 ? 'ember' : 'brood', 1.48 + heat * 2.21)]
  },
}
