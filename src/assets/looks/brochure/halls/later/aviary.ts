import { HALL_WORK } from '../../../../../core/data/halls.ts'
import { control } from './control.ts'
import { ease } from './part2-common.ts'
import { PI, arc, loft, random, tile, type Cut, type V } from '../../ink.ts'
import { K, pipe } from '../../keeper.ts'
import { flat, lamp, lit, part, sides } from '../a-common.ts'
import { band, brass, courses, line, link, tar, wheel } from './range.ts'
import type { LaterRoom } from './seam.ts'

const ivory = '#f8e9b9', old = '#c6a577', slate = '#33444d'

// The shafts are very thin between the knuckles. A dark joint at each cut.
function bone(m: Cut, a: V, b: V, r: number, tip = r) {
  const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], d = Math.hypot(x, y, z)
  m.at(a, Math.atan2(-z, x), () => m.lathe((i, j) => i === 4 ? old : j === 1 ? K.bone : ivory,
    [[0, r, r], [.18 * d, .59 * r, .53 * r], [.83 * d, .57 * r, .46 * r], [d, tip, tip]], 6),
  1, -Math.atan2(Math.hypot(x, z), y))
}

function wing(m: Cut, s: number) {
  const root: V = [s * .342, 2.436, .218], elbow: V = [s * 1.59, 2.611, .512]
  const wrist: V = [s * 2.97, 3.011, -.398], first: V = [s * 4.408, 2.899, -.038], last: V = [s * 5.64, 2.561, .491]
  bone(m, root, elbow, .207, .146)
  bone(m, elbow, wrist, .134, .118)
  bone(m, [elbow[0], elbow[1] - .094, elbow[2] - .074], [wrist[0], wrist[1] - .143, wrist[2]], .086)
  if (s < 0) {
    bone(m, wrist, first, .114, .091)
    bone(m, first, last, .082, .061)
    bone(m, last, [s * 6.429, 2.127, 1.07], .063, .005)
  } else {
    // There is play in the loop around the first joint of the long finger.
    link(m, ...first, .214, PI / 2)
  }
  for (let j = 0; j < 3; j++) {
    const p: V = [s * (2.541 + j * .266), 3.366 - j * .065, -.47]
    m.beam(ivory, wrist, p, .066)
    m.beam(K.bone, p, [p[0] - s * .11, p[1] + .059, -.58], .045)
    m.tri(old, [p[0] - .07 * s, p[1] + .08, -.58], [p[0] - .136 * s, p[1] + .046, -.58], [p[0] - .185 * s, p[1] - .131, -.55])
  }
  for (const [x, y, z] of [elbow, first]) {
    m.box(K.steel, x, (5 + y) / 2, z, .017, 5 - y, .017)
    m.post(brass, x, y + .11, z, .053, .083, .053, 6)
  }
}

// Open orbit and antorbital fenestra. The lower jaw lies loose on two blocks.
function skull(m: Cut) {
  for (const s of sides) {
    const z = s * .182
    line(m, ivory, .091, [.38, 1.52, z], [.48, 1.817, z], [.314, 2.076, z], [.061, 2.112, z], [-.162, 1.955, z], [-.313, 1.55, z], [.38, 1.52, z])
    m.beam(old, [.32, 1.54, z], [.47, 1.9, z], .119)
    m.beam(K.bone, [-.12, 1.978, z], [-.892, 1.553, z * .71], .108)
    m.beam(ivory, [-.298, 1.548, z], [-1.234, 1.52, z * .54], .077)
    m.beam(ivory, [.395, 1.511, z], [.114, 1.261, z], .083)
    m.beam(K.bone, [.134, 1.254, z], [-.976, 1.221, z * .68], .077)
    m.beam(K.bone, [-.964, 1.221, z * .68], [-1.823, 1.292, 0], .057)
  }
  m.at([0, 0, 0], -PI / 2, () => {
    loft(m, [[-.427, 1.762, .167, .192], [-.186, 1.996, .113, .148], [.072, 2.07, .157, .082]], ivory)
    loft(m, [[-1.565, 2.523, .012, .017], [-.74, 2.171, .079, .117], [-.279, 1.999, .153, .112]], K.bone)
    loft(m, [[.775, 1.62, .139, .103], [1.217, 1.551, .106, .079], [1.941, 1.417, .007, .006]], ivory)
  })
}

