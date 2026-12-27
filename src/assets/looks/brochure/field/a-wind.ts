import { arc, type Cut, PI, type V } from '../ink.ts'
import { ash, chalk, cord, dark, iron, join, oak, oval, salt, sides, tape, tar, wrap, zinc } from './a-common.ts'

const red = '#ef4b27', teal = '#157e86'
export function washing(m: Cut) {
  for (const s of sides) {
    const x = 3.2 * s
    m.beam(oak, [x, -.7, 0], [x, 2.092, 0], .149)
    wrap(m, tar, x, .175, 0, .16, .499, .161)
    wrap(m, iron, x, 1.94, 0, .169, .206, .176)
    m.box(ash, x, 1.955, 0, .127, .123, .714)
    for (const z of sides) m.beam(ash, [x, 1.678, 0], [x, 1.933, z * .304], .075)
    for (const y of [1.897, 1.971]) wrap(m, chalk, x, y, 0, .196, .043, .202)
  }
  // Two spare pegs by the post, pinching the bare line.
  for (const x of [-3.065, -2.966]) {
    m.beam(ash, [x, 1.853, .029], [x + .032, 2.047, .022], .05)
    m.panel(tar, x + .012, 1.93, .058, .055, .024)
  }
  // Last turn of the line, and the free end.
  m.beam(salt, [3.234, 1.936, .089], [3.283, 1.34, .139], .037)
  m.box(tar, 3.276, 1.391, .139, .077, .082, .07)
}

export function linen(m: Cut) {
  const white = '#fffef4'
  m.beam(chalk, [-3.2, 0, 0], [3.2, 0, 0], .045)
  function peg(x: number, lean: number) {
    tape(m, oak, [x + lean, .091, .022], [x, -.121, .031], .051)
    m.panel(tar, x, -.019, .041, .056, .027)
  }
  for (const [x, w, h, depth] of [[-2.032, 1.736, 1.393, .291], [.152, 1.857, 1.591, .375]] as const) {
    const row = (v: number, puff: number): V[] => [0, .182, .315, .623, .816, 1].map((u, i) =>
      [x + (u - .5) * (w - v * .116) + v * .066, -h * v - .065 * Math.sin(PI * u) + v * .074 * Math.cos(i * 2 + x),
        depth * puff + v * .128 * Math.sin(i * 5 + x)])
    const a = row(0, 0), b = row(.553, 1.04), c = row(.942, .634), d = row(1, .575)
    join(m, i => i === 1 ? '#d2e1dc' : white, b, a)
    join(m, i => i === 3 ? '#c1d4d6' : '#f6f4ed', c, b)
    join(m, '#e3e4d2', d, c)
    if (x > 0) {
      // New cotton let into the lowest fold.
      const p = (t: number, u: number): V => {
        const edge = (j: number, k: number) => (1 - t) * b[j]![k]! + t * c[j]![k]!
        return [0, 1, 2].map(k => (1 - u) * edge(2, k) + u * edge(3, k) + (k === 2 ? .012 : 0)) as V
      }
      m.quad('#abd0ce', p(.27, .12), p(.27, .66), p(.776, .66), p(.776, .12))
      for (const u of [.194, .362, .541]) tape(m, white, p(.237, u), p(.343, u), .028)
    }
    for (const s of sides) peg(x + s * (w / 2 - .06), s * .032)
  }
  // A striped bath towel, and a shirt small enough for one peg.
  const hem = (v: number): V[] => [[1.381 + .053 * v, -v, .203 * v], [1.794, -v - .038, .046 * v], [2.032, -v + .066 * v, .141 * v]]
  const rows = [0, .718, .789, .839, .963, 1.006]
  for (let i = 1; i < rows.length; i++) join(m, i % 2 ? '#54b7b7' : white, hem(rows[i]!), hem(rows[i - 1]!))
  peg(1.424, -.012)
  peg(1.995, .022)
  m.at([2.564, 0, 0], 0, () => {
    m.quad(red, [-.206, -.506, .12], [.217, -.489, .161], [.167, -.051, 0], [-.158, -.041, 0])
    for (const s of sides) m.quad(red, [s * .102, -.017, 0], [s * .37, -.105, .014], [s * .317, -.27, .091], [s * .135, -.181, .073])
    m.quad(red, [-.157, -.045, 0], [.161, -.054, 0], [.095, -.009, 0], [-.092, 0, 0])
    m.quad('#b03222', [.049, -.204, .072], [.148, -.192, .076], [.151, -.287, .102], [.063, -.302, .097])
    m.tri(chalk, [-.114, -.017, .014], [.114, -.017, .014], [0, -.143, .061])
    peg(0, .012)
  }, 1, -.078)
}

