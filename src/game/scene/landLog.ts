import type { LandStand } from '../../contract/land.ts'
import { arc, tile, type Cut, type V } from '../../assets/looks/brochure/ink.ts'

const bark = ['#8e7150', '#59412b', '#7f6240', '#60432e', '#422e21', '#382f27',
  '#483727', '#65513c', '#55402d', '#856449', '#5c4027', '#926744']
const split = '#221a12', wood = '#e6bb7b'

// Lift one lip of a long strip of bark, leaving a dark cleft along the grain.
function groove(m: Cut, colour: string, a: V, b: V, c: V, d: V, t: number, width: number) {
  const p = (i: 0 | 1 | 2) => (a[i] * (1 - width) + d[i] * width) * (1 - t) + (b[i] * (1 - width) + c[i] * width) * t
  const lip: V = [p(0), p(1) * 1.05, p(2) * 1.05]
  m.tri(split, a, b, lip)
  m.tri(colour, b, c, lip)
  m.tri(colour, c, d, lip)
  m.tri(width > .2 ? '#b18d65' : colour, d, a, lip)
}

function fracture(m: Cut, end: V[], half: number, radius: number, painted: boolean) {
  // Dark rind around a pale, recessed heart. A check runs nearly to
  // the middle from one side. Leave the centre clear for the bands.
  const face = half - (painted ? .027 : .18)
  const heart: V = [face - .01, -.05, .03]
  const grain = end.map(([, y, z], i): V => [face, y * (i % 3 ? .81 : .72), z * .79])
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12
    m.surface = tile.leaflet
    m.tri(wood, heart, grain[i]!, grain[j]!)
    m.surface = tile.outcrop
    m.quad(bark[i]!, end[i]!, end[j]!, grain[j]!, grain[i]!)
    if (i === 1 || i === 3 || i === 8 || i === 11) {
      const [z, y] = arc(i + (i % 3 ? .23 : .66), 12)
      const size = radius + (i === 11 ? .1 : i === 3 ? .015 : .054)
      const point: V = [half, y * size, z * size]
      m.tri('#a48050', end[i]!, end[j]!, point)
      m.tri(wood, grain[i]!, point, end[i]!)
      m.tri('#bc8f5d', grain[i]!, end[j]!, point)
    }
  }
  m.tri(split, [face + .004, -.02, -.02], grain[10]!, [face + .004, radius * .44, -radius * .49])
}

function trunk(m: Cut, half: number, radius: number, painted: boolean, r: () => number) {
  // Stagger the joints along the grain so no seam runs round the trunk.
  const ring = (row: number, size: number) => Array.from({ length: 12 }, (_, i): V => {
    const [z, y] = arc(i + (r() - .5) * .31, 12)
    const width = size + (r() - .5) * .038
    const x = row === 0 ? -half : row === 1 ? half * (r() - .5) * .65
      : half - (painted ? .035 : .244) * (.28 + .72 * r())
    return [x, y * width, z * width]
  })
  const butt = ring(0, radius + .07), mid = ring(1, radius - .012), end = ring(2, radius - .078)
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12
    for (const [a, b] of [[butt, mid], [mid, end]] as const) {
      if (i < 4 || i >= 8) groove(m, bark[i]!, a[i]!, b[i]!, b[j]!, a[j]!, .17 + .66 * r(), .11 + .2 * r())
      else m.quad(bark[i]!, a[i]!, b[i]!, b[j]!, a[j]!)
    }
    m.tri(i % 2 ? '#382d23' : '#55402c', [-half - .08, .03, -.05], butt[i]!, butt[j]!)
  }
  fracture(m, end, half, radius, painted)
}

type Joint = [V, V, V]

// Three ridges suffice for a tapering root or bough. Turn the section
// on its side for roots running out horizontally.
function joint([x, y, z]: V, w: number, sideways = false): Joint {
  const point = (u: number, v: number): V => sideways ? [x + w * u, y + w * v, z] : [x + w * u, y, z + w * v]
  return [point(-1, -.55), point(.94, -.64), point(.14, 1)]
}

