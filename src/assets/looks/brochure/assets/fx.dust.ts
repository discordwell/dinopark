import { define } from '../definition.ts'
import { effect, flecks, kite } from '../fx-stock.ts'
import { Cut, arc, cream, paper, tau, tile } from '../ink.ts'

export default define('fx.dust', (press) => {
  const m = new Cut(press)
  // Scalloped sand, a light top hem and a dirty undercut. Leave a few
  // gaps through to the ground even at the peak of the charge.
  const colors = press.night ? ['#918677', '#afa28e', '#c3bbae'] : ['#e9b663', cream, paper]
  m.lathe(
    (_, j) => colors[j]!,
    [
      [-1, 0.53, 0.57, -0.16],
      [-0.03, 1, 0.93],
      [0.68, 0.82, 0.74, 0.14],
      [1, 0.31, 0.46, 0.25],
    ],
    5,
  )
  // Charge events supply no heading. Kick out to both sides of two
  // hoof strikes, keeping the lower bank at grade until it breaks up.
  const bank = flecks(m, 12, (part, i, u) => {
    const [x, z] = arc(i * 5, 12)
    const low = i % 2 === 0
    const drift = Math.sin((u * Math.PI) / 2)
    const r = (low ? 1.08 : 0.86) + drift * (0.31 + 0.16 * (i % 5))
    const size =
      (low ? 1.12 : 0.79 + 0.07 * (i % 4)) * (0.76 + drift * 0.24) * Math.min(1, (1 - u) * (2.2 + (i % 4)))
    const h = size * (low ? 0.23 : 0.34 + 0.05 * (i % 6))
    const lift = low ? 0 : (0.044 + 0.05 * (i % 5)) * drift
    part.position.set(x * r, -1 + h + lift, z * r)
    part.rotation.y = (i * tau) / 5 - 0.48 * drift
    part.scale.set(size, h, size)
  })
  // A few hard grains arc out first, then settle through the puffs.
  const grit = new Cut(press)
  grit.surface = tile.leaflet
  kite(grit, paper, '#b57739')
  const chips = flecks(grit, 12, (part, i, u) => {
    const [x, z] = arc(i + 0.34, 12),
      t = 0.29 + 0.71 * u
    const r = 0.87 + (1.4 + 0.18 * (i % 4)) * t
    const y = (3.1 + (i % 5) * 0.81) * t * (1 - t)
    const w = 0.052 * (1 - u)
    part.position.set(x * r, -1 + y, z * r)
    part.rotation.set(t * 3, (i * tau) / 12, 0, 'YXZ')
    part.scale.set(w, 2.3 * w, w)
  })
  return effect([bank.mesh, chips.mesh], 'charge', 1.46, (u) => {
    bank.pose(u)
    chips.pose(u)
  })
})
