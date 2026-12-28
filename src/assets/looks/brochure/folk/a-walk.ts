import { arc, type Cut, gold, green, ink, paper, PI, ring, type V } from '../ink.ts'
import { bone, brass, end, join, oak, oval, petrol, scarlet, sides, tape, tar, tin } from '../still/a-common.ts'
import { keep } from './a-yard.ts'
import { tap, water } from '../still/a-water.ts'

const plank = '#d17b39', ash = '#f3ad55', dark = '#603921'

function seat(m: Cut, w: number) {
  for (const s of sides) {
    const x = s * (w / 2 - .251)
    m.box(ink, x, .215, 0, .175, .43, .533)
    m.beam(ink, [x, .216, -.22], [x, .986, -.389], .108)
    m.box(s === 1 ? plank : ash, 0, .392, .174 * s, w, .11, .326)
  }
  m.at([0, .851, -.294], 0, () => m.box(plank, 0, 0, 0, w, .291, .109), 1, 0, -.217)
}

export const swivel: V = [-4.31, 4.924, -2.58]
export function sock(m: Cut, col: string) {
  const stripe = col === paper ? scarlet : paper
  const hoop = (x: number, y: number, r: number, z = 0) => ring(9, (s, c) => [x, y + s * r, z + c * r])
  const mouth = hoop(.67, 0, .524)
  for (const i of [0, 3, 6]) m.beam(tar, [0, 0, 0], mouth[i]!, .042)
  const bands = [mouth, hoop(.772, 0, .523), hoop(1.417, -.062, .464), hoop(2.134, -.186, .391, .063),
    hoop(2.736, -.349, .343, .125), hoop(3.337, -.619, .274, .164), hoop(4.013, -.927, .202, .128)]
  for (let i = 1; i < bands.length; i++)
    join(m, i === 1 ? ink : i % 2 ? stripe : col, bands[i - 1]!, bands[i]!, true)
}

// Crossed spars on the paper, bows on a length of rag.
function kite(m: Cut, a: string, b: string) {
  const top: V = [0, .616, 0], tail: V = [0, -.983, .028]
  for (const s of sides) {
    const tip: V = [s * .653, .089, -.094]
    m.tri(s > 0 ? a : b, top, tip, [0, .089, .037])
    m.tri(s > 0 ? b : a, tail, tip, [0, .089, .037])
    tape(m, end, tip, [0, .089, .049], .04)
  }
  tape(m, oak, [0, .62, .04], [0, -.984, .049], .04)
  const line: V[] = [tail, [.267, -1.171, .131], [.639, -1.323, .413], [.794, -1.397, .758]]
  for (let i = 1; i < line.length; i++) {
    const p = line[i]!
    tape(m, end, line[i - 1]!, p, .032)
    for (const s of sides) m.tri(a, p, [p[0] + .088 * s, p[1] + .103 * s, p[2]], [p[0] - .038 * s, p[1] + .162 * s, p[2]])
  }
}

/** The line from its pegged reel and the kite on it, about that reel (the builder's hand, 2026-12-28: it stood still in the air). */
export const reel: V = [-.862, .827, 1.872]
export function aloft(m: Cut, col: string) {
  const from = (p: V): V => [p[0] - reel[0], p[1] - reel[1], p[2] - reel[2]]
  m.beam(tar, [0, 0, 0], from([.636, 1.739, 1.967]), .027)
  m.beam(tar, from([.636, 1.739, 1.967]), from([4.445, 4.412, .225]), .027)
  m.at(from([4.445, 4.412, .225]), .388, () => kite(m, col, bone), 1.173, -.167, -.202)
}

