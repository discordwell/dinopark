import { type Cut, PI, ring, tile, type V } from '../ink.ts'
import { ash, chalk, cord, dark, held, iron, join, oak, oval, rail, salt, sides, tape, tar, wrap, zinc } from './a-common.ts'

const tarp = '#718e85', edge = '#bcc3a7', old = '#48645b'
export function rick(m: Cut) {
  m.surface = held
  const round = (y: number, r: number, rumple: number): V[] => ring(13, (s, c, i) => {
    const radius = r + .053 * Math.cos(i * 7 + y)
    return [s * radius - .042 * y, y + rumple * Math.sin(i * 3.8), c * radius]
  })
  const foot = round(-.14, 1.472, .04), belly = round(.476, 1.652, .12), shoulder = round(1.53, 1.605, .134), neck = round(2.38, 1.485, .094)
  const straw = (i: number) => ['#d0a45b', '#edc073', '#c69447', '#dca84b'][i % 4]!
  join(m, '#896737', foot, belly, true)
  join(m, straw, belly, shoulder, true)
  join(m, i => straw(i + 1), shoulder, neck, true)
  for (let j = 0; j < 13; j++) {
    const a = belly[j]!, b = belly[(j + 1) % 13]!, c = shoulder[j]!, d = shoulder[(j + 1) % 13]!
    const stubble = (u: number, v: number): V => {
      const p = (k: number) => (1 - u) * (a[k]! * (1 - v) + c[k]! * v) + u * (b[k]! * (1 - v) + d[k]! * v)
      return [p(0) * 1.029, p(1), p(2) * 1.029]
    }
    for (let i = 0; i < 5; i++) {
      const v = .199 * i + .055 * Math.sin(17 * j + i * 4) + .106, u = .187 + .152 * Math.cos(87 * j + i)
      const end = .773 + .218 * Math.cos(17 * j + i * 9)
      m.tri(i % 2 ? '#f9cf7e' : '#ae7538', stubble(u, v), stubble(end, v + .09 * Math.sin(i + j)), stubble(.22 + u, v - .053))
    }
  }
  const skirt = round(1.934, 1.71, .176), ridge = round(2.456, 1.631, .094), crown = round(3.205, .625, .042)
  // Turn the bound edge under where the free corner folds over it.
  skirt[0] = [-.091, 2.16, 1.528]
  skirt[12] = [-.821, 2.084, 1.304]
  join(m, i => i % 3 ? tarp : old, skirt, ridge, true)
  join(m, i => i === 12 ? old : edge, skirt.map(([x, y, z]) => [x * 1.007, y - .074, z * 1.007]), skirt, true)
  for (let j = 0; j < 13; j++) {
    const [x, y, z] = skirt[j]!
    if (j % 5 === 1) m.beam(ash, [x, y, z], [x * 1.016, -.015, z * 1.016], .055)
  }
  join(m, i => i % 2 ? tarp : '#869b8c', ridge, crown, true)
  for (let i = 0; i < 13; i++) m.tri(tarp, crown[i]!, crown[(i + 1) % 13]!, [-.151, 3.293, 0])

  m.at([0, 0, 0], 1.019, () => {
    for (const x of [-.309, .309]) {
      m.beam(ash, [x, -.103, 1.894], [x, 2.984, 1.388], .105)
      for (let i = 1; i <= 7; i++) m.panel(tar, x, .353 * i, 1.937 - .164 * .353 * i, .051, .045)
    }
    for (let i = 1; i <= 7; i++) {
      const y = .353 * i, z = 1.877 - .164 * y
      rail(m, i === 3 ? chalk : oak, [-.307, y, z], [.307, y, z], .092, .102)
    }
  })
}

export function corner(m: Cut) {
  const start = m.vertexCount
  const a: V[] = [[-.63, 0, -.289], [-.164, 0, -.038], [.207, 0, .016], [.631, 0, -.025]]
  const b: V[] = [[-.432, -.408, .113], [-.237, -.54, .373], [.223, -.514, .322], [.429, -.321, .354]]
  const c: V[] = [[-.218, -.98, .589], [-.118, -.945, .637], [.202, -.693, .471], [.288, -.548, .372]]
  join(m, i => i === 2 ? old : tarp, b, a)
  join(m, i => i === 1 ? '#8aa19a' : old, c, b)
  join(m, edge, c.map(([x, y, z]) => [x, y - .064, z + .019]), c)
  tape(m, edge, a[0]!, b[0]!, .077)
  tape(m, edge, b[0]!, c[0]!, .077)
  // A square of newer cloth over an old rip.
  m.quad('#bbbc9d', [-.21, -.51, .395], [-.038, -.491, .373], [-.026, -.651, .465], [-.168, -.671, .514])
  tape(m, edge, a[3]!, b[3]!, .057)
  tape(m, edge, b[3]!, c[3]!, .057)
  oval(m, zinc, -.131, -.948, .64, .079)
  oval(m, dark, -.131, -.948, .641, .049)
  m.box(tar, -.134, -.99, .638, .107, .085, .092)
  m.beam(ash, [-.136, -.958, .638], [-.104, -1.174, .705], .053)
  // Keep the knot inside the rick's footprint even in a gust.
  m.reshape(([x, y, z]) => [x, y, z > 0 ? .703 * z : z], start)
}

