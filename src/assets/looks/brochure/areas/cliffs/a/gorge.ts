import { type Cut, type V, green, gold, red, paper, ink, cream, PI, tau, random } from '../../../ink.ts'
import { flat } from '../../../terrain.ts'
import { stack, tuft, chip } from './rock.ts'

export const opening = [
  [-95, -3], [-90, -17], [-69, -31], [-50, -33], [-41, -29], [-22, -35], [19, -35],
  [36, -30], [55, -34], [76, -28], [93, -13], [95, 3], [85, 16], [71, 20],
  [63, 28], [37, 32], [22, 29], [-10, 36], [-23, 30], [-47, 32], [-58, 26],
  [-76, 24], [-89, 13],
] as const

// The floor has to extend past the opening to meet the bases of the
// outward-leaning walls. The ground itself masks the near side.
function ravine(m: Cut) {
  const rng = random(402)
  flat(m, '#283651', 0, -27, 0, 210, 82)
  const bands = opening.map(([x, z]) => {
    const inward = (y: number, d: number): V => [x * (1 - d / 68), y, z * (1 - d / 29)]
    return [inward(0, 0), inward(-1 - rng() * 2, 1), inward(-8 - 4 * rng(), rng() * 3),
      inward(-12 - 4 * rng(), rng() * 3 - 1), inward(-21 - 3 * rng(), 1 + rng() * 4), inward(-27, 3 + 4 * rng())]
  })
  bands.forEach((a, i) => {
    const b = bands[(i + 1) % bands.length]!
    const tint = i % 2 ? ['#bfccca', '#8394ab', '#677691', '#435274', '#354562']
      : ['#d3d9cd', '#99a9bc', '#798ca3', '#556889', '#405271']
    tint.forEach((c, j) => m.quad(c, a[j]!, b[j]!, b[j + 1]!, a[j + 1]!))
  })
}

// The keepers' route is one continuous switchback. Keep the front rail
// low enough to see both runs and the door on the last landing.
function rail(m: Cut, a: V, b: V, n: number) {
  for (let i = 0; i <= n; i++) {
    const t = i / n
    m.box(ink, a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]) + 1.24, a[2] + t * (b[2] - a[2]), .35, 2.6, .35)
  }
  m.beam(gold, [a[0], a[1] + 2.44, a[2]], [b[0], b[1] + 2.44, b[2]], .46)
}

function descent(m: Cut) {
  function run([x, y, z]: V, [u, v, w]: V) {
    function pt(t: number, d: number, up = 0): V {
      return [x + t * (u - x), y + t * (v - y) + up, z + t * (w - z) + d]
    }
    for (const d of [-3.3, 3.3]) {
      m.quad(ink, pt(0, d), pt(0, d, -1.25), pt(1, d, -1.25), pt(1, d))
      m.beam(cream, pt(0, d, -.24), pt(1, d, -.24), .42)
      rail(m, pt(0, d), pt(1, d), 7)
    }
    for (let i = 0; i < 20; i++) {
      const a = i / 20, b = (i + 1) / 20
      m.quad(i % 4 === 0 ? '#d78a49' : '#fdb867', pt(a, -3.3), pt(b, -3.3), pt(b, 3.3), pt(a, 3.3))
      m.quad('#834532', pt(a, -3.3, .045), pt(a + .004, -3.3, .045), pt(a + .004, 3.3, .045), pt(a, 3.3, .045))
    }
    for (const t of [.18, .53, .88]) {
      m.beam(ink, pt(t, -8, -6), pt(t, 3, -1), .72)
      m.beam(ink, pt(t, -8, -1), pt(t, 3, -1), .69)
    }
  }
  run([10, 0, -29], [-27, -12.4, -22])
  run([-27, -12.4, -12], [12, -25, -10])
  for (const [x, y, z, w, d] of [[14, 0, -30.5, 8, 9.6], [-31, -12.4, -17, 8, 17], [19, -25, -11, 14, 9]] as const) {
    m.box('#85412b', x, y - .75, z, w, 1.5, d)
    flat(m, '#f0aa61', x, y, z, w, d)
  }
  rail(m, [10, 0, -25.8], [18, 0, -25.8], 2)
  rail(m, [18, 0, -25.8], [18, 0, -35], 2)
  rail(m, [-35, -12.4, -25.5], [-35, -12.4, -8.6], 3)
  rail(m, [-35, -12.4, -8.6], [-27, -12.4, -8.6], 2)
  rail(m, [12, -25, -6.5], [26, -25, -6.5], 3)
  rail(m, [26, -25, -6.5], [26, -25, -15], 2)
  for (const x of [-34, -28]) m.beam(ink, [x, -26, -17], [x, -13, -10], 1.3)
}