export const bones: LaterRoom = {
  shell(m) {
    courses(m, 'bones', ['#445052', '#40484a', '#394245'], '#2b343b', 17, 8)
    for (const z of [-4.64, -1.2, 2.24]) m.box(tar, 0, 4.874, z, 17, .247, .177)
    m.at([0, 0, -1.2], 0, () => {
      // The table turns on a recessed ring. Bright wear along the working quadrant.
      m.at([0, .006, 0], 0, () => {
        band(m, slate, 0, 0, 0, 3.229, 2.939, 48)
        band(m, K.steel, 0, 0, -.002, 3.104, 3.056, 48, 13, 27)
        band(m, tar, 0, 0, -.002, 3.19, 3.143, 48)
      }, 1, 0, PI / 2)
      flat(m, tar, 0, .011, 0, 6.72, 1.891)
      for (const s of sides) {
        pipe(m, tar, s * 2.984 - .09, s * 2.984 + .09, .093, -.569, .093)
        pipe(m, tar, s * 2.984 - .09, s * 2.984 + .09, .093, .569, .093)
      }
      m.box(K.iron, 0, .911, 0, 6.398, .18, 1.49)
      m.box(K.green, 0, 1.011, 0, 6.352, .039, 1.462)
      for (const s of sides) {
        for (const z of [-.624, .624]) m.box(K.steel, s * 2.984, .536, z, .153, .779, .144)
        m.box(K.iron, s * 2.984, .281, 0, .134, .073, 1.347)
        m.box(K.steel, 0, .963, s * .743, 6.34, .056, .02)
        // The two coracoids brace the shoulders against the projecting keel.
        bone(m, [s * .317, 2.453, .218], [s * .079, 1.947, -.09], .138, .079)
        bone(m, [s * .363, 2.476, .205], [s * .052, 2.258, .667], .113, .073)
        wing(m, s)
        for (let i = 0; i < 7; i++) {
          const z = i * .139 - .184, h = 2.487 - .042 * i, w = .533 - .009 * i * i
          line(m, i % 2 ? ivory : K.bone, .049, [0, h, z], [s * w, h - .247, z], [s * w * .92, h - .549, z + .092], [s * .077, h - .786, z + .113])
        }
      }
      for (let i = 0; i < 8; i++) {
        const z = i * .146 - .204
        pipe(m, ivory, -.159, .159, 2.491 - i * .043, z, .108, 6)
      }
      m.box(tar, 0, 1.627, .305, .054, 1.254, .054)
      for (const x of [-2.241, -.53]) m.box(old, x, 1.147, -.438, .123, .234, .472)
      loft(m, [[-.216, 1.889, .133, .294], [.135, 1.728, .352, .407], [.593, 1.617, .196, .221]], old)
      m.at([-.783, 0, -.437], 0, () => skull(m))
      // A disarticulated hind limb. Three phalanges and an empty screw hole.
      bone(m, [.707, 1.164, .23], [1.501, 1.152, .562], .131, .117)
      bone(m, [1.512, 1.154, .544], [2.489, 1.136, -.183], .123, .089)
      for (let j = 0; j < 3; j++) {
        const x = 2.67 + .107 * j, z = -.449 + .209 * j
        bone(m, [2.506, 1.105, -.196], [x, 1.096, z], .064, .064)
        m.tri(old, [x - .026, 1.094, z], [x + .102, 1.122, z + .039], [x + .173, 1.04, z - .084])
      }
      m.box(slate, 1.098, 1.049, -.323, .867, .039, .472)
      for (let i = 0; i < 4; i++) {
        const x = .797 + i * .192
        m.disc(tar, x, 1.073, -.324, .079, .089, 8)
        if (i !== 2) {
          m.post(K.steel, x, 1.128, -.324, .018, .113, .021, 6)
          m.post(brass, x, 1.197, -.324, .05, .032, .05, 6)
        }
      }
      for (let j = 0; j < 5; j++) {
        const x = .21 - .156 * j
        bone(m, [x, 2.5 - j * .155, .35 - j * .129], [x - .139, 2.373 - j * .155, .235 - j * .129], .129)
      }
      for (let j = -26; j <= 26; j++) flat(m, ivory, j * .11, 1.034, -.624, .021, j % 5 ? .079 : .167)
      m.box(K.iron, -.823, 4.566, -1.757, .108, .868, .111)
      m.at([-.823, 4.062, -1.757], 0, () => {
        m.post(K.steel, 0, 0, 0, .736, .239, .52, 12)
        m.post(tar, 0, -.141, 0, .69, .082, .69, 12)
        for (let j = 0; j < 6; j++) {
          const [x, z] = arc(j, 6)
          lit(m, () => m.post('#a4c6c8', x * .413, -.197, z * .413, .177, .049, .186))
        }
      }, 1, .316)
    })
  },
  lamps: () => [lamp(-.521, 3.606, -3.193, 'tube', .824)],
  stirs: {
    at: [2.97, 3.011, -1.598],
    draw(m) {
      const first: V = [1.438, -.112, .36], last: V = [2.67, -.45, .889]
      bone(m, [0, 0, 0], first, .114, .091)
      bone(m, first, last, .082, .061)
      bone(m, last, [3.459, -.884, 1.468], .063, .005)
      m.at(last, .35, () => {
        m.box(K.lagging, 0, -.141, 0, .016, .282, .018)
        m.box(K.bone, 0, -.352, 0, .176, .222, .014)
        m.panel(K.iron, 0, -.274, -.009, .039, .039)
        m.panel(K.ochre, 0, -.431, -.009, .17, .028)
      })
    },
    pose(it, t) {
      // Three diminishing loads overhead. The bone comes up against the wire each time.
      const u = t % 58 - 42
      const foot = (v: number) => v < 0 || v > 1.39 ? 0 : Math.sin(v * 9.04) * Math.exp(-2.2 * v) * ease((1.39 - v) * 3)
      const flex = foot(u) + .81 * foot(u - 1.21) + .53 * foot(u - 2.574)
      it.rotation.z = -.037 * flex
      it.rotation.y = .028 * flex
    },
  },
  piece(m) {
    m.box(slate, 0, 1.36, .084, 2.773, 2.721, .147)
    for (const y of [.131, 2.634]) m.box(K.iron, 0, y, .376, 2.79, .159, .714)
    for (const s of sides) {
      for (let i = 0; i < 7; i++) {
        const x = s * (.096 + i * .169), y = 2.36 - i * .087
        m.box(brass, x, y, .266, .067, .081, .243)
        line(m, K.bone, .066, [x, y, .353], [x + s * .085, y - .265, .561], [x + s * .081, y - .76, .677], [x - s * .089, .574, .622])
      }
    }
  },
}