// The surviving circuit and the stub share a crossarm. Only the tops
// have given way. The bases still stand over their footings.
const left = -8, right = 5.548, span = 5.75
export function poles(m: Cut) {
  for (const [x, h] of [[-8, left], [6.5, right]] as const) {
    m.surface = held
    m.beam(tar, [x, -.231, 0], [x, .679, 0], .249)
    const bend = x + (h - x) * .052
    m.beam(oak, [x, .641, 0], [bend, 1.784, 0], .202)
    m.beam(oak, [bend, 1.716, 0], [h, 6.161, 0], .217)
    wrap(m, iron, bend, 1.762, 0, .241, .193, .25)
    if (x > 0) {
      m.beam(ash, [x + .097, 1.125, .027], [x - .052, 2.367, .027], .095)
      for (const [u, y] of [[x + .018, 1.29], [x - .094, 2.171]] as const)
        wrap(m, zinc, u, y, 0, .329, .107, .267)
    }
    // Bolt-on climbing steps, each on the opposite side to the last.
    for (const s of sides) {
      const u = bend + (h - bend) * (.269 + .052 * s)
      m.box(iron, u + s * .176, 2.931 + .23 * s, 0, .24, .076, .098)
    }
    m.surface = tile.wicket
    m.box(dark, h, span - .197, 0, 1.655, .165, .194)
    for (const s of sides) {
      const u = h + s * .693
      m.beam(dark, [h + (x - h) * .211, 5.083, -.048], [u, span - .161, -.048], .087)
      m.lathe((_, i) => i === 1 ? iron : chalk, [[5.62, .123, .123, u], [5.742, .129, .129, u], [5.795, .079, .079, u], [5.939, .097, .097, u]], 5)
    }
  }
}

export function wire(m: Cut) {
  m.surface = tile.wicket
  const line = Array.from({ length: 9 }, (_, i): V => {
    const t = i / 8
    return [left + .693 + (right - left - 1.386) * t, -7.59 * t * (1 - t), 0]
  })
  const broken: V[] = [[right + .693, 0, 0], [6.846, -.367, .021], [7.206, -1.24, .081], [7.461, -2.631, .117], [7.481, -3.411, .22], [7.933, -3.775, .276]]
  for (const pts of [line, broken]) cord(m, dark, pts, .087)
  const end = broken[broken.length - 1]!
  for (const s of sides) tape(m, '#c58b51', end, [8.036, end[1] - .087 + .05 * s, .28], .037)
}

export function doves(m: Cut) {
  const white = '#fff7df', slate = '#46585d'
  m.surface = held
  m.lathe(ash, [[1.034, .125, .125], [2.558, .114, .114]], 6, false)
  m.tri(salt, [-.069, 1.024, .11], [.055, 1.024, .111], [.046, 1.32, .113])
  m.post(salt, 0, .484, 0, .134, 1.127, .132, 6)
  m.post(iron, 0, 2.064, 0, .138, .122, .138, 6)
  for (const s of sides) m.beam(salt, [0, 2.034, 0], [s * .507, 2.554, 0], .111)
  m.at([0, 0, 0], PI / 6, () => {
    m.lathe((_, i) => [iron, white, white, slate, '#5c7376'][i]!, [[2.482, .694, .694], [2.571, .694, .694],
      [2.597, .56, .56], [3.438, .56, .56], [3.498, .799, .799], [4.021, .084, .084]], 6)
    m.post(iron, 0, 4.018, 0, .092, .145, .046, 5)
    m.lathe(salt, [[2.963, .636, .636], [3.027, .636, .636]], 6, false)
  })
  for (let i = 0; i < 6; i++) m.at([0, 0, 0], PI * i / 3, () => {
    for (const y of [2.62, 3.05]) {
      m.panel(dark, 0, y + .112, .489, .257, .225)
      m.quad(dark, [-.129, y + .224, .489], [.129, y + .224, .489], [.066, y + .306, .489], [-.069, y + .306, .489])
      m.panel(oak, 0, y + .003, .493, .291, .046)
    }
  })
  for (const s of sides) {
    m.beam(salt, [0, 2.068, 0], [0, 2.53, s * .484], .09)
    m.panel(tar, 0, 2.075, s * .14, .057, .064)
  }
  // One bird on the landing board, neck drawn in.
  m.at([.038, 2.605, .624], -.221, () => {
    m.lathe('#fafffb', [[0, .095, .079], [.099, .203, .102], [.164, .112, .083, -.078]], 6)
    m.lathe(white, [[.13, .078, .068, -.142], [.241, .089, .072, -.152], [.286, .048, .04, -.151]], 6)
    for (const s of sides) tape(m, oak, [-.031, .014, .052 * s], [-.079, -.04, .052 * s], .046)
    oval(m, dark, -.175, .231, .072, .026)
    m.tri(oak, [-.219, .25, 0], [-.309, .205, 0], [-.215, .203, 0])
    for (const s of sides) {
      m.tri('#d3dcd9', [-.091, .145, .104 * s], [.031, .039, .111 * s], [.309, .156, .082 * s])
      m.tri(white, [.013, .081, .091 * s], [.279, .082, .085 * s], [.344, .172, .052 * s])
    }
  })
}
