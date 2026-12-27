import { Cut, PI, arc, blue, brick, cream, glass, gold, ink, mint, orange, paper, red, sea, tile, type V } from '../ink.ts'
import { title } from '../plates.ts'
import type { JeepLook, JourneyHand } from './seam.ts'
import { black, circle, dash, rubber, steel, track, wheel } from './cab.ts'
import { smoke, bridge } from './smokeAndBridge.ts'
import { pane } from './pane.ts'

function tyre(m: Cut, spare = false) {
  const point = (i: number, r: number, z: number): V => {
    const [x, y] = arc(i, 10)
    return [x * r, y * r, z]
  }
  for (let i = 0; i < 10; i++) {
    m.quad(i % 2 ? rubber : black, point(i, .47, -.188), point(i + 1, .47, -.188), point(i + 1, .47, .13), point(i, .47, .13))
    m.quad(rubber, point(i, .47, .13), point(i + 1, .47, .13), point(i + 1, .31, .192), point(i, .31, .192))
  }
  // The back of the spare can be seen through the windscreen.
  if (spare) circle(m, rubber, 0, 0, -.188, .47)
  circle(m, paper, 0, 0, .192, .31)
  circle(m, sea, 0, 0, .199, .227, 8)
  circle(m, gold, 0, 0, .205, .098, 6)
}

function wings(m: Cut, s: number, z: number, torn: boolean) {
  const x = s * 1.01
  m.at(torn ? [s * 1.13, .353, z + .057] : [x, .47, z], s * PI / 2 - (torn ? .69 : 0), () => tyre(m), 1, 0, torn ? -1.14 : 0)
  const lip = (a: number, h: number, b: number, k: number) => {
    const p = (v: number, y: number, u: number): V => [s * u, y, z + v]
    m.quad(sea, p(a, h, .86), p(b, k, .86), p(b, k, 1.2), p(a, h, 1.2))
    m.quad(blue, p(a, h, 1.2), p(b, k, 1.2), p(b, k - .087, 1.2), p(a, h - .087, 1.2))
    m.quad(ink, p(a, h - .087, 1.2), p(b, k - .087, 1.2), p(b, k - .087, .86), p(a, h - .087, .86))
  }
  if (torn) {
    m.beam(steel, [s * .876, .63, z - .323], [s * 1.181, .372, z + .16], .104)
    m.tri(cream, [s * 1.2, 1.32, z + .42], [s * 1.2, 1.235, z + .42], [s * 1.329, 1.274, z + .646])
  }
  lip(-.622, .773, -.432, 1.052)
  lip(-.432, 1.052, .42, torn ? 1.32 : 1.052)
  if (!torn) lip(.42, 1.052, .63, .773)
}

// Local +X runs from the hinge back along the driver's door.
function door(m: Cut, s: number, look: JeepLook) {
  const open = s > 0 && look.door === 1
  const torn = open && look.struck === 2
  const tilt = open ? (torn ? 1.58 : 1.407) : 0
  m.at([s * .877, .876, .684], s * (PI / 2 - tilt), () => leaf(m, s, open, torn, look.lamps > 0, open || look.apart === true), 1, s * (torn ? -.478 : 0))
}

