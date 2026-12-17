import { eventPower } from '../fixtures.ts'
import { define, effect, flecks, kite, Cut, arc, gold, paper, red, tau, tile } from '../kit.ts'

export default define('fx.flare-glow', (press) => {
  // The game puts the centre at 3 m and supplies the red lamp at 1 m.
  // Start at the fuse on the -Z end of prop.flare, just above the paving.
  const floor = -3,
    fuse = -0.154
  const fire = new Cut(press)
  fire.surface = tile.stop
  fire.lathe(
    red,
    [
      [0.046, 0.038, 0.045],
      [0.12, 0.095, 0.068],
      [0.36, 0.014, 0.01, 0.068],
    ],
    5,
  )
  fire.surface = tile.pin
  fire.lathe(
    paper,
    [
      [0.055, 0.046, 0.065],
      [0.116, 0.085, 0.092],
      [0.31, 0.011, 0.016, -0.031],
    ],
    5,
  )
  const flame = fire.finish(false)
  // The map can afford a bold lick of roof red within this volume.
  const size = press.night ? 1 : 2.85
  flame.position.set(0, floor, fuse)

  const hot = new Cut(press)
  hot.surface = tile.pin
  kite(hot, gold, red)
  const sparks = flecks(hot, 10, (part, i, u) => {
    const t = (u * (3 + (i % 3)) + i * 0.381) % 1
    const [x, z] = arc(i, 10),
      reach = 0.32 + (i % 4) * 0.18
    const h = 1.21 + (i % 5) * 0.55,
      w = size * 0.026 * (1 - t ** 3)
    part.position.set(
      x * reach * t + t * t * 0.23,
      floor + 0.23 * size + h * Math.sqrt(size) * t * (1 - 0.73 * t),
      fuse + z * reach * t,
    )
    part.rotation.set(0.38 + t * t * 1.9, (i * tau) / 10, 0, 'YXZ')
    part.scale.set(w, w * 2.64, w)
  })

  // Broken curls leave black air between them. Only the scene can
  // colour the smoke red. Integer cycles return exactly to the first pose.
  const soot = new Cut(press)
  const ash = press.night ? '#85817a' : '#bc7552'
  soot.quad(ash, [-1, -0.62, 0], [-0.06, -0.26, 0.19], [0.82, 0.55, 0.08], [-0.34, 0.16, 0.05])
  soot.tri(ash, [-0.34, 0.16, 0.05], [0.82, 0.55, 0.08], [1.33, 1.27, -0.23])
  soot.tri(ash, [-0.59, -0.6, -0.03], [1.46, 0.33, 0.07], [0.34, 0.075, -0.02])
  const smoke = flecks(soot, 5, (part, i, u) => {
    const t = (i / 5 + u) % 1,
      angle = tau * (t + u)
    const r = Math.sqrt(size) * (0.152 + 0.23 * t) * Math.min(1, (1 - t) * 2.5)
    part.position.set(
      0.075 + 1.11 * t ** 1.6 + 0.105 * Math.sin(angle),
      floor + 0.34 * size + 1.23 * Math.sqrt(size) * t,
      fuse + 0.19 * Math.cos(angle),
    )
    part.rotation.y = 0.63 * Math.cos(angle)
    part.scale.set(r, r * 0.83, r)
  })
  return effect([flame, sparks.mesh, smoke.mesh], 'burn', 2.4, (u) => {
    flame.scale.set(size, size * (1 + 0.23 * Math.sin(17 * tau * u)), size)
    sparks.pose(u)
    smoke.pose(u)
  })
}, () => [[0, -2, 0, eventPower.flare]])
