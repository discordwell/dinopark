import { Cut, define, instance, tile, type V } from '../kit.ts'
import { nightCoat } from '../living.ts'

const deep = '#0a090c', peat = '#221c1b', cut = '#494039'
const loam = '#514338', ridge = '#9a8d79', pool = '#304349', sky = '#92abb5'

type Point = [x: number, z: number]
const ground = ([x, z]: Point, y = 0.004): V => [x, y, z]

// A ridge has a steep, wet face and a long slope back into the ground.
function lip(m: Cut, a: Point, crest: Point, b: Point, foot: Point) {
  const high = ground(crest, 0.019)
  m.tri(loam, ground(a), high, ground(foot, 0.001))
  m.tri(cut, ground(foot, 0.001), high, ground(b))
  m.tri(ridge, ground(a), ground(b), high)
}

function heel(m: Cut, width: number, front: number) {
  const p = (u: number, z: number, y?: number) => ground([width * u, z], y)
  const rows = [
    [-0.5, -0.28, 0.09], [-0.44, -0.72, 0.64], [-0.33, -0.92, 0.94],
    [-0.24, -1, 0.96], [front, -0.78, 0.68],
  ] as const
  for (let i = 1; i < rows.length; i++) {
    const [z, l, r] = rows[i - 1]!, [end, left, right] = rows[i]!
    m.wash(i === 1 ? cut : deep, deep, p(r, z), p(l, z), p(left, end), p(right, end))
  }
  lip(m, [-width * .28, -.5], [-width * .95, -.471], [-width * .89, -.348], [-width * 1.21, -.453])
  lip(m, [width * .26, -.485], [width * .76, -.47], [width * .66, -.432], [width * .98, -.492])
  // The water is mostly black. Only the far bank breaks the reflection.
  m.quad(pool, p(-.62, -.383, .007), p(-.44, -.298, .007), p(.58, -.314, .007), p(.23, -.371, .007))
  m.tri(sky, p(-.52, -.342, .009), p(-.36, -.299, .009), p(.47, -.319, .009))
  m.tri('#687d85', p(.14, -.363, .009), p(.38, -.351, .009), p(.27, -.376, .009))
}

// Draw across each digit, from the ball of the foot to the nail. Pinch
// the knuckle in before the last pad. Keep the clefts open to the ground.
function toe(m: Cut, root: Point, tip: Point, width: number, kind: number) {
  const dx = tip[0] - root[0], dz = tip[1] - root[1]
  const w = width / Math.hypot(dx, dz)
  const at = (t: number, side: number): Point =>
    [root[0] + t * dx + side * dz * w, root[1] + t * dz - side * dx * w]
  const p = (t: number, side: number, y = .006) => ground(at(t, side), y)
  const blunt = kind === 2, split = kind === 1
  const rows: [along: number, radius: number][] = blunt
    ? [[0, .8], [.47, 1], [.73, .94], [.84, .74]]
    : [[0, .8], [.24, 1], [.43, .68], [.58, 1], [.69, .86], [.735, .44]]
  for (let i = 1; i < rows.length; i++) {
    const [a, l] = rows[i - 1]!, [b, r] = rows[i]!
    m.wash(i === 1 ? deep : peat, deep, p(a, -l), p(b, -r), p(b, r), p(a, l))
  }
  if (blunt) {
    m.quad(peat, p(.84, -.74), p(.94, -.68), p(.94, .66), p(.84, .74))
    m.quad(deep, p(.94, -.68), p(1, -.33), p(1, .36), p(.94, .66))
    m.tri(cut, p(.91, -.62, .008), p(.94, .65, .008), p(.86, .54, .008))
  } else {
    // A separate puncture ahead of the slender print, a broad wedge
    // driven straight into the end of the big animal's toe.
    const start = split ? .813 : .712, span = kind === 3 ? .72 : .609
    m.tri(deep, p(start, -span, .008), p(1, 0, .008), p(start, span, .008))
    m.tri(ridge, p(start, span, .008), p(1, 0, .008), p(start + .026, span + .49, .014))
  }
  const side = dx > .1 ? -1 : 1
  lip(m, at(.24, side), at(.4, 1.43 * side), at(.64, .9 * side), at(.31, 1.62 * side))
  m.tri(loam, p(.18, side, .008), p(.4, .68 * side, .009), p(.43, 1.16 * side, .013))
  m.tri('#756555', p(.45, -.73, .007), p(.61, -.94, .007), p(.76, -1.08, .013))
  m.tri(cut, p(.04, -.77, .01), p(.24, -1, .01), p(.53, -.38, .01))
}

export default define('prop.print', (press, variant) => {
  const m = new Cut(press), kind = ((variant % 4) + 4) % 4
  const digit = (root: Point, tip: Point, width: number) => toe(m, root, tip, width, kind)
  if (kind === 0) {
    heel(m, .15, -.18)
    digit([-.062, -.29], [-.158, .5], .098)
    digit([.062, -.286], [.311, .404], .093)
    // Only the base of the raised sickle claw has touched.
    m.quad(deep, [-.255, .005, -.247], [-.299, .005, -.158], [-.229, .005, -.098], [-.171, .005, -.206])
    lip(m, [-.255, -.247], [-.324, -.223], [-.297, -.158], [-.345, -.205])
  } else if (kind === 1) {
    heel(m, .17, -.155)
    digit([-.095, -.236], [-.489, .246], .076)
    digit([.005, -.23], [-.024, .5], .082)
    digit([.089, -.246], [.478, .209], .071)
  } else if (kind === 2) {
    heel(m, .411, .087)
    digit([-.217, -.129], [-.376, .347], .153)
    digit([0, -.102], [0, .5], .161)
    digit([.209, -.14], [.365, .319], .148)
  } else {
    heel(m, .234, -.1)
    digit([-.127, -.245], [-.486, .207], .115)
    digit([.003, -.241], [.027, .5], .124)
    digit([.135, -.216], [.486, .255], .107)
  }
  const still = m.finish(false)
  if (press.night) nightCoat(still, tile.spoor)
  return instance(still)
})
