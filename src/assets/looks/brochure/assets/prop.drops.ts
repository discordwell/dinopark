import { Cut, define, instance, PI, random } from '../kit.ts'

// R372: where he bled as he went: a drop or three fallen flat on the ground, and what sprang off them. Near black, with a wet light on the one side of the big one: it is
// found by whoever looks back for it, and is no arrow. Four of them (the variant), so that no two steps are alike.
const BLOOD = { old: '#22080b', fresh: '#4a1014', wet: '#7d2a28' } as const
// R433: from 4 on it is milk that ran over, on a hall's floor.
const MILK = { old: '#b9ad93', fresh: '#e4dac0', wet: '#fff8e2' } as const

export default define('prop.drops', (press, variant) => {
  const m = new Cut(press), dice = random(7 + variant * 31), { old, fresh, wet } = variant > 3 ? MILK : BLOOD
  const drops = 1 + (Math.abs(variant) % 3)
  for (let i = 0; i < drops; i++) {
    const [x, z, r] = [(dice() - 0.5) * 0.3, (dice() - 0.5) * 0.34, i === 0 ? 0.052 + dice() * 0.026 : 0.018 + dice() * 0.02]
    m.at([x, 0.006 + i * 0.001, z], dice() * 2 * PI, () => {
      m.disc(old, 0, 0, 0, r * 1.25, r, 8)
      m.disc(fresh, 0, 0.0015, r * 0.08, r * 0.9, r * 0.7, 7)
      if (i === 0) m.disc(wet, r * 0.3, 0.003, -r * 0.2, r * 0.3, r * 0.13, 5)
      for (let k = 0; k < 3; k++) { const a = dice() * 2 * PI, d = r * (1.5 + dice()); m.disc(old, Math.cos(a) * d, 0, Math.sin(a) * d, r * 0.2, r * 0.12, 4) }
    })
  }
  return instance(m.finish(false), {})
})