export function meadow(m: Cut, col: string) {
  // What throws a shadow, without the mown round itself: it lay in its own (looked at on the page, 2026-12-28).
  m.shadowShape(c => {
    c.post(ink, swivel[0], 2.6, swivel[2], .14, 5.2, .1, 6)
    c.at([2.925, 0, -2.541], -.829, () => c.box(ink, 0, .6, 0, 3.2, 1, .5))
    c.at([-.71, 0, -4.002], .154, () => {
      for (const s of sides) c.box(ink, s * 2.047, .816, 0, .184, 1.632, .197)
      c.box(ink, 0, 1.2, .1, 4.734, .8, .1)
    })
  })
  m.disc('#7aaa43', 0, .019, 0, 5.87, 5.87, 32)
  for (let i = 0; i < 12; i++) {
    const edge = (j: number, s: number): V => {
      const a = (j + .4) * PI / 12.8
      return [5.47 * Math.cos(a), .036, 5.47 * s * Math.sin(a)]
    }
    m.quad(i % 2 ? '#bcd956' : '#add04b', edge(i, 1), edge(i, -1), edge(i + 1, -1), edge(i + 1, 1))
  }
  m.at([swivel[0], 0, swivel[2]], 0, () => {
    m.lathe((_, j) => [ink, col, paper, col, ink, brass][j]!,
      [[0, .394, .394], [.275, .282, .282], [1.13, .142, .142], [3.981, .086, .086],
        [4.763, .091, .091], [5.056, .115, .115], [5.262, .062, .062]], 7)
  })
  // A line paid out from a pegged reel. It stays up when the child goes home.
  m.box(dark, -.862, .42, 1.872, .089, .84, .089)
  m.at([-.862, .824, 1.872], .34, () => {
    m.lathe((_, j) => j === 1 ? bone : col, [[-.166, .159, .159], [-.113, .154, .154], [.114, .154, .154], [.17, .159, .159]], 7)
    m.box(ink, 0, .211, .076, .064, .16, .064)
  }, 1, 0, PI / 2)
  for (const [x, z] of [[-4.61, 1.824], [-2.34, 4.566], [3.991, 3.238], [4.818, .981]] as const) {
    for (let i = 0; i < 5; i++) {
      const [u, v] = arc(i, 5), r = i % 2 ? .21 : .341
      m.disc(i % 2 ? gold : paper, x + u * r, .057, z + v * r, .1, .092, 5)
    }
  }
  m.at([2.925, 0, -2.541], -.829, () => seat(m, 3.22))
  m.at([-.71, 0, -4.002], .154, () => {
    for (const s of sides) m.box(dark, s * 2.047, .816, 0, .184, 1.632, .197)
    m.box(plank, 0, 1.493, 0, 4.734, .216, .2)
    for (const [x, a, b, lean] of [[-1.46, petrol, bone, .094], [0, col, gold, -.117], [1.46, '#4463ac', paper, .044]] as const) {
      m.box(dark, x, 1.505, .147, .119, .115, .268)
      m.at([x, 1.454, .266], 0, () => kite(m, a, b), 1.065, lean, -.294)
    }
  })
}

export const fall: V = [.12 * 1.363, .74 * 1.363 + .144, .16 * 1.363 - .859]
export function running(m: Cut) {
  m.at([0, 0, 0], 0, () => water(m), 1.363)
}

function rows(m: Cut, col: string, s: number) {
  m.box(end, 0, .229, 0, 1.49, .458, 4.551)
  m.panel(plank, 0, .327, 2.28, 1.49, .18)
  m.box('#573226', 0, .45, 0, 1.342, .078, 4.394)
  for (const x of sides) m.box(ash, x * .733, .493, 0, .144, .106, 4.676)
  for (let i = 0; i < 6; i++) {
    const z = (i - 2.5) * .723
    m.at([i % 2 ? -.128 : .142, .482, z], i * 1.6, () => {
      // Two rows of big fleshy outer leaves, and folded hearts.
      const leaf = (i + s) % 3 ? '#469f42' : green
      for (let j = 0; j < 6; j++) {
        const [x, z] = arc(j, 6), h = j % 2 ? .385 : .583
        const tip: V = [x * .577, h, z * .488]
        const l: V = [x * .308 - z * .239, h * .727, z * .318 + x * .2]
        const r: V = [x * .308 + z * .239, h * .727, z * .318 - x * .2]
        m.tri(leaf, l, r, [0, 0, 0])
        m.tri(j % 2 ? '#80c637' : leaf, l, tip, r)
      }
      if (i % 2) m.lathe('#a9d94b', [[.113, .429, .429], [.399, .342, .342], [.522, .131, .131]], 4)
      else {
        tape(m, green, [0, 0, 0], [.068, .78, .013], .074)
        m.disc(i === 2 ? col : '#ff682a', .068, .771, .013, .243, .222, 7, .281)
        m.disc(gold, .068, .784, .013, .119, .119, 5)
      }
    })
  }
}

export function plots(m: Cut, col: string) {
  for (const s of sides) m.at([2.054 * s, 0, 0], 0, () => rows(m, col, s))
  m.at([0, 0, -.859], 0, () => {
    m.box('#b5a487', 0, .071, .174, 2.012, .142, 2.113)
    for (const s of sides) {
      m.box('#dcd2b2', s * .948, .177, .174, .212, .354, 2.191)
      m.box('#e9d9b2', 0, .177, .174 + s * 1.012, 1.696, .354, .171)
    }
    m.at([0, .144, 0], 0, () => {
      keep(m, tap, color => color === '#1f435b' ? undefined : color)
      m.quad('#29576c', [-.618, .012, .767], [.618, .012, .767], [.618, .012, -.551], [-.618, .012, -.551])
    }, 1.363)
    m.beam(tin, [.398, .272, .31], [.78, .864, .512], .126)
  })
}

