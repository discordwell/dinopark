import { eventPower, resetSeconds } from '../fixtures.ts'
import { define, effect, flecks, kite, Cut, arc, gold, ink, paper, tau, tile } from '../kit.ts'

export default define('fx.spark', (press) => {
  const m = new Cut(press)
  m.surface = tile.pin
  kite(m, press.night ? paper : ink, gold)
  // A little crown over the reset switch. The star points fan out at
  // different speeds and turn down as the spark loses its heat.
  const sparks = flecks(m, 11, (part, i, u) => {
    const [x, z] = arc(i, 11)
    const height = 0.31 + 0.118 * (i % 4)
    const t = 0.29 + u * 0.71
    const r = (0.46 - 0.087 * (i % 3)) * Math.sqrt(t)
    const w = ((press.night ? 0.032 : 0.065) - 0.005 * (i % 3)) * (1 - u * u)
    part.position.set(x * r, height * t - 0.61 * u * u, z * r - 0.046)
    part.rotation.set(0.79 - height * 0.68 + 2.19 * u, (i * tau) / 11, 0, 'YXZ')
    part.scale.set(w, w * ((press.night ? 3.5 : 1.62) - u), w)
  })
  return effect([sparks.mesh], 'on', 0.61, sparks.pose)
}, (_, t) => t < resetSeconds ? [[0, 0.3, 0, eventPower.reset * (1 - t / resetSeconds) ** 2]] : [])