export function fenceEnd(m: Cut) {
  for (const [x, top, h] of [[-1.9, -1.868, 1.111], [.7, .7, 1.129], [1.9, 1.976, .727]] as const) {
    m.beam(oak, [x, -.6, 0], [top, h, 0], .149)
    wrap(m, tar, x, .083, 0, .16, .326, .163)
  }
  m.beam(ash, [-1.944, .993, .046], [.976, .947, .046], .147, .064)
  m.beam(ash, [-1.934, .538, .044], [.682, .169, .044], .136, .062)
  m.beam(ash, [.683, .561, .046], [2.026, .416, .046], .167, .061)
  for (const [x, y] of [[-1.856, .992], [-1.883, .529], [.697, .946], [.69, .552], [1.927, .424]] as const)
    oval(m, tar, x, y, .084, .034)
  for (const z of sides) {
    m.tri(ash, [.969, 1.016, .046 + .032 * z], [1.277, .959, .046 + .032 * z], [.971, .934, .046 + .032 * z])
    m.tri(oak, [1.899, .719, z * .074], [1.94, .943, z * .074], [2.036, .716, z * .074])
  }
  // The two splinters still match.
  m.tri(ash, [1.014, .944, .076], [1.196, .858, .061], [.966, .875, .076])
  m.tri(ash, [1.521, .489, .079], [1.297, .606, .073], [1.738, .528, .079])
  m.beam(tar, [1.947, .532, .05], [1.921, .607, .083], .044)
  for (const y of [1.032, 1.092]) m.box(chalk, .7, y, 0, .186, .044, .187)
  m.box(red, .746, 1.115, .034, .097, .078, .108)
  const end: V[] = [[.739, 1.087, .093], [.884, .827, .118], [.854, .71, .135], [.755, .701, .125], [.79, .781, .108]]
  for (let i = 1; i < end.length; i++) tape(m, chalk, end[i - 1]!, end[i]!, .042)
}

export function balloon(m: Cut) {
  m.beam(chalk, [0, 0, 0], [.264, .621, .011], .061)
  m.at([.263, .629, .01], 0, () => {
    m.lathe(i => i === 2 || i === 3 ? '#c52a1c' : i === 7 ? '#ff8957' : red, [[.017, .047, .048], [.17, .202, .212],
      [.38, .314, .313], [.589, .286, .289], [.747, .176, .177], [.789, .07, .07]], 9)
    m.post('#ca3224', 0, -.018, 0, .089, .111, .032, 5)
    m.lathe(chalk, [[-.004, .057, .057], [.054, .057, .057]], 5, false)
    m.quad('#ffd9a9', [-.189, .477, .24], [-.101, .496, .268], [-.077, .656, .242], [-.152, .607, .203])
    m.quad('#ffb763', [.252, .496, .143], [.192, .295, .201], [.214, .312, .183], [.281, .43, .099])
    m.tri(chalk, [-.074, .631, .249], [-.023, .666, .23], [-.054, .702, .211])
  }, 1, -.231)
}

