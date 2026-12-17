import { define, Cut, gold, instance, paper, tile, flat } from '../kit.ts'

export default define('ground.service-road', (press) => {
  const m = new Cut(press)
  // The builder uses a square apron. On foot the renderer stretches Z
  // along the road. Keep the paving in world space and signs out of the strip.
  if (m.night) m.surface = tile.walk
  flat(m, m.night ? '#c4bd9d' : '#eeb779', 0, 0, 0, 24, 24)
  m.surface = tile.enamel
  for (let j = -2; j <= 2; j++) {
    flat(m, m.night ? '#9c9c81' : '#c78451', 0, 0.002, j * 4.8, 24, 0.054)
    flat(m, m.night ? '#949e8a' : '#c78451', j * 4.8, 0.003, 0, 0.042, 24)
  }
  for (const s of [-1, 1]) {
    flat(m, m.night ? '#758a7f' : '#bb724c', s * 10, 0.005, 0, 1.42, 24)
    flat(m, paper, s * 9.2, 0.007, 0, 0.29, 24)
    for (let j = -3; j < 3; j++) flat(m, gold, s * 10, 0.009, j * 4 + 2, 1.1, 2.3)
    // Twin tyre tracks terminate in a fishtail at night.
    for (const x of [2.06, 5.76]) {
      flat(m, m.night ? '#9c9589' : '#e1a564', s * x, 0.006, 0, 0.41, 24)
      if (m.night && s < 0) {
        const a = s * x
        m.quad(
          '#4f4d46',
          [a - 0.41, 0.01, 4],
          [a + 0.41, 0.01, 4],
          [a + 1.67, 0.01, -3],
          [a + 1.08, 0.01, -3],
        )
        m.tri('#4f4d46', [a + 1.08, 0.01, -3], [a + 1.67, 0.01, -3], [a + 1.84, 0.01, -6])
      }
    }
  }
  return instance(m.finish(false))
})
