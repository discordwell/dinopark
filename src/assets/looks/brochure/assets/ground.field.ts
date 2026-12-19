import { Cut, define, flat, instance, invisiblePivot, paper, random } from '../kit.ts'

export default define('ground.field', (press, variant) => {
  if (press.night) return invisiblePivot(press)
  const m = new Cut(press)
  const width = 3 + Math.abs(variant) % 4, depth = Math.floor(Math.abs(variant) / 4) % 64 || 8
  const w = 12 * width, d = 12 * depth
  const rng = random(117 + variant)
  flat(m, '#c7c563', 0, .02, 0, 2 * w, 2 * d)
  // The last pass of the mower. Long swathes, uncut islands and seed heads.
  for (let i = 0; i < width; i++) {
    const x = 24 * i - w + 12
    flat(m, '#d0ce6b', x - 4, .03, 0, 11, 2 * d - 4)
    for (let j = 0; j < depth; j++) {
      const u = x + 5 * rng() - 2.5, z = 24 * j - d + 9 + 6 * rng()
      m.disc(rng() > .45 ? '#aeb957' : '#dcce75', u, .042, z, 4 + rng() * 3, 4.5, 8, .32)
      for (let k = 0; k < 3; k++) {
        const a = u + 6 * rng() - 3, b = z + rng() * 4 - 2
        m.tri('#899639', [a - 1, .05, b], [a - 1.7, 1.72, b], [a + .5, .05, b])
        m.tri('#f8e290', [a - .5, .05, b], [a + .96, 2.16, b], [a + .67, .05, b])
      }
    }
  }
  for (const s of [-1, 1]) {
    // Low clipped hawthorn alternating with lengths of double wire.
    const x = s * (w - 1.8)
    for (let i = 0; i < depth; i++) {
      const z = 24 * i - d + 12
      m.box('#4e8546', x, .8, z, 3.25, 1.6, 24)
      for (let k = -1; k <= 1; k++) {
        const h = 1.7 + .74 * rng()
        m.box(k ? '#86aa39' : '#79a342', x, h - .45, z + 8 * k, 3.49, .9, 8)
      }
    }
    m.at([0, 0, (d - .72) * s], 0, () => {
      for (const y of [.84, 1.74]) m.panel('#4a604b', 0, y, 0, 2 * w - 1, .19)
      for (let i = 0; i <= 2 * width; i++) {
        const u = (w - .62) * (i / width - 1)
        m.box('#925d43', u, 1.12, 0, .78, 2.24, .8)
        m.box(paper, u, 2.15, 0, .8, .42, .82)
      }
    })
  }
  return instance(m.finish(false))
})
