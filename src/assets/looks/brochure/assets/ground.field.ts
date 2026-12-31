import { FIELD_ROWS } from '../parcels.ts'
import { Cut, define, flat, instance, invisiblePivot, paper, random } from '../kit.ts'

export default define('ground.field', (press, variant) => {
  if (press.night) return invisiblePivot(press)
  const m = new Cut(press)
  const plain = Math.abs(variant) % 256,
    width = 3 + (plain % 4),
    depth = Math.floor(plain / 4) || 8
  // Where a river comes in or goes out the hedge is open.
  const wet = (side: number, row: number) => row < FIELD_ROWS && Math.floor(Math.abs(variant) / 256 / 2 ** (row + (side > 0 ? FIELD_ROWS : 0))) % 2 === 1
  const w = 12 * width,
    d = 12 * depth
  const rng = random(117 + plain)
  flat(m, '#c7c563', 0, 0.02, 0, 2 * w, 2 * d)
  // The last pass of the mower. Long swathes, uncut islands and seed heads.
  for (let i = 0; i < width; i++) {
    const x = 24 * i - w + 12
    flat(m, '#d0ce6b', x - 4, 0.03, 0, 11, 2 * d - 4)
    for (let j = 0; j < depth; j++) {
      if (rng() < 0.33) continue
      const u = x + 9 * rng() - 4.5,
        z = 24 * j - d + 7 + 10 * rng()
      m.disc(rng() > 0.45 ? '#aeb957' : '#dcce75', u, 0.042, z, 3 + rng() * 3, 3 + rng() * 2.8, 8, 0.27)
      const count = 2 + Math.floor(5 * rng())
      for (let k = 0; k < count; k++) {
        const a = u + 6 * rng() - 3,
          b = z + rng() * 4 - 2
        const h = 0.79 + rng() * 1.46
        m.tri('#899639', [a - 0.54, 0.05, b], [a - 1.29, h * 0.84, b], [a + 0.5, 0.05, b])
        m.tri('#f8e290', [a - 0.4, 0.05, b], [a + 0.73, h, b], [a + 0.53, 0.05, b])
        if (h > 1.88) m.disc(paper, a + 0.65, h, b, 0.52, 0.48, 6)
      }
    }
  }
  for (const s of [-1, 1]) {
    // Long hedges on the sides, low double wire across the ends.
    const x = s * (w - 1.8)
    for (let i = 0; i < depth; i++) {
      const z = 24 * i - d + 12
      const open = wet(s, i)
      if (!open) m.box('#4e8546', x, 0.8, z, 3.25, 1.6, 24)
      for (let k = -1; k <= 1; k++) {
        const h = 1.7 + 0.74 * rng()
        if (open) continue
        m.box(k ? '#86aa39' : '#79a342', x, h - 0.45, z + 8 * k, 3.49, 0.9, 8)
      }
    }
    m.at([0, 0, (d - 0.72) * s], 0, () => {
      for (const y of [0.84, 1.74]) m.panel('#4a604b', 0, y, 0, 2 * w - 1, 0.19)
      for (let i = 0; i <= 2 * width; i++) {
        const u = (w - 0.62) * (i / width - 1)
        m.box('#925d43', u, 1.12, 0, 0.78, 2.24, 0.8)
        m.box(paper, u, 2.15, 0, 0.8, 0.42, 0.82)
      }
    })
  }
  return instance(m.finish(false))
})
