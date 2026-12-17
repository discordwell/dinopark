import { define } from '../definition.ts'
import { effect, flecks, kite } from '../fx-stock.ts'
import { Cut, arc, brick, red, tau, tile } from '../ink.ts'

export default define('fx.blood', (press) => {
  const m = new Cut(press)
  if (press.night) m.surface = tile.leaflet
  kite(m, press.night ? '#9d1321' : red, press.night ? '#550915' : brick)
  // The hit has no facing. Spread the marks around the impact, with
  // enough depth to break the surface of a coat or a leg. No upwards jet.
  const drops = flecks(m, 7, (part, i, u) => {
    const j = i + 0.43
    const [x, z] = arc(j, 7),
      lift = 0.071 * (((i * 3 + 1) % 5) - 1)
    const t = 0.31 + 0.69 * u
    const r = (0.46 + 0.09 * (i % 3)) * t
    const w = (press.night ? 1 : 1.75) * (i % 3 === 1 ? 0.05 : 0.032) * (1 - u ** 2)
    part.position.set(x * r, lift * t - 0.34 * u * u, z * r)
    part.rotation.set(1.46 - lift * 3 + u * 1.05, (j * tau) / 7, 0, 'YXZ')
    part.scale.set(w, w * (press.night ? 2.64 : 1.84), w)
  })
  return effect([drops.mesh], 'attack', 0.56, drops.pose)
})