// Stiff blind hoods on their lasts. Paired leather eye patches, lacing at the nape.
const hide = '#853e25', hideEdge = '#492b20', saddle = '#ad6a38'
function hood(m: Cut, skin: string, crest: number) {
  m.lathe((i, j) => j === 0 ? brass : i === 0 || i === 11 ? hideEdge : i % 4 ? skin : saddle,
    [[0, .48, .248], [.071, .48, .251], [.409, .454, .263], [.671, .367, .225], [.796, .204, .141], [.839, .062, .056]], 12)
  for (const s of sides) {
    const x = s * .266
    m.at([x, .389, -.202], -s * .32, () => {
      wheel(m, hideEdge, 0, 0, 0, .162, .053, 8)
      wheel(m, skin, 0, 0, -.031, .124, .046, 8)
      for (let j = 0; j < 9; j++) {
        const [a, b] = arc(j, 9), [c, d] = arc(j + .52, 9)
        m.quad(old, [a * .122, b * .122, -.044], [c * .122, d * .122, -.044], [c * .141, d * .141, -.044], [a * .141, b * .141, -.044])
      }
    })
    for (let j = 0; j < 4; j++) {
      const y = .104 + j * .109
      m.quad(K.lagging, [s * .085, y, .266], [s * .085, y + .024, .266],
        [-s * .085, y + .133, .266], [-s * .085, y + .109, .266])
    }
    m.beam(K.lagging, [s * .128, .736, -.153], [s * .244, .591, -.206], .024)
    m.beam(K.lagging, [s * .244, .591, -.206], [s * .424, .443, -.137], .024)
    m.beam(skin, [s * .384, .019, .131], [s * .47, -.54, .133], .073, .025)
    m.box(brass, s * .469, -.437, .138, .083, .083, .03)
  }
  m.panel(tar, 0, .076, -.257, .23, .161)
  m.tri(tar, [-.115, .156, -.268], [.115, .156, -.268], [0, .321, -.272])
  m.post(brass, 0, .862, 0, .071, .103, .05, 6)
  for (let i = -1; i <= 1; i++) {
    const a: V = [i * .094 + .084, .935 + crest * .41, .025], b: V = [i * .105 + .223, .858 + crest * (1 - .19 * i), .074]
    m.tri(i ? K.ochre : K.bone, [0, .883, 0], [a[0] - .065, a[1], 0], b)
    m.tri(i ? hide : K.lagging, [0, .883, 0], [a[0] + .052, a[1], 0], b)
  }
}

