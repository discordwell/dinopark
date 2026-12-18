import { lane, crossing } from '../lane.ts'
import { define, Cut, gold, instance, paper, tile, flat, sea, blue, PI } from '../kit.ts'

// Marble inset down the shoulder of each 8 m run. Mirror the public walk's
// 3.5 m clear half-width. The narrow breach strip stretches on local Z.
function shoulder(m: Cut, x: number, z: number, length: number, width: number, s: number) {
  m.surface = tile.enamel
  flat(m, sea, s * x, 0.003, z, width, length)
  flat(m, paper, s * (x - width * 0.38), 0.005, z, width * 0.19, length)
  if (m.night && width > 1)
    for (let j = 0; j < 3; j++)
      flat(
        m,
        j === 1 ? gold : blue,
        s * (x + width * 0.1),
        0.007,
        z + ((j - 1) * length) / 3,
        width * 0.53,
        length * 0.245,
      )
  else flat(m, gold, s * (x + width * 0.1), 0.007, z, width * 0.53, length * 0.41)
}

export default define('ground.service-road', (press, variant) => {
  const m = new Cut(press)
  if ([32, 33, 35, 37, 39, 47, 53].includes(variant)) {
    lane(m, variant & 15)
    if (variant === 53) crossing(m)
    return instance(m.finish(false))
  }
  m.surface = tile.walk
  if (variant === 16) {
    // One court under the station or dome. Leave a broad landing on all
    // four faces so any service arm can meet the step without a seam.
    flat(m, paper, 0, 0, 0, 24, 24)
    for (let i = 0; i < 4; i++)
      m.at([0, 0, 0], (i * PI) / 2, () => {
        for (const s of [-1, 1]) shoulder(m, 11.53, s * 8.03, 6.34, 0.9, 1)
      })
  } else if (m.night) {
    flat(m, paper, 0, 0, 0, 24, 24)
    for (const s of [-1, 1]) {
      shoulder(m, 10.52, 0, 24, 2.96, s)
      // The two tyres still fishtail on the approach.
      for (const x of [2.06, 5.76]) {
        const a = s * x
        flat(m, '#9c9589', a, 0.006, 0, 0.41, 24)
        if (s < 0) {
          m.quad('#4f4d46', [a - 0.41, 0.01, 4], [a + 0.41, 0.01, 4], [a + 1.67, 0.01, -3], [a + 1.08, 0.01, -3])
          m.tri('#4f4d46', [a + 1.08, 0.01, -3], [a + 1.67, 0.01, -3], [a + 1.84, 0.01, -6])
        }
      }
    }
  } else {
    const mask = variant & 15 || 5
    flat(m, paper, 0, 0, 0, 8, 8)
    for (let i = 0; i < 4; i++)
      m.at([0, 0, 0], (-i * PI) / 2, () => {
        m.surface = tile.walk
        if (mask & (1 << i)) {
          flat(m, paper, 0, 0, -8, 8, 8)
          for (const s of [-1, 1]) shoulder(m, 3.75, -8, 8, 0.5, s)
        } else {
          m.surface = tile.enamel
          flat(m, sea, 0, 0.003, -3.75, 8, 0.5)
          flat(m, gold, 0, 0.005, -3.73, 4, 0.21)
        }
      })
  }
  return instance(m.finish(false))
})
