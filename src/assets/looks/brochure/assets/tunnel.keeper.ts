import { define } from '../definition.ts'
import { Cut, type V, PI, cream, gold, ink, instance, paper, random, sea, tile } from '../ink.ts'
import { arrow, cracks, stripe, title } from '../plates.ts'
import { flat } from '../world-stock.ts'
import { type } from '../buildings-stock.ts'

export default define('tunnel.keeper', (press, variant) => {
  const m = new Cut(press)
  // Continuous folded plates with no end walls. The outside crown is
  // the route visible from above when the builder sinks the bay one metre.
  const shell = (x: number, w: number, inset: number, rib: boolean) => {
    const profile = [
      [-1.75, 0],
      [-1.75, 1.98],
      [-1.36, 2.62],
      [-0.77, 3],
      [0.77, 3],
      [1.36, 2.62],
      [1.75, 1.98],
      [1.75, 0],
    ] as const
    const p = (i: number, end: number): V => {
      const [z, y] = profile[i]!
      return [
        x + (end * w) / 2,
        y - (y > 2 ? inset : 0) - (y === 3 && !m.night ? 0.022 : 0),
        z - Math.sign(z) * inset,
      ]
    }
    for (let j = 0; j < 7; j++) {
      const col = rib ? ink : m.night ? (j === 3 ? '#787a78' : '#abb6ae') : j === 3 ? sea : '#64c9c4'
      m.quad(col, p(j, -1), p(j, 1), p(j + 1, 1), p(j + 1, -1))
      if (rib)
        for (const s of [-1, 1]) {
          const edge = (k: number): V => [x + (s * w) / 2, profile[k]![1], profile[k]![0]]
          m.quad(sea, p(j, s), p(j + 1, s), edge(j + 1), edge(j))
        }
    }
  }
  shell(0, 8, 0, false)
  for (const x of [-2, 2]) shell(x, 0.23, 0.132, true)
  flat(m, m.night ? '#616968' : ink, 0, 0, 0, 8, 3.5)
  for (const s of [-1, 1]) {
    const z = s * 1.596
    m.box(sea, 0, 0.343, z, 8, 0.684, 0.174)
    m.box(cream, 0, 0.634, z, 8, 0.063, 0.194)
    m.box(gold, 0, 0.979, s * 1.382, 8, 0.065, 0.065)
    m.box(ink, 0, 1.971, s * 1.47, 8, 0.109, 0.109)
    m.box(sea, 0, 2.114, s * 1.405, 8, 0.087, 0.087)
    m.box(gold, 0, 2.215, s * 1.349, 8, 0.057, 0.059)
    for (const x of [-2, 2]) {
      m.box(ink, x, 1.053, s * 1.555, 0.144, 1.453, 0.155)
      m.box(ink, x, 0.957, s * 1.46, 0.078, 0.076, 0.179)
      m.box(gold, x, 1.405, s * 1.55, 0.156, 0.199, 0.181)
      m.at([x, 1.4, s * 1.452], (-s * PI) / 2, () => m.label(stripe, 0, 0, 0, 0.151, 0.164))
    }
    m.at([0, 1.537, s * 1.712], s === 1 ? PI : 0, () => {
      m.box(ink, 0, 0, 0, 1.786, 0.476, 0.049)
      type(m, 'KEEPER', -0.228, 0, 0.036, 0.995, 0.208)
      m.label(arrow, 0.581, 0, 0.041, s === 1 ? -0.459 : 0.459, 0.281)
    })
    flat(m, gold, 0, 0.008, s * 1.123, 8, 0.107)
    for (let j = -4; j < 4; j++) flat(m, paper, j + 0.25, 0.012, s * 0.987, 0.46, 0.063)
  }
  for (let j = -4; j < 4; j++) flat(m, '#343c3b', j + 0.5, 0.004, 0, 0.031, 2.189)
  m.box(ink, 0, 2.85, 0, 2.15, 0.247, 0.643)
  m.surface = tile.lit
  m.box(paper, 0, 2.704, 0, 1.884, 0.069, 0.451)
  m.surface = tile.enamel
  for (const x of [-0.86, 0.86]) m.box(sea, x, 2.725, 0, 0.08, 0.136, 0.535)
  if (m.night) {
    m.at([0.153, 2.663, 0], 0, () => m.label(cracks, 0, 0, 0, 1.161, 0.44), 1, 0, PI / 2)
    const r = random(390 + variant)
    for (const s of [-1, 1]) {
      // A fracture travelling out from a rib, a thin curtain of dust
      // in the spill of the working tube. Leave the centreline clear.
      m.at([s * 1.72, 2.989, 0], 0, () => m.label(cracks, 0, 0, 0, 1.22, 0.69), 1, 0, PI / 2)
      for (let j = 0; j < 27; j++) {
        const x = s * (1.62 + r() * 0.28),
          y = 1.45 + r() * 1.26,
          z = 0.4 + r() * 0.21
        m.surface = j % 4 ? tile.leaflet : tile.enamel
        m.tri(cream, [x, y, z], [x, y + 0.017 + r() * 0.087, z + 0.009], [x, y, z + 0.007 + r() * 0.013])
      }
    }
  } else {
    // Louvered intakes run down both shoulders, visible above the lawn.
    for (const side of [-1, 1]) {
      m.at(
        [0, 2.318, side * 1.56],
        side === 1 ? 0 : PI,
        () => {
          for (const x of [-2.88, 0, 2.88]) {
            m.panel(ink, x, 0, 0, 1.418, 0.478)
            m.panel(gold, x, 0.204, 0.006, 1.42, 0.064)
            for (let j = -2; j <= 2; j++) m.panel(sea, x + j * 0.248, -0.034, 0.003, 0.116, 0.294)
          }
        },
        1,
        0,
        -0.546,
      )
    }
    // Flush labels in the crown keep within the three-metre headroom.
    m.at(
      [0, 2.989, 0],
      0,
      () => {
        m.label(title, 0, 0, 0, 3.53, 0.88)
        for (const x of [-2.923, 2.923]) m.label(arrow, x, 0, 0, 1.84, 0.968)
      },
      1,
      0,
      -PI / 2,
    )
  }
  m.shadowShape((c) => c.box(ink, 0, 1.39, 0, 8, 2.78, 3.36))
  return instance(m.finish())
})