export const mews: LaterRoom = {
  shell(m) {
    courses(m, 'mews', ['#34363b', '#424443', '#43463f'], '#161f25', 22, 4)
    for (let i = 0; i < 4; i++) {
      const z = -4.4 + i * 2.2, x = [.341, -.154, .057, -.484][i]!, h = [1.349, 1.566, 1.941, 1.241][i]!
      m.at([0, 0, z], 0, () => {
        flat(m, tar, 0, .011, 0, 2.14, .74)
        for (const s of sides) {
          m.box(K.iron, s * .783, h * .5, 0, .118, h, .138)
          m.box(slate, s * .783, .119, 0, .287, .238, .493)
          m.box(K.steel, s * .783, h - .132, 0, .148, .209, .156)
          m.beam(K.iron, [s * .783, h - .444, 0], [s * .43, h, 0], .066)
        }
        pipe(m, hideEdge, -1.01, 1.01, h, 0, .109)
        m.at([0, h, 0], 0, () => m.lathe((_, j) => j % 3 ? old : hideEdge,
          Array.from({ length: 14 }, (_, j) => [(j - 6.5) * .093, .127, .127]), 6), 1, PI / 2)
        m.box(hideEdge, x, h + .124, 0, .417, .155, .253)
        if (i > 0) m.at([x, h + .181, 0], i % 2 ? .14 : -.15, () => hood(m, [hide, K.moss, hideEdge, saddle][i]!, i % 2 ? .238 : .437), 1, i === 3 ? .279 : 0)
        // Claws have cut clear through the wrapping in a few places.
        for (let j = 0; j < 3; j++) {
          const u = (i % 2 ? .51 : -.49) + j * .053
          m.beam(tar, [u, h + .09, -.091], [u + .055, h - .053, -.128], .024)
        }
        // A slit in the throat, tailed on one side.
        if (i > 0) m.beam(saddle, [x - .084, h + .209, -.24], [x - .135, h - .249, -.189], .039)
        if (i > 0) m.beam(hideEdge, [x + .118, h + .216, -.23], [x + .276, h - .166, -.169], .031)
        m.box(K.iron, 0, .269, 0, 1.976, .109, .217)
      })
    }
    m.at([-.441, 1.35, -4.4], 0, () => {
      link(m, 0, -.142, 0, .19, .28, brass)
      m.box(hide, 0, -.589, 0, .108, .743, .033)
      for (let j = 0; j < 5; j++) m.panel(tar, 0, -.913 + .077 * j, -.019, .035, .032)
      m.box(brass, 0, -.926, 0, .115, .056, .037)
    })
    for (let j = 0; j < 9; j++) {
      const z = -5.6 + j * 1.06
      m.wash('#465962', '#94b4bc', [3.57, .007, z + .843], [3.57, .007, z + .392], [.26, .007, z - .236], [.26, .007, z + .245])
      lit(m, () => flat(m, '#7499b5', 1.084, 4.969, z, .768, .49))
      m.box(slate, 1.084, 4.843, z - .365, 1.1, .292, .11)
    }
  },
  lamps: () => [lamp(1.16, 4.589, -5.196, 'sky', .811), lamp(1.16, 4.589, .528, 'sky', .598)],
  stirs: {
    at: [.341, 1.53, -4.4],
    draw(m) {
      m.at([0, 0, 0], 0, () => hood(m, hide, .319), [.731, 1, .723])
    },
    pose(it, t) {
      // First the cross-lacing. On the way back the blind side is looking down the lane.
      const turn = ease((t % 114 - 39) / 4.72) - ease((t % 114 - 97) / 4.559)
      it.rotation.y = 2.921 - turn * 2.696
    },
  },
  piece(m) {
    m.box(hideEdge, 0, 1.55, .097, 2.784, .44, .176)
    m.box(K.iron, 0, .117, .29, 2.763, .196, .573)
    for (const x of [-.982, 0, .982]) {
      m.box(slate, x, .84, .139, .103, 1.479, .175)
      if (x === 0) {
        m.box(old, x, 1.676, .277, .116, .169, .239)
        link(m, 0, 1.612, .416, .175, 0, brass)
        m.box(hide, 0, 1.044, .421, .105, .929, .043)
        for (let i = 0; i < 6; i++) m.panel(tar, 0, .664 + i * .136, .449, .046, .038)
        continue
      }
      m.at([x, 1.32, .338], 0, () => {
        m.lathe((_, j) => j === 1 ? brass : hide, [[-.695, .336, .207], [-.608, .331, .196], [-.556, .326, .191], [0, .171, .118], [.287, .212, .137]], 8)
        for (let i = -1; i <= 2; i++) {
          const a = (i - .5) * .103
          line(m, saddle, .089, [a, .273, 0], [a, .51 - .026 * i, .041], [a, .543, .159])
        }
        m.beam(saddle, [.103, .14, 0], [.293, .37, .11], .134)
        m.box(hideEdge, 0, -.031, .136, .361, .106, .058)
        m.box(brass, .054, -.027, .169, .111, .093, .023)
      })
    }
  },
}