function hatch(m: Cut) {
  // Axis of the collar points out of the cliff, slightly up towards the light.
  m.at([19, -18.4, -17], .32, () => {
    m.at([0, 0, 0], 0, () => {
      m.lathe((i, j) => j === 3 ? (i % 4 < 2 ? gold : ink) : ['#132138', '#728292', '#cad4c7', '', '#122435', '#566e81', '#35556a'][j]!, [
        [-5, 8.8, 8.8], [-1.2, 8.8, 8.8], [0, 8.6, 8.6], [.63, 8.1, 8.1],
        [.63, 7.05, 7.05], [.3, 6.9, 6.9], [.3, 6.45, 6.45], [.72, 6.05, 6.05],
      ], 24)
      for (let i = 0; i < 8; i++) m.at([0, 0, 0], i * PI / 4, () => {
        m.box('#8fa5ab', 0, .82, 5.33, .74, .45, 2.8)
        m.box(paper, 0, 1.1, 5.9, 1.08, .33, 1.12)
      })
      m.post(ink, 0, 1.1, 0, 1.83, 1.2, 1.33)
      for (let i = 0; i < 16; i++) {
        const rim = (j: number): V => [3.48 * Math.sin(j * PI / 8), 2.03, 3.48 * Math.cos(j * PI / 8)]
        m.beam('#ff5430', rim(i), rim(i + 1), .83)
        if (i % 4 === 0) m.beam(red, rim(i), [0, 2.03, 0], .68)
      }
      m.post(gold, 0, 2.15, 0, 1.02, .96, .82)
    }, 1, 0, PI / 2 - .22)
  })
}

function nest(m: Cut, x: number, y: number, z: number, seed: number) {
  const rng = random(seed)
  m.at([x, y, z], seed, () => {
    m.disc('#73402a', 0, .16, 0, 3.95, 3.95, 11)
    m.lathe((i, j) => j === 0 ? '#ab5832' : (i + j) % 3 ? '#eaae4d' : '#f9d879',
      [[0, 3.72, 3.72], [1.35, 4.73, 4.73], [1.43, 3.38, 3.38], [.1, 3, 3]], 11, false)
    for (let i = 0; i < 11; i++) m.at([0, 0, 0], tau * i / 11, () => {
      m.beam(i % 2 ? '#ca823d' : '#ffe397', [-2.3, .77, 4.22], [2.1 + rng(), 1.53, 3.5], .34)
    })
    for (const [u, v] of [[-1.3, -.65], [.12, 1.21], [1.26, -.96]] as const)
      m.lathe((_, j) => j ? '#fff6d7' : '#dbbf8c', [[.22, .65, .65, u, v], [1.24, 1, 1, u, v],
        [2.42, .67, .67, u + .14, v], [2.72, .29, .29, u + .24, v]], 6)
  })
}

export const perches = [
  { x: -60, y: -8, z: -18, facing: .4, hang: false },
  { x: -77, y: -15, z: .5, facing: 1.78, hang: false },
  { x: -46, y: -16, z: -8, facing: -.32, hang: false },
  { x: -71, y: -12, z: -15, facing: .63, hang: true },
  { x: -40, y: -7, z: -20, facing: 1.39, hang: true },
  { x: 42, y: -10, z: -15, facing: 1.26, hang: false },
  { x: 66, y: -3, z: -18, facing: .2, hang: true },
  { x: 59, y: -17, z: -11, facing: -.35, hang: false },
]

