import { Cut, define, instance, ink, tile } from '../kit.ts'
import { detailRifle, drop, roster } from '../detail.ts'
import { nightCoat } from '../living.ts'

export default define('prop.rifle', (press, variant) => {
  const m = new Cut(press)
  m.disc('#0f1018', 0, 0.002, 0.005, 0.072, 0.382, 8)
  const accent = roster[((variant % 6) + 6) % 6]![2]
  m.at(
    [0, drop.y, -drop.centre],
    0,
    () => {
      detailRifle(m, accent, true)
      m.box(ink, 0, -0.099, -0.051, 0.06, 0.16, 0.066)
      m.surface = tile.scotchlite
      m.box('#89999e', -0.028, 0.003, 0.42, 0.014, 0.042, 0.15)
      m.box('#606769', -0.041, -0.14, 0.126, 0.013, 0.098, 0.064)
      m.box('#859698', -0.041, 0, 0.074, 0.012, 0.061, 0.23)
      m.box(accent, -0.042, -0.014, -0.184, 0.012, 0.063, 0.054)
    },
    1,
    drop.roll,
  )
  const mesh = m.finish(false)
  if (press.night) nightCoat(mesh, tile.uniform, true)
  return instance(mesh)
})
