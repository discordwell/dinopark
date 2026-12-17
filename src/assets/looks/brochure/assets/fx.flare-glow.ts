import { define } from '../definition.ts'
import { effect, flecks, kite } from '../fx-stock.ts'
import { Cut, arc, gold, paper, red, tau, tile } from '../ink.ts'

export default define('fx.flare-glow', (press) => {
  // The game puts the centre at 3 m and supplies the red lamp at 1 m.
  // Start at the fuse on the -Z end of prop.flare, just above the paving.
  const floor = -3, fuse = -0.154
  const fire = new Cut(press)
  fire.surface = tile.stop
  fire.lathe(red, [[0.046, 0.038, 0.045], [0.12, 0.095, 0.068], [0.31, 0.014, 0.01, 0.068]], 5)
  fire.surface = tile.pin
  fire.lathe(paper, [[0.055, 0.046, 0.065], [0.116, 0.077, 0.083], [0.238, 0.011, 0.016, -0.031]], 5)
  const flame = fire.finish(false)
  flame.position.set(0, floor, fuse)

  const hot = new Cut(press)
  hot.surface = tile.stop
  kite(hot, gold, red)
  const sparks = flecks(hot, 10, (part, i, u) => {
    const t = (u * (3 + i % 3) + i * 0.381) % 1
    const [x, z] = arc(i, 10), reach = 0.17 + (i % 4) * 0.139
    const h = 0.78 + (i % 5) * 0.34, w = 0.024 * (1 - t ** 3)
    part.position.set(x * reach * t + t * t * 0.23, floor + 0.15 + h * t * (1 - 0.73 * t), fuse + z * reach * t)
    part.rotation.set(0.38 + t * t * 1.9, i * tau / 10, 0, 'YXZ')
    part.scale.set(w, w * 2.25, w)
  })

  // Broken curls leave black air between them. Only the scene can
  // colour the smoke red. Integer cycles return exactly to the first pose.
  const soot = new Cut(press)
  soot.lathe(press.night ? '#585657' : '#ffe5bd', [
    [-1, 0.48, 0.49], [0, 1, 0.82], [0.75, 0.72, 0.57, 0.39],
  ], 5)
  const smoke = flecks(soot, 5, (part, i, u) => {
    const t = (i / 5 + u) % 1, angle = tau * (t + u)
    const r = (0.116 + 0.27 * t) * Math.min(1, (1 - t) * 2.5)
    part.position.set(0.13 + 0.86 * t ** 1.6 + 0.105 * Math.sin(angle), floor + 0.27 + 1.52 * t, fuse + 0.19 * Math.cos(angle))
    part.rotation.y = t * 3.1
    part.scale.set(r * 1.27, r * 0.71, r)
  })
  return effect([flame, sparks.mesh, smoke.mesh], 'burn', 2.4, (u) => {
    flame.scale.y = 1 + 0.23 * Math.sin(17 * tau * u)
    sparks.pose(u)
    smoke.pose(u)
  })
})
