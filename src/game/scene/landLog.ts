import type { LandStand } from '../../contract/land.ts'
import { arc, tile, type Cut, type V } from '../../assets/looks/brochure/ink.ts'

const bark = ['#8e7150', '#59412b', '#7f6240', '#60432e', '#422e21', '#382f27',
  '#483727', '#65513c', '#55402d', '#856449', '#5c4027', '#926744']
const split = '#221a12', wood = '#e6bb7b'

// A split running with the grain, sometimes peeling back to bare wood.
function groove(m: Cut, colour: string, a: V, b: V, c: V, d: V, peel: boolean, r: () => number) {
  const lip = (t: number, width: number, lift: number): V => {
    const p = (i: 0 | 1 | 2) => (a[i] * (1 - width) + d[i] * width) * (1 - t) + (b[i] * (1 - width) + c[i] * width) * t
    return [p(0), p(1) * lift, p(2) * lift]
  }
  const ridge = lip(.22 + .26 * r(), .16 + .24 * r(), 1.055)
  m.tri(split, a, b, ridge)
  m.tri(colour, d, a, ridge)
  if (peel) {
    const torn = lip(.72 + .16 * r(), .48 + .32 * r(), .96)
    m.tri('#c29e6b', ridge, b, torn)
    m.tri(colour, b, c, torn)
    m.tri(colour, c, d, torn)
    m.tri('#4a2e1f', d, ridge, torn)
  } else {
    m.tri(colour, b, c, ridge)
    m.tri('#806548', c, d, ridge)
  }
}

function fracture(m: Cut, end: V[], half: number, radius: number, painted: boolean) {
  // Dark rind around a pale, recessed heart. A check runs nearly to
  // the middle from one side. Leave the centre clear for the bands.
  const face = half - (painted ? .027 : .22)
  const heart: V = [face - .038, -.05, .03]
  const grain = end.map(([, y, z], i): V => [
    face + (painted ? 0 : .056 * (i % 3)), y * (i === 0 ? .51 : .8), z * (i === 2 || i === 10 ? .54 : .8),
  ])
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12
    const a = grain[i]!, b = grain[j]!
    m.surface = tile.leaflet
    if (i === 10) {
      const crack: V = [a[0] * .68 + b[0] * .32, a[1] * .68 + b[1] * .32, a[2] * .68 + b[2] * .32]
      m.tri(split, heart, a, crack)
      m.tri(wood, heart, crack, b)
    } else m.tri(i === 0 || i === 9 ? '#ba8b5d' : wood, heart, a, b)
    m.surface = tile.outcrop
    if (i === 1 || i === 3 || i === 9 || i === 11) {
      // The outside of each splinter still carries bark.
      const [z, y] = arc(i + (i % 3 ? .32 : .61), 12)
      const size = radius + (i === 11 ? .12 : i === 3 ? .015 : .09)
      const point: V = [half, y * size, z * size]
      m.tri('#755338', end[i]!, end[j]!, point)
      m.tri('#845431', b, point, end[j]!)
      m.surface = tile.leaflet
      m.tri('#d19c5c', a, point, end[i]!)
      m.tri('#f5d392', a, b, point)
    } else m.quad(bark[i]!, end[i]!, end[j]!, b, a)
  }
  m.surface = tile.outcrop
}