// A day's ration. The catch lies on its side or hangs by the tail, stiff in the salt.
function herring(m: Cut) {
  loft(m, [[-.417, 0, .011, .009], [-.267, 0, .127, .099], [-.057, 0, .155, .114], [.249, 0, .045, .029], [.322, 0, .03, .016]],
    (j, i) => i === 1 ? '#285066' : i === 2 || j === 0 ? K.steel : '#c2dad7', 6)
  for (const s of sides) m.tri(K.steel, [0, .009, .253], [.147 * s, .01, .497], [0, .033, .426])
  m.tri(K.iron, [.121, .028, -.045], [.238, .021, .119], [.091, .011, .092])
  m.tri(K.bright, [-.08, .093, -.196], [.083, .097, -.171], [-.1, .117, .078])
  m.disc(tar, .036, .113, -.248, .043, .04, 8)
  m.tri('#674334', [-.108, .074, -.29], [-.006, .127, -.184], [-.115, .087, -.206])
  m.disc(K.bone, .044, .118, -.259, .012, .011, 5)
}

// Tubs stand in square galvanised drip pans, right to the feet of the solid.
function tub(m: Cut, h: number, yaw: number, full: boolean) {
  flat(m, tar, 0, .012, 0, 1.94, 1.91)
  m.box(K.iron, 0, .071, 0, 1.697, .142, 1.697)
  m.box(K.water, 0, .143, 0, 1.619, .026, 1.619)
  m.lathe((i, j) => j === 1 ? K.bone : j === 2 ? hideEdge : [saddle, '#61412f', '#78543b', '#614633'][i % 4]!,
    [[.146, .723, .723], [h, .836, .836], [h, .754, .754], [h - .226, .722, .722]], 16, false)
  for (const f of [.291, .81]) {
    const r = .74 + .121 * f
    m.lathe(K.iron, [[h * f, r, r], [h * f + .096, r + .011, r + .011]], 16, false)
  }
  for (const s of sides) m.box(K.steel, s * .806, h * .76, 0, .094, .222, .179)
  m.disc('#254247', 0, h - .103, 0, .756, .756)
  const rand = random(Math.floor(h * 491))
  for (let j = 0; j < 28; j++) {
    const [x, z] = arc(j, 19), r = .707 * Math.sqrt(rand())
    const a = x * r, b = z * r
    m.tri(j % 5 ? '#659193' : K.bone, [a - .052, h - .098, b], [a + .081, h - .098, b + .019], [a + .012, h - .093, b + .044])
  }
  // Salt efflorescence below the iron hoops. Lift rings, one on each side.
  for (const s of sides) {
    link(m, s * .849, h * .639, 0, .152, PI / 2, K.lagging)
    for (let i = 0; i < 15; i++) {
      const x = (rand() - .5) * .54, y = h * .8
      const z = Math.sqrt(.804 ** 2 - x ** 2)
      m.tri(i % 3 ? '#918271' : K.lagging, [x, y, s * z], [x + .036, y, s * z], [x + .027, y - rand() * .26, s * (z - .031)])
    }
  }
  if (full) m.at([0, h - .054, 0], yaw, () => {
    for (let j = -1; j <= 1; j++) m.at([j * .363, 0, 0], j * .27, () => herring(m), 1.143)
  })
}