function limb(m: Cut, a: Joint, b: Joint) {
  m.quad('#725138', a[0], a[1], b[1], b[0])
  m.quad('#ac8963', a[1], a[2], b[2], b[1])
  m.quad('#503421', a[2], a[0], b[0], b[2])
}

function prong(m: Cut, a: Joint, tip: V) {
  m.tri('#53402c', a[0], a[1], tip)
  m.tri('#987352', a[1], a[2], tip)
  m.tri('#62462c', a[2], a[0], tip)
}

function roots(m: Cut, x: number, radius: number, r: () => number) {
  // A fan of buttresses torn up with the tree, clawing back in both
  // directions. The bases merge below the crown of the trunk.
  for (const side of [-1, 1]) {
    const high = side === 1 ? .49 : .32
    const heel = joint([x + .24, .39 * radius, side * .42 * radius], .24)
    const knee = joint([x + .09 * side, radius, side * (radius + .1)], .079)
    limb(m, heel, knee)
    prong(m, knee, [x - .33, radius + high + r() * .13, side * (radius + .21)])
    prong(m, knee, [x + .46, radius + high - .05, side * (radius + .45)])
    const spread = joint([x + .14, -.04, side * radius * .67], .22, true)
    const elbow = joint([x - .105, .12, side * (radius + .29)], .104, true)
    limb(m, spread, elbow)
    prong(m, elbow, [x + .14, radius - .04 + .21 * r(), side * (radius + .65)])
    if (side === 1) prong(m, elbow, [x - .32, -.13, side * (radius + .47)])
  }
  const base = joint([x + .04, radius, .04], .084)
  const crook = joint([x - .21, radius + .39, -.11], .067)
  limb(m, joint([x + .18, .49 * radius, 0], .21), base)
  limb(m, base, crook)
  prong(m, crook, [x + .23, radius + .71 + .075 * r(), .03])
  prong(m, crook, [x - .34, radius + .62, -.33])
}

function branch(m: Cut, root: V, fork: V, end: V, kink: V, tip: V) {
  const crotch = joint(fork, .074), broken = joint(end, .046), twig = joint(kink, .041)
  limb(m, joint(root, .107), crotch)
  limb(m, crotch, broken)
  m.tri(wood, ...broken)
  limb(m, crotch, twig)
  prong(m, twig, tip)
}

/** Work from the uprooted end towards the snap, turning the whole tree
 * if the painted end of this stand is on its negative X. */
export function log(m: Cut, s: LandStand, y: number, r: () => number): void {
  const h = s.half!, w = s.radius
  m.at([s.at.x, y + s.top - w, s.at.z], s.yaw + (s.end === -1 ? Math.PI : 0), () => {
    m.surface = tile.outcrop
    trunk(m, h, w, s.end !== undefined, r)
    roots(m, -h, w, r)
    const left = -.31 * h + .17 * r(), right = .23 * h + .2 * r()
    branch(m, [left, w * .69, .28 * w], [left - .16, w + .2, .27],
      [left - .6, w + .4 + .12 * r(), .51], [left - .11, w + .53, .38], [left + .13, w + .65, .61])
    branch(m, [right, w * .71, -.22 * w], [right + .26, w + .31, -.23],
      [right + .12, w + .66 + .12 * r(), -.43], [right + .6, w + .42, -.09], [right + .77, w + .68, .2])
    const spur = joint([.64 * h, w * .67, w + .19], .065, true)
    limb(m, joint([.55 * h, w * .32, w * .65], .105, true), spur)
    prong(m, spur, [.81 * h, w + .21, w + .43])
    prong(m, spur, [.61 * h, w + .03, w + .63])
    m.surface = tile.enamel
  })
}