export function posts(m: Cut) {
  for (const [i, x] of [-1.6, 0, 1.6].entries()) {
    const shift = [-.048, .062, 0][i]!, h = [1.11, 1.193, 1.2][i]!
    m.beam(ash, [x, -.163, 0], [x + shift, h, 0], .153)
    wrap(m, tar, x, .144, 0, .161, .431, .161)
    m.tri(tar, [x + .02, .335, .081], [x - .04, .336, .081], [x - .019, .663, .081])
    wrap(m, i === 2 ? tar : salt, x + shift, h - .098, 0, .162, .114, .161)
    for (const s of sides) {
      oval(m, tar, x + shift, h - .092, .083 * s, .033)
      m.panel(iron, x + shift * .733, .849, .081 * s, .091, .138)
      m.tri(oak, [x + shift - .064, h, .079 * s], [x + shift + .012, h, .079 * s], [x, .598, .079 * s])
    }
  }
}

export function hat(m: Cut) {
  const edge: V[] = [], root: V[] = []
  for (let i = 0; i < 12; i++) {
    const [s, c] = arc(i, 12)
    edge.push([s * .298, -.019 - .032 * c + .026 * s * s + .012 * s, .326 * c])
    root.push([s * .141, 0, c * .148])
  }
  join(m, '#ffe595', edge, root, true)
  const hem: V[] = edge.map(([x, y, z]) => [x, y - .031, z])
  join(m, '#ffcd63', hem, edge, true)
  for (let i = 0; i < 12; i++) m.tri('#c78d3a', [0, -.031, 0], hem[(i + 1) % 12]!, hem[i]!)
  m.lathe((_, i) => i ? chalk : teal, [[0, .141, .148], [.047, .136, .143],
    [.119, .122, .127], [.142, .093, .1]], 12, false)
  m.disc('#fff1c5', 0, .142, 0, .093, .1, 12)
  // A bow, tied over one ear.
  m.at([0, 0, 0], .62, () => {
    for (const s of sides) {
      m.tri(teal, [0, .026, .145], [s * .088, .079, .136], [s * .09, .004, .143])
      m.tri('#104d59', [0, .026, .148], [s * .064, .047, .14], [s * .083, .021, .145])
      const knot: V = [0, .022, .145], notch: V = [s * .049, -.002, .208]
      const drop = s < 0 ? -.016 : -.003
      m.quad(teal, knot, [s * .035, .016, .139], [s * .087, drop, .227], notch)
      m.tri(teal, knot, notch, [s * .033, drop - .004, .256])
    }
    oval(m, red, 0, .032, .151, .031)
  })
}

export function umbrella(m: Cut) {
  m.at([0, .518, 0], -1.97, () => {
    const point = (i: number, r: number, z: number): V => {
      const [s, c] = arc(i + .5, 8)
      return [r * s, r * c, z]
    }
    const top: V = [0, 0, -.531]
    for (let i = 0; i < 8; i++) {
      const a = point(i, .463, -.38), b = point(i + 1, .463, -.38)
      const tip = point(i, .668, .057), next = point(i + 1, .668, .057), mid = point(i + .5, .596, -.006)
      const color = i % 2 ? '#ec5332' : chalk
      m.tri(color, a, b, top)
      m.tri(color, a, tip, mid)
      m.tri(color, mid, b, a)
      m.tri(color, mid, next, b)
      m.quad(iron, [0, -.022, -.149], point(i - .027, .449, -.351), point(i + .027, .449, -.351), [0, .022, -.149])
      m.quad(dark, point(i - .04, .448, -.352), point(i + .04, .448, -.352), point(i + .03, .683, .088), point(i - .03, .683, .088))
    }
    m.box(zinc, 0, 0, .161, .059, .059, 1.574)
    // The last ferrule is bare.
    m.box(zinc, 0, 0, -.659, .056, .056, .07)
    m.box(iron, 0, 0, -.15, .099, .099, .135)
    m.box(tar, 0, 0, -.561, .084, .084, .167)
    const hook: V[] = [[.861, 0, 0], [1.046, 0, 0], [1.127, .081, 0], [1.113, .201, 0], [.995, .232, 0]]
    m.at([0, 0, 0], -PI / 2, () => {
      cord(m, ash, hook, .083)
      m.quad(tar, [.984, .192, -.041], [.984, .192, .041], [1.006, .272, .041], [1.006, .272, -.041])
    })
  }, 1, 0, .511)
}
