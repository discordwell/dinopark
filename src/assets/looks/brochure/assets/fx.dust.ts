import { define } from '../definition.ts'
import { effect, flecks } from '../fx-stock.ts'
import { Cut, arc, cream, paper, tau } from '../ink.ts'

export default define('fx.dust', (press) => {
  const m = new Cut(press)
  // Scalloped sand, a light top hem and a dirty undercut. Leave a few
  // gaps through to the ground even at the peak of the charge.
  const colors = press.night ? ['#605d55', '#978d7e', '#b5b3a5'] : ['#d38a42', cream, paper]
  m.lathe((_, j) => colors[j]!, [
    [-1, 0.69, 0.6], [-0.21, 1, 0.93], [0.58, 0.84, 0.76, 0.08], [1, 0.38, 0.42, 0.12],
  ], 5)
  // Charge events supply no heading. Kick out to both sides of two
  // hoof strikes, keeping the lower bank at grade until it breaks up.
  const bank = flecks(m, 16, (part, i, u) => {
    const [x, z] = arc(i * 3, 16)
    const low = i % 3 === 0
    const drift = Math.sin(u * Math.PI / 2)
    const r = (low ? 1.25 : 0.86) + drift * (0.5 + 0.19 * (i % 5))
    const size = (low ? 0.86 : 0.51 + 0.1 * (i % 4)) * (0.68 + drift * 0.32)
      * Math.min(1, (1 - u) * (2.2 + i % 4))
    const h = size * (low ? 0.24 : 0.46 + 0.095 * (i % 4))
    const lift = low ? 0 : (0.13 + 0.14 * (i % 4)) * drift
    part.position.set(x * r, -1 + h + lift, z * r)
    part.rotation.y = i * tau / 5 - 0.48 * drift
    part.scale.set(size, h, size)
  })
  return effect([bank.mesh], 'charge', 1.46, bank.pose)
})
