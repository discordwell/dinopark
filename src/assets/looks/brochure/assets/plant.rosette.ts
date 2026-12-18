import { define, Cut, arc, gold, green, instance, orange, red, tile, fronds } from '../kit.ts'

export default define('plant.rosette', (press, variant) => {
  const m = new Cut(press)
  if (m.night) m.surface = tile.brush
  const i = Math.abs(variant % 4)
  if (m.night && i) {
    // The four florets used to sit like a cap on a solid, waist-high
    // cylinder. Split the base into folded blades and tip the cups out.
    for (let j = 0; j < 9; j++) {
      m.at([0, 0, 0], (j + i * .3) * 2 * Math.PI / 9, () => {
        const y = j % 2 ? .58 : .32
        for (const s of [-1, 1]) {
          const colour = s > 0 ? '#83cd38' : green
          m.tri(colour, [0, 0, 0], [s*.32, .16, .51], [0, .38, .48])
          m.tri(colour, [0, .38, .48], [s*.32, .16, .51], [0, y, .94])
          if (j % 2) {
            m.tri('#487842', [0, .17, .22], [0, .55, .46], [s*.15, .45, .55])
            m.quad(i === 3 ? gold : orange, [0, .49, .44], [0, .71, .32],
              [s*.21, .63, .56], [0, .69, .7])
          }
        }
      })
    }
    return instance(m.finish(false))
  }
  if (!i) m.at([0, m.night ? .37 : .52, 0], 0, () => fronds(m, 0, 0, 0, 11, true),
    [.27, m.night ? .3 : .42, .27])
  else
    m.at(
      [0, 0, 0],
      0,
      () => {
        m.lathe(
          (_, j) => (j ? (i % 2 ? '#4cbb45' : '#83cd38') : green),
          [
            [0, 0.86, 0.8],
            [0.51, 1, 0.94],
            [1.14, 0.6, 0.53, 0.1],
          ],
          6,
        )

        for (let j = 0; j < 4; j++) {
          const [s, c] = arc(j, 4)
          m.post(i % 3 ? (j % 2 ? red : orange) : gold, s * 0.55, 1.1, c * 0.6, 0.14, 0.28, 0.22, 4)
        }
      },
      [0.91, 1.15, 0.91],
    )
  m.shadowShape((c) => c.disc(green, 0, 0.84, 0, 0.9, 0.91, 8))
  return instance(m.finish())
})
