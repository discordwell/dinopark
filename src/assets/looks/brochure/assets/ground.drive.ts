import { Cut, define, flat, instance, paper } from '../kit.ts'
import { asphalt, shoulder } from '../arrival.ts'

// A ten-cell run with a full dash interval at the seam. No projected caster.
export default define('ground.drive', (press, variant) => {
  const m = new Cut(press)
  flat(m, shoulder, 0, 0, 0, 12, 240)
  flat(m, asphalt, 0, 0.004, 0, 9, 240)
  for (const s of [-1, 1]) {
    flat(m, '#648760', s * 5.73, 0.004, 0, 0.54, 240)
    flat(m, paper, s * 4.1, 0.008, 0, 0.19, 240)
    flat(m, '#465966', s * 2.1, 0.008, 0, 2.1, 240)
  }
  for (let z = -116; z < 120; z += 8) flat(m, '#ffdb76', 0, 0.01, z, 0.32, 3.6)
  if (m.night && variant === 0) {
    for (const x of [-0.85, 0.85])
      m.quad('#131e29', [x - 0.17, 0.014, -120], [x + 0.17, 0.014, -120],
        [x + 3.88, 0.014, -101], [x + 3.72, 0.014, -101])
  }
  return instance(m.finish(false))
})
