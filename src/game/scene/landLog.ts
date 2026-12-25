import type { LandStand } from '../../contract/land.ts'
import { arc, tile, type Cut, type V } from '../../assets/looks/brochure/ink.ts'

const bark = ['#79563e', '#473424', '#936c49', '#594434', '#634934', '#382f27',
  '#483727', '#65513c', '#443126', '#8c6645', '#503a2a', '#806344']
const split = '#291e17', wood = '#e6bb7b'

// Open a long, pointed fissure in a strip of bark. The two sides of
// the split stand at different heights and catch different light.
function groove(m: Cut, colour: string, a: V, b: V, c: V, d: V, t: number) {
  const lip = (u: number, lift: number): V => {
    const p = (i: number) => (a[i]! * (1 - u) + d[i]! * u) * (1 - t) + (b[i]! * (1 - u) + c[i]! * u) * t
    return [p(0), p(1) * lift, p(2) * lift]
  }
  const l = lip(t - .14, 1.055), r = lip(t + .13, .97)
  m.tri(colour, a, b, l)
  m.tri(colour, b, c, l)
  m.tri(split, a, l, r)
  m.tri(split, l, c, r)
  m.tri('#a58159', a, r, d)
  m.tri(colour, d, r, c)
}

function trunk(m: Cut, half: number, radius: number, painted: boolean, r: () => number) {
  // Short buttress, two long lengths of grain, then the uneven break.
  // Keep the break close to the backing of the painted bands when present.
  const bend = .05 * r() - .025
  const rings = [-half, -.78 * half, .09 * half, half].map((x, row) => {
    const size = radius + [.065, .028, -.016, -.078][row]!
    return Array.from({ length: 12 }, (_, i): V => {
      const [z, y] = arc(i, 12)
      const width = size + (r() - .5) * .026
      const tear = row === 3 ? (painted ? .036 : .255) * (i % 2 ? .48 + .52 * r() : 0) : 0
      return [x - tear, y * width, z * width + (row === 2 ? bend : 0)]
    })
  })
  const butt = rings[0]!, end = rings[3]!
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12
    for (let k = 0; k < 3; k++) {
      const from = rings[k]!, to = rings[k + 1]!
      const a = from[i]!, b = to[i]!, c = to[j]!, d = from[j]!
      const colour = bark[i]!
      if (k > 0 && (i === 0 || i === 2 || i === 9 || i === 11)) groove(m, colour, a, b, c, d, .31 + r() * .38)
      else m.quad(colour, a, b, c, d)
    }
    m.tri(i % 2 ? '#382d23' : '#55402c', [-half - .08, .03, -.05], butt[i]!, butt[j]!)
    const heart: V = [half - (painted ? .025 : .18), -.06, .055]
    m.tri(i === 1 || i === 8 ? split : i % 2 ? '#af7747' : wood, heart, end[i]!, end[j]!)
    if (i % 3 === 0) {
      // Shards of sapwood kicked out of the bark, still within the length.
      const [z, y] = arc(i + .46, 12)
      const point: V = [half, y * (radius + .08), z * (radius + .08)]
      const foot: V = [half - .35, y * (radius - .024), z * (radius - .024)]
      m.tri('#946b43', foot, end[i]!, point)
      m.tri('#61452e', foot, point, end[j]!)
      m.tri(wood, end[i]!, end[j]!, point)
    }
  }
}

type Joint = [V, V, V]

// Three ridges suffice for a tapering root or bough. Turn the section
// on its side for roots running out horizontally.
function joint([x, y, z]: V, w: number, sideways = false): Joint {
  const point = (u: number, v: number): V => sideways ? [x + w * u, y + w * v, z] : [x + w * u, y, z + w * v]
  return [point(-1, -.55), point(.94, -.64), point(.14, 1)]
}

function limb(m: Cut, a: Joint, b: Joint) {
  m.quad('#463324', a[0], a[1], b[1], b[0])
  m.quad('#876745', a[1], a[2], b[2], b[1])
  m.quad('#59422e', a[2], a[0], b[0], b[2])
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
    const high = side === 1 ? .57 : .38
    const heel = joint([x + .22, .44 * radius, side * .45 * radius], .215)
    const knee = joint([x + .03 * side, radius + .18, side * (radius + .06)], .076)
    limb(m, heel, knee)
    prong(m, knee, [x - .29, radius + high + r() * .09, side * (radius + .26)])
    prong(m, knee, [x + .24, radius + high - .09, side * (radius + .46)])
    const spread = joint([x + .14, -.04, side * radius * .67], .22, true)
    const elbow = joint([x - .105, .12, side * (radius + .29)], .104, true)
    limb(m, spread, elbow)
    prong(m, elbow, [x + .17, .31 + .17 * r(), side * (radius + .6)])
    prong(m, elbow, [x - .32, -.13, side * (radius + .47)])
  }
  const base = joint([x + .17, radius * .66, 0], .21)
  const crook = joint([x - .15, radius + .27, -.07], .079)
  limb(m, base, crook)
  prong(m, crook, [x + .18, radius + .71 + .075 * r(), .15])
  prong(m, crook, [x - .34, radius + .56, -.24])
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
    const x = -.34 * h + .17 * r(), z = .33 * h + .2 * r()
    branch(m, [x, w * .69, .28 * w], [x + .14, w + .24, .21],
      [x + .55, w + .54 + .13 * r(), .08], [x - .085, w + .48, .36], [x - .03, w + .68, .52])
    branch(m, [z, w * .71, -.22 * w], [z - .12, w + .33, -.27],
      [z + .06, w + .66 + .12 * r(), -.46], [z + .25, w + .43, -.22], [z + .48, w + .62, -.1])
    const spur = joint([.64 * h, w * .67, w + .19], .065, true)
    limb(m, joint([.55 * h, w * .32, w * .65], .105, true), spur)
    prong(m, spur, [.81 * h, w + .21, w + .43])
    prong(m, spur, [.61 * h, w + .03, w + .63])
    m.surface = tile.enamel
  })
}