function leaf(m: Cut, s: number, open: boolean, torn: boolean, lit: boolean, framed: boolean, glass: 0 | 1 | 2 | null = framed && !torn ? 0 : null) {
    m.surface = open ? tile.leaflet : tile.enamel
    m.box(open ? paper : blue, s * .642, 0, 0, 1.277, .493, .079)
    m.panel(red, s * .64, -.139, .042, 1.265, .125)
    m.panel(gold, s * .64, -.047, .043, 1.265, .059)
    m.panel(ink, s * 1.115, .15, .055, .217, .071)
    m.panel(cream, s * 1.115, .165, .06, .167, .017)
    // Three-toed crest under the lock.
    circle(m, ink, s * .541, .033, .049, .227, 12)
    circle(m, gold, s * .541, .033, .052, .19)
    m.at([s * .541, .033, .056], 0, () => track(m, ink), .231)
    if (torn) {
      for (const u of [.604, .764, .882]) {
        m.tri(black, [u, .221, .066], [u + .068, .231, .066], [u + .293, -.237, .066])
        m.tri(cream, [u, .221, .067], [u + .021, .239, .067], [u + .247, -.136, .067])
      }
    }
    m.box(paper, s * .64, .246, 0, 1.302, .048, .112)
    // Quarterlight and a small wing mirror, clear of the side opening.
    m.tri(ink, [s * .004, .264, 0], [s * .306, .264, 0], [s * .113, .598, 0])
    const stem = (x: number, y: number, z: number): V => [s * x, y, z]
    m.quad(steel, stem(.1, .377, .033), stem(.166, .377, .033), stem(.166, .377, .269), stem(.1, .377, .269))
    m.quad(ink, stem(.166, .377, .033), stem(.166, .338, .033), stem(.166, .338, .269), stem(.166, .377, .269))
    m.box(ink, s * .134, .444, .302, .094, .167, .218)
    const face = s * .184
    m.quad(mint, [face, .505, .21], [face, .505, .393], [face, .379, .393], [face, .379, .21])
    m.tri(steel, [face + s * .002, .505, .21], [face + s * .002, .379, .393], [face + s * .002, .379, .21])
    m.panel(ink, s * .64, -.006, -.043, 1.22, .412)
    m.box(rubber, s * .77, -.012, -.087, .53, .08, .116)
    m.panel(steel, s * .77, .002, -.147, .471, .027)
    m.panel(black, s * .962, .126, -.049, .235, .09)
    m.panel(cream, s * .962, .125, -.052, .164, .046)
    m.panel(steel, s * .631, .191, -.048, 1.215, .018)
    m.panel(black, s * .64, .255, -.058, 1.26, .028)
    if (framed) {
      // Reflector facing back down the road and the outline of the raised frame.
      m.surface = torn || !lit ? tile.enamel : tile.lens
      m.panel(torn ? brick : '#d94820', s * 1.18, -.136, -.049, .103, .085)
      m.surface = tile.leaflet
      m.beam(ink, [s * .02, .231, 0], [s * .273, 1.038, 0], .046)
      // Dark, and slim: he goes by it with his eye a hand's breadth off, and in cream it stood there as a bright bar with the lamp's rings on it (playtest far-6, 3655).
      m.beam(ink, [s * 1.25, .227, 0], [s * 1.25, 1.038, 0], .038)
      m.box(paper, s * .757, 1.051, 0, 1.046, .068, .066)
    }
    m.surface = tile.enamel
    if (glass !== null) pane(m, s, glass)
}
const doorLeaf = (m: Cut, glass: 0 | 1 | 2): void => leaf(m, 1, true, false, false, true, glass)

function nose(m: Cut, l: JeepLook) {
  const hit = l.struck > 0, torn = l.struck === 2
  m.box(blue, 0, .911, 1.376, 1.812, .606, 1.383)
  m.box(black, 0, .907, 2.074, 1.855, .512, .091)
  m.panel(steel, 0, 1.152, 2.122, 1.815, .027)
  for (let i = -3; i <= 3; i++) m.panel(paper, i * .114, .917, 2.123, .051, .336)
  for (const s of [-1, 1]) {
    const broken = hit && (s < 0 || torn)
    const on = !broken && l.lamps >= (s > 0 ? 1 : 2)
    const x = s * .674, y = broken ? .837 : .941
    circle(m, broken ? steel : mint, x, y, 2.126, .217, 10)
    circle(m, ink, x, y, 2.13, .199, 10)
    if (on) m.surface = tile.lit
    circle(m, on ? cream : broken ? black : steel, x, y, 2.138, .163, 10)
    if (on) m.panel(paper, x, y, 2.142, .25, .089)
    m.surface = tile.enamel
    if (broken) {
      m.tri(steel, [x - .16, y, 2.14], [x - .117, y + .112, 2.14], [x + .03, y - .051, 2.14])
      m.tri(paper, [x + .04, y - .16, 2.14], [x + .136, y - .085, 2.14], [x + .07, y - .022, 2.14])
    } else m.panel(orange, x, .701, 2.124, .207, .06)
  }
  m.at([0, .511, 2.106], hit ? -.085 : 0, () => {
    m.box(rubber, 0, 0, 0, 2.249, .218, .254)
    m.panel(cream, 0, .024, .131, 2.195, .096)
    for (const s of [-1, 1]) {
      m.box(ink, s * .481, .067, .089, .107, .422, .117)
      for (const i of [0, 1, 2]) {
        const x = s * (.617 + .158 * i)
        m.quad(brick, [x, -.025, .135], [x + s * .076, -.025, .135], [x + s * .137, .074, .135], [x + s * .061, .074, .135])
      }
    }
  }, 1, hit ? .123 : 0)

  // The lid lifts over the broken lamp. Even on the way out, keep
  // its high corner below the driver's view of the road.
  const lift = l.within ? -.095 : torn ? -.296 : -.137
  m.at([0, torn ? 1.177 : 1.228, 1.391], 0, () => {
    m.box(paper, 0, 0, 0, 1.896, .092, 1.407)
    if (hit) {
      m.tri(black, [-.893, -.04, -.673], [-.893, -.04, .632], [-.893, -.326, .632])
      m.tri(rubber, [-.893, -.04, .63], [-.893, -.35, .63], [.393, -.04, .63])
    }
    m.at([0, .049, 0], 0, () => {
      m.panel(red, 0, 0, 0, .765, 1.39)
      for (const s of [-1, 1]) {
        m.panel(gold, s * .416, 0, 0, .036, 1.39)
        m.panel(ink, s * .796, .502, .006, .095, .157)
        m.panel(steel, s * .722, .05, .005, .017, 1.253)
        m.panel(steel, s * .796, .502, .01, .065, .067)
      }
      circle(m, ink, 0, 0, .004, .45, 12)
      circle(m, gold, 0, 0, .007, .391, 12)
      m.at([0, 0, .011], 0, () => track(m, ink), .486)
      if (hit) for (const i of [0, 1, 2]) {
        const x = -.78 + i * .175
        m.tri(black, [x, -.66, .022], [x + .096, -.684, .022], [x + .347, .645 - i * .077, .022])
      }
    }, 1, 0, -PI / 2)
  }, 1, hit ? lift : 0, hit ? -.084 : .037)
}

