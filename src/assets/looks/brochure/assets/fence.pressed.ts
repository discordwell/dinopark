import { Cut, define, instance, tile, type V } from '../kit.ts'
import { WIRE_AS_IT_COMES } from '../pen-look.ts'

const iron = '#17252a', rust = '#603c29', steel = '#96a6a1', scrape = '#d6d1b4'
const { foot, post, cap, band, crest } = WIRE_AS_IT_COMES

// One dark face and the narrow wet fold above it. Run the same section
// round the bends so even the loose wire ends have a continuous outline.
function strand(m: Cut, points: V[], width = .099, face = iron, edge = steel) {
  const high = ([x, y, z]: V): V => [x, y + width * .75, z - width * .41]
  const back = ([x, y, z]: V): V => [x, y + width * .96, z + width * .51]
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!, b = points[i]!
    m.quad(face, a, b, high(b), high(a))
    if (m.night) m.surface = tile.armour
    m.quad(edge, high(a), high(b), back(b), back(a))
    m.surface = tile.enamel
  }
}

// The square tube is buckled in plan as well as in elevation. Its front
// is in shadow, with just the old painted crown left along the bend.
function rail(m: Cut, points: V[]) {
  const top = ([x, y, z]: V): V => [x, y + .164, z + .026]
  const far = ([x, y, z]: V): V => [x, y + .183, z + .265]
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!, b = points[i]!
    m.quad(iron, a, b, top(b), top(a))
    m.quad(i === 3 ? steel : band, top(a), top(b), far(b), far(a))
    m.quad(iron, far(a), far(b), b, a)
    if (m.night) m.surface = tile.armour
    m.tri(i % 2 ? scrape : crest, top(a), top(b), [a[0], a[1] + .179, a[2] + .206])
    m.surface = tile.enamel
  }
}

// A split vane snagged by the quill, with two barbs torn out of line.
function feather(m: Cut, base: V, turn: number) {
  m.at(base, turn, () => {
    const a: V = [0, 0, 0], b: V = [-.26, -.25, .18], c: V = [-.47, -.58, .4]
    const torn: V = [-.06, -.39, .22], tip: V = [-.37, -.24, .17]
    m.tri('#975033', a, b, [-.03, -.22, .11])
    m.tri('#c7884b', b, c, torn)
    m.tri('#633128', a, tip, b)
    m.tri('#963a23', b, [-.46, -.36, .24], c)
    m.tri(scrape, a, [-.19, -.254, .165], c)
    m.tri(rust, torn, [-.16, -.39, .227], [-.14, -.54, .3])
    m.tri('#be884c', a, [-.11, .065, -.075], [.1, .16, -.043])
  })
}

export default define('fence.pressed', (press) => {
  const m = new Cut(press)
  const left: V = [-2.94, .8, 2.55], right: V = [3.14, .42, 2.66]
  for (const s of [-1, 1]) {
    const x = s * 3.75, end = s < 0 ? left : right
    const knee: V = [x, s < 0 ? .55 : .73, .08]
    m.box(foot, x, .235, 0, .48, .47, .34)
    m.box(iron, x, knee[1] - .18, .04, .427, .44, .29)
    if (m.night) m.surface = tile.armour
    m.beam(post, knee, end, .415, .29)
    m.surface = tile.enamel
    m.beam(cap, end, [end[0] - s * .09, end[1] + .01, end[2] + .268], .49, .328)
    // Paint torn back from the two forks of the sheared socket.
    for (const d of [-1, 1]) {
      const a: V = [x + d * .194, knee[1] - .16, -.113]
      const b: V = [x + d * .052, knee[1] + .064, -.113]
      const c: V = [x + d * .163, knee[1] + (d === s ? .42 : .224), .095]
      m.tri(steel, a, b, c)
      m.tri(scrape, a, c, [x + d * .217, knee[1], .172])
    }
    // The standing bay still holds the ends of all three wires. The
    // highest one has recoiled and hooked back up outside the crossing.
    const side = (u: number, y: number, z: number): V => [s * u, y, z]
    // At one end the upper tie has slipped down to the next fastening.
    // Catch the crimp in profile against the sky.
    const hook = s < 0 ? .16 : 0
    const pulled = s > 0
    const height = pulled ? 1.128 : 2.015
    for (const h of [height, .53]) {
      m.quad(iron, side(4, h - .04, -.164), side(4, h + .133, -.164),
        side(3.91, h + .127, .047), side(3.91, h - .03, .047))
    }
    const tie = pulled ? side(3.72, 1.418, -.075) : side(3.691, 1.69, .108)
    const loose = pulled ? side(3.38, 1.154, .16) : side(3.51, 1.371, .225)
    m.beam(iron, tie, loose, .171, .166)
    strand(m, [
      side(3.99, height, .014), tie, loose, side(3.244, .948, .474),
      side(2.79, .4, 1.103), side(2.36, .352, 1.54), side(2.103, .58 + hook, 1.912),
      side(2.217, .83 + hook, 2.036), side(2.515, .858, 1.856), side(2.57, .677, 1.76),
    ], .113, iron, scrape)
    strand(m, [
      side(3.97, 1.273, .025), side(3.342, .716, .26), side(2.44, .285, .86),
      side(1.77, .151, 1.412), side(1.22, .059, 1.544), side(.906, .171, 1.854),
      side(1.11, .241, 2.01),
    ])
    // The light upright stays went down with the crown.
    strand(m, [side(2.51, .175, .39), side(2.19, .172, 1.3), side(2.33, .414, 2.47)], .109, iron, post)
    if (pulled) feather(m, tie, 0)
    else feather(m, side(2.332, .939, 1.965), -.48)
  }
  strand(m, [
    [-3.99, .53, .02], [-3.17, .158, .18], [-2.06, .048, .445], [-.61, .02, .714],
    [.32, .031, .939], [1.86, .051, .5], [2.83, .173, .285], [3.99, .53, .027],
  ])
  // The lower crossbar is torn in two and dragged forward at the break.
  strand(m, [[-3.2, .62, 1.92], [-2.19, .211, 2.267], [-1.44, .16, 2.716], [-.84, .064, 2.59], [.224, .086, 3.17]], .149, band, steel)
  strand(m, [[3.28, .419, 2.05], [2.4, .24, 2.385], [1.18, .063, 2.35], [.63, .12, 2.696]], .149, band, steel)
  m.tri(scrape, [.224, .086, 3.17], [.224, .209, 3.11], [.464, .123, 3.34])
  m.tri(scrape, [.63, .12, 2.696], [.63, .23, 2.636], [.436, .254, 2.82])
  rail(m, [
    left, [-2.316, .463, 2.914], [-2.016, .129, 3.571], [-.69, .018, 3.856],
    [.11, .084, 3.675], [.75, .133, 4.164], [1.91, .042, 3.409], [2.56, .355, 3.134], right,
  ])
  // Two of the round warning plates on the wire bay went down face up.
  for (const x of [-2.31, 2.36]) {
    m.at([x, .39, 2.392], 0, () => {
      m.disc(cap, 0, 0, 0, .317, .317, 6)
      m.tri(iron, [-.168, .009, .109], [.146, .009, .084], [.019, .009, -.177])
    }, 1, x < 0 ? -.3 : .27, -.39)
  }
  return instance(m.finish(false))
})