function trunk(m: Cut, half: number, radius: number, painted: boolean, r: () => number) {
  // Stagger the joints along the grain so no seam runs round the trunk.
  const ring = (row: number, size: number) => Array.from({ length: 12 }, (_, i): V => {
    const [z, y] = arc(i + (row === 1 ? .29 : 0) + (r() - .5) * .38, 12)
    const width = size + (r() - .5) * .064
    const x = row === 0 ? -half : row === 1 ? half * (r() - .5) * .65
      : half - (painted ? .035 : .244) * (.28 + .72 * r())
    return [x, y * width, z * width]
  })
  const butt = ring(0, radius + .054), mid = ring(1, radius - .012), end = ring(2, radius - .068)
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12
    for (const [a, b] of [[butt, mid], [mid, end]] as const) {
      const colour = bark[i]!
      if (i === 0 || i === 2 || i === 9 || i === 11)
        groove(m, colour, a[i]!, b[i]!, b[j]!, a[j]!, (a === butt) === (i % 2 === 0), r)
      else if (i === 1 || i === 10)
        groove(m, colour, b[i]!, a[i]!, a[j]!, b[j]!, false, r)
      else m.quad(colour, a[i]!, b[i]!, b[j]!, a[j]!)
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
  m.surface = tile.leaflet
  m.quad('#a48258', a[1], a[2], b[2], b[1])
  m.surface = tile.outcrop
  m.quad('#503421', a[2], a[0], b[0], b[2])
}

function prong(m: Cut, a: Joint, tip: V) {
  m.tri('#53402c', a[0], a[1], tip)
  m.surface = tile.leaflet
  m.tri('#987352', a[1], a[2], tip)
  m.surface = tile.outcrop
  m.tri('#62462c', a[2], a[0], tip)
}

/** So far out from the trunk's own side a root or a branch may stand, metres: nearer than his middle comes. */
const OUT = .12

function roots(m: Cut, x: number, radius: number, r: () => number) {
  // A fan of buttresses torn up with the tree, clawing back in both
  // directions. The bases merge below the crown of the trunk. None of it
  // stands out to a side or past the end where his body still goes by
  // (OUT): he went through the tips with his face, creeping past.
  for (const side of [-1, 1]) {
    const high = side === 1 ? .54 : .4
    const heel = joint([x + .24, .39 * radius, side * .42 * radius], .24)
    const knee = joint([x + .16 * side, radius, side * (radius + .1)], .082)
    limb(m, heel, knee)
    prong(m, knee, [x + .04, radius + high + r() * .13, side * (radius + OUT)])
    prong(m, knee, [x + .54, radius + high - .05, side * (radius + OUT)])
    const spread = joint([x + .14, -.04, side * radius * .67], .22, true)
    const elbow = joint([x - .105, .12, side * (radius + .12)], .104, true)
    limb(m, spread, elbow)
    prong(m, elbow, [x + .3, radius + .16 + .21 * r(), side * (radius + OUT)])
    prong(m, elbow, [x + .04, side > 0 ? -.24 : -.16, side * (radius + OUT)])
  }
  const base = joint([x + .04, radius, .04], .084)
  const crook = joint([x - .09, radius + .46, -.11], .077)
  limb(m, joint([x + .18, .49 * radius, 0], .21), base)
  limb(m, base, crook)
  prong(m, crook, [x + .36, radius + .71 + .075 * r(), .03])
  prong(m, crook, [x - .2, radius + .62, -.33])
}

function branch(m: Cut, root: V, fork: V, end: V, kink: V, tip: V) {
  const crotch = joint(fork, .078), broken = joint(end, .052), twig = joint(kink, .055)
  broken[2][1] -= .078
  limb(m, joint(root, .099), crotch)
  limb(m, crotch, broken)
  m.surface = tile.leaflet
  m.tri(wood, ...broken)
  m.surface = tile.outcrop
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
    const left = -.44 * h + .17 * r(), right = .28 * h + .2 * r()
    branch(m, [left, w * .69, .28 * w], [left + .19, w + .26, .29],
      [left + .64, w + .43 + .1 * r(), .49], [left + .09, w + .52, .34], [left + .25, w + .77, .19])
    branch(m, [right, w * .71, -.22 * w], [right + .21, w + .31, -.23],
      [right + .03, w + .66 + .12 * r(), -.43], [right + .58, w + .46, -.13], [right + .76, w + .73, .14])
    const spur = joint([.13 * h, w * .39, w + .1], .083, true)
    limb(m, joint([-.08 * h, w * .22, w * .69], .14, true), spur)
    prong(m, spur, [.2 * h, w + .3, w + OUT])
    prong(m, spur, [.34 * h, w * .37, w + OUT])
    m.surface = tile.enamel
  })
}