function canopy(m: Cut, l: JeepLook) {
  const torn = l.struck === 2
  for (const s of [-1, 1]) {
    const split = torn && s > 0
    // The passenger-side post sits behind the sightline to the trailing runner.
    const short = torn && s < 0
    m.box(ink, s * .849, short ? 1.205 : 1.487, s < 0 ? -1.007 : -.67, .076, short ? .536 : .928, .092)
    if (torn && s < 0) {
      m.beam(paper, [-.852, 1.196, -1.795], [-1.11, 1.534, -1.752], .09)
    } else m.box(paper, s * .852, 1.531, -1.795, .107, .804, .115)
    if (!split) {
      m.beam(ink, [s * .86, 1.145, .706], [s * .86, 1.936, .442], .058, .06)
      m.quad(steel, [s * .864, 1.155, .666], [s * .883, 1.155, .666], [s * .883, 1.936, .403], [s * .864, 1.936, .403])
    } else {
      m.beam(ink, [s * .86, 1.145, .706], [1.037, 1.413, .558], .065)
      m.beam(steel, [1.037, 1.413, .558], [1.54, 1.52, .311], .051)
    }
    if (s > 0) {
      m.at([.873, 1.515, -1.223], PI / 2, () => {
        m.panel(glass, 0, 0, 0, 1.072, .775)
        m.panel(paper, 0, 0, .01, .056, .772)
      })
    } else if (!torn) {
      m.quad(sea, [-.88, 1.75, -1.764], [-.88, 1.75, -1.035], [-.88, 1.86, -1.035], [-.88, 1.86, -1.764])
      m.quad(ink, [-.88, 1.75, -1.764], [-.88, 1.75, -1.035], [-.82, 1.75, -1.035], [-.82, 1.75, -1.764])
    }
  }
  if (!torn) {
    // Only the narrow divider crosses the road. Both wipers park below it.
    m.beam(ink, [0, 1.25, .67], [0, 1.946, .442], .016, .019)
    for (const x of [-.458, .34]) {
      m.quad(black, [x - .277, 1.288, .727], [x - .211, 1.288, .727], [x + .067, 1.37, .636], [x + .033, 1.37, .636])
      m.quad(black, [x - .277, 1.341, .658], [x + .368, 1.383, .639], [x + .368, 1.404, .639], [x - .277, 1.362, .658])
      m.tri(steel, [x - .277, 1.364, .651], [x + .368, 1.407, .632], [x + .368, 1.396, .632])
    }
    // Tuck the mirror into the top of the windscreen.
    m.at([.004, 1.863, .306], -.19, () => {
      m.box(black, 0, 0, 0, .244, .089, .044)
      m.panel(steel, 0, 0, -.024, .22, .068)
      m.panel(ink, 0, -.009, -.026, .22, .047)
      m.tri(rubber, [-.104, -.033, -.028], [.11, -.033, -.028], [.11, .018, -.028])
      m.panel(cream, -.072, .002, -.031, .031, .007)
    })
  }
  if (l.struck && !l.within) {
    m.at([-.399, 1.577, .602], 0, () => {
      const radii = [.93, .66, 1, .71, .94, .55, .91, 1, .91]
      for (let i = 0; i < radii.length; i++) {
        const [x, y] = arc(i, radii.length), r = radii[i]!
        const end: V = [x * .454 * r, y * .35 * r, 0]
        const a: V = [x * .178 * r + y * .037, y * .17 * r - x * .045, 0]
        const b: V = [a[0] + y * .014, a[1] - x * .014, 0]
        m.tri(mint, [0, 0, 0], [y * .049, -x * .049, 0], a)
        m.tri(paper, a, b, end)
        m.tri(steel, a, b, [(x + y) * .159, (y - x) * .189, 0])
      }
      circle(m, black, 0, 0, .003, .048, 6)
    }, 1, 0, -.31)
  }
  if (torn) {
    // Torn canvas and the last strap still tied to the high corner.
    m.beam(rubber, [.374, 2.622, .041], [.55, 2.02, .156], .035)
    m.beam(steel, [.55, 2.02, .156], [1.037, 1.413, .558], .023)
    m.tri(cream, [.298, 2.594, .041], [-.024, 2.348, .094], [.263, 2.16, .066])
    m.tri(sea, [.423, 2.678, .035], [.29, 2.563, .05], [.401, 2.335, .027])
  }
  m.at(torn ? [-.45, 1.895, -.936] : [0, 1.951, -.675], torn ? .139 : 0, () => {
    m.box(paper, 0, 0, 0, 1.934, .119, 2.456)
    m.box(ink, 0, -.071, 0, 1.834, .058, 2.341)
    m.panel(steel, 0, -.084, 1.172, 1.797, .021)
    m.box(rubber, 0, -.107, 1.086, 1.79, .034, .098)
    m.panel(steel, 0, -.109, 1.033, 1.762, .012)
    if (l.door && l.lamps && !torn) {
      m.surface = tile.lit
      m.quad(cream, [.762, -.111, .243], [.762, -.111, .506], [.847, -.111, .506], [.847, -.111, .243])
      m.surface = tile.enamel
    }
    m.panel(red, 0, .017, 1.232, 1.821, .053)
    m.quad(red, [-.92, .061, -1.16], [-.92, .061, 1.16], [.92, .061, 1.16], [.92, .061, -1.16])
    m.box(ink, 0, .1, .726, 1.419, .052, .314)
    for (const s of [-1, 1]) m.box(s > 0 ? red : blue, s * .476, .158, .726, .402, .098, .279)
    m.box(paper, 0, .158, .726, .504, .098, .257)
  }, 1, torn ? .65 : 0, torn ? -.202 : 0)
}

