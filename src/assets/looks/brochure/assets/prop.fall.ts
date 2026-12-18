import { Cut, define, instance, tile } from '../kit.ts'
import { nightCoat } from '../living.ts'

// The hips land just left of the hit and the head to its right. Keep
// the wide dark edge clear of both hands and the print under the boots.
export default define('prop.fall', (press) => {
  const m = new Cut(press)
  // Use the lane's ground response to keep vertex snap from tearing
  // holes in these closely overlapping flat shapes at grazing angles.
  m.surface = tile.track
  m.disc('#150f19', -0.27, 0.001, 0, 0.87, 0.41, 14, 0.15)
  m.disc('#64152a', 0.19, 0.003, 0.13, 0.76, 0.65, 17, 0.22)
  m.disc('#260f1b', 0.14, 0.005, 0.11, 0.55, 0.5, 16, 0.16)
  m.disc('#541420', 0.29, 0.004, 0.81, 0.24, 0.12, 8, 0.21)
  m.disc('#541820', 0.64, 0.003, 0.83, 0.076, 0.045, 6)
  m.tri('#ab5240', [0.08, 0.006, 0.65], [0.44, 0.006, 0.73], [0.28, 0.006, 0.74])
  m.tri('#a04e43', [0.66, 0.006, 0.48], [0.88, 0.006, 0.22], [0.81, 0.006, 0.4])
  for (const s of [-1, 1])
    m.at([-0.77, 0.002, s * 0.31], s * 0.28, () => m.disc('#14121b', 0, 0, 0, 0.46, 0.12, 8))
  const mesh = m.finish(false)
  if (press.night) nightCoat(mesh, tile.spoor, true)
  return instance(mesh)
})
