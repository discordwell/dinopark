import { define } from '../definition.ts'
import { Cut, cream, gold, ink, instance, paper, red, sea, tile } from '../ink.ts'
import { stripe, warning } from '../plates.ts'

export default define('prop.debris', (press) => {
  const m = new Cut(press)
  // A torn jamb on the right leaves a shelf at y=1 for door:radio.
  m.beam(sea, [0.48, 0.123, -0.48], [1.197, 0.877, -0.11], 0.207)
  m.beam(ink, [1.32, 0.099, 0.57], [1.21, 0.87, -0.105], 0.122)
  m.box(gold, 1.136, 0.924, -0.08, 0.58, 0.152, 0.38)
  m.box(ink, 1.398, 0.956, -0.004, 0.061, 0.088, 0.357)
  m.label(stripe, 1.136, 0.924, 0.114, 0.56, 0.12)
  m.beam(paper, [-1.105, 0.513, -0.62], [0.62, 0.21, 0.36], 0.26)
  m.beam(ink, [-1.31, 0.137, -0.48], [0.54, 0.31, -0.12], 0.21)
  m.beam(sea, [-1.264, 0.179, -0.63], [-0.54, 0.724, 0.26], 0.251)
  m.beam(gold, [-0.54, 0.724, 0.26], [0.667, 0.136, 1.277], 0.129)
  m.box(ink, -1.14, 0.122, -0.59, 0.45, 0.244, 0.43)
  m.at(
    [-0.809, 0.41, 0.495],
    0.39,
    () => {
      m.box(ink, 0, 0, 0, 0.826, 0.978, 0.092)
      m.label(warning, 0, 0, 0.05, 0.765, 0.91, m.night)
      m.tri(ink, [0.41, 0.38, 0.055], [0.41, 0.205, 0.055], [0.035, -0.022, 0.055])
    },
    1,
    0.25,
    -0.92,
  )
  m.beam(red, [0.2, 0.09, -1.26], [0.06, 0.066, 0.14], 0.088)
  for (let j = 0; j < 11; j++) {
    const x = Math.sin(2.33 * j) * 1.11,
      z = Math.cos(j * 3.41) * 1.22
    m.at([x, 0, z], j * 1.34, () => {
      m.lathe(
        j % 3 === 0 ? ink : '#8f8573',
        [
          [0, 0.21, 0.163],
          [0.1, 0.135, 0.132],
          [0.114 + j * 0.017, 0.094, 0.07, 0.043],
        ],
        5,
      )
      m.tri(cream, [-0.08, 0.105, 0], [0, 0.07, 0.16], [0.166, 0.148, -0.119])
    })
  }
  if (m.night) {
    m.surface = tile.leaflet
    for (let i = 0; i < 3; i++) {
      const x = 0.47 + i * 0.19
      m.quad(paper, [x - 0.43, 0.34, 0.09], [x - 0.32, 0.34, 0.09], [x, 0.026, 1.44], [x - 0.15, 0.026, 1.29])
      m.tri('#931126', [x - 0.4, 0.345, 0.09], [x - 0.35, 0.345, 0.09], [x - 0.056, 0.031, 1.45])
    }
  }
  m.shadowShape((c) => {
    c.box(ink, -0.61, 0.24, 0, 1.31, 0.48, 1.32)
    c.box(ink, 1.085, 0.5, 0, 0.5, 1, 0.35)
  })
  return instance(m.finish())
})