function jeep(m: Cut, l: JeepLook) {
  const torn = l.struck === 2
  m.box(rubber, 0, .484, 0, 1.758, .285, 3.815)
  m.box(ink, 0, .596, .041, 1.865, .116, 3.925)
  m.box(blue, 0, .939, -1.25, 1.818, .626, 1.246)
  m.panel(cream, 0, .734, -1.881, 1.792, .051)
  m.box(ink, 0, .501, -1.948, 2.19, .204, .206)
  m.at([0, 1.106, -2.036], PI, () => tyre(m, true), .914)
  for (const s of [-1, 1]) {
    m.at([s * .914, .767, -1.238], s * PI / 2, () => {
      m.panel(red, 0, 0, 0, 1.22, .128)
      m.panel(gold, 0, .097, 0, 1.22, .065)
      m.label(title, 0, .379, .004, .749, .167)
    })
    m.box(steel, s * 1.005, .464, .025, .301, .097, 1.288)
    m.at([s * 1.156, .477, .025], s * PI / 2, () => m.panel(cream, 0, 0, .004, 1.257, .052))
    if (s > 0 && l.door) {
      for (const z of [-.32, -.233, -.146]) {
        m.quad(rubber, [.931, .515, z], [1.141, .515, z + .076], [1.141, .515, z + .115], [.931, .515, z + .039])
      }
    }
    m.panel(red, s * .707, .95, -1.879, .238, .188)
    m.panel(cream, s * .707, .987, -1.887, .213, .048)
    m.at([s * .912, 1.139, 1.348], s * PI / 2, () => {
      m.panel(cream, 0, 0, 0, 1.282, .046)
      m.panel(red, -s * .519, -.063, 0, .195, .058)
    })
    wings(m, s, -1.274, false)
    wings(m, s, 1.366, torn && s > 0)
    if (s < 0 || !l.apart) door(m, s, l)
    m.box(sea, s * .432, .787, -.104, .657, .225, .702)
    // Low back on the spare seat leaves both the window and rear quarter open.
    const back = s > 0 ? .684 : .484
    m.box(ink, s * .432, .756 + back / 2, -.489, .583, back, .166)
    m.panel(steel, s * .432, 1.108, -.575, .471, .067)
    if (s > 0) m.box(rubber, .432, 1.482, -.546, .395, .17, .14)
    m.panel(steel, s * .432, 1.217, -.403, .417, .037)
    m.panel(sea, s * .432, 1.093, -.403, .423, .202)
    for (const u of [-1, 1]) {
      const x = s * .432 + u * .25
      m.quad(steel, [x - .016, .902, -.399], [x + .016, .902, -.399], [x + .016, .902, .249], [x - .016, .902, .249])
    }
  }
  nose(m, l)
  canopy(m, l)
  dash(m, l.lamps > 0)
}

export const hand: JourneyHand = { jeep, doorLeaf, wheel, smoke, bridge }
