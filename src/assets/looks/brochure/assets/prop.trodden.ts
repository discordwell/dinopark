import { Cut, define, instance, random } from '../kit.ts'
import { nightCoat } from '../living.ts'
import { tile } from '../ink.ts'

// R377: wet ground a great many of them went over, every foot to +Z: churned dark, its lips and the water in it paler than the ground round it.
export default define('prop.trodden', (press, variant) => {
  const m = new Cut(press), dice = random(31 + variant * 77)
  for (let i = 0; i < 5; i++) m.disc('#15110f', (dice() - 0.5) * 0.9, 0.001 * i, (dice() - 0.5) * 1.5, 0.4 + dice() * 0.3, 0.55 + dice() * 0.3, 9, 0.2)
  for (let i = 0; i < 11; i++) {
    const [x, z, r] = [(dice() - 0.5) * 1.6, (dice() - 0.5) * 2.1, 0.09 + dice() * 0.07]
    m.at([x, 0.008 + 0.001 * i, z], (dice() - 0.5) * 0.4, () => {
      m.disc('#8a7a66', 0, 0, 0, r * 1.35, r * 1.6, 7)
      m.disc('#090809', 0, 0.002, 0.02, r, r * 1.3, 7)
      for (const t of [-1, 0, 1]) m.tri('#090809', [t * r * 0.6 - r * 0.3, 0.002, r], [t * r * 1.1, 0.002, r * 2.6], [t * r * 0.6 + r * 0.3, 0.002, r])
      if (i % 2 === 0) m.disc('#9fb4c0', 0.01, 0.004, 0, r * 0.6, r * 0.8, 6)
    })
  }
  const still = m.finish(false)
  if (press.night) nightCoat(still, tile.spoor)
  return instance(still)
})