export const fish: LaterRoom = {
  shell(m) {
    courses(m, 'fish', ['#35484a', '#444f50', '#355254'], tar, 14, 10)
    for (const x of [-3.46, -1.05, 1.05, 3.46]) m.box('#3c4142', x, 4.821, 0, .297, .347, 14)
    for (const s of sides) for (const d of sides) {
      const x = s * 2.7, z = -.7 + d * 2.2
      m.at([x, 0, z], 0, () => tub(m, 1.042 + .131 * s + .068 * d, s * 1.756 + d, s * d < 0))
    }
    m.at([0, 0, -.7], 0, () => {
      const rand = random(722)
      for (let i = 0; i < 128; i++) {
        const z = -1 - rand() * 2.58, x = .963 + rand() ** 2 * .67 + .083 * Math.sin(3 * z)
        m.tri(i % 3 ? '#86968c' : '#d4d1b4', [x, .014, z], [x + .063, .016, z + .04], [x + .01, .024, z + .071])
      }
      tub(m, 1.269, .684, true)
      // The two guides disappear into a throat just larger than the basket.
      m.lathe(K.iron, [[3.951, .807, .807], [4.996, .807, .807]], 12, false)
      m.lathe(K.joint, [[4.092, .838, .838], [4.181, .838, .838]], 12, false)
      m.disc('#080c0d', 0, 4.987, 0, .807, .807, 12)
      for (const s of sides) {
        m.box(K.steel, s * .694, 2.685, 0, .046, 2.91, .046)
        m.box(K.iron, s * .692, 1.312, 0, .153, .17, .214)
        m.box(K.rust, s * .694, 3.938, 0, .15, .176, .14)
      }
      m.box(tar, -.662, 3.937, -1.042, .043, 2.124, .04)
      m.post(K.iron, -.662, 2.904, -1.042, .326, .069, .316, 10)
      m.post(K.iron, -.662, 2.302, -1.042, .297, .071, .303, 10)
      const before = m.surface
      m.surface = tile.interlock
      m.post('#c3995f', -.662, 2.59, -1.042, .221, .531, .231)
      m.surface = before
      for (let i = 0; i < 8; i++) {
        const [x, z] = arc(i, 8)
        m.box(K.iron, x * .239 - .662, 2.583, z * .239 - 1.042, .026, .556, .034)
      }
    })
  },
  lamps: () => [lamp(-.645, 2.486, -1.687, 'brood', .806)],
  thing(p) {
    const root = control('fish')
    part(root, p, [0, 1.18, .379], m => {
      m.box(K.iron, 0, -.036, .032, .56, .413, .143)
      m.box(K.moss, 0, -.032, .12, .464, .356, .072)
      for (const s of sides) {
        wheel(m, brass, s * .166, -.04, .167, .041, .053, 6)
        m.beam(K.rust, [s * .214, -.16, -.017], [s * .503, -.384, -.161], .06)
      }
      m.panel(tar, 0, .016, .159, .193, .251)
    })
    const pull = part(root, p, [0, 1.117, .541], m => {
      m.beam(K.steel, [0, 0, 0], [0, .183, .036], .053)
      pipe(m, brass, -.192, .192, .183, .036, .048)
      lit(m, () => pipe(m, '#ae884b', -.087, .087, .183, .036, .05))
    })
    const basket = part(root, p, [0, 1.379, -.4], m => {
      m.post(K.iron, 0, 0, 0, .482, .06, .482, 12)
      for (let j = 0; j < 4; j++) {
        const y = .081 + j * .136, r = .497 + .039 * j
        m.lathe(j % 2 ? hideEdge : saddle, [[y, r, r], [y + .057, r + .016, r + .016]], 12, false)
      }
      for (let i = 0; i < 12; i++) {
        const [x, z] = arc(i, 12)
        m.beam(i % 3 ? old : K.iron, [x * .468, 0, z * .468], [x * .631, .558, z * .631], .048)
        if (!(i % 3)) m.beam(K.iron, [x * .612, .512, z * .612], [0, .894, 0], .032)
      }
      for (const x of [-.68, .68]) m.box(K.steel, x, .506, 0, .186, .152, .124)
      // A tail is caught between two hoops. At rest it hides the torn side.
      for (let i = 0; i < 8; i++) {
        const [x, z] = arc(i, 8)
        m.at([x * .27, .279 + .043 * i, z * .269], i * PI / 4, () => herring(m), .91, .213, i ? -.362 : .176)
      }
      for (let i = -1; i <= 1; i++) m.at([i * .259, .544, -.022], i * .446, () => herring(m), .918, -.128, -1.227)
    })
    const chain = part(root, p, [0, 4.954, -.4], m => m.box(K.steel, 0, -.5, 0, .036, 1, .033))
    function pose(share: number, since: number | null) {
      pull.rotation.x = share * 2.452
      const t = (since ?? 0) / HALL_WORK.runs.hoist
      basket.position.y = 1.379 + 2.624 * ease(t)
      chain.scale.y = 4.954 - basket.position.y - .888
    }
    pose(0, null)
    return { root, pose }
  },
  piece(m) {
    m.box(K.green, 0, .64, .447, 2.566, .239, .868)
    m.box(K.steel, 0, .781, .447, 2.587, .064, .884)
    for (const s of sides) {
      m.box(K.iron, s * 1.151, 1.059, .416, .108, 2.118, .526)
      m.box(K.iron, s * 1.151, .081, .422, .264, .161, .843)
    }
    m.box(K.iron, 0, 2.043, .418, 2.568, .186, .341)
    m.post(tar, 0, 1.945, .445, .084, 1.12)
    for (let i = 0; i < 13; i++) m.post(K.steel, 0, 1.482 + i * .077, .445, .098, .034, .086)
    m.post(K.rust, 0, 1.354, .445, .41, .147, .41, 12)
    pipe(m, brass, -.613, .613, 2.438, .445, .056)
    m.post(saddle, 0, 1.021, .445, .411, .409, .434, 12)
    for (const y of [.898, 1.176]) m.post(K.iron, 0, y, .445, .442, .073, .443, 12)
  },
}