function trailMap(m: Cut) {
  m.box(end, 0, 0, 0, 2.063, 1.274, .146)
  m.panel(bone, 0, 0, .076, 1.928, 1.151)
  m.panel('#bcd66b', -.186, 0, .08, 1.419, 1.017)
  const bend: V[] = [[-.731, .51, .086], [-.613, .21, .086], [.014, .053, .086], [.128, -.51, .086]]
  for (let i = 1; i < bend.length; i++) tape(m, '#41b9c1', bend[i - 1]!, bend[i]!, .116)
  for (const [x, y] of [[-.34, .34], [.203, .252], [-.538, -.357], [-.404, -.32], [-.247, -.332]] as const)
    m.tri(green, [x, y + .146, .093], [x - .087, y - .046, .093], [x + .087, y - .046, .093])
  const route: V[] = [[-.768, -.135, .098], [-.195, -.196, .098], [-.024, .25, .098], [.351, .045, .098], [.372, -.413, .098]]
  for (let j = 1; j < route.length; j++) tape(m, scarlet, route[j - 1]!, route[j]!, .042)
  oval(m, scarlet, .372, -.413, .102, .084, .084, 7)
  for (let j = 0; j < 5; j++) m.panel(j ? end : scarlet, .732, .427 - .119 * j, .088, .287, j ? .041 : .106)
}

export const peg: V = [1.768, 2.362, -1.093]
export function lantern(m: Cut, col: string) {
  for (const s of sides) m.beam(tar, [0, 0, 0], [s * .168, -.273, 0], .036)
  m.lathe((_, j) => [ink, col, bone, ink, col][j]!, [[-.871, .201, .201], [-.787, .221, .221], [-.722, .162, .162],
    [-.389, .132, .132], [-.367, .247, .247], [-.23, .103, .103]], 8)
  for (const s of sides) m.beam(ink, [s * .181, -.777, 0], [s * .181, -.373, 0], .039)
}

export function shelter(m: Cut, col: string) {
  for (const x of sides) for (const z of sides) {
    const h = z < 0 ? 2.622 : 3.153
    m.box(dark, x * 2.296, h / 2, z * 1.547, .212, h, .212)
    m.box(ink, x * 2.296, .263, z * 1.547, .266, .526, .266)
    m.beam(oak, [x * 2.296, h - .944, z * 1.547], [x * 2.296, h - .047, z * .696], .158)
  }
  for (let i = 0; i < 8; i++) m.box(i % 3 ? plank : '#c46836', 0, .213 + .322 * i, -1.533, 4.476, .314, .169)
  m.at([-.386, 1.813, -1.386], 0, () => trailMap(m))
  for (const x of [1.224, 1.768, -1.819]) {
    m.beam(tar, [x, 2.287, -1.522], [x, 2.373, -1.055], .085)
    m.box(ink, x, 2.403, -1.08, .106, .143, .111)
  }
  m.beam(end, [-1.98, .021, -.241], [-1.862, 1.421, -1.341], .083)
  m.beam(brass, [-1.893, 1.337, -1.28], [-1.865, 1.411, -1.331], .102)
  m.beam(end, [-2.017, 1.433, -1.337], [-1.754, 1.433, -1.337], .096)
  m.at([-.138, 0, -.566], 0, () => seat(m, 3.961))
  m.at([0, 2.937, 0], 0, () => {
    m.box(dark, 0, -.059, 0, 5.576, .192, 4.384)
    for (let row = 0; row < 7; row++) {
      const z = 1.898 - .639 * row
      m.at([0, .132, z], 0, () => {
        m.box(row % 3 ? col : '#ee8834', 0, 0, 0, 5.732, .133, .711)
        for (let i = 0; i < 8; i++) {
          const x = -2.634 + .682 * i + (row % 2) * .326
          m.quad(oak, [x, .068, -.352], [x + .026, .068, -.352], [x + .026, .068, .326], [x, .068, .326])
        }
      }, 1, 0, -.117)
    }
    m.box(ink, 0, .069, 2.202, 5.834, .289, .167)
    for (const s of sides) m.box(oak, s * 2.716, .008, 0, .182, .384, 4.514)
    m.box(ash, 0, .218, 2.202, 5.832, .076, .186)
  }, 1, 0, -.173)
}