export function gorge(m: Cut) {
  ravine(m)
  // Paired flutes on either side of the descent, and a projecting boss
  // of dark stone into which the keepers have driven their tunnel.
  const flutes = [
    [-85, -7, 10, 13, -4], [-73, -22, 11, 10, -1.2], [-56, -27, 13, 7, -2.7],
    [-42, -26, 10, 8, -2], [-31, -30, 7, 6, -4], [-12, -33, 9, 6, -6],
    [17, -26, 15, 12, -8.6], [27, -27, 8, 8, -5], [36, -23, 8, 8, -3.8],
    [50, -26, 13, 11, -4.2], [66, -26, 11, 10, -1.3], [79, -15, 12, 11, -6],
    [84, -3, 7, 9, -6], [53, -19, 9, 10, -13], [-69, -9, 7, 8, -22],
    [-37, -15, 6, 7, -19], [33, -15, 7, 8, -20], [-88, 8, 11, 9, -9],
  ] as const
  flutes.forEach(([x, z, a, b, y], i) =>
    stack(m, 43 + i, x, z, a, b, -27, y, i % 2 ? '#b9c3be' : '#a4b4b4', 8, true))
  for (const { x, y, z, hang } of perches) {
    if (hang) continue
    stack(m, x, x - 1, z - 2, 12, 9.6, -27, y, '#dccaa5', 9, true)
    tuft(m, x - 5.3, y, z, 2.77, x)
  }
  nest(m, -64, -8, -21.2, 10)
  nest(m, -49, -16, -12.2, 3)
  nest(m, 38, -10, -18.5, 7)
  // Pockets of scree and vegetation on the dry floor.
  const rng = random(837)
  for (let i = 0; i < 27; i++) {
    const x = -73 + 116 * rng(), z = -12 + 23 * rng(), r = 1.2 + 4.65 * rng()
    m.disc(i % 2 ? '#39475e' : '#274457', x, -26.91 + (i % 6) * .05, z, 1.38 * r, r, 7, .19)
    chip(m, x, -27, z, r * .51, i % 3 === 0 ? '#596278' : '#4b6274')
    if (i % 2 === 0) tuft(m, x - .7 * r, -26.71, z, r * .73, i)
  }
  descent(m)
  hatch(m)
}

export function rim(m: Cut) {
  const rng = random(1411)
  const edge = opening.map(([x, z]) => {
    const out = (k: number, y: number): V => [x * (1 + k / 86), y, z * (1 + k / 35)]
    return [out(-.06, .15), out(1 + rng() * 2.6, .2 + rng()), out(4 + rng() * 2, .03)]
  })
  edge.forEach((a, i) => {
    const b = edge[(i + 1) % edge.length]!
    m.quad(i % 3 ? '#ede6c3' : '#d0d9c5', a[0]!, b[0]!, b[1]!, a[1]!)
    m.quad(i % 3 ? '#b0bd9e' : '#becfa5', a[1]!, b[1]!, b[2]!, a[2]!)
    if (i % 3 === 1 || i === 6) return
    const [x, y, z] = a[1]!
    const h = 1.45 + rng() * 2.62
    chip(m, x, 0, z, h, '#abb7b4')
    chip(m, x - 1.16 * h, 0, z, .53 * h, '#c4ccbf')
    tuft(m, x + .81 * h, y * .68, z, h * 1.32, i)
  })
  m.box('#a86031', 14, .32, -36.6, 9, .64, 4.5)
  for (const x of [10, 18]) {
    m.box(ink, x, 2, -36.7, .86, 4, .86)
    m.box(gold, x, 4.3, -36.7, 1.4, 1.35, 1.4)
  }
}
