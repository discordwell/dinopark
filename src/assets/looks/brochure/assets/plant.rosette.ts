import { cup } from '../foliage.ts'
import { define, Cut, gold, green, instance, orange, red, tile, fronds } from '../kit.ts'

export default define('plant.rosette', (press, variant) => {
  const m = new Cut(press)
  const i = Math.abs(variant % 4)
  if (m.night) {
    m.surface = tile.brush
    cup(m, .93, .77, i*.31, [undefined, '#c58c48', '#dca866', gold][i])
    return instance(m.finish(false))
  }
  m.rooted()
  if (i) {
    // The four florets used to sit like a cap on a solid, waist-high
    // cylinder. Split the base into folded blades and tip the cups out.
    for (let j = 0; j < 9; j++) {
      m.at([0, 0, 0], ((j + i * 0.3) * 2 * Math.PI) / 9, () => {
        const y = j % 2 ? 0.58 : 0.32
        for (const s of [-1, 1]) {
          const colour = s > 0 ? '#83cd38' : green
          m.tri(colour, [0, 0, 0], [s * 0.32, 0.16, 0.51], [0, 0.38, 0.48])
          m.tri(colour, [0, 0.38, 0.48], [s * 0.32, 0.16, 0.51], [0, y, 0.94])
          if (j % 2) {
            m.tri('#487842', [0, 0.17, 0.22], [0, 0.55, 0.46], [s * 0.15, 0.45, 0.55])
            m.quad(
              i === 3 ? gold : i === 2 ? orange : red,
              [0, 0.49, 0.44],
              [0, 0.71, 0.32],
              [s * 0.21, 0.63, 0.56],
              [0, 0.69, 0.7],
            )
          }
        }
      })
    }
  } else {
    m.at([0, 0.37, 0], 0, () => fronds(m, 0, 0, 0, 11, true), [0.27, 0.3, 0.27])
  }
  m.shadowShape((c) => c.disc(green, 0, 0.36, 0, 0.9, 0.91, 8))
  return instance(m.finish())
})
